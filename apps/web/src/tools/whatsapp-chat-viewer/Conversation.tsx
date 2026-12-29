import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Attachment } from "./Attachment";
import type { Chat } from "./open-chat";
import type { Message } from "./parse";
import { clock, dayName, isSameDay } from "./when";

/** Messages on the page at a time. A chat of ten years has half a million. */
const PAGE = 200;
const BEFORE_FOUND = 30;

type Props = {
  chat: Chat;
  /** The one whose messages go on the right. */
  owner: string;
  /** A colour for each name, by number. */
  colorOf: (name: string) => number;
  /** The message somebody searched for or the first of a day. */
  goal: { index: number; isFound: boolean } | null;
};

const windowAt = (goal: Props["goal"]) => {
  const start = Math.max(0, (goal?.index ?? 0) - (goal?.isFound ? BEFORE_FOUND : 0));
  return { start, end: start + PAGE };
};

export function Conversation({ chat: { messages, media }, owner, colorOf, goal }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [{ start, end }, setWindow] = useState(() => windowAt(goal));
  /** How far the view was from the bottom before older messages went in above it. */
  const fromBottom = useRef<number | null>(null);

  useLayoutEffect(() => {
    const element = box.current!;
    if (fromBottom.current !== null) {
      element.scrollTop = element.scrollHeight - fromBottom.current;
      fromBottom.current = null;
    }
  }, [start]);

  useLayoutEffect(() => {
    const element = box.current!;
    const target = goal && element.querySelector<HTMLElement>(`[data-index="${goal.index}"]`);
    element.scrollTop = target ? target.offsetTop - (goal.isFound ? element.clientHeight / 3 : 60) : 0;
  }, [goal]);

  function showEarlier() {
    fromBottom.current = box.current!.scrollHeight - box.current!.scrollTop;
    setWindow({ start: Math.max(0, start - PAGE), end });
  }

  const shown = messages.slice(start, end);
  return (
    <div ref={box} className="chat-box" tabIndex={0} role="region" aria-label="Messages">
      {start > 0 && <button type="button" className="chat-more" onClick={showEarlier}><ArrowUp size={18} aria-hidden="true" />Earlier messages</button>}
      <ol>
        {shown.map((message, i) => (
          <Fragment key={start + i}>
            {(i === 0 || !isSameDay(message.at, shown[i - 1].at)) && <li className="chat-day">{dayName(message.at)}</li>}
            <Line message={message} index={start + i} isOwner={message.from === owner} isFound={goal?.isFound === true && goal.index === start + i} hasName={message.from !== shown[i - 1]?.from || !isSameDay(message.at, shown[i - 1].at)} color={message.from ? colorOf(message.from) : 0}>
              {message.file && <Attachment name={message.file} media={media.get(message.file)} />}
            </Line>
          </Fragment>
        ))}
      </ol>
      {end < messages.length && <button type="button" className="chat-more" onClick={() => setWindow({ start, end: end + PAGE })}><ArrowDown size={18} aria-hidden="true" />Later messages</button>}
    </div>
  );
}

type LineProps = { message: Message; index: number; isOwner: boolean; isFound: boolean; hasName: boolean; color: number; children: React.ReactNode };

function Line({ message: { at, from, text }, index, isOwner, isFound, hasName, color, children }: LineProps) {
  if (from === null) return <li className="chat-note" data-index={index}>{text}</li>;
  return (
    <li className="chat-line" data-index={index} data-owner={isOwner || undefined} data-found={isFound || undefined}>
      {hasName ? <strong className={`chat-name who-${color}`}>{from}</strong> : <span className="sr-only">{from}</span>}
      {children}
      {text && <p dir="auto">{text}</p>}
      <time dateTime={new Date(at).toISOString().slice(0, 16)}>{clock(at)}</time>
    </li>
  );
}
