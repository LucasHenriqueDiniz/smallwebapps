/**
 * The look at what comes out of a file. ToolMount and the home page render it at
 * build time, so the browser does not count 5,794 invented videos before the
 * visitor has asked for anything.
 */
import { ArrowRight } from "lucide-react";
import { stampEntries, yearsIn } from "../recap";
import { rewindOf } from "../rewind";
import { SAMPLE_TIME_ZONE, sampleHistory } from "../sample";
import { PicturesContext } from "./art/pictures";
import { sampleArt } from "./art/sample-scenes";
import { number } from "./format";
import { ExampleContext } from "./parts";
import { postersFor } from "./rewind/posters";
import { scopeOf } from "./scope";

const PICTURES = { source: "sample" as const, art: sampleArt, videosOf: () => [] };

/** The example's posters named in `ids`, in that order, for its newest year unless another is asked for. */
export function ExamplePosters({ ids, year }: { ids: string[]; year?: number }) {
  const all = stampEntries(sampleHistory(), SAMPLE_TIME_ZONE);
  const years = yearsIn(all);
  const scope = scopeOf(all, years, year ?? years[0]);
  const rewind = rewindOf(scope.stamped, scopeOf(all, years, null).channels, scope.year, years[years.length - 1]);
  const posters = postersFor(rewind);
  return (
    <ExampleContext.Provider value={true}>
      <PicturesContext.Provider value={PICTURES}>
        {ids.map((id) => {
          const Draw = posters.find((poster) => poster.id === id)?.Draw;
          return Draw && <Draw key={id} rewind={rewind} scope={scope} />;
        })}
      </PicturesContext.Provider>
    </ExampleContext.Provider>
  );
}

export function Peek() {
  const all = sampleHistory();
  const years = yearsIn(stampEntries(all, SAMPLE_TIME_ZONE));
  return (
    <div className="tt-peek">
      <header>
        <h2>What comes out of the file</h2>
        <p><span className="sticker">Example, invented</span> {number(all.length)} videos nobody watched, from {years[years.length - 1]} to {years[0]}. Your file gets nine of these cards for each year, to keep or to send.</p>
      </header>
      <a className="tt-peek-cards" href="#example" aria-label="Open the whole example"><ExamplePosters ids={["year", "channel", "marathon", "hour"]} /></a>
      <p>Below the cards: every day on a calendar, the hours of each weekday, your phases, every channel by name, the marathons, the videos you kept reopening, and any two years side by side.</p>
      <a className="btn" href="#example">Open the whole example <ArrowRight size={19} aria-hidden="true" /></a>
    </div>
  );
}
