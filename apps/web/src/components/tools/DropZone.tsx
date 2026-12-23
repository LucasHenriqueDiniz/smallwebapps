import { useState, type DragEvent, type ReactNode } from "react";
import { Upload } from "lucide-react";
import { FileObject, type FileObjectKind } from "@/components/site/FileObject";
import "./drop-zone.css";

type Props = {
  kind: FileObjectKind;
  title: string;
  hint: string;
  accept: string;
  onFile: (file: File) => void;
  /** What is being read right now; the file on the panel moves while it is set. */
  busy?: string | null;
  /** Further controls beside "Choose a file". */
  children?: ReactNode;
};

/** A button that opens the file picker. Choosing the same file twice counts twice. */
export function FilePicker({ accept, onFile, children }: Pick<Props, "accept" | "onFile" | "children">) {
  return (
    <label className="btn file-picker">
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
      {children}
    </label>
  );
}

/** The panel every file tool opens with: the kind of file it takes, drawn, and a place to let one go. */
export function DropZone({ kind, title, hint, accept, onFile, busy = null, children }: Props) {
  const [over, setOver] = useState(false);
  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    const file = event.dataTransfer.files[0];
    if (file && !busy) onFile(file);
  }
  return (
    <section
      className="drop-zone"
      data-over={over || undefined}
      data-busy={busy ? "" : undefined}
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      <div className={`drop-zone-file is-${kind}`}><FileObject kind={kind} /></div>
      <div className="drop-zone-text" aria-live="polite">
        <h2>{busy ? "Reading your file" : over ? "Let go to open it" : title}</h2>
        <p>{busy ?? hint}</p>
      </div>
      {!busy && (
        <div className="drop-zone-actions">
          <FilePicker accept={accept} onFile={onFile}><Upload size={20} aria-hidden="true" />Choose a file</FilePicker>
          {children}
        </div>
      )}
    </section>
  );
}
