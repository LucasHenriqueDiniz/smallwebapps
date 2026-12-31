/** Who and what was heard most, with a search and as many places as asked for. */
import { useDeferredValue, useMemo, useState, type CSSProperties } from "react";
import { Search } from "lucide-react";
import { Choice } from "@/components/tools/Choice";
import { EPISODE, type History } from "./history";
import { found, rankOf, type List, type Measure, type Row } from "./rank";
import { count, length, number } from "./words";

const FIRST = 10;
const MORE = 25;

const LISTS: { value: List; label: string }[] = [
  { value: "artists", label: "Artists" },
  { value: "songs", label: "Songs" },
  { value: "albums", label: "Albums" },
  { value: "shows", label: "Podcasts" },
];
const MEASURES: { value: Measure; label: string }[] = [{ value: "time", label: "Time" }, { value: "plays", label: "Plays" }];

type Props = { history: History; plays: Int32Array; measure: Measure; onMeasure: (measure: Measure) => void };

function Place({ row, place, share, measure }: { row: Row; place: number; share: number; measure: Measure }) {
  const [time, times] = [length(row.ms), count(row.plays, "play")];
  return (
    <li style={{ "--share": share } as CSSProperties}>
      <span className="sh-place">{number(place)}</span>
      <span className="sh-name"><strong>{row.name}</strong>{row.by && <small>{row.by}</small>}</span>
      <span className="sh-value"><strong>{measure === "time" ? time : times}</strong><small>{measure === "time" ? times : time}</small></span>
    </li>
  );
}

export function TopLists({ history, plays, measure, onMeasure }: Props) {
  const [wantedList, setList] = useState<List>("artists");
  const [typed, setTyped] = useState("");
  const [limit, setLimit] = useState(FIRST);
  const lists = useMemo(() => {
    const has = { artists: true, songs: true, albums: plays.some((i) => history.album[i] >= 0), shows: plays.some((i) => history.kind[i] === EPISODE) };
    return LISTS.filter(({ value }) => has[value]);
  }, [history, plays]);
  const list = lists.some(({ value }) => value === wantedList) ? wantedList : "artists";
  const rows = useMemo(() => rankOf(history, plays, list, measure), [history, plays, list, measure]);
  const wanted = useDeferredValue(typed);
  const matches = useMemo(() => found(rows, wanted), [rows, wanted]);
  const value = (row: Row) => (measure === "time" ? row.ms : row.plays);
  const most = rows.length > 0 ? Math.max(1, value(rows[0])) : 1;
  const title = LISTS.find((option) => option.value === list)!.label;

  return (
    <section className="sh-card" data-result aria-labelledby="sh-top">
      <h3 id="sh-top">What you heard most</h3>
      <div className="sh-controls">
        <Choice legend="Show" value={list} options={lists} onChange={(next) => { setList(next); setLimit(FIRST); }} />
        <Choice legend="Order by" value={measure} options={MEASURES} onChange={onMeasure} />
        <label className="sh-search">
          <Search size={19} aria-hidden="true" />
          <input type="search" value={typed} onChange={(event) => { setTyped(event.target.value); setLimit(FIRST); }} placeholder="Search this list" aria-label="Search this list" />
        </label>
      </div>
      <p className="sh-small" aria-live="polite">{wanted.trim() ? `${number(matches.length)} of ${number(rows.length)} match` : `${number(rows.length)} in all`}</p>
      {matches.length === 0 && <p className="sh-nothing">Nothing here by that name.</p>}
      <ol className="sh-top" aria-label={`Top ${title.toLowerCase()}`}>
        {matches.slice(0, limit).map(({ row, place }) => <Place key={row.id} row={row} place={place} share={value(row) / most} measure={measure} />)}
      </ol>
      {matches.length > limit && <button type="button" className="btn btn-quiet sh-more" onClick={() => setLimit(limit + MORE)}>Show more</button>}
    </section>
  );
}
