"use client";

import { useState } from "react";
import type { WorkoutExercise, SetEntry } from "@/lib/types";

export const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 180, 300];
export function restText(s: number) {
  if (!s) return "No rest timer";
  if (s < 60) return `${s} sec`;
  const m = Math.floor(s / 60);
  return s % 60 ? `${m} min ${s % 60}` : `${m} min`;
}

const isNum = (w: string) => /^\d+(\.\d+)?$/.test(w.trim());
/** "125 lb", "125–175 lb", "body" — the weight across every set, for one-line summaries. */
export function weightRange(sets: SetEntry[], equipment?: string): string {
  const ws = sets.map((s) => s.weight.trim());
  const nums = ws.filter(isNum).map(Number);
  if (!nums.length) return ws.find(Boolean) || (equipment === "Bands" ? "band" : "body");
  const lo = Math.min(...nums), hi = Math.max(...nums);
  return lo === hi ? `${lo} lb` : `${lo}–${hi} lb`;
}

/**
 * Sets with their own reps and weight (owner, Dec 10): set 1 can be 125, set 2 150, set 3 175. Every number is a
 * − / + button (weight in 5 lb steps; tap it to type). Quick buttons: same weight on every set, or go up 5 / 10 lb a
 * set from set 1. Sets already checked off stay as they are. HIIT gets rounds, work and rest instead.
 */
export function ExerciseControls({ e, hiit, onChange }: {
  e: WorkoutExercise;
  hiit: boolean;
  onChange: (fn: (e: WorkoutExercise) => WorkoutExercise) => void;
}) {
  const n = e.sets.length;
  const timed = hiit || e.kind === "timed";
  const step = timed ? 5 : 1;
  const first = e.sets[0] ?? { target: 10, weight: "", done: false };
  const setCount = (k: number) =>
    onChange((x) => {
      const done = x.sets.filter((s) => s.done).length;
      const c = Math.max(1, done, Math.min(10, k));
      const tmpl = x.sets[x.sets.length - 1] ?? first;
      return { ...x, sets: c <= x.sets.length ? x.sets.slice(0, c) : [...x.sets, ...Array.from({ length: c - x.sets.length }, () => ({ ...tmpl, done: false }))] };
    });
  // × on a set (owner, Dec 10): take that one set out (not a finished one, and never the last), with Undo.
  const [removed, setRemoved] = useState<{ i: number; s: SetEntry } | null>(null);
  const removeSet = (i: number) => {
    const s = e.sets[i];
    onChange((x) => ({ ...x, sets: x.sets.filter((_, j) => j !== i) }));
    setRemoved({ i, s });
  };
  const setOne = (i: number, patch: Partial<SetEntry>) => onChange((x) => ({ ...x, sets: x.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const setAll = (patch: Partial<SetEntry>) => onChange((x) => ({ ...x, sets: x.sets.map((s) => (s.done ? s : { ...s, ...patch })) }));
  const ramp = (by: number) => onChange((x) => {
    const base = Number(x.sets[0]?.weight) || 0;
    return { ...x, sets: x.sets.map((s, i) => (s.done ? s : { ...s, weight: String(base + by * i).replace(/^0$/, "") })) };
  });

  if (hiit) {
    return (
      <div className="steppers">
        <Step label="Rounds" value={String(n)} onMinus={() => setCount(n - 1)} onPlus={() => setCount(n + 1)} />
        <Step label="Work" value={`${first.target}s`} onMinus={() => setAll({ target: Math.max(5, first.target - 5) })} onPlus={() => setAll({ target: Math.min(600, first.target + 5) })} />
        <Step label="Rest" value={`${e.rest}s`} onMinus={() => onChange((x) => ({ ...x, rest: Math.max(0, x.rest - 5) }))} onPlus={() => onChange((x) => ({ ...x, rest: Math.min(300, x.rest + 5) }))} />
      </div>
    );
  }

  const weights = e.sets.map((s) => s.weight.trim());
  const allSame = weights.every((w) => w === weights[0]);
  const hasWeight = isNum(first.weight) && n > 1;

  return (
    <div className="stack-sm" style={{ gap: 8 }}>
      {/* One clean table (owner, Dec 10): a row per set, + Add set at the bottom, × on each row. */}
      <div className="sets-top">
        <b className="num">{n} set{n === 1 ? "" : "s"}</b>
        {hasWeight && (
          <span className="sets-quick">
            {!allSame && <button className="mini-chip" onClick={() => setAll({ weight: first.weight })}>Same {first.weight} lb</button>}
            <button className="mini-chip" onClick={() => ramp(5)} aria-label="Go up 5 lb a set">+5 lb/set</button>
            <button className="mini-chip" onClick={() => ramp(10)} aria-label="Go up 10 lb a set">+10 lb/set</button>
          </span>
        )}
      </div>
      <div className="set-table" role="group" aria-label="Each set">
        <div className="set-head" aria-hidden><span>Set</span><span>{timed ? "Seconds" : "Reps"}</span><span>Weight · lb</span><span /></div>
        {e.sets.map((s, i) => (
          <div key={i} className={`set-row2 ${s.done ? "done" : ""}`}>
            <span className="set-num" aria-label={`Set ${i + 1}${s.done ? ", done" : ""}`}>{s.done ? "✓" : i + 1}</span>
            <SetLine bare i={i} s={s} timed={timed} step={step} equipment={e.equipment} onChange={(p) => setOne(i, p)} />
            <button className="set-x" aria-label={`Remove set ${i + 1}`} disabled={s.done || n === 1} onClick={() => removeSet(i)}>×</button>
          </div>
        ))}
        <button className="set-add" onClick={() => setCount(n + 1)} disabled={n >= 10}>+ Add set</button>
      </div>
      {removed && (
        <div className="row small" role="status">
          <span className="grow muted">Set removed</span>
          <button className="link" onClick={() => { const r = removed; onChange((x) => ({ ...x, sets: [...x.sets.slice(0, r.i), r.s, ...x.sets.slice(r.i)] })); setRemoved(null); }}>Undo</button>
        </div>
      )}
    </div>
  );
}

/** One set: reps (or seconds) and weight, each with − / +. Used in the Edit panel and when you tap a set row. */
export function SetLine({ i, s, timed, step = timed ? 5 : 1, equipment, onChange, bare }: {
  bare?: boolean; // no "Set n" label (the set row above already says it)
  i: number; s: SetEntry; timed: boolean; step?: number; equipment: string; onChange: (p: Partial<SetEntry>) => void;
}) {
  const [typing, setTyping] = useState(false);
  const w = s.weight.trim();
  const num = isNum(w) ? Number(w) : w ? null : 0;
  const bump = (dir: 1 | -1) => onChange({ weight: String(Math.max(0, (num ?? 0) + dir * 5)).replace(/^0$/, "") });
  const shown = num === 0 ? (equipment === "Bands" ? "Band" : "Body") : num === null ? w : String(num);
  return (
    <>
      {!bare && <span className={`small ${s.done ? "faint" : "muted"}`}>Set {i + 1}{s.done ? " ✓" : ""}</span>}
      <StepRow label={`set ${i + 1} ${timed ? "seconds" : "reps"}`} value={timed ? `${s.target}s` : String(s.target)} disabled={s.done}
        onMinus={() => onChange({ target: Math.max(step, s.target - step) })} onPlus={() => onChange({ target: Math.min(999, s.target + step) })} />
      {typing ? (
        <input className="input sm" autoFocus inputMode="decimal" placeholder="lb" defaultValue={w} style={{ height: 44 }} aria-label={`Set ${i + 1} weight in pounds`}
          onKeyDown={(ev) => { if (ev.key === "Enter") (ev.target as HTMLInputElement).blur(); }}
          onBlur={(ev) => { onChange({ weight: ev.target.value.trim().slice(0, 20) }); setTyping(false); }} />
      ) : (
        <StepRow label={`set ${i + 1} weight`} value={shown} disabled={s.done} onMinus={() => bump(-1)} onPlus={() => bump(1)} onTap={() => setTyping(true)} />
      )}
    </>
  );
}

export function Step({ label, value, onMinus, onPlus, onTap }: { label: string; value: string; onMinus: () => void; onPlus: () => void; onTap?: () => void }) {
  return (
    <div className="step">
      <span className="label">{label}</span>
      <StepRow label={label.toLowerCase()} value={value} onMinus={onMinus} onPlus={onPlus} onTap={onTap} />
    </div>
  );
}

function StepRow({ label, value, onMinus, onPlus, onTap, disabled }: { label: string; value: string; onMinus: () => void; onPlus: () => void; onTap?: () => void; disabled?: boolean }) {
  return (
    <div className="step-row" style={disabled ? { opacity: .5 } : undefined}>
      <button aria-label={`Less ${label}`} onClick={onMinus} disabled={disabled}>−</button>
      {onTap && !disabled ? <button className="step-val" onClick={onTap} aria-label={`Type ${label}`}>{value}</button> : <span className="step-val">{value}</span>}
      <button aria-label={`More ${label}`} onClick={onPlus} disabled={disabled}>+</button>
    </div>
  );
}
