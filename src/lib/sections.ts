// Whole sections of a workout (owner, Dec 12): warm-up, each body-part section and the cool-down can be swapped as a
// whole, moved, removed or added. Used by the workout page's ⋯ menus and by Giddit ("drop the warm-up", "swap legs").
import { buildChatPlan, planWorkout } from "./assistant";
import { uid } from "./store";
import { WARMUPS, findExercise } from "./workouts";
import type { Block, BlockPart, BodyPart, Data, Extra, Workout, WorkoutExercise } from "./types";

export const COOLDOWNS: { name: string; details: string }[] = [
  { name: "Stretching", details: "5–10 min · legs, hips, chest, shoulders" },
  { name: "Easy walk", details: "5 min" },
  { name: "Foam roll", details: "5 min" },
  { name: "Leg stretches", details: "5 min · quads, hamstrings, glutes, calves" },
  { name: "Upper-body stretches", details: "5 min · chest, lats, shoulders, arms" },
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

export const sectionTitle = (b: Block) => (b.from === "Cardio" || b.from === "Circuit" ? b.from : `${b.part}${b.from ? ` · ${b.from}` : ""}`);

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
/** Drag a part to a new place (owner, Dec 15). Remembers the recommended order the first time, so it can be reset. */
export function placeSection(w: Workout, buid: string, to: number): void {
  const i = w.blocks.findIndex((x) => x.uid === buid);
  if (i < 0 || to < 0 || to >= w.blocks.length || to === i) return;
  if (!w.recOrder) w.recOrder = w.blocks.map((b) => b.uid);
  const [b] = w.blocks.splice(i, 1);
  w.blocks.splice(to, 0, b);
}
/** Back to Giddit's recommended order (parts added since stay at the end). */
export function resetOrder(w: Workout): void {
  const rec = w.recOrder;
  if (!rec) return;
  const at = (uid: string) => { const k = rec.indexOf(uid); return k < 0 ? 1e6 : k; };
  w.blocks.sort((a, b) => at(a.uid) - at(b.uid));
  delete w.recOrder;
}
export const reordered = (w: Workout) => !!w.recOrder && w.recOrder.join() !== w.blocks.filter((b) => w.recOrder!.includes(b.uid)).map((b) => b.uid).join();

/** One part per muscle (owner, Dec 15: "Glutes shows up twice"): parts with the same name join the first one. HIIT,
 *  cardio and parts logged with a friend keep their own card. Returns true when anything merged. */
export function mergeSameParts(blocks: Block[]): boolean {
  let merged = false;
  for (let i = 0; i < blocks.length; i++) {
    const a = blocks[i];
    if (a.part === "HIIT" || a.from === "Cardio" || a.partner) continue;
    for (let j = blocks.length - 1; j > i; j--) {
      const b = blocks[j];
      if (b.part !== a.part || (b.from ?? "") !== (a.from ?? "") || b.partner) continue;
      const have = new Set(a.exercises.map((e) => e.exerciseId));
      a.exercises.push(...b.exercises.filter((e) => !have.has(e.exerciseId)));
      blocks.splice(j, 1);
      merged = true;
    }
  }
  return merged;
}

export function addSection(d: Data, w: Workout, part: BlockPart | "Cardio", opts: { cardio?: string; at?: "start" | "end" } = {}): void {
  let b: Block;
  if (part === "Cardio") { const c = CARDIO.find((x) => x.name === opts.cardio) ?? CARDIO[0]; b = cardioBlock(c.name, c.secs); }
  else if (part === "HIIT") return;
  else {
    const avoid = w.blocks.flatMap((x) => x.exercises.map((e) => e.exerciseId));
    b = { uid: uid(), part, exercises: freshMoves(d, part, 3, avoid) };
    // Already a part for this muscle: add the moves to it instead of a second card.
    const same = w.blocks.find((x) => x.part === part && !x.from && !x.partner);
    if (same) { same.exercises.push(...b.exercises); return; }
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
type Area = "lower" | "upper" | "mixed";
const areaOf = (parts: string[]): Area => {
  const lower = parts.some((p) => p === "Legs" || p === "Glutes"), upper = parts.some((p) => ["Chest", "Back", "Shoulders", "Arms"].includes(p));
  return lower && !upper ? "lower" : upper && !lower ? "upper" : "mixed";
};
const named = (list: { name: string; details: string }[], names: string[]) => names.map((n) => list.find((x) => x.name === n)).filter((x): x is { name: string; details: string } => !!x);

/** Warm-ups that fit the body parts you train (owner, Dec 15: "a lower-body warm-up for legs"), best first. */
export function warmupsFor(parts: string[]): { name: string; details: string }[] {
  const a = areaOf(parts);
  return named(WARMUPS, a === "lower" ? ["Bike", "Leg swings & squats", "Stairs"] : a === "upper" ? ["Dynamic stretches", "Band pull-aparts & push-ups", "Rowing machine"] : ["Treadmill", "Dynamic stretches", "Jump rope", "Rowing machine"]);
}
/** Cool-downs that fit the body parts you trained, best first. The first names what you trained. */
export function cooldownsFor(parts: string[]): { name: string; details: string }[] {
  const a = areaOf(parts);
  const list = [...new Set(parts.filter((p) => p !== "HIIT" && p !== "Full body"))].map((p) => p.toLowerCase());
  const own = { name: "Stretching", details: `5 min · ${list.length ? list.join(", ") : "legs, hips, chest, shoulders"}` };
  return [own, ...named(COOLDOWNS, a === "lower" ? ["Foam roll", "Easy walk"] : a === "upper" ? ["Foam roll", "Easy walk"] : ["Foam roll", "Easy walk"])];
}

/** Swap the warm-up or cool-down for the next one that fits the same body parts. */
export function swapExtras(w: Workout, where: Extra["where"]): void {
  const parts = w.blocks.map((b) => b.part as string);
  const list = where === "warmup" ? warmupsFor(parts) : cooldownsFor(parts);
  const cur = ofWhere(w, where)[0]?.name;
  const i = list.findIndex((x) => x.name === cur);
  setExtras(w, where, [list[(i + 1) % list.length]]);
}

/** A warm-up that fits the day (owner, Dec 15: Build my own adds one for you, swap or remove it). Leg days get the
 *  bike, upper days dynamic stretches, mixed days a brisk treadmill walk. */
export function autoWarmup(parts: string[]): { name: string; details: string } {
  return warmupsFor(parts)[0] ?? WARMUPS[0];
}
/** A cool-down that names what you trained: "Stretching · 5 min · chest, arms". */
export function autoCooldown(parts: string[]): { name: string; details: string } {
  return cooldownsFor(parts)[0];
}

// Circuits (owner, Dec 16: "one goes to the other and I'm doing 3 sets"): every exercise in a row, then rest, for as
// many rounds as the longest one has sets. One ⋯ row turns it on and off; the parts come back when it's undone.
const canCircuit = (b: Block) => b.part !== "HIIT" && b.from !== "Cardio" && !b.partner;
export const isCircuit = (w: Workout) => w.blocks.some((b) => b.from === "Circuit");
/** Can this workout become one circuit? Two or more exercises outside the cardio and HIIT parts. */
export const circuitable = (w: Workout) => w.blocks.filter(canCircuit).reduce((n, b) => n + b.exercises.length, 0) >= 2;

export function makeCircuit(w: Workout): void {
  const parts = w.blocks.filter(canCircuit);
  const list = parts.flatMap((b) => b.exercises);
  if (list.length < 2) return;
  const rounds = Math.max(...list.map((e) => e.sets.length));
  for (const e of list) {
    e.superset = "A";
    const base = e.sets[e.sets.length - 1] ?? { target: 10, weight: "", done: false };
    e.sets = Array.from({ length: rounds }, (_, k) => e.sets[k] ?? { ...base, done: false });
  }
  const at = w.blocks.indexOf(parts[0]);
  const circuit: Block = { uid: uid(), part: "Full body", from: "Circuit", exercises: list };
  w.blocks = w.blocks.filter((b) => !parts.includes(b));
  w.blocks.splice(at, 0, circuit);
}

/** Back to one part per body part, in the order the exercises were. */
export function undoCircuit(d: Data, w: Workout): void {
  const at = w.blocks.findIndex((b) => b.from === "Circuit");
  if (at < 0) return;
  const out: Block[] = [];
  for (const e of w.blocks[at].exercises) {
    const part = (findExercise(d, e.exerciseId)?.body_part ?? "Full body") as BlockPart;
    let b = out.find((x) => x.part === part);
    if (!b) { b = { uid: uid(), part, exercises: [] }; out.push(b); }
    b.exercises.push({ ...e, superset: undefined });
  }
  w.blocks.splice(at, 1, ...out);
}
