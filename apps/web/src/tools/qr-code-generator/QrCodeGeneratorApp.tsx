import { useDeferredValue, useEffect, useState } from "react";
import { Contact as ContactIcon, Copy, Download, FileCode2, ImagePlus, Link2, TextCursorInput, Trash2, Wifi } from "lucide-react";
import { Ant } from "@/components/site/Ant";
import { Choice } from "@/components/tools/Choice";
import { FilePicker } from "@/components/tools/DropZone";
import { saveFile } from "@/lib/save-file";
import { matrixOf } from "./code";
import { EMPTY, payloadOf, type Fields, type Kind } from "./content";
import { colorProblem, drawCode, withLogo, type Shape } from "./draw";
import { ContentFields } from "./ContentFields";
import { pngOf, readLogo, readsBack } from "./picture";
import "./qr-code.css";

const KINDS = [
  { value: "link", label: <><Link2 size={18} aria-hidden="true" />Link</> },
  { value: "wifi", label: <><Wifi size={18} aria-hidden="true" />Wi-Fi</> },
  { value: "contact", label: <><ContactIcon size={18} aria-hidden="true" />Contact</> },
  { value: "text", label: <><TextCursorInput size={18} aria-hidden="true" />Text</> },
] as const;
const SHAPES = [{ value: "squares", label: "Squares" }, { value: "rounded", label: "Rounded" }, { value: "dots", label: "Dots" }] as const;
const EXAMPLE = "https://smallwebapps.com/apps/qr-code-generator/";
/** 20 cm wide in print. */
const PNG_PIXELS = 2400;
const COPIED_MS = 1500;

type Code = { svg: string; size: number };

export default function QrCodeGeneratorApp() {
  const [kind, setKind] = useState<Kind>("link");
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [shape, setShape] = useState<Shape>("squares");
  const [ink, setInk] = useState("#101f45");
  const [paper, setPaper] = useState("#ffffff");
  const [logo, setLogo] = useState("");
  const [code, setCode] = useState<Code | null>(null);
  const [state, setState] = useState<"checking" | "reads" | "fails" | "too-long">("checking");
  const [problem, setProblem] = useState("");
  const [isCopied, setCopied] = useState(false);
  const payload = useDeferredValue(payloadOf(kind, fields));
  const isExample = payload === "";

  useEffect(() => {
    let isOld = false;
    setState("checking");
    async function draw() {
      const matrix = await matrixOf(payload || EXAMPLE, logo !== "");
      if (isOld) return;
      if (!matrix) {
        setCode(null);
        return setState("too-long");
      }
      const svg = drawCode(matrix, { shape, ink, paper, hasLogo: logo !== "" });
      setCode({ svg, size: matrix.size });
      const isRead = await readsBack(svg, matrix.size, logo, payload || EXAMPLE).catch(() => false);
      if (!isOld) setState(isRead ? "reads" : "fails");
    }
    // Every letter typed would start the work again.
    const timer = setTimeout(() => void draw(), 120);
    return () => {
      isOld = true;
      clearTimeout(timer);
    };
  }, [payload, shape, ink, paper, logo]);

  async function addLogo(file: File) {
    const picture = await readLogo(file);
    setProblem(picture ? "" : "This browser cannot open that picture. Use a PNG or a JPG.");
    if (picture) setLogo(picture);
  }

  const makePng = () => pngOf(code!.svg, code!.size, logo, PNG_PIXELS);

  async function savePng() {
    setProblem("");
    try {
      saveFile(await makePng());
    } catch {
      setProblem("The picture could not be made. Try the SVG.");
    }
  }

  async function copy() {
    setProblem("");
    try {
      // Safari allows it only inside the press, so it gets the promise and waits by itself.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": makePng() })]);
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      setProblem("This browser did not let the page copy a picture. Download the PNG.");
    }
  }

  const saveSvg = () => saveFile(new File([logo ? withLogo(code!.svg, code!.size, logo) : code!.svg], "qr-code.svg", { type: "image/svg+xml" }));
  const isReady = !isExample && code !== null && state !== "too-long" && state !== "checking";
  const warning = colorProblem(ink, paper) || (state === "fails" ? "This code did not read back. Use a darker color, plain squares or no logo." : "");

  return (
    <>
      <section className="qr-panel">
        <div className="qr-kinds"><Choice legend="What it opens" value={kind} options={KINDS} onChange={setKind} /></div>
        <ContentFields kind={kind} fields={fields} onFields={setFields} />
        <div className="qr-look">
          <Choice legend="Shape" value={shape} options={SHAPES} onChange={setShape} />
          <ColorField label="Code" value={ink} onValue={setInk} />
          <ColorField label="Background" value={paper} onValue={setPaper} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <FilePicker accept="image/*" onFile={(file) => void addLogo(file)}><ImagePlus size={19} aria-hidden="true" />{logo ? "Change the logo" : "Add a logo"}</FilePicker>
          {logo && <button type="button" className="btn btn-quiet" onClick={() => setLogo("")}><Trash2 size={19} aria-hidden="true" />Remove it</button>}
        </div>
      </section>

      <section className="qr-result" aria-label="Your code">
        <div className="qr-picture" data-example={isExample || undefined}>
          {code && <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(logo ? withLogo(code.svg, code.size, logo) : code.svg)}`} alt={isExample ? "Example code" : "Your QR code"} />}
          {isExample && <p>Example</p>}
        </div>
        <div className="qr-verdict" data-ant={isExample || state === "checking" ? "wait" : state === "reads" && !warning ? "cheer" : "no"}>
          <Ant size={56} load={null} />
          <p role="status">{verdict(isExample, state, warning)}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn flex-1" disabled={!isReady} onClick={() => void savePng()}><Download size={19} aria-hidden="true" />PNG</button>
          <button type="button" className="btn btn-quiet flex-1" disabled={!isReady} onClick={saveSvg}><FileCode2 size={19} aria-hidden="true" />SVG</button>
          <button type="button" className="btn btn-quiet flex-1" disabled={!isReady} onClick={() => void copy()}><Copy size={19} aria-hidden="true" />{isCopied ? "Copied" : "Copy"}</button>
        </div>
        {problem && <p role="alert" className="m-0 font-medium text-red-700">{problem}</p>}
      </section>
    </>
  );
}

function verdict(isExample: boolean, state: "checking" | "reads" | "fails" | "too-long", warning: string): string {
  if (state === "too-long") return "This is more text than a code can hold. Make it shorter, or put it on a page and link to it.";
  if (isExample) return "Fill it in, and your code shows up here.";
  if (state === "checking") return "Reading it back.";
  return warning || "The code was read back and says what you wrote. Try it with your own phone before you print.";
}

function ColorField({ label, value, onValue }: { label: string; value: string; onValue: (value: string) => void }) {
  return <label className="qr-color">{label}<input type="color" value={value} onChange={(event) => onValue(event.target.value)} /></label>;
}
