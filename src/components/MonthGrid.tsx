"use client";

import { addDays, fromKey, monthCells, todayKey, toKey, weekdayLetters } from "@/lib/dates";
import { settingsOf } from "@/lib/theme";
import { occurrences } from "@/lib/routines";
import type { Data } from "@/lib/types";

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

/** `offset` weeks from this one (owner, Dec 10: swipe back and forward as far as you like). */
export function WeekStrip({ d, selected, onSelect, offset = 0 }: { d: Data; selected?: string | null; onSelect: (key: string) => void; offset?: number }) {
  const today = todayKey();
  const sun = settingsOf(d).weekStart === "sun";
  const days = weekDays(d, offset);
  const { done, coming } = dayStates(d, days[0], days[6]);
  return (
    <div className="stack-sm">
      <div className="weekdays" aria-hidden>
        {weekdayLetters(sun).map((l, i) => <span key={i}>{l}</span>)}
      </div>
      <div className="month" role="grid">
        {days.map((key) => {
          const cls = [
            "day",
            done.has(key) ? "done" : coming.has(key) ? "coming" : key > today ? "future" : "",
            key === today ? "today" : "",
            key === selected ? "selected" : "",
          ].join(" ");
          const state = done.has(key) ? ", done" : coming.has(key) ? ", coming up" : "";
          return (
            <button key={key} className={cls} onClick={() => onSelect(key)} aria-pressed={key === selected} aria-label={`${fromKey(key).toDateString()}${state}`}>
              {fromKey(key).getDate()}
            </button>
          );
        })}
      </div>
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
