import { useState } from "react";
import { Undo2, Users } from "lucide-react";
import type { Contact } from "./contact";

type Props = {
  contacts: readonly Contact[];
  groups: readonly number[][];
  isJoined: boolean;
  onJoin: (isJoined: boolean) => void;
};

/** A hundred groups are enough to judge the rule by. */
const SHOWN = 100;

const about = ({ name, phones, emails, company }: Contact) =>
  [name, ...phones.map(({ value }) => value), ...emails.map(({ value }) => value), company].filter(Boolean).join(", ");

export function DuplicatePanel({ contacts, groups, isJoined, onJoin }: Props) {
  const [isOpen, setOpen] = useState(false);
  if (groups.length === 0) return null;
  const count = groups.reduce((sum, group) => sum + group.length, 0);
  return (
    <div className="rounded-2xl bg-slate-50 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="m-0 min-w-0 flex-1 basis-56 font-semibold" role="status">
          {isJoined ? `${count} contacts were joined into ${groups.length}.` : `${count} contacts look like duplicates.`}
        </p>
        <button type="button" className="btn btn-quiet" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
          <Users size={19} aria-hidden="true" />{isOpen ? "Hide them" : "See them"}
        </button>
        {isJoined
          ? <button type="button" className="btn btn-quiet" onClick={() => onJoin(false)}><Undo2 size={19} aria-hidden="true" />Undo</button>
          : <button type="button" className="btn" onClick={() => onJoin(true)}>Join them</button>}
      </div>
      {isOpen && (
        <ul className="m-0 mt-4 grid list-none gap-3 p-0 md:grid-cols-2">
          {groups.slice(0, SHOWN).map((group) => (
            <li key={group[0]} className="break-words rounded-xl bg-white p-4">
              {group.map((at) => <p key={at} className="m-0 text-slate-700">{about(contacts[at])}</p>)}
            </li>
          ))}
          {groups.length > SHOWN && <li className="text-slate-600">And {groups.length - SHOWN} more groups like these.</li>}
        </ul>
      )}
    </div>
  );
}
