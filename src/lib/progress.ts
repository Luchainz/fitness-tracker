// Progress (3.7) and records: everything is calculated from saved sets, nothing is typed in twice (section 5).
import { addDays } from "./dates";
import type { BodyPart, Data, Workout, WorkoutExercise } from "./types";
import { allExercises, sortedWorkouts } from "./workouts";

/** "50" → 50; "body", "heavy band", "" → null. */
export function lb(weight: string): number | null {
  const w = weight.trim();
  return /^\d+(\.\d+)?$/.test(w) ? Number(w) : null;
}

/** Epley estimated one-rep max (3.7): weight × (1 + reps / 30). */
export const epley = (w: number, reps: number) => w * (1 + reps / 30);

export function finished(d: Data): Workout[] {
  return sortedWorkouts(d).filter((w) => w.status === "completed" || w.status === "incomplete");
}

export type Point = { date: string; workoutId: string; est: number | null; top: number | null; reps: number };

/** One point per finished workout that has this exercise with a set checked off. */
export function exerciseSeries(d: Data, exerciseId: string): Point[] {
  const out: Point[] = [];
  for (const w of finished(d)) {
    let est: number | null = null, top: number | null = null, reps = 0, any = false;
    for (const b of w.blocks) for (const e of b.exercises) {
      if (e.exerciseId !== exerciseId || e.kind !== "reps") continue;
      for (const s of e.sets) {
        if (!s.done) continue;
        any = true;
        reps = Math.max(reps, s.target);
        const n = lb(s.weight);
        if (n !== null) {
          top = Math.max(top ?? 0, n);
          est = Math.max(est ?? 0, epley(n, s.target));
        }
      }
    }
    if (any) out.push({ date: w.date, workoutId: w.id, est, top, reps });
  }
  return out;
}

/** Exercises with at least one finished set, most-logged first. */
export function loggedExercises(d: Data): { id: string; name: string; count: number }[] {
  const m = new Map<string, { id: string; name: string; count: number }>();
  for (const w of finished(d)) for (const b of w.blocks) for (const e of b.exercises) {
    if (e.kind !== "reps" || !e.sets.some((s) => s.done)) continue;
    const x = m.get(e.exerciseId) ?? { id: e.exerciseId, name: e.name, count: 0 };
    x.count += 1;
    m.set(e.exerciseId, x);
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** The body part an exercise counts toward: its library body part, else its block's (HIIT → Full body). */
export function partOf(d: Data, e: WorkoutExercise, blockPart: string): BodyPart {
  const ex = allExercises(d).find((x) => x.id === e.exerciseId);
  if (ex) return ex.body_part;
  return (blockPart === "HIIT" ? "Full body" : blockPart) as BodyPart;
}

/** Checked-off sets per body part in a month ("2026-12"). */
export function setsPerPart(d: Data, month: string): { part: BodyPart; sets: number }[] {
  const m = new Map<BodyPart, number>();
  for (const w of finished(d)) {
    if (!w.date.startsWith(month)) continue;
    for (const b of w.blocks) for (const e of b.exercises) {
      const n = e.sets.filter((s) => s.done).length;
      if (n) m.set(partOf(d, e, b.part), (m.get(partOf(d, e, b.part)) ?? 0) + n);
    }
  }
  return [...m.entries()].map(([part, sets]) => ({ part, sets })).sort((a, b) => b.sets - a.sets);
}

export type PartDay = { workout: Workout; exercises: WorkoutExercise[] };

/** Every finished workout with this body part, newest first (3.7 step 3). */
export function partHistory(d: Data, part: BodyPart, exerciseId?: string): PartDay[] {
  const out: PartDay[] = [];
  for (const w of finished(d)) {
    const ex = w.blocks.flatMap((b) => b.exercises.filter((e) => partOf(d, e, b.part) === part && e.sets.some((s) => s.done)));
    const pick = exerciseId ? ex.filter((e) => e.exerciseId === exerciseId) : ex;
    if (pick.length) out.push({ workout: w, exercises: pick });
  }
  return out.reverse();
}

export type Record_ = { date: string; workoutId: string; exerciseId: string; name: string; text: string };

/** Personal records in date order: a heavier weight than ever before, or (bodyweight) more reps than ever before. */
export function records(d: Data): Record_[] {
  const best = new Map<string, { w: number | null; reps: number }>();
  const out: Record_[] = [];
  for (const w of finished(d)) {
    for (const b of w.blocks) for (const e of b.exercises) {
      if (e.kind !== "reps") continue;
      const done = e.sets.filter((s) => s.done);
      if (!done.length) continue;
      let topW: number | null = null, repsAtTop = 0, topReps = 0;
      for (const s of done) {
        const n = lb(s.weight);
        if (n !== null && (topW === null || n > topW || (n === topW && s.target > repsAtTop))) { topW = n; repsAtTop = s.target; }
        if (n === null) topReps = Math.max(topReps, s.target);
      }
      const prev = best.get(e.exerciseId);
      if (topW !== null) {
        if (prev && prev.w !== null && topW > prev.w) out.push({ date: w.date, workoutId: w.id, exerciseId: e.exerciseId, name: e.name, text: `${Math.round(topW)} lb × ${repsAtTop}` });
        best.set(e.exerciseId, { w: Math.max(topW, prev?.w ?? 0), reps: prev?.reps ?? 0 });
      } else if (topReps) {
        if (prev && topReps > prev.reps) out.push({ date: w.date, workoutId: w.id, exerciseId: e.exerciseId, name: e.name, text: `${topReps} reps` });
        best.set(e.exerciseId, { w: prev?.w ?? null, reps: Math.max(topReps, prev?.reps ?? 0) });
      }
    }
  }
  return out;
}

/** Days in a row with a finished workout, ending today or yesterday. */
export function currentStreak(d: Data, today: string): number {
  const days = new Set(finished(d).filter((w) => w.status === "completed").map((w) => w.date));
  const back = (k: string) => addDays(k, -1);
  let k = days.has(today) ? today : back(today);
  let n = 0;
  while (days.has(k)) { n++; k = back(k); }
  return n;
}

/** "Legs" → "leg", "Full body" → "full body" (3.7: plural muscle names lose the s). */
export function singular(part: string): string {
  const p = part.toLowerCase();
  return p.endsWith("s") && p !== "glutes" ? p.slice(0, -1) : p === "glutes" ? "glute" : p;
}
