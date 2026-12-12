"use client";

import { useEffect, useRef, useState } from "react";
import { DayList } from "@/components/DayList";
import { ChevronLeft, ChevronRight } from "@/components/Icons";
import { MonthGrid } from "@/components/MonthGrid";
import { MONTHS, addDays, fromKey, todayKey, toKey } from "@/lib/dates";
import { trainedDays } from "@/lib/workouts";
import type { Data } from "@/lib/types";

function streaks(days: Set<string>, today: string) {
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const k of sorted) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  // Current streak: counts back from today (or yesterday, if today isn't done yet).
  let now = 0;
  let k = days.has(today) ? today : addDays(today, -1);
  while (days.has(k)) { now++; k = addDays(k, -1); }
  return { best, now };
}

/** Month and Year views of every day (3.5). On Progress since Dec 10 (embedded), and on its own at /calendar. */
export function CalendarView({ d, embedded = false }: { d: Data; embedded?: boolean }) {
  const today = todayKey();
  const [view, setView] = useState<"month" | "year">("month");
  const anchor = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState(() => { const t = new Date(); return { y: t.getFullYear(), m: t.getMonth() }; });
  const [selected, setSelected] = useState(today);
  const trained = trainedDays(d);
  const prefix = `${cursor.y}-${String(cursor.m + 1).padStart(2, "0")}`;
  const monthCount = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date.startsWith(prefix)).length;
  const firstDone = [...trained].sort()[0];
  const canGoBack = firstDone ? `${prefix}-01` > firstDone : false;

  const move = (n: number) => setCursor(({ y, m }) => {
    const t = new Date(y, m + n, 1);
    return { y: t.getFullYear(), m: t.getMonth() };
  });

  const year = cursor.y;
  const yearDays = [...trained].filter((k) => k.startsWith(`${year}-`)).length;
  const { best, now } = streaks(trained, today);
  // Home's calendar button opens Progress at the calendar (/progress#calendar).
  useEffect(() => { if (embedded && window.location.hash === "#calendar") setTimeout(() => anchor.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120); }, [embedded]);

  return (
    <>
      <div className="between" id={embedded ? "calendar" : undefined} ref={anchor} style={{ scrollMarginTop: 12 }}>
        {embedded ? <h2 className="title" style={{ fontSize: 22 }}>Calendar</h2> : <h1 className="title">Calendar</h1>}
        <div className="seg" role="group" aria-label="View">
          <button className={view === "month" ? "on" : ""} aria-pressed={view === "month"} onClick={() => setView("month")}>Month</button>
          <button className={view === "year" ? "on" : ""} aria-pressed={view === "year"} onClick={() => setView("year")}>Year</button>
        </div>
      </div>

      {view === "month" ? (
        <>
          <section className="card">
            <div className="between">
              <button className="icon-btn sm" aria-label="Earlier month" onClick={() => move(-1)} disabled={!canGoBack}><ChevronLeft size={18} /></button>
              <div style={{ textAlign: "center" }}>
                <div className="h2">{MONTHS[cursor.m]} {cursor.y}</div>
                <div className="small accent">{monthCount === 1 ? "1 workout" : `${monthCount} workouts`}</div>
              </div>
              <button className="icon-btn sm" aria-label="Later month" onClick={() => move(1)}><ChevronRight size={18} /></button>
            </div>
            <MonthGrid d={d} year={cursor.y} month={cursor.m} selected={selected} onSelect={setSelected} />
          </section>
          <section className="card featured">
            <DayList d={d} date={selected} />
          </section>
        </>
      ) : (
        <>
          <div className="stats">
            <div className="stat"><span className="label">{year}</span><span className="big-num">{yearDays}</span><span className="small muted">days lifted</span></div>
            <div className="stat"><span className="label">Best run</span><span className="big-num">{best}</span><span className="small muted">days in a row</span></div>
            <div className="stat"><span className="label">Now</span><span className="big-num">{now}</span><span className="small muted">day streak</span></div>
          </div>
          <section className="card" style={{ gap: 8 }}>
            <div className="between">
              <button className="icon-btn sm" aria-label="Earlier year" onClick={() => setCursor({ y: year - 1, m: 0 })}><ChevronLeft size={18} /></button>
              <span className="h2">{year}</span>
              <button className="icon-btn sm" aria-label="Later year" onClick={() => setCursor({ y: year + 1, m: 0 })}><ChevronRight size={18} /></button>
            </div>
            {MONTHS.map((name, m) => {
              const days = new Date(year, m + 1, 0).getDate();
              return (
                <button
                  key={name}
                  className="yearrow"
                  style={{ background: "none", border: 0, padding: 0 }}
                  onClick={() => { setCursor({ y: year, m }); setView("month"); setSelected(toKey(new Date(year, m, 1))); }}
                  aria-label={`Open ${name} ${year}`}
                >
                  <span className="small muted" style={{ textAlign: "left" }}>{name.slice(0, 3)}</span>
                  <span className="sq">
                    {Array.from({ length: days }, (_, i) => {
                      const k = toKey(new Date(year, m, i + 1));
                      return <i key={k} className={trained.has(k) ? "done" : k > today ? "future" : ""} />;
                    })}
                  </span>
                </button>
              );
            })}
            <p className="small muted" style={{ margin: "4px 0 0" }}>Each square is a day. Tap a month to open it.</p>
          </section>
        </>
      )}
      {firstDone && <p className="small faint" style={{ margin: 0 }}>First workout: {fromKey(firstDone).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>}
    </>
  );
}
