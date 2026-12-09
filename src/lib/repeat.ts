import { addDays, todayKey } from "./dates";
import { uid } from "./store";
import type { Data, Workout } from "./types";
import { copyBlocks } from "./workouts";

// Do this again (owner, Dec 9): build one day, then put the same workout on more days, exactly the same or
// with a little more weight. Each copy is its own planned day, so any one can be edited without touching the rest.

export type RepeatHow = "same" | "heavier";

/** The 7 days you can pick: from the day after the workout (or today, for a past one). */
export function repeatDays(w: Pick<Workout, "date">): string[] {
  const today = todayKey();
  const first = w.date >= today ? addDays(w.date, 1) : today;
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

const isSunday = (key: string) => new Date(`${key}T12:00:00`).getDay() === 0;

/** Quick picks: Today / Tomorrow, Every other day (always a rest day in between, this week), Rest of the week (through Sunday). */
export function repeatPresets(days: string[], from: string): { label: string; days: string[] }[] {
  const sun = days.findIndex(isSunday);
  const week = sun < 0 ? days : days.slice(0, sun + 1);
  const first = days[0];
  const label = first === todayKey() ? "Today" : first === addDays(todayKey(), 1) ? "Tomorrow" : "Next day";
  const alt: string[] = [];
  let last = from;
  for (const k of week) if (k >= addDays(last, 2)) { alt.push(k); last = k; }
  const out = [{ label, days: days.slice(0, 1) }];
  if (alt.length >= 2) out.push({ label: "Every other day", days: alt });
  if (week.length >= 2) out.push({ label: "Rest of the week", days: week });
  return out;
}

const LEGS = /squat|deadlift|leg press|hip thrust/i;
const lb = (s: string) => (/^\d+(\.\d+)?$/.test(s.trim()) ? Number(s) : null);

/** Lifts that would go up with "a little more weight": weighted rep sets, and, after a workout, only if every set was done. */
export function heavierPlan(w: Workout): { name: string; from: number; to: number }[] {
  const out: { name: string; from: number; to: number }[] = [];
  const doneDay = w.status === "completed" || w.status === "incomplete";
  for (const b of w.blocks) for (const e of b.exercises) {
    if (e.kind !== "reps") continue;
    const top = Math.max(0, ...e.sets.map((s) => lb(s.weight) ?? 0));
    if (!top) continue;
    if (doneDay && !e.sets.every((s) => s.done)) continue;
    const inc = LEGS.test(e.name) && ["Barbell", "Machine"].includes(e.equipment) ? 10 : 5;
    out.push({ name: e.name, from: top, to: top + inc });
  }
  return out;
}

/** True when two picked days (or a picked day and the workout's own day) sit next to each other. */
export function backToBack(w: Pick<Workout, "date">, picked: string[]): boolean {
  const all = new Set([w.date, ...picked]);
  return picked.some((k) => all.has(addDays(k, -1)) || all.has(addDays(k, 1)));
}

/** A workout that loads muscles hard enough that trainers space it out (weights or lots of reps), not stretch or easy cardio. */
export function needsRest(w: Pick<Workout, "blocks">): boolean {
  return w.blocks.some((b) => b.part !== "Full body" || b.exercises.some((e) => e.kind === "reps"));
}

/** Put copies of the workout on each picked day as planned days. Returns the new ids in date order. */
export function repeatWorkout(dd: Data, w: Workout, picked: string[], how: RepeatHow): string[] {
  const up = new Map(how === "heavier" ? heavierPlan(w).map((x) => [x.name, x]) : []);
  const ids: string[] = [];
  for (const date of [...picked].sort()) {
    const id = uid();
    const blocks = copyBlocks(w.blocks).map((b) => ({
      ...b,
      exercises: b.exercises.map((e) => {
        const u = up.get(e.name);
        if (!u) return e;
        return { ...e, sets: e.sets.map((s) => (lb(s.weight) === u.from ? { ...s, weight: String(u.to) } : s)) };
      }),
    }));
    dd.workouts[id] = {
      id, name: w.name, kind: w.kind, date, status: "planned", createdAt: Date.now(), elapsedMs: 0,
      blocks, extras: w.extras.map((x) => ({ ...x, uid: uid(), done: false })), note: "",
      routineId: w.routineId, libraryId: w.libraryId,
    };
    ids.push(id);
  }
  return ids;
}
