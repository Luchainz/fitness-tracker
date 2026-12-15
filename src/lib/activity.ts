// Activity numbers for the one-layout page (owner, Dec 15): sets per muscle area per week, what the body worked this
// week, your main moves, and the last few times you did a move (for Week 1 | Week 2 side by side). All from saved,
// checked-off sets; nothing typed in twice.
import { areaOf } from "./pairs";
import { addDays, todayKey } from "./dates";
import { finished } from "./progress";
import type { Data, Exercise, Workout } from "./types";
import { findExercise } from "./workouts";

export const AREA_GROUPS: { name: string; tone: "upper" | "core" | "lower"; areas: string[] }[] = [
  { name: "Upper body", tone: "upper", areas: ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Forearms"] },
  { name: "Abs & core", tone: "core", areas: ["Core"] },
  { name: "Lower body", tone: "lower", areas: ["Quads", "Hamstrings", "Glutes", "Calves"] },
];
/** Drawn muscles for each area (BodyPair ids). */
export const AREA_LIT: Record<string, string[]> = {
  Chest: ["chest"], Back: ["lats", "traps", "lowerback"], Shoulders: ["shoulders"], Biceps: ["biceps"], Triceps: ["triceps"],
  Forearms: ["forearms"], Core: ["abs", "obliques"], Quads: ["quads", "adductors"], Hamstrings: ["hamstrings"], Glutes: ["glutes"], Calves: ["calves"],
};

/** The area a logged move counts toward, or null (full body, cardio, unknown). */
export function areaFor(d: Data, exerciseId: string, blockPart: string): string | null {
  const ex = findExercise(d, exerciseId);
  let a = ex ? areaOf(ex) : blockPart;
  if (a === "Rear delts") a = "Shoulders";
  if (a === "Legs") a = "Quads";
  if (a === "Arms") a = "Biceps";
  return AREA_LIT[a] ? a : null;
}

const doneSets = (w: Workout) => w.blocks.flatMap((b) => b.exercises.map((e) => ({ b, e, n: e.sets.filter((s) => s.done).length })));

/** Sets per area between two dates (inclusive). */
export function setsByArea(d: Data, from: string, to: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const w of finished(d)) {
    if (w.date < from || w.date > to) continue;
    for (const { b, e, n } of doneSets(w)) {
      const a = n ? areaFor(d, e.exerciseId, b.part) : null;
      if (a) m.set(a, (m.get(a) ?? 0) + n);
    }
  }
  return m;
}

/** Sets per area for each of the last `weeks` weeks (oldest first), ending with this week (Monday start). */
export function weeklyByArea(d: Data, weeks = 7): { label: string; sets: Map<string, number> }[] {
  const today = todayKey();
  const back = (new Date(`${today}T12:00:00`).getDay() + 6) % 7;
  const mon = addDays(today, -back);
  return Array.from({ length: weeks }, (_, i) => {
    const from = addDays(mon, -7 * (weeks - 1 - i));
    return { label: from, sets: setsByArea(d, from, addDays(from, 6)) };
  });
}

/** Your most-done moves with how many times and when last. */
export function mainMoves(d: Data, n = 5, area?: string): { ex: Exercise | null; id: string; name: string; times: number; last: string }[] {
  const m = new Map<string, { ex: Exercise | null; id: string; name: string; times: number; last: string }>();
  for (const w of finished(d)) for (const { b, e, n: k } of doneSets(w)) {
    if (!k) continue;
    if (area && areaFor(d, e.exerciseId, b.part) !== area) continue;
    const x = m.get(e.exerciseId) ?? { ex: findExercise(d, e.exerciseId) ?? null, id: e.exerciseId, name: e.name, times: 0, last: w.date };
    x.times += 1; if (w.date > x.last) x.last = w.date;
    m.set(e.exerciseId, x);
  }
  return [...m.values()].sort((a, b) => b.times - a.times || b.last.localeCompare(a.last)).slice(0, n);
}

export type Session = { date: string; effort?: Workout["effort"]; sets: { reps: number; weight: string; timed: boolean }[] };
/** The last `n` times you did this move (oldest first), for Week 1 | Week 2 side by side. */
export function lastSessions(d: Data, exerciseId: string, n = 4): Session[] {
  const out: Session[] = [];
  for (const w of finished(d)) for (const b of w.blocks) for (const e of b.exercises) {
    if (e.exerciseId !== exerciseId) continue;
    const sets = e.sets.filter((s) => s.done).map((s) => ({ reps: s.target, weight: s.weight, timed: e.kind === "timed" }));
    if (sets.length) out.push({ date: w.date, effort: w.effort, sets });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(-n);
}

/** The big number on a StatCard: this week's sets, or last week's while this week is still empty. */
export function bigOf(weeks: { sets: Map<string, number> }[], a: string): { big: number; unit: string } {
  const now = weeks[weeks.length - 1]?.sets.get(a) ?? 0;
  const prev = weeks[weeks.length - 2]?.sets.get(a) ?? 0;
  return now || !prev ? { big: now, unit: "sets this week" } : { big: prev, unit: "sets last week" };
}
