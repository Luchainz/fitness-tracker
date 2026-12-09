"use client";

import type { WorkoutExercise } from "@/lib/types";

export const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 180, 300];
export function restText(s: number) {
  if (!s) return "No rest timer";
  if (s < 60) return `${s} sec`;
  const m = Math.floor(s / 60);
  return s % 60 ? `${m} min ${s % 60}` : `${m} min`;
}

/** Sets / Reps (or Seconds) / Weight, or Rounds / Work / Rest for HIIT (3.9 step 5). */
export function ExerciseControls({
  e, hiit, onChange, noRest,
}: {
  e: WorkoutExercise;
  hiit: boolean;
  noRest?: boolean; // the Builder shows Rest on the row below, next to Superset and Remove
  onChange: (fn: (e: WorkoutExercise) => WorkoutExercise) => void;
}) {
  const n = e.sets.length;
  const first = e.sets[0] ?? { target: 10, weight: "", done: false };
  const setCount = (k: number) =>
    onChange((x) => {
      const count = Math.max(1, Math.min(10, k));
      const done = x.sets.filter((s) => s.done).length;
      const c = Math.max(count, done);
      const tmpl = x.sets[x.sets.length - 1] ?? first;
      return { ...x, sets: c <= x.sets.length ? x.sets.slice(0, c) : [...x.sets, ...Array.from({ length: c - x.sets.length }, () => ({ ...tmpl, done: false }))] };
    });
  const setAll = (patch: { target?: number; weight?: string }) => onChange((x) => ({ ...x, sets: x.sets.map((s) => (s.done ? s : { ...s, ...patch })) }));
  const num = (v: string) => Math.max(0, Math.min(999, Number(v.replace(/\D/g, "")) || 0));
  const weightHint = e.equipment === "Bands" ? "band" : "body";

  return (
    <div className="row wrap" style={{ gap: 8 }}>
      <label className="stack-sm" style={{ gap: 3 }}>
        <span className="label">{hiit ? "Rounds" : "Sets"}</span>
        <span className="stepper">
          <button aria-label="Fewer" onClick={() => setCount(n - 1)}>−</button>
          <span>{n}</span>
          <button aria-label="More" onClick={() => setCount(n + 1)}>+</button>
        </span>
      </label>
      <label className="stack-sm" style={{ gap: 3, width: 70 }}>
        <span className="label">{hiit ? "Work (s)" : e.kind === "timed" ? "Seconds" : "Reps"}</span>
        <input className="input sm" inputMode="numeric" value={first.target || ""} onChange={(ev) => setAll({ target: num(ev.target.value) })} />
      </label>
      {hiit ? (
        <label className="stack-sm" style={{ gap: 3, width: 70 }}>
          <span className="label">Rest (s)</span>
          <input className="input sm" inputMode="numeric" value={e.rest || ""} onChange={(ev) => onChange((x) => ({ ...x, rest: num(ev.target.value) }))} />
        </label>
      ) : (
        <>
          <label className="stack-sm" style={{ gap: 3, width: 86 }}>
            <span className="label">Weight (lb)</span>
            <input className="input sm" placeholder={weightHint} value={first.weight} onChange={(ev) => setAll({ weight: ev.target.value.slice(0, 20) })} />
          </label>
          {!noRest && <label className="stack-sm" style={{ gap: 3 }}>
            <span className="label">Rest</span>
            <select className="select" style={{ height: 38, width: 118 }} value={e.rest} onChange={(ev) => onChange((x) => ({ ...x, rest: Number(ev.target.value) }))}>
              {REST_OPTIONS.map((r) => <option key={r} value={r}>{restText(r)}</option>)}
            </select>
          </label>}
        </>
      )}
    </div>
  );
}
