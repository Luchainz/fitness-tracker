"use client";

import { useState } from "react";
import { shortDate, todayKey } from "@/lib/dates";
import { fitnessCheckpoints, goalNow, goalPct, strengthSteps } from "@/lib/goals";
import { update } from "@/lib/store";
import type { Data, Goal } from "@/lib/types";

/** One goal (3.12): type and end date, %, title, progress bar, next step line, and the strength step ladder. */
export function GoalCard({ d, g, compact = false }: { d: Data; g: Goal; compact?: boolean }) {
  const now = goalNow(d, g);
  const pct = goalPct(g, now);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [val, setVal] = useState(String(now));
  const steps = g.type === "strength" ? strengthSteps(g) : [];
  const next = steps.find((s) => (g.goal >= g.start ? s.lb > now : s.lb < now));
  const checkpoints = g.type === "fitness" ? fitnessCheckpoints(g) : [];
  const nextCp = checkpoints.find((c) => (g.goal >= g.start ? c.v > now : c.v < now));
  const title = g.type === "custom" ? g.title : `${g.title}: ${g.start} → ${g.goal} ${g.unit}`;

  return (
    <section className="card">
      <div className="between">
        <span className="label">{g.type} · by {shortDate(g.endDate)}</span>
        <b className={pct >= 100 ? "accent" : ""}>{pct}%</b>
      </div>
      <b>{title}</b>
      <div style={{ height: 8, background: "var(--surface-3)", borderRadius: 4 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: "var(--accent-fill)", borderRadius: 4 }} />
      </div>
      <span className="small muted">
        {g.type === "custom"
          ? g.done ? `Done ${shortDate(g.done)} ✓` : `Check in every week until ${shortDate(g.endDate)}.`
          : pct >= 100 ? `Goal reached: ${now} ${g.unit} ✓`
            : g.type === "strength" ? `Now ${now} lb.${next ? ` Next: ${next.lb} lb, aim for ${shortDate(next.date)}.` : ""}`
              : `Now ${now} ${g.unit}.${nextCp ? ` Next checkpoint: ${nextCp.v} by ${shortDate(nextCp.date)}.` : ""}`}
      </span>
      {g.type === "strength" && !compact && (
        <div className="chips" style={{ gap: 5 }}>
          <span className="tag green">✓ {g.start}</span>
          {steps.map((s) => {
            const done = g.goal >= g.start ? s.lb <= now : s.lb >= now;
            const current = s === next;
            return (
              <span key={s.lb} className={done ? "tag green" : "tag"} style={current ? { background: "var(--accent-fill)", color: "var(--on-accent)" } : undefined}>
                {done ? "✓ " : ""}{s.lb}
              </span>
            );
          })}
        </div>
      )}
      {!compact && (
        <div className="row wrap" style={{ gap: 6 }}>
          {g.type === "custom" ? (
            <button className="btn tiny" onClick={() => update((dd) => { const x = dd.goals.find((y) => y.id === g.id); if (x) x.done = x.done ? undefined : todayKey(); })}>
              {g.done ? "Not done yet" : "Mark done"}
            </button>
          ) : editing ? (
            <>
              <input className="input sm" style={{ width: 90 }} inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} aria-label="Where you are now" />
              <button className="btn tiny primary" onClick={() => { update((dd) => { const x = dd.goals.find((y) => y.id === g.id); if (x) x.now = Number(val) || x.now; }); setEditing(false); }}>Save</button>
            </>
          ) : (
            <button className="btn tiny" onClick={() => { setVal(String(now)); setEditing(true); }}>Update where I am</button>
          )}
          {confirm ? (
            <>
              <span className="small grow">Delete this goal?</span>
              <button className="btn tiny" onClick={() => setConfirm(false)}>Keep it</button>
              <button className="btn tiny danger" onClick={() => update((dd) => { dd.goals = dd.goals.filter((y) => y.id !== g.id); })}>Yes, delete</button>
            </>
          ) : (
            <button className="link" style={{ color: "var(--text-muted)", fontWeight: 500 }} onClick={() => setConfirm(true)}>Delete…</button>
          )}
        </div>
      )}
      {g.type === "strength" && !compact && <span className="small faint">Updates by itself when you log a heavier set of this exercise.</span>}
    </section>
  );
}
