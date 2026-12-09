"use client";

import Link from "next/link";
import { shortDate, todayKey } from "@/lib/dates";
import { STATUS_TEXT, countExercises, workoutsOn } from "@/lib/workouts";
import type { Data, Workout } from "@/lib/types";

function action(w: Workout): { text: string; href: string } {
  switch (w.status) {
    case "completed": return { text: "View", href: `/day/${w.id}` };
    case "in_progress":
    case "paused": return { text: "Continue", href: `/workout/${w.id}` };
    case "incomplete": return { text: "Review", href: `/workout/${w.id}` };
    default: return { text: "Open", href: `/workout/${w.id}` };
  }
}

/** The workouts on one day, under a month grid (Home 3.1, Calendar 3.5). */
export function DayList({ d, date }: { d: Data; date: string }) {
  const list = workoutsOn(d, date);
  const isToday = date === todayKey();
  return (
    <div className="stack-sm" aria-live="polite">
      <div className="small muted">
        <b style={{ color: "var(--text)" }}>{shortDate(date)}</b>
        {isToday ? " · Today" : ""} · {list.length === 1 ? "1 workout" : `${list.length} workouts`}
      </div>
      {list.length === 0 && (
        <div className="small muted">
          Nothing on this day.{" "}
          <Link className="link" href={`/workout/new?date=${date}`}>Plan a workout ›</Link>
        </div>
      )}
      {list.map((w) => {
        const a = action(w);
        return (
          <div key={w.id} className="list-row">
            <div className="grow stack-sm" style={{ gap: 4 }}>
              <span style={{ fontWeight: 600 }}>{w.name || "Workout"}</span>
              <span className="row wrap" style={{ gap: 6 }}>
                <span className="tag green">You made it</span>
                {w.kind && <span className="tag">{w.kind}</span>}
                <span className="small muted">{STATUS_TEXT[w.status]} · {countExercises(w)} ex</span>
              </span>
            </div>
            <Link className="btn tiny" href={a.href}>{a.text}</Link>
          </div>
        );
      })}
    </div>
  );
}
