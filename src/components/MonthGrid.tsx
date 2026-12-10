"use client";

import { addDays, fromKey, monthCells, todayKey, toKey, weekdayLetters } from "@/lib/dates";
import { settingsOf } from "@/lib/theme";
import { occurrences } from "@/lib/routines";
import type { Data } from "@/lib/types";
import { dayLooks, inkOn } from "@/lib/weekLook";
import { Gym } from "./GymIcons";

/** Which days between from and to have a finished workout (done) or a planned one (coming up). */
function dayStates(d: Data, from: string, to: string) {
  const done = new Set<string>();
  const coming = new Set<string>();
  for (const w of Object.values(d.workouts)) {
    if (w.status === "completed") done.add(w.date);
    else if (w.status !== "incomplete") coming.add(w.date);
  }
  for (const o of occurrences(d, from, to)) coming.add(o.date);
  return { done, coming };
}

/** The 7 days of this week (Home 3.1): same colours as the month grid. Starts Monday, or Sunday if Profile says so. */
export function weekDays(d: Data, offset = 0): string[] {
  const today = todayKey();
  const sun = settingsOf(d).weekStart === "sun";
  const back = sun ? fromKey(today).getDay() : (fromKey(today).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - back + offset * 7));
}

/** Muscle colour tiles (owner, Dec 10): each day wears the colour of what you trained, with a gym icon. Done = filled,
 * planned = striped with a colour edge, part done = the edge fills around as far as you got, two in a day = split.
 * `offset` weeks from this one (swipe back and forward as far as you like). */
export function WeekStrip({ d, selected, onSelect, offset = 0 }: { d: Data; selected?: string | null; onSelect: (key: string) => void; offset?: number }) {
  const today = todayKey();
  const sun = settingsOf(d).weekStart === "sun";
  const days = weekDays(d, offset);
  const looks = days.map((k) => dayLooks(d, k));
  const seen = new Map<string, string>();
  for (const l of looks.flat()) if (!seen.has(l.label)) seen.set(l.label, l.color);
  return (
    <div className="stack-sm">
      <div className="weekdays" aria-hidden>
        {weekdayLetters(sun).map((l, i) => <span key={i}>{l}</span>)}
      </div>
      <div className="wtiles" role="grid">
        {days.map((key, i) => {
          const ls = looks[i];
          const main = ls[0];
          const two = ls.length > 1 ? ls[1] : null;
          const status = main?.status;
          const style: Record<string, string> = {};
          if (main) { style["--c"] = main.color; style["--ink"] = status === "done" ? inkOn(main.color) : "var(--text)"; style["--pct"] = `${Math.round((main.pct || 0) * 100)}%`; }
          if (two) style["--c2"] = two.color;
          const cls = ["wtile", status ?? (key < today ? "past" : "free"), two ? "two" : "", key === today ? "today" : "", key === selected ? "sel" : ""].join(" ");
          const label = `${fromKey(key).toDateString()}${main ? `, ${ls.map((l) => `${l.label} ${l.status === "done" ? "done" : l.status === "plan" ? "planned" : `${Math.round(l.pct * 100)}% done`}`).join(", ")}` : ""}`;
          return (
            <button key={key} className={cls} style={{ ...style, animationDelay: `${i * 45}ms` } as React.CSSProperties} onClick={() => onSelect(key)} aria-pressed={key === selected} aria-label={label}>
              <b className="num">{fromKey(key).getDate()}</b>
              {main ? <Gym name={main.icon} size={15} /> : <i aria-hidden />}
            </button>
          );
        })}
      </div>
      {seen.size > 0 && (
        <div className="wlegend" aria-hidden>
          {[...seen.entries()].map(([l, c]) => <span key={l}><i style={{ background: c }} />{l}</span>)}
        </div>
      )}
    </div>
  );
}

/** Month grid (Monday-first unless Profile says Sunday). Done = filled green, Coming up = green outline, today = white outline. */
export function MonthGrid({
  d, year, month, selected, onSelect,
}: {
  d: Data;
  year: number;
  month: number;
  selected?: string | null;
  onSelect: (key: string) => void;
}) {
  const today = todayKey();
  const sun = settingsOf(d).weekStart === "sun";
  const { done, coming } = dayStates(d, toKey(new Date(year, month, 1)), toKey(new Date(year, month + 1, 0)));
  return (
    <div className="stack-sm">
      <div className="weekdays" aria-hidden>
        {weekdayLetters(sun).map((l, i) => <span key={i}>{l}</span>)}
      </div>
      <div className="month" role="grid">
        {monthCells(year, month, sun).map((key, i) => {
          if (!key) return <span key={i} />;
          const cls = [
            "day",
            done.has(key) ? "done" : coming.has(key) ? "coming" : key > today ? "future" : "",
            key === today ? "today" : "",
            key === selected ? "selected" : "",
          ].join(" ");
          const state = done.has(key) ? ", done" : coming.has(key) ? ", coming up" : "";
          return (
            <button
              key={key}
              className={cls}
              onClick={() => onSelect(key)}
              aria-pressed={key === selected}
              aria-label={`${fromKey(key).toDateString()}${state}`}
            >
              {fromKey(key).getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
