import { useEffect, useRef, useState } from "react";
import { Camera, Eraser, PenLine, Type, Undo2 } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import { FilePicker } from "@/components/tools/DropZone";
import { DrawPad } from "./DrawPad";
import { Sheet } from "./Sheet";
import { cssOf, stampOfPhoto, stampOfStrokes, stampOfText, type Ink, type NewStamp, type Stroke } from "./stamp";

type Way = "draw" | "type" | "photo";
const WAYS = [
  { value: "draw", label: <><PenLine size={18} aria-hidden="true" />Draw</> },
  { value: "type", label: <><Type size={18} aria-hidden="true" />Type</> },
  { value: "photo", label: <><Camera size={18} aria-hidden="true" />Photo</> },
] as const;
export const INK_CHOICES = [{ value: "black", label: "Black" }, { value: "blue", label: "Blue" }] as const;

const HANDS = ["Caveat", "Dancing Script", "Sacramento"];
const loadHands = () => Promise.all([import("@fontsource/caveat/600.css"), import("@fontsource/dancing-script/600.css"), import("@fontsource/sacramento/400.css")]);

type Props = { onStamp: (stamp: NewStamp) => void; onClose: () => void };

export function SignatureMaker({ onStamp, onClose }: Props) {
  const [way, setWay] = useState<Way>("draw");
  const [ink, setInk] = useState<Ink>("black");
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [name, setName] = useState("");
  const [problem, setProblem] = useState("");
  /** One signature at a time, however often the button is pressed. */
  const isTaken = useRef(false);
  const isOpen = useRef(true);
  useEffect(() => () => { isOpen.current = false; }, []);

  useEffect(() => {
    if (way === "type") loadHands().catch(() => setProblem("The handwriting did not load. Check your connection, or draw your signature."));
  }, [way]);

  async function use(making: Promise<NewStamp | string | null>) {
    if (isTaken.current) return;
    isTaken.current = true;
    const stamp = await making.catch(() => "The picture could not be made. Try again.");
    if (!isOpen.current) return;
    if (stamp && typeof stamp !== "string") return onStamp(stamp);
    isTaken.current = false;
    setProblem(stamp ?? "Make a larger signature. This one is hard to see.");
  }

  return (
    <Sheet title="Your signature" onClose={onClose}>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Choice legend="How" value={way} options={WAYS} onChange={(next) => { setWay(next); setProblem(""); }} />
        <Choice legend="Ink" value={ink} options={INK_CHOICES} onChange={setInk} />
      </div>

      {way === "draw" && (
        <>
          <DrawPad strokes={strokes} ink={ink} onStrokes={setStrokes} />
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-quiet" disabled={!strokes.length} onClick={() => setStrokes(strokes.slice(0, -1))}><Undo2 size={19} aria-hidden="true" />Undo</button>
            <button type="button" className="btn btn-quiet" disabled={!strokes.length} onClick={() => setStrokes([])}><Eraser size={19} aria-hidden="true" />Clear</button>
            <button type="button" className="btn ml-auto" disabled={!strokes.length} onClick={() => void use(stampOfStrokes(strokes, ink))}>Use this signature</button>
          </div>
        </>
      )}

      {way === "type" && (
        <>
          <label className="grid gap-2 font-semibold">
            Your name
            <input type="text" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={60} className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 text-base font-normal text-slate-900" />
          </label>
          <ul className="sign-hands" aria-label="Pick a handwriting">
            {HANDS.map((hand) => (
              <li key={hand}>
                <button type="button" disabled={!name.trim()} aria-label={`Use ${name.trim() || "your name"} in ${hand}`} style={{ fontFamily: `"${hand}", cursive`, fontWeight: hand === "Sacramento" ? 400 : 600, color: cssOf(ink) }} onClick={() => void use(stampOfText(name.trim(), `"${hand}", cursive`, ink, "signature"))}>
                  {name.trim() || "Your name"}
                </button>
              </li>
            ))}
          </ul>
          <p className="m-0 text-slate-600">Tap the one you want.</p>
        </>
      )}

      {way === "photo" && (
        <>
          <p className="m-0 text-slate-600">Sign a white sheet with a dark pen and take a photo of it. The paper is removed and the ink stays.</p>
          <div><FilePicker accept="image/*" onFile={(file) => void use(stampOfPhoto(file, ink))}><Camera size={19} aria-hidden="true" />Choose the photo</FilePicker></div>
        </>
      )}

      {problem && <p role="alert" className="m-0 font-medium text-red-700">{problem}</p>}
    </Sheet>
  );
}
