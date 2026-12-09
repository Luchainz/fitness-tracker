import { addDays, todayKey } from "./dates";
import { uid } from "./store";
import { libWorkout, toWorkout, type Fit } from "./library";
import type { Data, Workout } from "./types";
import { copyBlocks, estimateSeconds } from "./workouts";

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

/** Every other day: this week's days that keep a rest day from the workout and from each other. */
export function everyOtherDay(days: string[], from: string): string[] {
  const sun = days.findIndex(isSunday);
  const week = sun < 0 ? days : days.slice(0, sun + 1);
  const alt: string[] = [];
  let last = from;
  for (const k of week) if (k >= addDays(last, 2)) { alt.push(k); last = k; }
  return alt;
}

/** What can go on a day (owner, Dec 9): this workout, or something lighter to mix the week up. */
export type DayChoice = "this" | "stretch10" | "stretch20" | "cardio";
export const FILLERS: { key: Exclude<DayChoice, "this">; lib: string; mins: number | null; label: string; short: string }[] = [
  { key: "stretch10", lib: "mob-daily-10", mins: null, label: "Short stretch", short: "Stretch" },
  { key: "stretch20", lib: "yoga-wind-down", mins: null, label: "Longer stretch", short: "Stretch" },
  { key: "cardio", lib: "run-walk-starter", mins: 20, label: "Easy cardio", short: "Cardio" },
];
export function fillerWorkout(c: Exclude<DayChoice, "this">, fit: Fit, date: string): Workout {
  const f = FILLERS.find((x) => x.key === c)!;
  return toWorkout(libWorkout(f.lib)!, { ...fit, mins: f.mins }, date, "planned");
}
export function fillerMinutes(c: Exclude<DayChoice, "this">, fit: Fit): number {
  const w = fillerWorkout(c, fit, todayKey());
  return Math.max(5, Math.round(estimateSeconds(w.blocks, w.extras) / 60));
}

/** Put the plan on the calendar: copies of this workout on its days, the lighter workouts on theirs. */
export function applyPlan(dd: Data, w: Workout, plan: Record<string, DayChoice>, how: RepeatHow, fit: Fit): { id: string; date: string; choice: DayChoice }[] {
  const out: { id: string; date: string; choice: DayChoice }[] = [];
  const these = Object.keys(plan).filter((k) => plan[k] === "this").sort();
  const ids = repeatWorkout(dd, w, these, how);
  these.forEach((date, i) => out.push({ id: ids[i], date, choice: "this" }));
  for (const [date, c] of Object.entries(plan)) {
    if (c === "this") continue;
    const nw = fillerWorkout(c, fit, date);
    dd.workouts[nw.id] = nw;
    out.push({ id: nw.id, date, choice: c });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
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
