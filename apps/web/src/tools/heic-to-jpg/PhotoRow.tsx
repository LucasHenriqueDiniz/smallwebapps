import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { readableSize } from "@/lib/file-kind";
import { saveFile } from "@/lib/save-file";
import type { Photo } from "./convert";
import { fileOf, isConverted, jpgName } from "./output";

/** The small copy made while converting, or a tile with the kind of file. */
function Thumbnail({ blob, label }: { blob: Blob | null; label: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!blob) return;
    const address = URL.createObjectURL(blob);
    setUrl(address);
    return () => URL.revokeObjectURL(address);
  }, [blob]);
  if (!url) return <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-white text-sm font-bold uppercase text-slate-600" aria-hidden="true">{label}</span>;
  return <img src={url} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />;
}

export function PhotoRow({ photo, keepsNotes }: { photo: Photo; keepsNotes: boolean }) {
  const file = isConverted(photo) ? fileOf(photo, keepsNotes) : null;
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl bg-slate-50 p-4">
      <Thumbnail blob={isConverted(photo) ? photo.thumbnail : null} label={isConverted(photo) ? "JPG" : (photo.original.name.match(/\.(\w{1,5})$/)?.[1] ?? "file")} />
      <div className="min-w-0 flex-1 basis-44">
        <p className="m-0 break-words font-semibold">{isConverted(photo) ? jpgName(photo.original.name) : photo.original.name}</p>
        {!isConverted(photo) || !file ? (
          <p className="m-0 mt-1 font-medium text-red-700">{photo.problem}</p>
        ) : (
          <>
            <p className="m-0 mt-1 text-slate-600">
              {readableSize(photo.original.size)} → {readableSize(file.size)}
              {photo.size && `, ${photo.size.width} × ${photo.size.height}`}
            </p>
            {photo.remarks.map((remark) => <p key={remark} className="m-0 mt-1 text-slate-700">{remark}</p>)}
          </>
        )}
      </div>
      {file && (
        <button type="button" className="btn btn-quiet" onClick={() => saveFile(file)} aria-label={`Download ${file.name}`}><Download size={19} aria-hidden="true" />Download</button>
      )}
    </li>
  );
}
