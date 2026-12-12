"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { materialize, occurrences } from "@/lib/routines";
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
export function DayList({ d, date, onAdd }: { d: Data; date: string; onAdd?: (date: string) => void }) {
  const router = useRouter();
  const list = workoutsOn(d, date);
  const routineDays = occurrences(d, date, date);
  const isToday = date === todayKey();
  const total = list.length + routineDays.length;
  return (
    <div className="stack-sm" aria-live="polite">
      <div className="small muted">
        <b style={{ color: "var(--text)" }}>{shortDate(date)}</b>
        {isToday ? " · Today" : ""} · {total === 1 ? "1 workout" : `${total} workouts`}
      </div>
      {total === 0 && (
        <div className="small muted">
          Nothing on this day.{" "}
          {date >= todayKey() && !onAdd && <Link className="link" href={`/train?ask=${encodeURIComponent(`Build me a workout for ${date}: `)}`}>Build a workout for this day ›</Link>}
        </div>
      )}
      {routineDays.map((o) => (
        <div key={o.schedule.id} className="list-row">
          <div className="grow stack-sm" style={{ gap: 4 }}>
            <span style={{ fontWeight: 600 }}>{o.routine.name}</span>
            <span className="row wrap" style={{ gap: 6 }}>
              <span className="tag green">My routine</span>
              {o.routine.kind && <span className="tag">{o.routine.kind}</span>}
              <span className="small muted">Coming up{o.schedule.repeat === "weekly" ? " · every week" : ""}</span>
            </span>
          </div>
          <button className="btn tiny" onClick={() => router.push(`/workout/${materialize(o)}`)}>Open</button>
        </div>
      ))}
      {list.map((w) => {
        const a = action(w);
        return (
          <div key={w.id} className="list-row">
            <div className="grow stack-sm" style={{ gap: 4 }}>
              <span style={{ fontWeight: 600 }}>{w.name || "Workout"}</span>
              <span className="row wrap" style={{ gap: 6 }}>
                {w.sent ? <span className="tag blue">From {w.sent.from}</span> : w.together ? <span className="tag blue">With {w.together.from}</span> : <span className="tag green">You made it</span>}{!w.together && w.blocks.some((b) => b.partner) && <span className="tag blue">With {w.blocks.find((b) => b.partner)!.partner!.name}</span>}
                {w.kind && <span className="tag">{w.kind}</span>}
                <span className="small muted">{STATUS_TEXT[w.status]} · {countExercises(w)} ex</span>
              </span>
            </div>
            <Link className="btn tiny" href={a.href}>{a.text}</Link>
          </div>
        );
      })}
      {onAdd && date >= todayKey() && <button className="btn small" style={{ alignSelf: "flex-start" }} onClick={() => onAdd(date)}>+ Add a workout on {isToday ? "today" : shortDate(date)}</button>}
    </div>
  );
}
