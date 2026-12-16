// Improvise (3.10, Dec 9): swap an exercise, do it later, skip it, and suggested weights from history.
import { mainMuscle } from "./muscles";
import { matchExercise } from "./moves";
import type { Data, Equipment, Exercise, Workout, WorkoutExercise } from "./types";
import { allExercises, lastTime, startingWeight } from "./workouts";

export type SwapReason = "busy" | "none" | "hurts" | "change";
export const REASONS: { k: SwapReason; label: string }[] = [
  { k: "busy", label: "Machine taken" },
  { k: "none", label: "Don't have it" },
  { k: "hurts", label: "Hurts / too hard" },
  { k: "change", label: "Just change it" },
];

// How hard a version of a move usually is, by what it's done with.
const TIER: Record<string, number> = { Bodyweight: 0, Bands: 0, Other: 1, Machine: 1, Cable: 1, Dumbbells: 1, Kettlebell: 1, Barbell: 2 };
// Bodyweight moves that are hard despite needing nothing.
const HARD = /^(nordic curl|pull-up|chin-up|hanging leg raise|ab wheel rollout|triceps dip)$/i;
const tierOf = (x: { name: string; equipment: string }) => (HARD.test(x.name) ? 2 : TIER[x.equipment] ?? 1);
const JUMPY = /burpee|jump|mountain climber|battling ropes|thruster|run \(treadmill\)/i;

/** The library exercise behind a workout exercise (named moves are matched by name). */
export function baseExercise(d: Data | null, e: { exerciseId: string; name: string }): Exercise | undefined {
  const all = allExercises(d);
  return all.find((x) => x.id === e.exerciseId) ?? all.find((x) => x.id === matchExercise(e.name).id);
}

export type SwapOption = { ex: Exercise; why: string; score: number };

// Same move, other gear (owner, Dec 15): a kettlebell can stand in for dumbbells, and a band for weights that feel
// uncomfortable, but only where it makes sense. Hand-picked pairs, both ways; never guessed from names.
const PAIRS: [string, string][] = [
  ["one-arm dumbbell row", "kettlebell one arm row"], ["one-arm dumbbell row", "band one arm standing low row"],
  ["dumbbell seated shoulder press", "kettlebell overhead press"], ["dumbbell standing overhead press", "kettlebell overhead press"],
  ["dumbbell seated shoulder press", "band shoulder press"], ["dumbbell standing overhead press", "band shoulder press"],
  ["kettlebell arnold press", "dumbbell seated shoulder press"],
  ["dumbbell goblet squat", "kettlebell goblet squat"], ["dumbbell goblet squat", "band squat"],
  ["dumbbell lunge", "kettlebell goblet reverse lunge"], ["dumbbell romanian deadlift", "kettlebell romanian deadlift"],
  ["dumbbell bench press", "band bench press"], ["dumbbell rear delt raise", "band reverse fly"],
  ["dumbbell biceps curl", "band alternating biceps curl"], ["dumbbell hammer curl", "band alternating biceps curl"],
  ["barbell curl", "band alternating biceps curl"], ["dumbbell seated triceps extension", "band side triceps extension"],
  ["triceps pushdown (cable rope)", "band triceps pushdown"], ["cable face pull", "band face pull"],
  ["barbell hip thrust", "band hip thrust (kneeling)"], ["barbell glute bridge", "band hip thrust (kneeling)"],
];
const TWINS = new Map<string, string[]>();
for (const [a, b] of PAIRS) { TWINS.set(a, [...(TWINS.get(a) ?? []), b]); TWINS.set(b, [...(TWINS.get(b) ?? []), a]); }
/** The same move done with other gear (a kettlebell or band version), only where it makes sense. */
export const twinsOf = (name: string): string[] => TWINS.get(name.toLowerCase()) ?? [];
/** "Kettlebell" / "Band" for the one-line "Also works with" note on a move's page. */
export function alsoWorksWith(d: Data | null, e: Exercise): string[] {
  const names = new Set(twinsOf(e.name));
  const eq = allExercises(d).filter((x) => names.has(x.name.toLowerCase())).map((x) => (x.equipment === "Bands" ? "band" : x.equipment === "Dumbbells" ? "dumbbells" : x.equipment.toLowerCase()));
  return [...new Set(eq)];
}

/**
 * The best swaps, a trainer's way: same main muscle first, then same body part; the reason re-sorts them
 * (machine taken → free weights, don't have it → other equipment, hurts → easier and no jumping).
 * `have` limits to the equipment at the person's place.
 */
export function swapOptions(d: Data | null, e: WorkoutExercise, reason: SwapReason | null, inWorkout: string[], have?: Equipment[]): SwapOption[] {
  const cur = baseExercise(d, e);
  const curEq = cur?.equipment ?? (e.equipment as Equipment);
  const curTier = cur ? tierOf(cur) : TIER[curEq] ?? 1;
  const curMuscle = cur ? mainMuscle(cur) : null;
  const twins = new Set(twinsOf(cur?.name ?? e.name));
  const out: SwapOption[] = [];
  for (const x of allExercises(d)) {
    if (x.id === cur?.id || x.id === e.exerciseId || inWorkout.includes(x.id)) continue;
    if (have && !have.includes(x.equipment)) continue;
    const twin = twins.has(x.name.toLowerCase());
    const same = !!curMuscle && mainMuscle(x) === curMuscle;
    const part = cur && x.body_part === cur.body_part;
    if (!same && !part && !twin) continue;
    let score = same ? 6 : 3;
    if (cur && x.secondary.some((m) => cur.secondary.includes(m))) score += 1;
    const tier = tierOf(x);
    if (reason === "busy") { if (x.equipment === curEq) score -= 6; if (x.equipment === "Machine" || x.equipment === "Cable") score -= 3; if (["Dumbbells", "Kettlebell", "Bodyweight", "Bands"].includes(x.equipment)) score += 2; }
    if (reason === "none") { if (x.equipment === curEq) continue; if (x.equipment === "Bodyweight" || x.equipment === "Bands") score += 2; }
    if (reason === "hurts") { if (JUMPY.test(x.name)) continue; score += (curTier - tier) * 2; if (tier > curTier) score -= 3; }
    if (reason === "change" && x.equipment === curEq) score += 1;
    if (twin && !(reason === "hurts" && tier > curTier)) score += 20;
    const level = twin ? "Same exercise" : tier < curTier ? "Easier" : tier > curTier ? "Harder" : same ? "Same muscles" : "Same area";
    out.push({ ex: x, why: `${level} · ${x.equipment}`, score });
  }
  return out.sort((a, b) => b.score - a.score || a.ex.name.localeCompare(b.ex.name)).slice(0, 5);
}

// Roughly how much load each kind of equipment takes for the same effort (dumbbells and kettlebells per hand).
const LOAD: Record<string, number> = { Barbell: 1, Machine: 0.9, Cable: 0.6, Dumbbells: 0.4, Kettlebell: 0.45 };

/** A sensible starting weight after a swap: "95" on a barbell → "35" per dumbbell; bodyweight and bands → "". */
export function convertWeight(weight: string, from: string, to: string): string {
  if (!(to in LOAD)) return "";
  const w = Number(weight);
  if (!weight.trim() || !Number.isFinite(w) || !(from in LOAD)) return startingWeight(to);
  const v = Math.max(5, Math.round(((w * LOAD[to]) / LOAD[from]) / 5) * 5);
  return String(v);
}

/** `line` is the full sentence; `short` is the one-line version shown on the card (owner, Dec 10: keep it slim). */
export type Suggestion = { line: string; short: string; weight: string | null };

/**
 * Suggested weight (Know how much to lift): from last time. Every set done at the target → add 5 lb
 * (10 on barbell and machine leg moves); some missed → stay. Nothing logged yet → no suggestion.
 */
export function suggestWeight(d: Data, w: Workout, e: WorkoutExercise): Suggestion | null {
  if (e.kind === "timed") return null;
  const last = lastTime(d, e.exerciseId, w);
  if (!last) return null;
  const done = last.sets.filter((s) => s.done);
  const top = Math.max(...done.map((s) => Number(s.weight) || 0));
  const reps = done.map((s) => s.target);
  const text = `Last time ${reps.length} × ${Math.max(...reps)}${top ? ` at ${top} lb` : ""}`;
  const short = `Last ${reps.length}×${Math.max(...reps)}${top ? ` · ${top} lb` : ""}`;
  if (!top) return { line: text, short, weight: null };
  const all = done.length === last.sets.length;
  const legs = /squat|deadlift|leg press|hip thrust/i.test(e.name) && ["Barbell", "Machine"].includes(e.equipment);
  const next = all ? top + (legs ? 10 : 5) : top;
  return { line: `${text}${all ? `, all sets done. Try ${next} lb` : `. Stay at ${top} lb until every set is done`}`, short, weight: String(next) };
}

/** Auto step-up (Luchainz, Dec 16): when the last two workouts with this exercise were both marked "easy" and every
 *  set got done last time, the next sets start 5 lb heavier (10 lb for big leg lifts). Only a starting number: the
 *  sets stay editable and nothing ever gets lighter on its own. */
export function autoStep(d: Data, w: Workout, e: WorkoutExercise): string | null {
  if (e.kind === "timed" || w.status === "completed") return null;
  const past = Object.values(d.workouts)
    .filter((x) => x.id !== w.id && (x.status === "completed" || x.status === "incomplete") && (x.date < w.date || (x.date === w.date && x.createdAt < w.createdAt)))
    .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)))
    .filter((x) => x.blocks.some((b) => b.exercises.some((y) => y.exerciseId === e.exerciseId && y.sets.some((s) => s.done))))
    .slice(0, 2);
  if (past.length < 2 || !past.every((x) => x.effort === "easy")) return null;
  const last = past[0].blocks.flatMap((b) => b.exercises).find((y) => y.exerciseId === e.exerciseId)!;
  if (!last.sets.every((s) => s.done)) return null;
  const top = Math.max(0, ...last.sets.map((s) => Number(s.weight) || 0));
  if (!top) return null;
  const legs = /squat|deadlift|leg press|hip thrust/i.test(e.name) && ["Barbell", "Machine"].includes(e.equipment);
  return String(top + (legs ? 10 : 5));
}
