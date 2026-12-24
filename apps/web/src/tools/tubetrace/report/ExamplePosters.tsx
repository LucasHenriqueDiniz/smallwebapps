/**
 * Posters of the example, for the home page and the guides. Rendered at build
 * time, and always with the house drawings: those pages ask YouTube for nothing.
 */
import { stampEntries, yearsIn } from "../recap";
import { rewindOf } from "../rewind";
import { SAMPLE_TIME_ZONE, sampleHistory } from "../sample";
import { ExampleContext } from "./parts";
import { postersFor } from "./rewind/posters";
import { scopeOf } from "./scope";

/** The posters named in `ids`, in that order, for the newest year unless another is asked for. */
export function ExamplePosters({ ids, year }: { ids: string[]; year?: number }) {
  const all = stampEntries(sampleHistory(), SAMPLE_TIME_ZONE);
  const years = yearsIn(all);
  const scope = scopeOf(all, years, year ?? years[0]);
  const rewind = rewindOf(scope.stamped, scopeOf(all, years, null).channels, scope.year, years[years.length - 1]);
  const posters = postersFor(rewind);
  return (
    <ExampleContext.Provider value={true}>
      {ids.map((id) => {
        const Draw = posters.find((poster) => poster.id === id)?.Draw;
        return Draw && <Draw key={id} rewind={rewind} scope={scope} />;
      })}
    </ExampleContext.Provider>
  );
}
