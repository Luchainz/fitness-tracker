"use client";

// Progress, Master UI (Dec 12): the 12-week program timeline (Month 1 Foundation → Month 2 Overload → Month 3 Peak)
// and one row of unified metrics: weight trend, nutrition adherence and lift progression, all from what's logged.
import Link from "next/link";
import { useState } from "react";
import { XIcon } from "@/components/Icons";
import { STATUS_TEXT } from "@/lib/workouts";
import { addDays, fromKey, shortDate, todayKey } from "@/lib/dates";
import { totals } from "@/lib/food";
import { weighIns } from "@/lib/journal";
import { records } from "@/lib/progress";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

const PHASES = [
  { name: "Foundation", weeks: [1, 4], what: "Learn the exercises, find your weights, 3 days a week.",
    why: "Your muscles, tendons and nerves need a few weeks to learn each exercise. Good form now is what lets you add weight safely later. Leave 2–3 reps in the tank every set.",
    how: ["3 workouts a week, a rest day between", "Pick weights you could lift 2–3 more times", "Write down what you used: next month starts from there"] },
  { name: "Overload", weeks: [5, 8], what: "Add 5 lb or a rep each week. Push the last set.",
    why: "Muscle and strength grow when you ask for a little more than last time. Small, steady jumps (5 lb or one rep) add up without getting hurt.",
    how: ["Same exercises as month 1, so progress is easy to see", "Add 5 lb or 1 rep when every set felt solid", "The last set should be hard, with clean form"] },
  { name: "Peak", weeks: [9, 12], what: "Heavier, fewer reps. Test your best lifts in week 12.",
    why: "Heavier sets with fewer reps teach your body to use the muscle you built. Week 12 shows you how far you came since week 1.",
    how: ["Fewer reps (4–6), heavier weight, longer rests", "Keep 1 rep in the tank until week 12", "Week 12: test your best and compare with week 1"] },
] as const;

const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000);

/** Day 1: the date you set, else your active program's start, else your first workout in the last 12 weeks. */
export function programStart(d: Data): string {
  const today = todayKey();
  if (d.programStart) return d.programStart;
  const run = d.programs.find((p) => p.status === "active" && p.startDate);
  if (run?.startDate) return run.startDate;
  const cutoff = addDays(today, -83);
  const first = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date >= cutoff).map((w) => w.date).sort()[0];
  return first ?? today;
}

export function ProgramTimeline({ d }: { d: Data }) {
  const today = todayKey();
  const start = programStart(d);
  const week = Math.min(12, Math.max(1, Math.floor(daysBetween(start, today) / 7) + 1));
  const over = daysBetween(start, today) >= 84;
  const phase = PHASES.findIndex((p) => week >= p.weeks[0] && week <= p.weeks[1]);
  const done = new Set(Object.values(d.workouts).filter((w) => w.status === "completed").map((w) => w.date));
  const weekDone = (n: number) => { let c = 0; for (let i = 0; i < 7; i++) if (done.has(addDays(start, (n - 1) * 7 + i))) c++; return c; };
  const restart = () => update((x) => { x.programStart = today; });
  // Tap to explore (owner, Dec 12): every week dot and month opens what it is, why, and its workouts.
  const [open, setOpen] = useState<{ week: number } | { phase: number } | null>(null);
  const phaseOf = (n: number) => PHASES.findIndex((p) => n >= p.weeks[0] && n <= p.weeks[1]);
  const weekWorkouts = (n: number) => Object.values(d.workouts).filter((w) => w.date >= addDays(start, (n - 1) * 7) && w.date <= addDays(start, (n - 1) * 7 + 6)).sort((a, b) => (a.date < b.date ? -1 : 1));
  return (
    <section className="card program-card">
      <div className="between">
        <span className="sec-label">12-week program</span>
        <span className="small muted">Started {shortDate(start)}</span>
      </div>
      <b className="program-head">{over ? "12 weeks done 🎉" : <>Week {week} of 12 · <span className="accent">{PHASES[phase].name}</span></>}</b>
      <div className="program-weeks" role="group" aria-label={`Week ${week} of 12. Tap a week to open it`}>
        {Array.from({ length: 12 }, (_, i) => {
          const n = i + 1, c = weekDone(n);
          return <button key={n} className={`pw ${n < week || over ? "past" : n === week ? "now" : ""} ${c >= 3 ? "full" : c > 0 ? "some" : ""}`} aria-label={`Week ${n}: ${c} workouts`} onClick={() => setOpen({ week: n })} />;
        })}
      </div>
      <div className="program-phases">
        {PHASES.map((p, i) => (
          <button key={p.name} className={`pp ${i === phase && !over ? "on" : ""}`} onClick={() => setOpen({ phase: i })}>
            <span className="label">Month {i + 1}</span>
            <b>{p.name}</b>
          </button>
        ))}
      </div>
      <div className="between">
        <span className="small muted">{weekDone(week)} of 3 workouts this week</span>
        <button className="sec-link" style={{ background: "none", border: 0, padding: 0 }} onClick={restart}>{over ? "Start a new 12 weeks" : "Restart at week 1"}</button>
      </div>
      {open && (() => {
        const pi = "phase" in open ? open.phase : phaseOf(open.week);
        const ph = PHASES[pi];
        const weeks = "week" in open ? [open.week] : Array.from({ length: 4 }, (_, k) => ph.weeks[0] + k);
        return (
          <div className="sheet-back" onClick={() => setOpen(null)}>
            <div className="sheet" role="dialog" aria-modal="true" aria-label={"week" in open ? `Week ${open.week}` : ph.name} onClick={(e) => e.stopPropagation()}>
              <div className="between">
                <div className="stack-sm" style={{ gap: 2 }}>
                  <span className="label accent">Month {pi + 1} · {ph.name}</span>
                  <h2 className="h2" style={{ margin: 0 }}>{"week" in open ? `Week ${open.week}${open.week === week && !over ? " · this week" : ""}` : `Weeks ${ph.weeks[0]}–${ph.weeks[1]}`}</h2>
                </div>
                <button className="icon-btn sm" aria-label="Close" onClick={() => setOpen(null)}><XIcon size={18} /></button>
              </div>
              <p style={{ margin: 0, lineHeight: 1.5 }}><b>Why: </b>{ph.why}</p>
              <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>{ph.how.map((h) => <li key={h}>{h}</li>)}</ul>
              {weeks.map((n) => {
                const ws = weekWorkouts(n);
                return (
                  <div key={n} className="stack-sm" style={{ gap: 0 }}>
                    {"phase" in open && <button className="between pt-week" onClick={() => setOpen({ week: n })}><b>Week {n}</b><span className="small muted">{weekDone(n)} of 3 done ›</span></button>}
                    {"week" in open && (ws.length
                      ? ws.map((w) => (
                        <Link key={w.id} href={`/workout/${w.id}`} className="between pt-row" onClick={() => setOpen(null)}>
                          <span className="grow"><b>{w.name}</b><span className="small muted" style={{ display: "block" }}>{shortDate(w.date)} · {STATUS_TEXT[w.status]}</span></span><span className="muted">›</span>
                        </Link>))
                      : <span className="small muted">No workouts {n < week ? "that week" : "planned yet"}. <Link className="link" href="/workout" onClick={() => setOpen(null)}>Pick one ›</Link></span>)}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </section>
  );
}

export function UnifiedMetrics({ d }: { d: Data }) {
  const today = todayKey();
  const start = programStart(d);
  // Weight trend: first weigh-in since day 1 vs the latest.
  const w = weighIns(d).filter((x) => x.date >= start);
  const dw = w.length > 1 ? Math.round((w[w.length - 1].y - w[0].y) * 10) / 10 : null;
  // Nutrition adherence: last 28 days with food logged, share within 10% of the calorie goal (or just logged).
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, -i));
  const logged = days.map((k) => d.journal[k]).filter((e) => e && e.meals.some((m) => m.text.trim()));
  const goal = d.foodGoal?.kcal;
  const hit = goal ? logged.filter((e) => Math.abs(totals(e!.meals).kcal - goal) <= goal * 0.1).length : logged.length;
  const pct = goal ? (logged.length ? Math.round((hit / logged.length) * 100) : null) : Math.round((logged.length / 28) * 100);
  // Lift progression: personal records since day 1.
  const prs = records(d).filter((r) => r.date >= start);
  const last = prs[prs.length - 1];
  return (
    <section className="metrics-row" aria-label="Your 12-week numbers">
      <Link href="/goals" className="card metric">
        <span className="label">Weight</span>
        <b className="num">{dw === null ? "—" : `${dw > 0 ? "+" : ""}${dw} lb`}</b>
        <span className="small muted">{w.length ? `${w[w.length - 1].y} lb now` : "Weigh in on Home"}</span>
      </Link>
      <Link href="/journal" className="card metric">
        <span className="label">Nutrition</span>
        <b className="num">{pct === null ? "—" : `${pct}%`}</b>
        <span className="small muted">{goal ? "days on target in the last 4 weeks" : "days logged in the last 4 weeks"}</span>
      </Link>
      <div className="card metric">
        <span className="label">Lifts</span>
        <b className="num">{prs.length} PR{prs.length === 1 ? "" : "s"}</b>
        <span className="small muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{last ? `${last.name} ${last.text}` : "since week 1"}</span>
      </div>
    </section>
  );
}
