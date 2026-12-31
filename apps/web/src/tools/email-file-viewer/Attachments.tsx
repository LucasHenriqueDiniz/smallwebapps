import { useState } from "react";
import { Download, Eye, EyeOff, File as FileIcon, FileArchive, FileImage, FileText, Mail as MailIcon, MailOpen } from "lucide-react";
import { readableSize } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import { zipFiles } from "@/lib/zip-files";
import type { Part } from "./model";
import { extensionOf, isMessagePart } from "./names";
import { canPreview, isPdf, Preview } from "./Preview";
import { pictureType } from "./inline";

/** Saved as plain bytes: the name says what it is, and the browser must not decide to run or show it. */
const fileOf = (part: Part) => new File([part.read() as BlobPart], part.name, { type: "application/octet-stream" });

function lookOf(part: Part) {
  if (isMessagePart(part)) return { icon: MailIcon, kind: "Email" };
  if (pictureType(part)) return { icon: FileImage, kind: "Picture" };
  if (isPdf(part)) return { icon: FileText, kind: "PDF" };
  const ending = extensionOf(part.name);
  return { icon: ending === "zip" ? FileArchive : FileIcon, kind: ending ? `${ending.toUpperCase()} file` : "File" };
}

type Props = { parts: Part[]; onOpen: (part: Part) => void };

export function Attachments({ parts, onOpen }: Props) {
  const [looking, setLooking] = useState<number | null>(null);
  const [error, setError] = useState("");
  const BROKEN = "This attachment could not be taken out. The file may be damaged.";

  function save(part: Part) {
    try {
      saveFile(fileOf(part));
    } catch {
      setError(BROKEN);
    }
  }

  async function saveAll() {
    try {
      saveFile(await zipFiles(parts.map(fileOf), "attachments.zip"));
    } catch {
      setError("The zip could not be made. Download the attachments one by one.");
    }
  }

  return (
    <div className="mail-parts">
      <div className="mail-parts-head">
        <h3>{parts.length === 1 ? "1 attachment" : `${parts.length} attachments`}</h3>
        {parts.length > 1 && <button type="button" className="btn" onClick={() => void saveAll()}><Download size={18} aria-hidden="true" />Download all in a zip</button>}
      </div>
      {error && <p role="alert" className="mail-problem">{error}</p>}
      <ul>
        {parts.map((part, i) => {
          const { icon: Icon, kind } = lookOf(part);
          return (
            <li key={i}>
              <span className="icon-tile"><Icon size={22} aria-hidden="true" /></span>
              <p><strong>{part.name}</strong><span>{kind}{part.size === null ? "" : `, ${readableSize(part.size)}`}</span></p>
              <div>
                {isMessagePart(part) && <button type="button" className="btn btn-quiet" onClick={() => onOpen(part)} aria-label={`Open ${part.name}`}><MailOpen size={18} aria-hidden="true" />Open</button>}
                {canPreview(part) && <button type="button" className="btn btn-quiet" aria-expanded={looking === i} onClick={() => setLooking(looking === i ? null : i)} aria-label={`${looking === i ? "Hide" : "View"} ${part.name}`}>{looking === i ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}{looking === i ? "Hide" : "View"}</button>}
                <button type="button" className="btn btn-quiet" onClick={() => save(part)} aria-label={`Download ${part.name}`}><Download size={18} aria-hidden="true" />Download</button>
              </div>
              {looking === i && <div className="mail-look"><Preview part={part} /></div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
