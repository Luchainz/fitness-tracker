"use client";

// A goal when the week is empty (owner, Dec 15: "If we have nothing on there … let's get a goal"). One tap sets
// "N workouts this week" (or a month), then it shows how far along you are. Change or clear it with a tap.
import { useState } from "react";
import { update } from "@/lib/store";
import { addDays, todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

const PICKS: { n: number; per: "week" | "month"; label: string }[] = [
  { n: 2, per: "week", label: "2 a week" }, { n: 3, per: "week", label: "3 a week" }, { n: 4, per: "week", label: "4 a week" }, { n: 12, per: "month", label: "12 a month" },
];

export function goalProgress(d: Data, weekStart: string): { done: number; n: number; per: "week" | "month" } | null {
  const g = d.weekGoal;
  if (!g) return null;
  const t = todayKey();
  const inRange = (k: string) => (g.per === "week" ? k >= weekStart && k <= addDays(weekStart, 6) : k.slice(0, 7) === t.slice(0, 7));
  const done = Object.values(d.workouts).filter((w) => w.status === "completed" && inRange(w.date)).length;
  return { done, n: g.n, per: g.per };
}

export function WeekGoal({ d, weekStart, editing = false }: { d: Data; weekStart: string; editing?: boolean }) {
  const [edit, setEdit] = useState(editing);
  const p = goalProgress(d, weekStart);
  if (!p || edit) {
    return (
      <div className="week-goal">
        <b>Set a goal</b>
        <div className="chips">
          {PICKS.map((x) => (
            <button key={x.label} className={`chip ${d.weekGoal?.n === x.n && d.weekGoal?.per === x.per ? "on" : ""}`}
              onClick={() => { update((dd) => { dd.weekGoal = { n: x.n, per: x.per }; }); setEdit(false); }}>{x.label}</button>
          ))}
          {d.weekGoal && <button className="chip" onClick={() => { update((dd) => { delete dd.weekGoal; }); setEdit(false); }}>No goal</button>}
        </div>
      </div>
    );
  }
  const f = Math.min(1, p.done / p.n);
  return (
    <button className="week-goal on" onClick={() => setEdit(true)} aria-label="Change your goal">
      <span className="between" style={{ width: "100%" }}>
        <b>{p.done >= p.n ? "Goal hit 🎉" : `${p.done} of ${p.n} workouts`}</b>
        <span className="small muted">this {p.per}</span>
      </span>
      <span className="lp-bar" style={{ width: "100%" }}><span style={{ width: `${Math.round(f * 100)}%` }} /></span>
    </button>
  );
}
