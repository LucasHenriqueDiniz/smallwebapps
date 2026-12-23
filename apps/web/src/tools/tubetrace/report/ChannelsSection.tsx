/** The channels: the ranking, any one of them up close, and the ones that left or came back. */
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { comebacks, monthIndex, openedOnce, topVideosOf, wentQuiet, type ChannelStats } from "../channels";
import type { StampedEntry } from "../recap";
import { count, day, gap, month, number, percent } from "./format";
import { Face } from "./art/pictures";
import { Section, TipLayer, VideoLine } from "./parts";
import type { Scope } from "./scope";

const FIRST_PAGE = 8;
const NEXT_PAGE = 25;
const SIDE_LIST = 5;

type RankedChannel = { stats: ChannelStats; rank: number };

function Months({ views }: { views: StampedEntry[] }) {
  const first = monthIndex(views[0]);
  const months = new Array<number>(monthIndex(views[views.length - 1]) - first + 1).fill(0);
  for (const view of views) months[monthIndex(view) - first] += 1;
  const max = Math.max(...months);
  return (
    <TipLayer className="tt-wave tt-wave-tall">
      {months.map((value, i) => (
        <span key={i} data-tip={`${month(first + i)}: ${count(value, "video")}`}>
          <i style={{ height: `${(value / max) * 100}%` }} data-on />
        </span>
      ))}
    </TipLayer>
  );
}

function ChannelCard({ picked: { stats, rank }, total }: { picked: RankedChannel; total: number }) {
  const { channel, views } = stats;
  const [first, last] = [views[0], views[views.length - 1]];
  return (
    <article className="tt-channel" aria-live="polite">
      <header>
        <Face channel={channel} />
        <div>
          <h4>{channel}</h4>
          <p>{count(views.length, "video")}, number {number(rank)} of {number(total)}</p>
        </div>
      </header>
      <Months views={views} />
      <dl>
        <dt>The first one, {day(first.local.day)}</dt>
        <dd><VideoLine entry={first.entry}>{null}</VideoLine></dd>
        <dt>The latest, {day(last.local.day)}</dt>
        <dd><VideoLine entry={last.entry}>{null}</VideoLine></dd>
        <dt>Opened the most</dt>
        {topVideosOf(stats, 3).map(({ url, label, count: times }) => (
          <dd key={url}><VideoLine entry={{ title: label, url, channel }}>{count(times, "time")}</VideoLine></dd>
        ))}
      </dl>
    </article>
  );
}

function SideList({ title, intro, empty, children }: { title: string; intro: string; empty: string; children: ReactNode[] }) {
  return (
    <div>
      <h4>{title}</h4>
      <p>{intro}</p>
      {children.length > 0 ? <ul>{children}</ul> : <p className="tt-none">{empty}</p>}
    </div>
  );
}

function LeftAndBack({ all, channels }: { all: StampedEntry[]; channels: ChannelStats[] }) {
  const back = useMemo(() => comebacks(channels, SIDE_LIST), [channels]);
  const quiet = useMemo(() => wentQuiet(channels, all[all.length - 1].local.day, SIDE_LIST), [channels, all]);
  const once = useMemo(() => openedOnce(channels), [channels]);
  return (
    <div className="tt-thirds">
      <SideList title="Left and came back" intro="In the whole file: six months or more without one video, then at least five." empty="No channel stopped for six months and returned.">
        {back.map(({ channel, leftOn, backOn, gapDays, after }) => (
          <li key={channel}><Face channel={channel} /><span><strong>{channel}</strong>Stopped {day(leftOn)}, back {day(backOn)}, {gap(gapDays)} later. {count(after, "video")} since.</span></li>
        ))}
      </SideList>
      <SideList title="Gone quiet" intro="In the whole file: twenty videos or more, and none in its last year." empty="Every channel you opened 20 times is still around.">
        {quiet.map(({ channel, views }) => (
          <li key={channel}><Face channel={channel} /><span><strong>{channel}</strong>{count(views.length, "video")}, the last on {day(views[views.length - 1].local.day)}.</span></li>
        ))}
      </SideList>
      <div>
        <h4>Opened once</h4>
        <p className="tt-big">{number(once)}</p>
        <p>{once === 1 ? "channel" : "channels"} you opened one single time, {percent(once, channels.length)} of every channel in the file.</p>
      </div>
    </div>
  );
}

export function ChannelsSection({ scope, whole }: { scope: Scope; whole: Scope }) {
  const { channels, stamped } = scope;
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState<string | null>(null);
  useEffect(() => { setTerm(""); setOpen(false); }, [scope]);

  const ranking = useMemo(() => channels.map((stats, i) => ({ stats, rank: i + 1 })), [channels]);
  const found = ranking.filter(({ stats }) => stats.channel.toLowerCase().includes(term.trim().toLowerCase()));
  const shown = found.slice(0, open || term ? NEXT_PAGE : FIRST_PAGE);
  const picked = ranking.find(({ stats }) => stats.channel === name) ?? shown[0] ?? ranking[0];
  const unnamed = stamped.length - channels.reduce((sum, { views }) => sum + views.length, 0);
  if (!picked) return null;

  return (
    <Section id="channels" title={scope.year === null ? "Your channels" : `Your channels in ${scope.year}`} intro={`${count(channels.length, "channel")}. Pick one to see the first video you ever opened from it${scope.year === null ? "" : ` in ${scope.year}`}, or look one up by name.`}>
      <div className="tt-split tt-split-even">
        <div>
          <input type="search" className="tt-search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Find a channel" aria-label="Find a channel" />
          <ol className="tt-ranking">
            {shown.map(({ stats: { channel, views }, rank }) => (
              <li key={channel}>
                <button type="button" aria-pressed={channel === picked.stats.channel} onClick={() => setName(channel)}>
                  <span className="tt-rank">{rank}</span>
                  <Face channel={channel} />
                  <span className="tt-ranking-name">{channel}</span>
                  <span className="tt-count">{number(views.length)}</span>
                  <i style={{ "--share": views.length / channels[0].views.length } as CSSProperties} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
          {shown.length === 0 && <p className="tt-none">No channel in {scope.year ?? "the file"} has “{term}” in its name.</p>}
          {!open && !term && ranking.length > FIRST_PAGE && <button type="button" className="tt-more" onClick={() => setOpen(true)}>Show {Math.min(NEXT_PAGE, ranking.length)}</button>}
          {unnamed > 0 && <p className="tt-small">{count(unnamed, "view has", "views have")} no channel in the file. They count in the totals and stay out of this list.</p>}
        </div>
        <ChannelCard picked={picked} total={channels.length} />
      </div>
      <LeftAndBack all={whole.stamped} channels={whole.channels} />
    </Section>
  );
}
