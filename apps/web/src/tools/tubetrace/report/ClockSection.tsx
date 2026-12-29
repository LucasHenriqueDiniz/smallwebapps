/** The week against the clock, on the dark: which hours of which weekday are lit. */
import { Fragment } from "react";
import { WEEKDAY_NAMES } from "../recap";
import { count, hour, number, percent } from "./format";
import { Fact, Section, TableView, TipLayer } from "./parts";
import type { Scope } from "./scope";

const AXIS_HOURS = [0, 6, 12, 18];
const SHADES = 5;

/** Shades go by the share of the busiest hour, so the glow is read off one scale. */
const glow = (value: number, max: number) => (value === 0 ? 0 : Math.max(1, Math.ceil((value / max) * SHADES)));

export function ClockGrid({ clock }: { clock: Scope["clock"] }) {
  const maxHour = Math.max(...clock.hours);
  const maxDay = Math.max(...clock.weekdays);
  return (
    <TipLayer className="tt-clock">
      <span />
      <div className="tt-clock-hours">
        {clock.hours.map((value, h) => (
          <span key={h} data-tip={`${hour(h)}: ${count(value, "video")}`}>
            <i style={{ height: `${(value / maxHour) * 100}%` }} data-peak={h === clock.peakHour || undefined} />
          </span>
        ))}
      </div>
      <span />
      {clock.grid.map((row, weekday) => (
        <Fragment key={weekday}>
          <span className="tt-clock-day">{WEEKDAY_NAMES[weekday].slice(0, 3)}</span>
          <div className="tt-clock-row">
            {row.map((value, h) => (
              <i key={h} data-glow={glow(value, clock.peakSlot.count)} data-tip={`${WEEKDAY_NAMES[weekday]}, ${hour(h)}: ${count(value, "video")}`} />
            ))}
          </div>
          <span className="tt-clock-total" data-tip={`${WEEKDAY_NAMES[weekday]}: ${count(clock.weekdays[weekday], "video")}`}>
            <i style={{ width: `${(clock.weekdays[weekday] / maxDay) * 100}%` }} data-peak={weekday === clock.peakWeekday || undefined} />
            <b>{number(clock.weekdays[weekday])}</b>
          </span>
        </Fragment>
      ))}
      <span />
      <div className="tt-clock-axis">{AXIS_HOURS.map((h) => <span key={h}>{hour(h)}</span>)}</div>
      <span />
    </TipLayer>
  );
}

export function ClockSection({ scope }: { scope: Scope }) {
  const { clock, stamped } = scope;
  return (
    <Section id="clock" tone="night" title="Your week by the hour" intro="Each square is one hour of one weekday, in this browser's time zone. The brighter it is, the more videos you opened then.">
      <ClockGrid clock={clock} />
      <dl className="tt-facts">
        <Fact value={`${WEEKDAY_NAMES[clock.peakSlot.weekday]}, ${hour(clock.peakSlot.hour)}`}>Your busiest hour of the week, with {count(clock.peakSlot.count, "video")}</Fact>
        <Fact value={percent(clock.night, stamped.length)}>Opened between midnight and 5 am: {count(clock.night, "video")}</Fact>
        <Fact value={percent(clock.weekend, stamped.length)}>On a Saturday or Sunday. A week split evenly would give 29%.</Fact>
      </dl>
      <TableView head={["Hour", ...WEEKDAY_NAMES, "Total"]} rows={clock.hours.map((total, h) => [hour(h), ...clock.grid.map((row) => row[h]), total])} />
    </Section>
  );
}
