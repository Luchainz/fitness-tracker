// Body parts (owner, Dec 9): one colour, figure and line per part, used everywhere: the Builder's puzzle pieces,
// a workout's sections, the day summary, the "Browse by: Body part" cards and each part's page. Arms is always red,
// Legs always blue, and so on, so the same thing looks the same wherever you meet it.
import { STARTER } from "./workouts";
import { LIBRARY, areaScore, partScore, type AreaKey, type Fit, type LibWorkout } from "./library";
import type { Block, BodyPart, Exercise } from "./types";

/** Muscle groups (owner, Dec 12, round 24: "by body and muscle groups"): upper, lower, full, then single parts. */
export const MUSCLE_GROUPS = { "Upper body": ["Chest", "Back", "Shoulders", "Arms"], "Lower body": ["Legs", "Glutes"] } as const satisfies Record<string, readonly BodyPart[]>;
export type GroupName = keyof typeof MUSCLE_GROUPS;
export type PartName = BodyPart | GroupName;
/** The single parts inside a part or group. */
export const partsIn = (p: PartName): readonly BodyPart[] => (p in MUSCLE_GROUPS ? MUSCLE_GROUPS[p as GroupName] : [p as BodyPart]);

export type PartInfo = { part: PartName; color: string; to: string; fig: string; line: string; area?: AreaKey };

export const PARTS: PartInfo[] = [
  { part: "Chest", color: "#FF9F43", to: "#4a2504", fig: "0662", line: "Push-ups, presses and flys.", area: "chest" },
  { part: "Back", color: "#4FE0C2", to: "#063d33", fig: "0150", line: "Rows, pull-downs and pull-ups.", area: "back" },
  { part: "Shoulders", color: "#A98BFF", to: "#22124a", fig: "0405", line: "Presses and raises.", area: "arms" },
  { part: "Arms", color: "#FF4D5E", to: "#4a0710", fig: "0294", line: "Curls, extensions and dips.", area: "arms" },
  { part: "Legs", color: "#3D7BFF", to: "#081d4f", fig: "1760", line: "Squats, lunges and hinges.", area: "legs" },
  { part: "Glutes", color: "#F38BD4", to: "#4a0d38", fig: "1409", line: "Bridges, thrusts and kickbacks.", area: "glutes" },
  { part: "Core", color: "#FFD84D", to: "#4a3a04", fig: "0274", line: "Planks, crunches and carries.", area: "core" },
  { part: "Full body", color: "#B7F43C", to: "#1b2a05", fig: "1160", line: "Everything at once." },
];
export const GROUP_INFO: PartInfo[] = [
  { part: "Upper body", color: "#FF7A59", to: "#4a1606", fig: "", line: "Everything above the waist." },
  { part: "Lower body", color: "#2EC4B6", to: "#06302c", fig: "", line: "Legs and glutes." },
];
const HIIT_COLOR = "#F2F4F0";
const RUN_COLOR = "#2BD9FF";

export const partInfo = (p: string) => [...PARTS, ...GROUP_INFO].find((x) => x.part.toLowerCase() === p.toLowerCase());

/** The one colour for a section: by its body part (a run and HIIT have their own). */
export function partColor(part: string, from?: string): string {
  if (from === "Run") return RUN_COLOR;
  if (part === "HIIT") return HIIT_COLOR;
  // Colours mean groups everywhere (owner, Dec 15): upper body red-orange, abs & core gold, lower body blue, full
  // body lime (same as BodyFigure TONES), so section stripes match the body figures and move tiles.
  const g = GROUP_COLOR[part];
  return g ?? partInfo(part)?.color ?? "#B7F43C";
}
const UPPER_C = "#FF8A5C", CORE_C = "#FFD84D", LOWER_C = "#7FB2FF", FULL_C = "#B8F227";
const GROUP_COLOR: Record<string, string> = {
  Chest: UPPER_C, Back: UPPER_C, Shoulders: UPPER_C, Arms: UPPER_C, Biceps: UPPER_C, Triceps: UPPER_C, Forearms: UPPER_C, "Upper body": UPPER_C,
  Core: CORE_C, Legs: LOWER_C, Glutes: LOWER_C, Quads: LOWER_C, Hamstrings: LOWER_C, Calves: LOWER_C, "Lower body": LOWER_C, "Full body": FULL_C,
};
export const blockTint = (b: Pick<Block, "part" | "from">) => partColor(b.part, b.from);

/** Ready-made workouts for this part, best first: ones tagged for it (`parts`), then by how many moves work it.
 * Full body = workouts that hit 3+ areas. Shoulders and arms are scored on their own (owner, Dec 9). */
export function workoutsFor(part: PartName, fit: Fit): LibWorkout[] {
  if (part in MUSCLE_GROUPS) {
    // A group: the best of each part inside it, taking turns, no repeats.
    const lists = partsIn(part).map((p) => workoutsFor(p, fit));
    const out: LibWorkout[] = [];
    for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (l[i] && !out.includes(l[i])) out.push(l[i]);
    return out;
  }
  if (part === "Upper body" || part === "Lower body") return [];
  const tagged = (w: LibWorkout) => (w.parts?.includes(part) ? 100 : 0);
  if (part === "Full body") {
    const keys: AreaKey[] = ["chest", "back", "arms", "legs", "glutes", "core"];
    return LIBRARY.map((w) => ({ w, n: tagged(w) + keys.filter((k) => areaScore(w, k, fit) > 0).length })).filter((x) => x.n >= 3).sort((a, b) => b.n - a.n).map((x) => x.w);
  }
  const min = part === "Chest" || part === "Back" || part === "Shoulders" ? 1 : 2;
  return LIBRARY.map((w) => ({ w, n: tagged(w) + partScore(w, part, fit) })).filter((x) => x.n >= min).sort((a, b) => b.n - a.n).map((x) => x.w);
}

export const exerciseCount = (part: PartName) => (part === "Full body" ? STARTER.length : STARTER.filter((e) => (partsIn(part) as readonly string[]).includes(e.body_part)).length);

/** Old "Target an area" links (?area=arms) → the body part page. */
export const AREA_TO_PART: Record<string, BodyPart> = { core: "Core", chest: "Chest", arms: "Arms", back: "Back", legs: "Legs", glutes: "Glutes" };

// The main muscle, only when it adds something (owner, Dec 12: "chest and pecs aren't the same?"). Pectorals on a
// chest move, delts on a shoulder move, abs on a core move or glutes on a glute move just repeat the body part.
const SAME: Record<string, string[]> = { Chest: ["pectorals", "chest"], Shoulders: ["delts", "shoulders"], Core: ["abs", "core"], Glutes: ["glutes"], Arms: ["arms"], Legs: ["legs"], Back: ["back"] };
const MUSCLE_WORD: Record<string, string> = { "cardiovascular system": "cardio", delts: "shoulders", pectorals: "chest", lats: "lats", abs: "abs" };
export function muscleNote(bodyPart: string, target?: string | null): string {
  const t = (target ?? "").trim().toLowerCase();
  if (!t || (SAME[bodyPart] ?? []).includes(t) || t === bodyPart.toLowerCase()) return "";
  return MUSCLE_WORD[t] ?? t;
}

// The 12 areas (owner, Dec 15): chest, back, shoulders and arms up top (arms = biceps, triceps, forearms), abs & deep
// core in the middle, quads, hamstrings, glutes and calves below. Body parts stay the same everywhere else; these
// are the finer cards in Build my own. A move belongs to an area by its main muscle, and squats, lunges and
// deadlifts also count for the muscle they lean on next (quads or hamstrings), the way a trainer would file them.
export type MuscleArea = { name: string; part: BodyPart; line: string; has: (e: Exercise) => boolean };
const next = (e: Exercise) => (e.secondary?.[0] ?? "").toLowerCase();
const t = (e: Exercise) => (e.target ?? "").toLowerCase();
export const MUSCLES: MuscleArea[] = [
  { name: "Biceps", part: "Arms", line: "Front of the upper arm: curls and pulls.", has: (e) => e.body_part === "Arms" && t(e) === "biceps" },
  { name: "Triceps", part: "Arms", line: "Back of the upper arm: presses and extensions.", has: (e) => e.body_part === "Arms" && (t(e) === "triceps" || (!t(e) && /tricep|dip|pushdown/i.test(e.name))) },
  { name: "Forearms", part: "Arms", line: "Grip and wrist control.", has: (e) => e.body_part === "Arms" && t(e) === "forearms" },
  { name: "Quads", part: "Legs", line: "Front of the thighs: squats, lunges and jumps.", has: (e) => e.body_part === "Legs" && (t(e) === "quads" || (t(e) === "glutes" && ["quadriceps", "quads"].includes(next(e)))) },
  { name: "Hamstrings", part: "Legs", line: "Back of the thighs: curls and hinges.", has: (e) => e.body_part === "Legs" && (t(e) === "hamstrings" || (t(e) === "glutes" && next(e) === "hamstrings")) },
  { name: "Glutes", part: "Glutes", line: "Your biggest muscles: hips, sprints and balance.", has: (e) => e.body_part === "Glutes" || (e.body_part === "Legs" && t(e) === "glutes") },
  { name: "Calves", part: "Legs", line: "Lower legs: walking, running and jumping.", has: (e) => e.body_part === "Legs" && t(e) === "calves" },
];
export const muscle = (name: string) => MUSCLES.find((m) => m.name.toLowerCase() === name.toLowerCase());
