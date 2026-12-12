// Routines, schedules and ready-made blocks (stage 2: handoff 3.2 Save as routine, 3.4 Your workouts).
import { addDays, fromKey, todayKey } from "./dates";
import { uid, update } from "./store";
import type { Block, BlockPart, Data, Routine, Schedule, Workout } from "./types";
import { STARTER, copyBlocks, newWorkoutExercise } from "./workouts";

// ---------- ready-made blocks (3.2 "Plug in a block" → Ready-made) ----------
type Item = [id: string, sets?: number, target?: number, weight?: string, timed?: boolean];
const named = (name: string): { id: string; name: string; equipment: string } => ({
  id: `move:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name, equipment: "Bodyweight",
});
function block(part: BlockPart, items: (Item | { name: string; sets: number; secs: number })[]): Block {
  return {
    uid: uid(),
    part,
    exercises: items.map((it) => {
      if (!Array.isArray(it)) {
        const e = newWorkoutExercise(named(it.name));
        return { ...e, kind: "timed" as const, rest: 30, sets: Array.from({ length: it.sets }, () => ({ done: false, target: it.secs, weight: "" })) };
      }
      const [id, sets = 3, target, weight, timed] = it;
      const ex = STARTER.find((x) => x.id === id)!;
      const e = newWorkoutExercise(ex, { hiit: part === "HIIT" });
      if (part === "HIIT") return e;
      const kind = timed ? "timed" as const : e.kind;
      return {
        ...e,
        kind,
        sets: Array.from({ length: sets }, () => ({ done: false, target: target ?? e.sets[0].target, weight: weight ?? e.sets[0].weight })),
      };
    }),
  };
}

export type ReadyMade = { key: string; name: string; what: string; make: () => Block };
export const READY_MADE: ReadyMade[] = [
  { key: "push", name: "Beginner push", what: "Push-up, dumbbell bench press, seated shoulder press, triceps pushdown",
    make: () => block("Chest", [["0662", 3, 10], ["0289", 3, 10, "25"], ["0405", 3, 10, "20"], ["0200", 3, 12, "30"]]) },
  { key: "pull", name: "Beginner pull", what: "Lat pulldown, one-arm row, biceps curl, band face pull",
    make: () => block("Back", [["0150", 3, 10, "70"], ["0292", 3, 10, "30"], ["0294", 3, 12, "20"], ["custom-band-face-pull", 3, 15, "light band"]]) },
  { key: "legs", name: "Beginner legs", what: "Goblet squat, dumbbell Romanian deadlift, walking lunge, calf raise",
    make: () => block("Legs", [["1760", 3, 10, "30"], ["1459", 3, 10, "30"], ["1460", 3, 12], ["0417", 3, 15, "25"]]) },
  { key: "core", name: "Core basics", what: "Plank, dead bug, crunch, side plank",
    make: () => block("Core", [["custom-plank", 3, 30, "", true], ["0276", 3, 10], ["0274", 3, 15], ["3544", 2, 20, "", true]]) },
  { key: "hiit", name: "HIIT finisher", what: "Burpee, mountain climber, jumping jacks, kettlebell swing · 4 rounds of 40 s on, 20 s off",
    make: () => block("HIIT", [["1160"], ["0630"], ["custom-jumping-jacks"], ["0549"]]) },
  { key: "boxing", name: "Boxing basics", what: "Shadow boxing, jab-cross combos, slips, footwork · 3 rounds of 2 min",
    make: () => block("Full body", [{ name: "Shadow boxing", sets: 3, secs: 120 }, { name: "Jab-cross combos", sets: 3, secs: 60 }, { name: "Slip and roll", sets: 3, secs: 45 }, { name: "Boxer footwork", sets: 2, secs: 60 }]) },
  { key: "stretch", name: "Stretch + Pilates", what: "Cat-cow, hip flexor stretch, hamstring stretch, Pilates hundred",
    make: () => block("Core", [{ name: "Cat-cow", sets: 1, secs: 60 }, { name: "Hip flexor stretch", sets: 2, secs: 45 }, { name: "Hamstring stretch", sets: 2, secs: 45 }, { name: "Pilates hundred", sets: 1, secs: 100 }]) },
];

// ---------- schedules ----------
/** Days a schedule puts its routine on, from `from` to `to` (inclusive), skipping taken-off days. */
export function scheduleDays(s: Schedule, from: string, to: string): string[] {
  if (s.repeat === "once") return s.date >= from && s.date <= to && !s.skip.includes(s.date) ? [s.date] : [];
  const out: string[] = [];
  if (s.until && s.until < to) to = s.until;
  let d = s.date;
  if (d < from) {
    const gap = Math.ceil((fromKey(from).getTime() - fromKey(d).getTime()) / (7 * 864e5));
    d = addDays(d, gap * 7);
  }
  for (; d <= to; d = addDays(d, 7)) if (!s.skip.includes(d)) out.push(d);
  return out;
}

export type Occurrence = { schedule: Schedule; routine: Routine; date: string };

/** Routine days that are Coming up and not yet a workout. */
export function occurrences(d: Data, from: string, to: string): Occurrence[] {
  const out: Occurrence[] = [];
  for (const s of d.schedules) {
    const r = d.routines[s.routineId];
    if (!r) continue;
    for (const date of scheduleDays(s, from, to)) out.push({ schedule: s, routine: r, date });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Turn a scheduled day into a real planned workout (once, when it is opened). Returns its id. */
export function materialize(o: Occurrence): string {
  const id = uid();
  update((d) => {
    const s = d.schedules.find((x) => x.id === o.schedule.id);
    if (s && !s.skip.includes(o.date)) s.skip.push(o.date);
    d.workouts[id] = workoutFrom(o.routine, o.date, "planned", { scheduleId: o.schedule.id });
  });
  return id;
}

export function workoutFrom(r: Routine, date: string, status: Workout["status"], extra: Partial<Workout> = {}): Workout {
  const now = Date.now();
  return {
    id: extra.id ?? uid(), name: r.name, kind: r.kind, date, status, createdAt: now, elapsedMs: 0,
    startedAt: status === "in_progress" ? now : undefined, runningSince: status === "in_progress" ? now : undefined,
    blocks: copyBlocks(r.blocks).map((b) => ({ ...b, from: undefined })), extras: (r.extras ?? []).map((x) => ({ ...x, uid: uid(), done: false })), note: "", routineId: r.id, ...extra,
  };
}

/** Start a routine right now: a new workout for today, and the routine's use count goes up. */
export function startRoutine(routineId: string): string {
  const id = uid();
  update((d) => {
    const r = d.routines[routineId];
    if (!r) return;
    d.workouts[id] = workoutFrom(r, todayKey(), "in_progress", { id });
  });
  return id;
}

/** Called when a workout from a routine is finished. */
export function countRoutineUse(d: Data, w: Workout) {
  const r = w.routineId ? d.routines[w.routineId] : undefined;
  if (r) { r.timesUsed += 1; r.lastUsed = w.date; }
}

export function isSaved(d: Data, key: string) {
  return d.saved.includes(key);
}
export function toggleSaved(key: string) {
  update((d) => { d.saved = d.saved.includes(key) ? d.saved.filter((x) => x !== key) : [...d.saved, key]; });
}

export function routineParts(r: { blocks: Block[] }): string {
  return [...new Set(r.blocks.map((b) => b.part))].join(" + ");
}
