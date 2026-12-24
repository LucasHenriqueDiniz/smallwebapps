import { useRef, useState, type FormEvent } from "react";
import { Choice } from "@/components/tools/Choice";
import { INK_CHOICES } from "./SignatureMaker";
import { Sheet } from "./Sheet";
import { stampOfText, type Ink, type NewStamp } from "./stamp";

const PLAIN = "Helvetica, Arial, sans-serif";

export function TextMaker({ onStamp, onClose }: { onStamp: (stamp: NewStamp) => void; onClose: () => void }) {
  const [text, setText] = useState(() => new Date().toLocaleDateString());
  const [ink, setInk] = useState<Ink>("black");

  const isTaken = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (isTaken.current) return;
    isTaken.current = true;
    const stamp = await stampOfText(text.trim(), PLAIN, ink, "text");
    if (stamp) onStamp(stamp);
    else isTaken.current = false;
  }

  return (
    <Sheet title="Text or date" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <label className="grid gap-2 font-semibold">
          What to write
          <input type="text" value={text} onChange={(event) => setText(event.target.value)} onFocus={(event) => event.target.select()} maxLength={120} className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 text-base font-normal text-slate-900" />
          <span className="font-normal text-slate-600">It starts with today's date. Write a name, a place or an X over it.</span>
        </label>
        <div className="flex flex-wrap items-end gap-4">
          <Choice legend="Ink" value={ink} options={INK_CHOICES} onChange={setInk} />
          <button type="submit" className="btn ml-auto" disabled={!text.trim()}>Use this text</button>
        </div>
      </form>
    </Sheet>
  );
}
