import starter from "../../docs/starter-exercises.json";
import { shortDate } from "./dates";
import { getData, uid } from "./store";
import { settingsOf } from "./theme";
import type { Block, Data, Exercise, Extra, Workout, WorkoutExercise } from "./types";

export const STARTER: Exercise[] = (starter as Exercise[]).map((e) => ({
  id: e.id,
  name: e.name,
  body_part: e.body_part,
  equipment: e.equipment,
  target: e.target,
  secondary: e.secondary,
  steps: e.steps,
}));

/** Starter exercises by id and by lower-case name, built once: screens look these up thousands of times. */
export const STARTER_BY_ID = new Map(STARTER.map((e) => [e.id, e]));
export const STARTER_BY_NAME = new Map<string, Exercise>();
for (const e of STARTER) if (!STARTER_BY_NAME.has(e.name.toLowerCase())) STARTER_BY_NAME.set(e.name.toLowerCase(), e);

export function allExercises(d: Data | null): Exercise[] {
  return d ? [...STARTER, ...d.customExercises] : STARTER;
}

export function findExercise(d: Data | null, id: string): Exercise | undefined {
  return STARTER_BY_ID.get(id) ?? d?.customExercises.find((e) => e.id === id);
}

/** Warm-up picks (owner, Dec 9): shared by the workout screen and Help me build it. None picked = no warm-up. */
export const WARMUPS: { name: string; details: string }[] = [
  { name: "Dynamic stretches", details: "5 min · arm circles, leg swings, walking lunges, hip openers" },
  { name: "Stairs", details: "5–10 min · StairMaster or walk the stairs" },
  { name: "Treadmill", details: "5–10 min · brisk walk or easy jog" },
  { name: "Bike", details: "5–10 min · easy pace" },
  { name: "Jump rope", details: "3–5 min" },
  { name: "Leg swings & squats", details: "5 min · leg swings, hip circles, 15 easy bodyweight squats" },
  { name: "Band pull-aparts & push-ups", details: "5 min · arm circles, 2 × 15 pull-aparts, 10 easy push-ups" },
  { name: "Rowing machine", details: "5 min · easy pace" },
];

// HIIT moves (3.9). Ones in the starter list link to it; the rest are named moves with no how-to yet.
export const HIIT_MOVES = [
  "Burpee", "Jump squat", "High knees", "Mountain climber", "Jumping jacks", "Skater jumps", "Plank jacks",
  "Tuck jump", "Kettlebell swing", "Dumbbell thruster", "Battling ropes", "Jump rope", "Box jump",
  "Sprint (treadmill)", "Bike sprint", "Rowing sprint",
];

export function hiitExerciseId(name: string): string {
  const match = STARTER_BY_NAME.get(name.toLowerCase());
  return match ? match.id : `move:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

/** Starting weight by equipment (3.9). Empty means bodyweight, or a band picked by name. */
export function startingWeight(equipment: string): string {
  switch (equipment) {
    case "Dumbbells": return "25";
    case "Kettlebell": return "35";
    case "Cable": return "50";
    case "Machine": return "90";
    case "Barbell": return "95";
    default: return "";
  }
}

export function weightText(weight: string, equipment?: string): string {
  const w = weight.trim();
  if (!w) return equipment === "Bands" ? "band" : "body";
  return /^\d+(\.\d+)?$/.test(w) ? `${Math.round(Number(w))} lb` : w;
}

// Left and right (owner, Dec 10): one-sided moves say so, so people know to switch or alternate.
const EACH_SIDE = /single[- ]leg|single[- ]arm|one[- ]arm|one[- ]leg|split squat|bulgarian|side plank|archer|pistol|step[- ]up|suitcase|side[- ]lying|clamshell|copenhagen|\b(left|right)\b|each side/i;
const ALTERNATE = /alternating|lunge|skater|bound|mountain climber|bicycle|high knees|cossack|bird dog|dead bug|toe tap|march/i;
/** "each": all reps on the left, then the right. "alt": left, right, left… null: both sides at once. */
export function sideCue(name: string, perSide?: boolean): "each" | "alt" | null {
  if (perSide) return ALTERNATE.test(name) && !EACH_SIDE.test(name) ? "alt" : "each";
  if (EACH_SIDE.test(name) && !/split squat jump/i.test(name)) return "each";
  if (ALTERNATE.test(name)) return "alt";
  return null;
}
export const SIDE_TEXT = { each: "Each side: all reps on your left (L), then your right (R)", alt: "Alternate sides: L, R, L, R…" } as const;

// Holds are timed: + on a plank or an L-sit adds 3 × 30 s, not 3 × 10 reps.
export const HOLD = /\bhold\b|l-sit|plank(?! jack)|wall sit|dead hang|support hold|hollow body/i;

export function newWorkoutExercise(
  ex: { id: string; name: string; equipment: string },
  opts: { hiit?: boolean } = {},
): WorkoutExercise {
  if (opts.hiit) {
    return {
      uid: uid(), exerciseId: ex.id, name: ex.name, equipment: ex.equipment, kind: "timed", rest: 20,
      sets: Array.from({ length: 4 }, () => ({ done: false, target: 40, weight: "" })),
    };
  }
  const weight = startingWeight(ex.equipment);
  const own = ex.id.startsWith("c_") ? getData().customExercises.find((c) => c.id === ex.id)?.kind : undefined;
  const hold = own ? own === "timed" : HOLD.test(ex.name);
  return {
    uid: uid(), exerciseId: ex.id, name: ex.name, equipment: ex.equipment, kind: hold ? "timed" : "reps", rest: settingsOf(getData()).rest,
    sets: Array.from({ length: 3 }, () => ({ done: false, target: hold ? 30 : 10, weight })),
    perSide: sideCue(ex.name) === "each" || undefined,
  };
}

/** Copy blocks with nothing checked off (plug in, repeat a day). */
export function copyBlocks(blocks: Block[], from?: string): Block[] {
  return blocks.map((b) => ({
    uid: uid(),
    part: b.part,
    from: from ?? b.from,
    exercises: b.exercises.map((e) => ({ ...e, uid: uid(), sets: e.sets.map((s) => ({ ...s, done: false })) })),
  }));
}

export function plugInLabel(w: Workout): string {
  return `From ${shortDate(w.date)}`;
}

/**
 * Seconds a workout is expected to take (3.10 Time). One estimate for every screen: the Builder, a ready-made workout's
 * page and the workout in progress all use this, so they agree. A rep is about 4 s; moves done "each side" count
 * twice; moving between exercises in a superset or circuit takes about 15 s; the warm-up and after lists count too.
 */
export function estimateSeconds(blocks: Block[], extras: Extra[] = []): number {
  let s = 0;
  for (const b of blocks) {
    for (const e of b.exercises) {
      const n = e.sets.length;
      if (!n) continue;
      const sides = e.perSide ? 2 : 1;
      const move = e.superset && e.rest === 0 ? 15 : 0; // walking to the next move of the circuit
      if (b.part === "HIIT") {
        s += n * ((e.sets[0]?.target ?? 40) * sides + (e.rest || move)) + 30;
      } else {
        const work = e.sets.reduce((t, set) => t + (e.kind === "timed" ? set.target : set.target * 4) * sides, 0);
        s += work + (e.superset ? n * (e.rest || move) : (n - 1) * e.rest) + (e.superset ? 15 : 60);
      }
    }
  }
  for (const x of extras) s += extraSeconds(x.details) + 10;
  return s;
}

/** "10x · Each side" → 80, "30 seconds" → 30, "3 min" → 180. */
export function extraSeconds(details: string): number {
  const sides = /each side|each way/i.test(details) ? 2 : 1;
  const min = /(\d+)\s*min/.exec(details), sec = /(\d+)\s*s(ec|econds)?\b/.exec(details), reps = /(\d+)\s*x\b/.exec(details);
  const mmss = /(\d+):(\d{2})/.exec(details);
  const one = mmss ? Number(mmss[1]) * 60 + Number(mmss[2]) : min ? Number(min[1]) * 60 : sec ? Number(sec[1]) : reps ? Number(reps[1]) * 4 : 30;
  return one * sides;
}

export function countSets(w: { blocks: Block[] }, onlyDone = false): number {
  return w.blocks.reduce((t, b) => t + b.exercises.reduce((u, e) => u + e.sets.filter((s) => !onlyDone || s.done).length, 0), 0);
}

/** Sets passed on with Skip (owner, Dec 10). */
export function countSkipped(w: { blocks: Block[] }): number {
  return w.blocks.reduce((t, b) => t + b.exercises.reduce((u, e) => u + e.sets.filter((s) => s.skipped && !s.done).length, 0), 0);
}

/** "Warm-up · Legs: 3 sets · Bike" for a finished workout's Skipped line, or null when nothing was skipped. */
export function skippedSummary(w: Pick<Workout, "blocks" | "extras">): string | null {
  const parts: string[] = [];
  const warm = w.extras.filter((x) => x.where === "warmup");
  const warmSkipped = warm.filter((x) => x.skipped && !x.done);
  if (warm.length && warmSkipped.length === warm.length) parts.push("Warm-up");
  else if (warmSkipped.length) parts.push(`Warm-up: ${warmSkipped.map((x) => x.name).join(", ")}`);
  for (const b of w.blocks) {
    const n = b.exercises.reduce((t, e) => t + e.sets.filter((s) => s.skipped && !s.done).length, 0);
    if (n) parts.push(`${b.part}: ${n} set${n === 1 ? "" : "s"}`);
  }
  const after = w.extras.filter((x) => x.where === "after" && x.skipped && !x.done);
  if (after.length) parts.push(`After: ${after.map((x) => x.name).join(", ")}`);
  return parts.length ? parts.join(" · ") : null;
}

export function countExercises(w: { blocks: Block[] }): number {
  return w.blocks.reduce((t, b) => t + b.exercises.length, 0);
}

export function countReps(w: Workout): number {
  return w.blocks.reduce(
    (t, b) => t + b.exercises.reduce((u, e) => u + (e.kind === "reps" ? e.sets.filter((s) => s.done).reduce((v, s) => v + s.target, 0) : 0), 0),
    0,
  );
}

/** Seconds on the workout clock right now. */
export function elapsedSeconds(w: Workout, now = Date.now()): number {
  return (w.elapsedMs + (w.runningSince ? now - w.runningSince : 0)) / 1000;
}

export function sortedWorkouts(d: Data): Workout[] {
  return Object.values(d.workouts).sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
}

export function workoutsOn(d: Data, date: string): Workout[] {
  return sortedWorkouts(d).filter((w) => w.date === date);
}

export function isDone(w: Workout) {
  return w.status === "completed";
}

/** "Last time" for one exercise: the sets from the most recent finished workout before this one that had it. */
export function lastTime(d: Data, exerciseId: string, before: Workout): WorkoutExercise | null {
  const past = sortedWorkouts(d)
    .filter((w) => w.id !== before.id && (w.status === "completed" || w.status === "incomplete"))
    .filter((w) => w.date < before.date || (w.date === before.date && w.createdAt < before.createdAt))
    .reverse();
  for (const w of past) {
    for (const b of w.blocks) {
      const e = b.exercises.find((x) => x.exerciseId === exerciseId && x.sets.some((s) => s.done));
      if (e) return e;
    }
  }
  return null;
}

export const STATUS_TEXT: Record<Workout["status"], string> = {
  planned: "Coming up",
  in_progress: "In progress",
  paused: "Paused",
  completed: "Done",
  incomplete: "Incomplete",
};

/** Days with a finished workout, for streaks and the calendar. */
export function trainedDays(d: Data): Set<string> {
  return new Set(Object.values(d.workouts).filter(isDone).map((w) => w.date));
}
