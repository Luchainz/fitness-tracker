// Whole sections of a workout (owner, Dec 12): warm-up, each body-part section and the cool-down can be swapped as a
// whole, moved, removed or added. Used by the workout page's ⋯ menus and by Giddit ("drop the warm-up", "swap legs").
import { buildChatPlan, planWorkout } from "./assistant";
import { uid } from "./store";
import { WARMUPS } from "./workouts";
import type { Block, BlockPart, BodyPart, Data, Extra, Workout, WorkoutExercise } from "./types";

export const COOLDOWNS: { name: string; details: string }[] = [
  { name: "Stretching", details: "5–10 min · legs, hips, chest, shoulders" },
  { name: "Easy walk", details: "5 min" },
  { name: "Foam roll", details: "5 min" },
];
export const CARDIO = [
  { name: "Run", secs: 600, label: "10-min run" },
  { name: "Bike", secs: 600, label: "10-min bike" },
  { name: "Row", secs: 600, label: "10-min row" },
];

/** Fresh moves for a body part, as many as `n`, avoiding what's already in the workout. */
export function freshMoves(d: Data, part: BodyPart, n: number, avoid: string[] = [], seed = Math.floor(Math.random() * 7)): WorkoutExercise[] {
  const plan = buildChatPlan(d, { name: "", parts: [part], minutes: Math.max(15, n * 7), goal: "muscle" }, seed);
  const items = plan.items.filter((it) => !avoid.includes(it.exId));
  const pick = (items.length >= n ? items : plan.items).slice(0, n);
  return planWorkout(d, { ...plan, items: pick }, "planned").blocks.flatMap((b) => b.exercises);
}

export function cardioBlock(name: string, secs: number): Block {
  return { uid: uid(), part: "Full body", from: "Cardio", exercises: [{ uid: uid(), exerciseId: `move:${name.toLowerCase()}`, name, equipment: "Bodyweight", kind: "timed", rest: 0, sets: [{ done: false, target: secs, weight: "" }] }] };
}

export const sectionTitle = (b: Block) => (b.from === "Cardio" ? "Cardio" : `${b.part}${b.from ? ` · ${b.from}` : ""}`);

export function swapSection(d: Data, w: Workout, buid: string): void {
  const b = w.blocks.find((x) => x.uid === buid);
  if (!b || b.from === "Cardio") return;
  if (b.part === "HIIT") return;
  const avoid = w.blocks.flatMap((x) => x.exercises.map((e) => e.exerciseId));
  const next = freshMoves(d, b.part as BodyPart, Math.max(1, b.exercises.length), avoid);
  if (next.length) b.exercises = next;
}
export function removeSection(w: Workout, buid: string): void { w.blocks = w.blocks.filter((x) => x.uid !== buid); }
export function moveSection(w: Workout, buid: string, dir: -1 | 1): void {
  const i = w.blocks.findIndex((x) => x.uid === buid), j = i + dir;
  if (i < 0 || j < 0 || j >= w.blocks.length) return;
  [w.blocks[i], w.blocks[j]] = [w.blocks[j], w.blocks[i]];
}
export function addSection(d: Data, w: Workout, part: BlockPart | "Cardio", opts: { cardio?: string; at?: "start" | "end" } = {}): void {
  let b: Block;
  if (part === "Cardio") { const c = CARDIO.find((x) => x.name === opts.cardio) ?? CARDIO[0]; b = cardioBlock(c.name, c.secs); }
  else if (part === "HIIT") return;
  else {
    const avoid = w.blocks.flatMap((x) => x.exercises.map((e) => e.exerciseId));
    b = { uid: uid(), part, exercises: freshMoves(d, part, 3, avoid) };
  }
  if (opts.at === "start") w.blocks.unshift(b); else w.blocks.push(b);
}

/** Warm-up and cool-down: the whole list at once. */
const ofWhere = (w: Workout, where: Extra["where"]) => w.extras.filter((x) => x.where === where);
export function setExtras(w: Workout, where: Extra["where"], items: { name: string; details: string }[]): void {
  w.extras = [...w.extras.filter((x) => x.where !== where || x.done), ...items.map((m) => ({ uid: uid(), name: m.name, details: m.details, where, done: false }))];
  if (where === "warmup") delete w.noWarmup;
}
export function removeExtras(w: Workout, where: Extra["where"]): void {
  w.extras = w.extras.filter((x) => x.where !== where);
  if (where === "warmup") w.noWarmup = true;
}
/** Swap the warm-up or cool-down for the next one on the list. */
export function swapExtras(w: Workout, where: Extra["where"]): void {
  const list = where === "warmup" ? WARMUPS : COOLDOWNS;
  const cur = ofWhere(w, where)[0]?.name;
  const i = list.findIndex((x) => x.name === cur);
  setExtras(w, where, [list[(i + 1) % list.length]]);
}
