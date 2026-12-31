import { useLayoutEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from "react";
import { Upload } from "lucide-react";
import { Ant } from "@/components/site/Ant";
import { FileObject, type FileObjectKind } from "@/components/site/FileObject";
import { TripScene } from "./trip/TripScene";
import { useSamePlace } from "./trip/use-same-place";
import type { Trip } from "./trip/use-trip";
import "./drop-zone.css";

const LOADS = { takeout: "tube", photo: "image", sign: "image", portrait: "image", scan: "pdf", redacted: "pdf", pages: "pdf", locked: "pdf", contract: "pdf", people: "chat", chat: "chat", clip: "video", tape: "audio", card: "sheet", envelope: "mail", record: "audio" } as const;

type Props = {
  kind: FileObjectKind;
  title: string;
  hint: string;
  accept: string;
  /** The first file, and every file that came with it when `multiple` is on. */
  onFile: (file: File, all: File[]) => void;
  multiple?: boolean;
  /** Where the file being read has got to. */
  trip: Trip;
  /** The file already read. The panel folds to one line, so the result is what shows. */
  file?: string | null;
  /** Further controls beside "Choose a file". */
  children?: ReactNode;
};

/** A button that opens the file picker. Choosing the same file twice counts twice. */
export function FilePicker({ accept, onFile, multiple = false, children }: Pick<Props, "accept" | "onFile" | "multiple" | "children">) {
  return (
    <label className="btn file-picker">
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          if (files.length > 0) onFile(files[0], files);
          event.target.value = "";
        }}
      />
      {children}
    </label>
  );
}

/** The panel every file tool opens with: the kind of file it takes, drawn, and a place to let one go. */
export function DropZone({ kind, title, hint, accept, onFile, multiple = false, trip, file: held = null, children }: Props) {
  const [over, setOver] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const isBusy = trip.phase !== "rest";
  const isPartWay = trip.share > 0 && trip.share < 1 && !trip.isTurnedDown;
  const isFolded = held !== null && !isBusy;
  const isShown = isBusy && !trip.isPlain;
  /** What the panel measured before the trip, so nothing under it moves. */
  const height = useRef(0);
  useSamePlace(panel, isShown ? trip.phase : "rest");

  // Asked for from further down the page, the trip would start out of sight.
  useLayoutEffect(() => {
    if (isShown) panel.current?.scrollIntoView({ block: "nearest" });
  }, [isShown]);

  useLayoutEffect(() => {
    if (!isBusy && !isFolded) height.current = panel.current?.offsetHeight ?? 0;
  });

  function drop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    const files = [...event.dataTransfer.files];
    if (files.length > 0 && !isBusy) onFile(files[0], multiple ? files : files.slice(0, 1));
  }
  return (
    <section
      ref={panel}
      className="drop-zone"
      style={isBusy ? { "--was": `${height.current}px` } as CSSProperties : undefined}
      data-over={over || undefined}
      data-trip={isBusy ? "" : undefined}
      data-folded={isFolded ? "" : undefined}
      onDragOver={(event) => { event.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
    >
      {isShown && <TripScene kind={kind} trip={trip} />}
      {isFolded && <div className="drop-zone-done" data-ant={trip.isTurnedDown ? "no" : "cheer"}><Ant size={64} load={LOADS[kind]} /></div>}
      {!isBusy && !isFolded && (
        <div className={`drop-zone-file is-${kind}`} data-ant={over ? "cheer" : trip.isTurnedDown ? "no" : "wait"}>
          <div data-actor><FileObject kind={kind} /></div>
          <div className="drop-zone-ant" data-actor><Ant size={64} load={null} /></div>
        </div>
      )}
      <div className="drop-zone-text" aria-live="polite">
        <h2>{isBusy ? trip.label : over ? "Let go to open it" : (held ?? title)}</h2>
        {isBusy
          ? <p className="drop-zone-name"><span>{trip.name}</span>{isPartWay && <span aria-hidden="true">{Math.round(trip.share * 100)}%</span>}</p>
          : <p>{held ? "Read in this tab. Drop another one here any time." : hint}</p>}
      </div>
      {isBusy && <progress className="drop-zone-progress" value={trip.share} aria-label={`Reading ${trip.name}`} />}
      {isShown && <button type="button" className="drop-zone-skip" onClick={trip.skip}>Skip</button>}
      {!isBusy && (
        <div className="drop-zone-actions">
          <FilePicker accept={accept} onFile={onFile} multiple={multiple}><Upload size={20} aria-hidden="true" />{held ? "Choose another" : multiple ? "Choose files" : "Choose a file"}</FilePicker>
          {children}
        </div>
      )}
    </section>
  );
}
