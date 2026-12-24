/** The year first: nine posters to look at, open large and send to someone. */
import { useContext, useMemo, useRef, useState } from "react";
import { Image as ImageIcon, Play } from "lucide-react";
import { rewindOf } from "../../rewind";
import { Seen } from "../art/pictures";
import { ExampleContext } from "../parts";
import type { Scope } from "../scope";
import { QuickSave } from "./PosterActions";
import { postersFor, type Poster, type PosterProps } from "./posters";
import { Viewer } from "./Viewer";

/** The first poster takes four places, so nine of them fill three rows of four. */
const FULL_WALL = 9;

export type CoverChoice = { shown: boolean; onChange: (shown: boolean) => void };

function Covers({ shown, onChange }: CoverChoice) {
  const isExample = useContext(ExampleContext);
  if (isExample) return <p className="tt-covers">The pictures come straight from YouTube and belong to the channels. With your own file they wait for you to press a button, because asking for them shows YouTube what you watched.</p>;
  const offer = "The covers come from YouTube, which will see which videos they are for. Your file stays here. Until you turn them on, these are our own drawings.";
  const showing = "The covers come from YouTube, one by one, as they come on screen. Your file stays here.";
  return (
    <div className="tt-covers">
      <button type="button" className={shown ? "btn btn-quiet" : "btn"} onClick={() => onChange(!shown)}><ImageIcon size={20} aria-hidden="true" />{shown ? "Hide video covers" : "Show video covers"}</button>
      <p>{shown ? showing : offer}</p>
    </div>
  );
}

function Card({ poster: { name, Draw }, data, file, onOpen }: { poster: Poster; data: PosterProps; file: string; onOpen: () => void }) {
  const box = useRef<HTMLLIElement>(null);
  return (
    <li ref={box}>
      <button type="button" className="tt-wall-open" onClick={onOpen}><Seen><Draw {...data} /></Seen></button>
      <QuickSave box={box} file={file} name={name} />
    </li>
  );
}

export function Rewind({ scope, whole, covers }: { scope: Scope; whole: Scope; covers: CoverChoice }) {
  const { stamped, year, label } = scope;
  const data = useMemo(() => ({ scope, rewind: rewindOf(stamped, whole.channels, year, whole.stamped[0].local.year) }), [scope, stamped, whole, year]);
  const posters = useMemo(() => postersFor(data.rewind), [data]);
  const [open, setOpen] = useState<number | null>(null);
  const fileFor = ({ id }: Poster) => `youtube-${label.replaceAll(" ", "-")}-${id}`;

  return (
    <section id="tt-recap" className="tt-rewind" aria-labelledby="tt-recap-title">
      <header>
        <h3 id="tt-recap-title">{year === null ? "Your YouTube so far" : `Your ${year} on YouTube`}</h3>
        <button type="button" className="btn btn-quiet" onClick={() => setOpen(0)}><Play size={18} aria-hidden="true" />Play it card by card</button>
        <Covers {...covers} />
      </header>
      <ol className="tt-wall" data-full={posters.length === FULL_WALL || undefined}>
        {posters.map((poster, i) => <Card key={poster.id} poster={poster} data={data} file={fileFor(poster)} onOpen={() => setOpen(i)} />)}
      </ol>
      {open !== null && <Viewer posters={posters} at={Math.min(open, posters.length - 1)} data={data} fileFor={fileFor} onMove={setOpen} onClose={() => setOpen(null)} />}
    </section>
  );
}
