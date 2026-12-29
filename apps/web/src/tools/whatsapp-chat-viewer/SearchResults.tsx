import { useMemo } from "react";
import type { Message } from "./parse";
import { find } from "./search";
import { clock, shortDay } from "./when";

const MOST_SHOWN = 100;
/** Letters kept on each side of what was found. */
const [BEFORE, AFTER] = [40, 120];

type Props = { messages: readonly Message[]; /** The same messages, folded. */ texts: readonly string[]; search: string; onPick: (index: number) => void };

export function SearchResults({ messages, texts, search, onPick }: Props) {
  const found = useMemo(() => find(texts, search), [texts, search]);
  const length = search.trim().length;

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
                <span dir="auto">{at > BEFORE && "…"}{text.slice(Math.max(0, at - BEFORE), at)}<mark>{text.slice(at, at + length)}</mark>{text.slice(at + length, at + length + AFTER)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
