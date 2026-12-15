// Help me build it (owner, Dec 9): for people who don't want to pick from every option. Say what you want to work
// on, for today or for the week, how long, how many moves, where you are and the heaviest weight you'd use; the coach
// picks the moves, balances each body part (not 3 biceps and no triceps), and says what it would change.
// Sets / reps / rest follow the NASM OPT phases (docs/TRAINING_PRINCIPLES.md): Tone & endurance = stabilization
// (12–20 reps, slow 4/2/1), Build muscle = hypertrophy (8–12), Get stronger = strength (≤6, long rests).
import { addDays } from "./dates";
import { placeFits, type Place } from "./places";
import { uid } from "./store";
import { STARTER, WARMUPS } from "./workouts";
import type { Block, BodyPart, Equipment, Exercise, Workout, WorkoutExercise } from "./types";

export type CoachGoal = "tone" | "muscle" | "strength";
export const COACH_GOALS: { key: CoachGoal; name: string; line: string }[] = [
  { key: "tone", name: "Tone & endurance", line: "Lighter, 12–15 reps, slow and controlled, short rests" },
  { key: "muscle", name: "Build muscle", line: "Medium weight, 8–12 reps, about 75 s rest" },
  { key: "strength", name: "Get stronger", line: "Heavier, 5–6 reps, 2 min rest" },
];

export type Item = { exId: string; sets: number; reps: number; weight: string; timed: boolean };
export type DayPlan = { date: string; parts: BodyPart[]; items: Item[] };
export type CoachAnswers = {
  parts: BodyPart[];
  span: "day" | "week";
  days: number; // week only
  start: "today" | "monday";
  mins: number;
  count: number | null; // null = pick from the time
  equipment: Equipment[];
  place?: Place; // what's at the place, item by item (machines by body part)
  max: number | null; // heaviest weight, lb
  goal: CoachGoal;
  level: 0 | 1 | 2;
  warmup: string[]; // names from WARMUPS; empty = no warm-up
};

// ---------- What each move works, inside its body part ----------
/** The parts of a body part a balanced workout covers, most important first. */
export const FOCUSES: Record<BodyPart, string[]> = {
  Arms: ["Biceps", "Triceps", "Forearms"],
  Chest: ["Press", "Upper chest", "Fly"],
  Back: ["Rows", "Lats"],
  Shoulders: ["Press", "Side delts", "Rear delts", "Front delts"],
  Legs: ["Quads", "Hamstrings", "Calves"],
  Glutes: ["Bridge & thrust", "Hinge", "Side & kickback"],
  Core: ["Front abs", "Bracing", "Obliques"],
  "Full body": ["Power", "Cardio"],
};

/** The order moves are picked in, when it isn't just FOCUSES in turn (arms: forearms only once there are 5). */
const PICK: Partial<Record<BodyPart, string[]>> = { Arms: ["Biceps", "Triceps", "Biceps", "Triceps", "Forearms"] };
/** Other body parts that go with this one, offered in the coach's notes ("or shoulders"). */
const NEAR: Partial<Record<BodyPart, BodyPart[]>> = { Arms: ["Shoulders"], Chest: ["Shoulders"], Back: ["Shoulders"], Legs: ["Glutes"], Glutes: ["Legs"] };
export const nearParts = (p: BodyPart) => NEAR[p] ?? [];

export function focusOf(e: Exercise): string {
  const n = e.name.toLowerCase();
  switch (e.body_part) {
    case "Arms": return /reverse curl|wrist|forearm/.test(n) ? "Forearms" : /tricep|dip|close-grip|pushdown|extension/.test(n) ? "Triceps" : "Biceps";
    case "Chest": return /fly/.test(n) ? "Fly" : /incline/.test(n) ? "Upper chest" : "Press";
    case "Back": return e.target === "lats" ? "Lats" : "Rows";
    case "Shoulders":
      if (/rear|reverse|face pull|rotation/.test(n)) return "Rear delts";
      if (/lateral|shrug|upright/.test(n)) return "Side delts";
      if (/front/.test(n)) return "Front delts";
      return "Press";
    case "Legs": return /calf/.test(n) ? "Calves" : /curl|romanian|deadlift/.test(n) ? "Hamstrings" : "Quads";
    case "Glutes": return /bridge|thrust/.test(n) ? "Bridge & thrust" : /swing|pull through/.test(n) ? "Hinge" : "Side & kickback";
    case "Core": return /twist|side plank|pallof|bicycle|woodchop|side bend/.test(n) ? "Obliques" : /plank|dead bug|rollout|mountain/.test(n) ? "Bracing" : "Front abs";
    default: return /run|bike|rope|jack|burpee/.test(n) ? "Cardio" : "Power";
  }
}

/** Gentler versions a first-timer should get first. */
const easy = (e: Exercise) => (/incline push-up|glute bridge|dead bug|split squat|goblet squat/i.test(e.name) ? 1 : 0);
/** Moves a first-timer shouldn't start with: they come in at Intermediate. */
const HARD = new Set(["0652", "1326", "0472", "custom-nordic-curl", "0857", "0814", "0032", "3305", "0027"]);
/** One-joint moves: lighter weight, a few more reps. */
const isSmall = (e: Exercise) => /curl|raise|fly|extension|kickback|pushdown|shrug|face pull|reverse fly|abduction|adduction|calf|rotation|side bend|upright/i.test(e.name);
const isTimed = (e: Exercise) => /plank|^run\b|bike|jump rope|battling|jumping jacks/i.test(e.name);

const ex = (id: string) => STARTER.find((e) => e.id === id)!;

/** Every move for a part and focus that fits the gear and level, the usual best first. */
export function options(part: BodyPart, focus: string | null, a: Pick<CoachAnswers, "equipment" | "level" | "place">): Exercise[] {
  const order: Equipment[] = a.level === 0 ? ["Machine", "Dumbbells", "Cable", "Bodyweight", "Bands", "Kettlebell", "Barbell", "Other"] : ["Barbell", "Dumbbells", "Machine", "Cable", "Kettlebell", "Bodyweight", "Bands", "Other"];
  return STARTER
    .filter((e) => e.body_part === part && (!focus || focusOf(e) === focus) && (a.place ? placeFits(a.place, e) : a.equipment.includes(e.equipment)) && !(a.level === 0 && HARD.has(e.id)))
    .sort((x, y) => (a.level === 0 ? easy(y) - easy(x) : 0) || order.indexOf(x.equipment) - order.indexOf(y.equipment));
}

// ---------- Sets, reps, weight ----------
const BASE: Partial<Record<Equipment, [number, number, number]>> = {
  Dumbbells: [15, 25, 40], Kettlebell: [20, 35, 53], Barbell: [45, 95, 135], Machine: [50, 90, 130], Cable: [30, 50, 70],
};

export function scheme(goal: CoachGoal, level: number) {
  if (goal === "tone") return { sets: level === 0 ? 2 : 3, reps: 15, rest: 45, note: "Slow: 4 s down, 2 s hold, 1 s up" };
  if (goal === "strength") return level === 0 ? { sets: 3, reps: 8, rest: 90, note: "Smooth and controlled; add weight when all sets feel easy" } : { sets: 4, reps: 6, rest: 120, note: "Heavy but clean; stop 1–2 reps before failing" };
  return { sets: 3, reps: 10, rest: 75, note: "Last 2 reps of each set should feel hard" };
}

export function itemFor(e: Exercise, a: Pick<CoachAnswers, "goal" | "level" | "max">): Item {
  const s = scheme(a.goal, a.level);
  if (isTimed(e)) return { exId: e.id, sets: s.sets, reps: a.level === 0 ? 30 : 45, weight: "", timed: true };
  const base = BASE[e.equipment];
  let w = base ? base[a.level] * (isSmall(e) ? 0.5 : 1) * (a.goal === "strength" ? 1.2 : a.goal === "tone" ? 0.8 : 1) : 0;
  if (a.max && w > a.max) w = a.max;
  const weight = w ? String(Math.max(5, Math.round(w / 5) * 5)) : "";
  return { exId: e.id, sets: s.sets, reps: s.reps + (isSmall(e) && a.goal === "strength" ? 4 : 0), weight, timed: false };
}

/** About how long a list takes, in minutes: work + rests + 5 min warm-up. */
export function minutes(items: Item[], goal: CoachGoal, level: number, warm = false) {
  const rest = scheme(goal, level).rest;
  const secs = items.reduce((n, it) => n + it.sets * ((it.timed ? it.reps : it.reps * 4) + rest) + 30, 0);
  return Math.round(secs / 60) + (warm ? 5 : 0);
}

/** How many moves fit in the time. */
export function countFor(mins: number, goal: CoachGoal, level: number) {
  const s = scheme(goal, level);
  const perMove = (s.sets * (s.reps * 4 + s.rest) + 30) / 60;
  return Math.max(2, Math.min(10, Math.round((mins - 5) / perMove)));
}

// ---------- Picking ----------
const FULL_ROUND: [BodyPart, string][] = [
  ["Legs", "Quads"], ["Chest", "Press"], ["Back", "Rows"], ["Glutes", "Bridge & thrust"], ["Shoulders", "Press"], ["Core", "Bracing"],
  ["Back", "Lats"], ["Legs", "Hamstrings"], ["Core", "Front abs"], ["Full body", "Cardio"],
];

/** n moves across the parts, each part's focuses in turn (biceps, triceps, biceps…). `seed` shuffles the picks. */
export function pickItems(parts: BodyPart[], n: number, a: CoachAnswers, seed = 0, avoid: string[] = []): Item[] {
  const per = parts.map((_, i) => Math.floor(n / parts.length) + (i < n % parts.length ? 1 : 0));
  const out: Item[] = [];
  parts.forEach((part, pi) => {
    // Full body = one main move from each area, in a trainer's order (owner, Dec 9: not just burpees and jacks).
    if (part === "Full body") {
      for (let k = 0, j = 0; k < per[pi] && j < FULL_ROUND.length * 2; j++) {
        const [p2, f] = FULL_ROUND[j % FULL_ROUND.length];
        const opts = options(p2, f, a).filter((e) => !out.some((it) => it.exId === e.id));
        if (!opts.length) continue;
        const fresh = opts.filter((e) => !avoid.includes(e.id));
        const pool = fresh.length ? fresh : opts;
        out.push(itemFor(pool[seed % pool.length], a));
        k++;
      }
      return;
    }
    const fs = PICK[part] ?? FOCUSES[part];
    const used = new Set<string>();
    for (let k = 0; k < per[pi]; k++) {
      // Try the focus in turn, then any focus that still has a move left.
      const tryOrder = [fs[k % fs.length], ...fs];
      let got: Exercise | undefined;
      for (const f of tryOrder) {
        const opts = options(part, f, a).filter((e) => !used.has(e.id));
        if (!opts.length) continue;
        const fresh = opts.filter((e) => !avoid.includes(e.id));
        const pool = fresh.length ? fresh : opts;
        got = pool[(seed + k) % pool.length];
        break;
      }
      if (!got) break;
      used.add(got.id);
      out.push(itemFor(got, a));
    }
  });
  return out;
}

/** Spread the parts over the days so nothing is trained two days running when that can be avoided. */
export function splitWeek(parts: BodyPart[], days: number): BodyPart[][] {
  if (parts.length >= days) {
    const out: BodyPart[][] = Array.from({ length: days }, () => []);
    // Pair parts that go together (push, pull, lower) where possible.
    const order = [...parts].sort((x, y) => GROUP[x] - GROUP[y]);
    order.forEach((p, i) => out[Math.floor((i * days) / order.length)].push(p));
    return out;
  }
  return Array.from({ length: days }, (_, i) => [parts[i % parts.length]]);
}
const GROUP: Record<BodyPart, number> = { Chest: 0, Shoulders: 1, Arms: 2, Back: 3, Legs: 4, Glutes: 5, Core: 6, "Full body": 7 };

const PATTERN: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

export function buildPlan(a: CoachAnswers, today: string, monday: string): DayPlan[] {
  const n = a.count ?? countFor(a.mins, a.goal, a.level);
  if (!a.parts.length) return [];
  if (a.span === "day") return [{ date: today, parts: a.parts, items: pickItems(a.parts, n, a) }];
  const start = a.start === "today" ? today : monday;
  const split = splitWeek(a.parts, a.days);
  const seen: string[] = [];
  return split.map((parts, i) => {
    const items = pickItems(parts, n, a, i, seen);
    seen.push(...items.map((it) => it.exId));
    return { date: addDays(start, PATTERN[a.days][i]), parts, items };
  });
}

// ---------- Coach's notes ----------
export type Tip = { text: string; adds: { label: string; id: string }[] };

const lower = (x: string) => x.toLowerCase();
const listing = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} or ${xs[xs.length - 1]}`);

/** Notes, not orders (owner, Dec 9): say what the moves cover ("These 3 arms moves all work biceps") and offer the
 * other areas as optional adds (triceps, forearms, shoulders), because a biceps-only day may be on purpose. */
export function tips(items: Item[], parts: BodyPart[], a: CoachAnswers): Tip[] {
  const out: Tip[] = [];
  const inList = (id: string) => items.some((it) => it.exId === id);
  for (const part of parts) {
    const mine = items.map((it) => ex(it.exId)).filter((e) => e.body_part === part);
    if (mine.length < 2) continue;
    const count: Record<string, number> = {};
    for (const e of mine) count[focusOf(e)] = (count[focusOf(e)] ?? 0) + 1;
    const [top, n] = Object.entries(count).sort((x, y) => y[1] - x[1])[0];
    const missing = FOCUSES[part].filter((f) => !count[f]);
    if (!missing.length || n < 2) continue;
    const adds: Tip["adds"] = [];
    for (const f of missing) {
      const e = options(part, f, a).find((o) => !inList(o.id));
      if (e) adds.push({ label: `${f}: ${e.name}`, id: e.id });
    }
    for (const np of nearParts(part)) {
      if (parts.includes(np)) continue;
      const e = options(np, null, a).find((o) => !inList(o.id));
      if (e) adds.push({ label: `${np}: ${e.name}`, id: e.id });
    }
    const what = n === mine.length ? `These ${n} ${lower(part)} exercises all work ${lower(top)}.` : `${n} of your ${mine.length} ${lower(part)} exercises work ${lower(top)}; nothing works ${listing(missing.map(lower))} yet.`;
    const areas = [...missing, ...nearParts(part).filter((np) => !parts.includes(np))].map(lower);
    out.push({ text: `${what} That's fine if it's the plan.${adds.length ? ` To work more of the ${part === "Arms" ? "arm" : lower(part)}, you could add ${listing(areas)}:` : ""}`, adds });
  }
  if (a.span === "day" && parts.length === 1 && parts[0] !== "Core" && items.length >= 5 && !items.some((it) => ex(it.exId).body_part === "Core")) {
    const core = options("Core", "Bracing", a)[0];
    if (core) out.push({ text: "Got a few minutes left? A core exercise at the end helps every lift.", adds: [{ label: core.name, id: core.id }] });
  }
  return out;
}

export function weekTips(plan: DayPlan[]): string[] {
  const out: string[] = [];
  for (let i = 1; i < plan.length; i++) {
    const both = plan[i].parts.filter((p) => plan[i - 1].parts.includes(p) && p !== "Core");
    const gap = (Date.parse(plan[i].date) - Date.parse(plan[i - 1].date)) / 864e5;
    if (both.length && gap === 1) out.push(`${both.join(" and ")} two days running: muscles grow on rest days. Add another body part so they can alternate, or keep it light on day 2.`);
  }
  if (plan.length && new Set(plan.flatMap((p) => p.parts)).size === 1 && plan.length >= 3) out.push(`Only ${plan[0].parts[0].toLowerCase()} all week. Adding one more body part lets each one rest between sessions.`);
  return [...new Set(out)];
}

// ---------- Saving ----------
export function dayName(parts: BodyPart[]) {
  if (parts.length === 1) return parts[0] === "Full body" ? "Full body" : `${parts[0]} day`;
  return parts.join(" + ");
}

export function toWorkoutFromPlan(p: DayPlan, a: CoachAnswers, status: Workout["status"]): Workout {
  const s = scheme(a.goal, a.level);
  const blocks: Block[] = [];
  for (const it of p.items) {
    const e = ex(it.exId);
    const we: WorkoutExercise = {
      uid: uid(), exerciseId: e.id, name: e.name, equipment: e.equipment, kind: it.timed ? "timed" : "reps", rest: s.rest,
      sets: Array.from({ length: it.sets }, () => ({ done: false, target: it.reps, weight: it.weight })),
    };
    const last = blocks[blocks.length - 1];
    if (last && last.part === e.body_part) last.exercises.push(we);
    else blocks.push({ uid: uid(), part: e.body_part, exercises: [we] });
  }
  const now = Date.now();
  return {
    id: uid(), name: dayName(p.parts), kind: dayName(p.parts), date: p.date, status, createdAt: now, elapsedMs: 0,
    startedAt: status === "in_progress" ? now : undefined, runningSince: status === "in_progress" ? now : undefined,
    blocks, noWarmup: a.warmup.length === 0,
    extras: a.warmup.map((n) => ({ uid: uid(), name: n, details: WARMUPS.find((x) => x.name === n)?.details ?? "", where: "warmup" as const, done: false })),
    note: "", // the person's own "How did it go?" note; the coach's tips stay on the plan screen
  };
}

export const exerciseById = ex;
