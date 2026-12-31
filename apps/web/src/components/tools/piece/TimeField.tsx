import { useState } from "react";
import { formatTime, parseTime } from "./time";

type Props = { label: string; value: number; decimals: number; onValue: (seconds: number) => void };

/** A mark written by hand. It takes what was written on Enter or on leaving the field. */
export function TimeField({ label, value, decimals, onValue }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [isWrong, setWrong] = useState(false);

  function commit() {
    if (draft === null) return;
    const seconds = parseTime(draft);
    setWrong(seconds === null);
    if (seconds !== null) onValue(seconds);
    setDraft(null);
  }

  return (
    <label className="piece-field">
      {label}
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={draft ?? formatTime(value, decimals)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => { if (event.key === "Enter") commit(); }}
      />
      {isWrong && <span role="alert">Write it like 1:23.4 or 83.4</span>}
    </label>
  );
}
