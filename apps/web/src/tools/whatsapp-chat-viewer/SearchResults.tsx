import { useMemo } from "react";
import type { Message } from "./parse";
import { clock, shortDay } from "./when";

const MOST_SHOWN = 100;
/** Letters kept on each side of what was found. */
const [BEFORE, AFTER] = [40, 120];

/** Accents do not count: "voce" finds "você". Lengths stay the same, so a place in one is a place in the other. */
const folded = (text: string) => Array.from(text, (letter) => {
  const plain = letter.normalize("NFD").charAt(0).toLowerCase();
  return plain.length === letter.length ? plain : letter;
}).join("");

type Props = { messages: readonly Message[]; search: string; onPick: (index: number) => void };

export function SearchResults({ messages, search, onPick }: Props) {
  const wanted = folded(search.trim());
  const found = useMemo(() => {
    const all: { index: number; at: number }[] = [];
    messages.forEach(({ text }, index) => {
      const at = folded(text).indexOf(wanted);
      if (at >= 0) all.push({ index, at });
    });
    return all;
  }, [messages, wanted]);

  return (
    <div className="chat-box">
      <p className="chat-count" role="status">
        {found.length === 0 ? "No message has that." : `${found.length.toLocaleString("en-US")} ${found.length === 1 ? "message" : "messages"}${found.length > MOST_SHOWN ? `. These are the first ${MOST_SHOWN}` : ""}. Tap one to see it in the chat.`}
      </p>
      <ul className="chat-results">
        {found.slice(0, MOST_SHOWN).map(({ index, at }) => {
          const { from, text, at: time } = messages[index];
          return (
            <li key={index}>
              <button type="button" onClick={() => onPick(index)}>
                <span><strong>{from ?? "WhatsApp"}</strong> {shortDay(time)}, {clock(time)}</span>
                <span dir="auto">{at > BEFORE && "…"}{text.slice(Math.max(0, at - BEFORE), at)}<mark>{text.slice(at, at + wanted.length)}</mark>{text.slice(at + wanted.length, at + wanted.length + AFTER)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
