"use client";

// Your plan (Programs 3.19, Dec 9): the program week by week as day tiles (number, day, minutes, ✓ when done),
// and the "Your plan" card on the Workouts tab with today's day and Start.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { shortDate, todayKey } from "@/lib/dates";
import { update } from "@/lib/store";
import type { Data, ProgramRun, Workout } from "@/lib/types";
import { estimateSeconds } from "@/lib/workouts";

const weekOf = (run: ProgramRun, date: string) => Math.floor((Date.parse(date) - Date.parse(run.startDate!)) / (7 * 864e5));
const dayName = (w: Workout) => w.kind || w.name.split("·").pop()!.trim();

export function planState(d: Data) {
  const run = d.programs.find((p) => p.status === "active" && p.startDate);
  if (!run) return null;
  const days = Object.values(d.workouts).filter((w) => w.programId === run.id).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt));
  if (!days.length) return null;
  const today = todayKey();
  const next = days.find((w) => w.status !== "completed" && w.date >= today) ?? days.find((w) => w.status !== "completed");
  const current = Math.max(0, Math.min(run.weeks - 1, weekOf(run, next?.date ?? today)));
  const weeks = Array.from({ length: run.weeks }, (_, k) => days.filter((w) => weekOf(run, w.date) === k));
  return { run, days, next, current, weeks, done: days.filter((w) => w.status === "completed").length };
}

export function WeekTiles({ d, days, next, first }: { d: Data; days: Workout[]; next?: Workout; first: number }) {
  return (
    <div className="hscroll day-tiles">
      {days.map((w, k) => {
        const done = w.status === "completed";
        return (
          <Link key={w.id} href={done ? `/day/${w.id}` : `/workout/${w.id}`} className={`day-tile ${done ? "done" : ""} ${next?.id === w.id ? "next" : ""}`}>
            <b className="n">{first + k + 1}</b>
            <span className="nm">{dayName(w)}</span>
            {done ? <span className="ck" aria-label="done">✓</span> : <span className="mins">{Math.round(estimateSeconds(w.blocks, w.extras) / 60)} min</span>}
          </Link>
        );
      })}
    </div>
  );
}

/** The program in full, week by week (Programs page). */
export function PlanWeeks({ d }: { d: Data }) {
  const s = planState(d);
  if (!s) return null;
  let first = 0;
  return (
    <div className="stack">
      {s.weeks.map((days, k) => {
        const start = first;
        first += days.length;
        const done = days.filter((w) => w.status === "completed").length;
        return (
          <section key={k} className="stack-sm">
            <div className="between">
              <h3 className="title" style={{ fontSize: 20, margin: 0 }}>Week {k + 1}</h3>
              <span className="small muted">{done} of {days.length} done{k === s.current ? " · this week" : ""}</span>
            </div>
            <WeekTiles d={d} days={days} next={s.next} first={start} />
          </section>
        );
      })}
    </div>
  );
}

/** "Your plan" on the Workouts tab: replaces Today's pick while a program runs. */
export function YourPlanCard({ d }: { d: Data }) {
  const router = useRouter();
  const s = planState(d);
  if (!s) return null;
  const { run, next, current, weeks } = s;
  const first = weeks.slice(0, current).reduce((t, w) => t + w.length, 0);
  const today = todayKey();
  const start = () => {
    if (!next) return;
    if (next.date === today && next.status === "planned") {
      update((dd) => { const x = dd.workouts[next.id]; if (x) { x.status = "in_progress"; x.startedAt = Date.now(); x.runningSince = Date.now(); } });
    }
    router.push(`/workout/${next.id}`);
  };
  return (
    <section className="card featured" style={{ gap: 12 }}>
      <div className="between">
        <span className="label accent">Your plan · week {current + 1} of {run.weeks}</span>
        <Link className="link" href="/programs">All weeks ›</Link>
      </div>
      <b style={{ fontSize: 18 }}>{run.name}</b>
      <WeekTiles d={d} days={weeks[current]} next={next} first={first} />
      {next ? (
        <button className="btn primary" onClick={start}>
          {next.date === today ? (next.status === "planned" ? "Start" : "Continue") : "Open"} · Day {s.days.indexOf(next) + 1}: {dayName(next)}{next.date !== today ? ` (${shortDate(next.date)})` : ""}
        </button>
      ) : (
        <span className="accent" style={{ fontWeight: 700 }}>Every day done. Pick your next program in Programs.</span>
      )}
    </section>
  );
}
