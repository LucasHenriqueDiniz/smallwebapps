import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { BoxLayer } from "@/components/tools/boxes/BoxLayer";
import type { Point } from "@/components/tools/boxes/box";
import { PasswordForm } from "@/components/tools/pdf/PasswordForm";
import { PdfPage } from "@/components/tools/pdf/PdfPage";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { LOAD_FAILED } from "@/lib/load-failed";
import { unusablePdf } from "@/lib/pdf-error";
import { saveFile } from "@/lib/save-file";
import { acceptOf } from "@/lib/file-kind";
import { useHandedFile } from "@/lib/use-handed-file";
import { openDocument, type OpenDocument } from "./open-document";
import { fitted, onAnother, type Shape } from "./place";
import { SignatureMaker } from "./SignatureMaker";
import type { NewStamp, Stamp } from "./stamp";
import { StampBar } from "./StampBar";
import { TextMaker } from "./TextMaker";
import { openToWrite, writeSigned, type Placed } from "./write-signed";
import "./sign-pdf.css";

/** How wide a signature comes on a page, and the letter size of a text beside the height of the page: 14 points on A4. */
const [SIGNATURE_WIDTH, LETTER_SIZE, WIDEST_TEXT] = [0.28, 0.0167, 0.7];

/** Up to here, writing is tried as soon as the pages show, and not after somebody has signed them all. */
const TRIED_AT_ONCE = 30_000_000;
const TOO_DAMAGED = "You can read this PDF, but it is too damaged to write a signed copy. Print it to a new PDF and sign that one.";

export default function SignPdfApp() {
  const [opened, setOpened] = useState<OpenDocument | null>(null);
  const [locked, setLocked] = useState<File | null>(null);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [inHand, setInHand] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [making, setMaking] = useState<"signature" | "text" | null>(null);
  const [error, setError] = useState("");
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState("");
  const [isBusy, setBusy] = useState(false);
  const lastId = useRef(0);
  /** Goes up with every new file, so what was being done to the old one is known to be late. */
  const round = useRef(0);
  const pages = useRef<HTMLOListElement>(null);
  const trip = useTrip();
  const isShown = (opened !== null || locked !== null) && trip.phase === "rest";
  useLanding(isShown);

  useEffect(() => {
    if (!opened || opened.source.size > TRIED_AT_ONCE) return;
    let isOld = false;
    openToWrite(opened.source).catch(() => { if (!isOld) setError(TOO_DAMAGED); });
    return () => { isOld = true; };
  }, [opened]);

  function show(document: OpenDocument) {
    void opened?.pdf.loadingTask.destroy();
    setLocked(null);
    setOpened(document);
    setPlaced([]);
    setSelected(null);
    setSaved("");
  }

  async function open(file: File) {
    round.current++;
    setError("");
    setProblem("");
    await trip.start(file.name, "Opening the pages");
    try {
      const result = await openDocument(file, "");
      if (typeof result === "string" && result !== "locked") {
        setError(unusablePdf[result]);
        return await trip.giveBack();
      }
      await trip.arrive();
      if (result === "locked") {
        setOpened(null);
        setLocked(file);
      } else show(result);
      trip.rest();
    } catch {
      setError(LOAD_FAILED);
      await trip.giveBack();
    }
  }

  async function tryPassword(file: File, password: string) {
    const mine = round.current;
    setBusy(true);
    setProblem("");
    try {
      const result = await openDocument(file, password);
      if (mine !== round.current) {
        if (typeof result !== "string") void result.pdf.loadingTask.destroy();
      } else if (typeof result !== "string") show(result);
      else setProblem(result === "locked" ? "That password does not open it. Capital letters count." : unusablePdf[result]);
    } catch {
      if (mine === round.current) setProblem(LOAD_FAILED);
    }
    setBusy(false);
  }

  function keep(made: NewStamp) {
    const id = ++lastId.current;
    setStamps((all) => [...all, { ...made, id, url: URL.createObjectURL(made.picture) }]);
    setMaking(null);
    pick(id);
  }

  function pick(id: number | null) {
    setInHand(id);
    if (id !== null) setSelected(null);
  }

  function forget(id: number) {
    setStamps((all) => all.filter((stamp) => stamp.id !== id));
    setInHand(null);
  }

  /** Puts what is in the hand on a page, with this point in its middle. */
  function put(page: number, shape: Shape, middle: Point) {
    const stamp = stamps.find(({ id }) => id === inHand);
    if (!stamp) return;
    const width = stamp.kind === "signature" ? SIGNATURE_WIDTH : Math.min(WIDEST_TEXT, (LETTER_SIZE * stamp.inkHeight * stamp.shape) / shape);
    const { w, h } = fitted({ x: 0, y: 0 }, width, stamp.shape, shape);
    const id = ++lastId.current;
    setPlaced((all) => [...all, { ...fitted({ x: middle.x - w / 2, y: middle.y - h / 2 }, w, stamp.shape, shape), id, origin: id, page, stamp: stamp.id }]);
    setInHand(null);
    setSelected(id);
    setSaved("");
    // The arrows move it from here, without a way back from the top of the page.
    requestAnimationFrame(() => pages.current?.querySelector<HTMLElement>("[data-selected] .box-body")?.focus({ preventScroll: true }));
  }

  async function putOnEveryPage() {
    const one = placed.find(({ id }) => id === selected);
    const stamp = stamps.find(({ id }) => id === one?.stamp);
    if (!opened || !one || !stamp) return;
    const shapeOf = async (page: number) => {
      const { width, height } = (await opened.pdf.getPage(page)).getViewport({ scale: 1 });
      return width / height;
    };
    const mine = round.current;
    setBusy(true);
    const from = await shapeOf(one.page);
    const copies: Placed[] = [];
    for (let page = 1; page <= opened.pdf.numPages; page++) {
      if (page !== one.page) copies.push({ ...onAnother(one, stamp.shape, from, await shapeOf(page)), id: ++lastId.current, origin: one.origin, page, stamp: stamp.id });
    }
    setBusy(false);
    if (mine !== round.current) return;
    // Pressed again after moving it, the copies follow and do not double.
    setPlaced((all) => [...all.filter(({ origin, id }) => origin !== one.origin || id === one.id), ...copies]);
    setSelected(null);
    setSaved("");
  }

  async function save() {
    if (!opened) return;
    setBusy(true);
    setError("");
    try {
      const doc = await openToWrite(opened.source);
      const bytes = await writeSigned(doc, opened.pdf, placed, (id) => stamps.find((stamp) => stamp.id === id)!.picture.arrayBuffer());
      const name = `${opened.name.replace(/\.pdf$/i, "") || "document"}-signed.pdf`;
      saveFile(new File([bytes as BlobPart], name, { type: "application/pdf" }));
      setSaved(name);
    } catch {
      setError("The signed copy could not be written. Try again. If it fails again, print the PDF to a new file and sign that one.");
    }
    setBusy(false);
  }

  const change = (box: Placed) => { setPlaced((all) => all.map((one) => (one.id === box.id ? box : one))); setSaved(""); };
  useHandedFile((file) => void open(file));

  return (
    <>
      <DropZone
        kind="contract"
        title="Drop the PDF you have to sign"
        hint="Draw your signature, type it or use a photo of it. Then put it where it goes."
        accept={acceptOf("sign-pdf")}
        onFile={(file) => void open(file)}
        trip={trip}
        file={isShown ? (opened?.name ?? locked?.name) : null}
      />

      {error && <ToolError>{error}</ToolError>}

      {isShown && locked && (
        <section data-result className="rounded-2xl bg-white p-6">
          <PasswordForm title="This PDF has a password" problem={problem} action="Open it" isBusy={isBusy} onPassword={(password) => void tryPassword(locked, password)} />
        </section>
      )}

      {isShown && opened && (
        <section data-result className="sign">
          <StampBar
            stamps={stamps}
            inHand={inHand}
            placed={placed.length}
            hasSelected={selected !== null}
            pages={opened.pdf.numPages}
            isWriting={isBusy}
            onSignature={() => setMaking("signature")}
            onText={() => setMaking("text")}
            onPick={pick}
            isUsed={placed.some(({ stamp }) => stamp === inHand)}
            onForget={forget}
            onEveryPage={() => void putOnEveryPage()}
            onSave={() => void save()}
          />
          {opened.hasCertificate && <p className="m-0 font-medium text-amber-800">This PDF already has a digital signature made with a certificate. Any change to the file breaks it, and that includes signing here. Ask for a copy without it, or sign with the program that made it.</p>}
          {opened.wasLocked && <p className="m-0 text-slate-600">Your copy will open without the password.</p>}
          {saved && <p className="m-0 font-medium" role="status">Saved as {saved}. Your PDF has not changed.</p>}
          <ol ref={pages} className="sign-pages">
            {Array.from({ length: opened.pdf.numPages }, (_, i) => i + 1).map((page) => (
              <li key={`${opened.name}-${page}`} data-taking={inHand !== null || undefined}>
                <PdfPage pdf={opened.pdf} number={page} shape={opened.shape}>
                  {(shape) => (
                    <>
                      <BoxLayer
                        boxes={placed.filter((one) => one.page === page)}
                        selected={selected}
                        onSelect={setSelected}
                        onChange={change}
                        onRemove={(id) => { setPlaced((all) => all.filter((one) => one.id !== id)); setSelected(null); setSaved(""); }}
                        onAdd={inHand === null ? undefined : (_, point) => put(page, shape, point)}
                        keepsShape
                        label={({ stamp }) => `${stamps.find(({ id }) => id === stamp)?.name ?? "Stamp"}, page ${page}`}
                      >
                        {({ stamp }) => <img src={stamps.find(({ id }) => id === stamp)?.url} alt="" draggable={false} />}
                      </BoxLayer>
                      {inHand !== null && <button type="button" className="sign-here" onClick={() => put(page, shape, { x: 0.5, y: 0.5 })}><MapPin size={16} aria-hidden="true" />Put it in the middle</button>}
                    </>
                  )}
                </PdfPage>
                <p>Page {page} of {opened.pdf.numPages}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {making === "signature" && <SignatureMaker onStamp={keep} onClose={() => setMaking(null)} />}
      {making === "text" && <TextMaker onStamp={keep} onClose={() => setMaking(null)} />}
    </>
  );
}
