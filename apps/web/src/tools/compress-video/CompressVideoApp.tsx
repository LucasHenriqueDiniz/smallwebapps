import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Square, Wand } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import { DropZone } from "@/components/tools/DropZone";
import { ToolError } from "@/components/tools/OcrParts";
import { useLanding } from "@/components/tools/trip/land";
import { useTrip } from "@/components/tools/trip/use-trip";
import { readableSize } from "@/lib/file-kind";
import { LOAD_FAILED } from "@/lib/load-failed";
import { saveFile } from "@/lib/save-file";
import { useHandedFile } from "@/lib/use-handed-file";
import { MB, planFor, type Clip } from "./plan";
import { forecast, lengthOf, troubles, warningAbout } from "./words";
import { canWriteVideo, readClip, VideoTrouble, writeVideo, type Written } from "./write-video";
import "./compress-video.css";

const SIZES = [
  { value: "10", label: "Discord, 10 MB" },
  { value: "16", label: "WhatsApp, 16 MB" },
  { value: "20", label: "Email, 20 MB" },
  { value: "other", label: "Another size" },
] as const;
type Size = (typeof SIZES)[number]["value"];

type Opened = { file: File; url: string; clip: Clip };
type Result = Written & { url: string };

export default function CompressVideoApp() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [size, setSize] = useState<Size>("10");
  const [other, setOther] = useState("50");
  const [error, setError] = useState("");
  const [isWriting, setWriting] = useState(false);
  const stopper = useRef<AbortController | null>(null);
  const trip = useTrip();
  const isShown = opened !== null && trip.phase === "rest";
  useLanding(isShown);

  // The browser keeps the whole video for each of these until it is told to let go.
  useEffect(() => () => { if (opened) URL.revokeObjectURL(opened.url); }, [opened]);
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url); }, [result]);
  useEffect(() => () => stopper.current?.abort(), []);

  const target = (size === "other" ? Number(other) : Number(size)) * MB;
  const plan = useMemo(() => (opened && target > 0 ? planFor(opened.clip, target) : null), [opened, target]);

  function turnDown(reason: unknown) {
    setError(reason instanceof VideoTrouble ? troubles[reason.trouble] : reason instanceof TypeError ? LOAD_FAILED : troubles.other);
    return trip.giveBack();
  }

  async function open(file: File) {
    setError("");
    await trip.start(file.name, "Opening the video");
    if (!canWriteVideo()) {
      setError(troubles["no-webcodecs"]);
      return trip.giveBack();
    }
    try {
      const clip = await readClip(file);
      await trip.arrive();
      setResult(null);
      setOpened({ file, clip, url: URL.createObjectURL(file) });
      trip.rest();
    } catch (reason) {
      await turnDown(reason);
    }
  }

  async function write() {
    if (!opened || !plan) return;
    setError("");
    setResult(null);
    setWriting(true);
    const control = (stopper.current = new AbortController());
    await trip.start(opened.file.name, "Making it smaller");
    // A phone that goes to sleep stops half way.
    const awake = await navigator.wakeLock?.request("screen").catch(() => null);
    try {
      const { file, clip } = opened;
      const onProgress = (share: number, tries: number) => trip.goTo(share, tries === 1 ? "Making it smaller" : "Close. Writing it again to land under the limit");
      const written = await writeVideo({ file, clip, plan, target, signal: control.signal, onProgress });
      if (written) {
        await trip.arrive();
        setResult({ ...written, url: URL.createObjectURL(written.file) });
      } else if (!control.signal.aborted) setError(troubles.over);
      trip.rest();
    } catch (reason) {
      await turnDown(reason);
    }
    setWriting(false);
    void awake?.release();
  }

  useHandedFile((file) => void open(file));
  const canStart = opened !== null && plan !== null && opened.clip.bytes > target;

  return (
    <>
      <DropZone
        kind="clip"
        title="Drop a video here"
        hint="Say how large it may be, and the copy comes out under that."
        accept="video/*,.mkv,.mov,.mp4,.webm"
        onFile={(file) => void open(file)}
        trip={trip}
        file={isShown ? opened.file.name : null}
      />
      {isWriting && trip.phase !== "rest" && <button type="button" className="btn btn-quiet justify-self-center" onClick={() => stopper.current?.abort()}><Square size={17} aria-hidden="true" />Stop</button>}

      {error && <ToolError>{error}</ToolError>}

      {isShown && (
        <section data-result className="clip-card">
          <video src={result?.url ?? opened.url} controls playsInline preload="metadata" aria-label={result ? "The smaller copy" : "Your video"} />
          <div className="clip-side">
            {result && <Outcome result={result} before={opened.file.size} />}
            {!result && (
              <p className="m-0 text-slate-600"><strong className="clip-size">{readableSize(opened.file.size)}</strong>{lengthOf(opened.clip.seconds)}, {opened.clip.width} × {opened.clip.height} pixels</p>
            )}
            <Choice legend={result ? "Try another size" : "How large may it be?"} value={size} options={SIZES} onChange={setSize} />
            {size === "other" && (
              <label className="clip-other">Size in MB<input type="number" inputMode="decimal" min="1" step="any" value={other} onChange={(event) => setOther(event.target.value)} /></label>
            )}
            {!(result && result.file.size <= target && result.file.size > target * 0.6) && <p className="m-0" role="status">{target > 0 ? forecast(opened.clip, plan, target) : "Write a size in MB."}</p>}
            <button type="button" className={result ? "btn btn-quiet" : "btn"} disabled={!canStart} onClick={() => void write()}><Wand size={19} aria-hidden="true" />{target > 0 ? `Make it fit in ${target / MB} MB` : "Make it fit"}</button>
          </div>
        </section>
      )}
    </>
  );
}

function Outcome({ result, before }: { result: Result; before: number }) {
  const { file, plan } = result;
  const warning = warningAbout(result);
  return (
    <>
      <h2 role="status">{readableSize(before)} is now {readableSize(file.size)}</h2>
      <div className="clip-bars" aria-hidden="true"><span /><span style={{ width: `${Math.max(3, (file.size / before) * 100)}%` }} /></div>
      <p className="m-0 text-slate-600">{plan.width} × {plan.height} pixels. Play it before you send it.</p>
      {warning && <p className="m-0 font-medium text-amber-800">{warning}</p>}
      <button type="button" className="btn" onClick={() => saveFile(file)}><Download size={19} aria-hidden="true" />Download</button>
    </>
  );
}
