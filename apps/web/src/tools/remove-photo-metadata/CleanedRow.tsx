import { useEffect, useState } from "react";
import { Camera, CalendarDays, Download, MapPin, UserRound } from "lucide-react";
import { readableSize } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import type { CleanedPhoto } from "./clean-file";

/** The photo itself, small, or the name of a format this browser cannot draw. */
function Thumbnail({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const address = URL.createObjectURL(file);
    setUrl(address);
    return () => URL.revokeObjectURL(address);
  }, [file]);
  const [isBlank, setBlank] = useState(false);
  if (!url || isBlank) return <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-white text-sm font-bold uppercase text-slate-600" aria-hidden="true">{file.name.match(/\.(\w{1,5})$/)?.[1] ?? "file"}</span>;
  return <img src={url} alt="" loading="lazy" decoding="async" onError={() => setBlank(true)} className="h-16 w-16 shrink-0 rounded-xl object-cover" />;
}

function Found({ icon: Icon, children }: { icon: typeof MapPin; children: string }) {
  return <li className="flex items-start gap-2 break-words"><Icon size={18} className="mt-1 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{children}</span></li>;
}

const LEFTOVER_BYTES = 64;

/** What to say of a file with nothing the reader knows by name. */
const nothingToName = (changed: number) =>
  changed > LEFTOVER_BYTES ? `${readableSize(changed)} of other data, taken out` : "It carried no notes.";

export function CleanedRow({ photo: { original, notes, cleaned, problem, changed }, canSave }: { photo: CleanedPhoto; canSave: boolean }) {
  const { place, camera, taken, others, count } = notes;
  return (
    <li className="flex flex-wrap items-start gap-4 rounded-2xl bg-slate-50 p-4">
      <Thumbnail file={original} />
      <div className="min-w-0 flex-1 basis-56">
        <p className="m-0 break-words font-semibold">{original.name}</p>
        {problem ? (
          <p className="m-0 mt-1 font-medium text-red-700">{problem}</p>
        ) : (
          <>
            <ul className="m-0 mt-1 grid list-none gap-1 p-0 text-slate-700">
              {place && <Found icon={MapPin}>{place}</Found>}
              {camera && <Found icon={Camera}>{camera}</Found>}
              {taken && <Found icon={CalendarDays}>{taken}</Found>}
              {others.length > 0 && <Found icon={UserRound}>{others.join(", ")}</Found>}
            </ul>
            <p className="m-0 mt-1 text-slate-600">{count > 0 ? `${count} ${count === 1 ? "field" : "fields"} taken out` : nothingToName(changed)}</p>
          </>
        )}
      </div>
      {cleaned && canSave && (
        <button type="button" className="btn btn-quiet" onClick={() => saveFile(cleaned)} aria-label={`Download ${cleaned.name}`}><Download size={19} aria-hidden="true" />Download</button>
      )}
    </li>
  );
}
