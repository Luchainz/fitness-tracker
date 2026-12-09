"use client";

import { fromKey, monthCells, todayKey, toKey } from "@/lib/dates";
import { occurrences } from "@/lib/routines";
import type { Data } from "@/lib/types";

/** Monday-first month grid. Done = filled green, Coming up = green outline, today = white outline. */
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
  const done = new Set<string>();
  const coming = new Set<string>();
  for (const w of Object.values(d.workouts)) {
    if (w.status === "completed") done.add(w.date);
    else if (w.status !== "incomplete") coming.add(w.date);
  }
  const from = toKey(new Date(year, month, 1)), to = toKey(new Date(year, month + 1, 0));
  for (const o of occurrences(d, from, to)) coming.add(o.date);
  return (
    <div className="stack-sm">
      <div className="weekdays" aria-hidden>
        {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => <span key={i}>{l}</span>)}
      </div>
      <div className="month" role="grid">
        {monthCells(year, month).map((key, i) => {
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
