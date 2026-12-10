// Body parts (owner, Dec 9): one colour, figure and line per part, used everywhere: the Builder's puzzle pieces,
// a workout's sections, the day summary, the "Browse by: Body part" cards and each part's page. Arms is always red,
// Legs always blue, and so on, so the same thing looks the same wherever you meet it.
import { STARTER } from "./workouts";
import { LIBRARY, areaScore, partScore, type AreaKey, type Fit, type LibWorkout } from "./library";
import type { Block, BodyPart } from "./types";

export type PartInfo = { part: BodyPart; color: string; to: string; fig: string; line: string; area?: AreaKey };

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
const HIIT_COLOR = "#F2F4F0";
const RUN_COLOR = "#2BD9FF";

export const partInfo = (p: string) => PARTS.find((x) => x.part.toLowerCase() === p.toLowerCase());

/** The one colour for a section: by its body part (a run and HIIT have their own). */
export function partColor(part: string, from?: string): string {
  if (from === "Run") return RUN_COLOR;
  if (part === "HIIT") return HIIT_COLOR;
  return partInfo(part)?.color ?? "#B7F43C";
}
export const blockTint = (b: Pick<Block, "part" | "from">) => partColor(b.part, b.from);

/** Ready-made workouts for this part, best first: ones tagged for it (`parts`), then by how many moves work it.
 * Full body = workouts that hit 3+ areas. Shoulders and arms are scored on their own (owner, Dec 9). */
export function workoutsFor(part: BodyPart, fit: Fit): LibWorkout[] {
  const tagged = (w: LibWorkout) => (w.parts?.includes(part) ? 100 : 0);
  if (part === "Full body") {
    const keys: AreaKey[] = ["chest", "back", "arms", "legs", "glutes", "core"];
    return LIBRARY.map((w) => ({ w, n: tagged(w) + keys.filter((k) => areaScore(w, k, fit) > 0).length })).filter((x) => x.n >= 3).sort((a, b) => b.n - a.n).map((x) => x.w);
  }
  const min = part === "Chest" || part === "Back" || part === "Shoulders" ? 1 : 2;
  return LIBRARY.map((w) => ({ w, n: tagged(w) + partScore(w, part, fit) })).filter((x) => x.n >= min).sort((a, b) => b.n - a.n).map((x) => x.w);
}

export const exerciseCount = (part: BodyPart) => (part === "Full body" ? STARTER.length : STARTER.filter((e) => e.body_part === part).length);

/** Old "Target an area" links (?area=arms) → the body part page. */
export const AREA_TO_PART: Record<string, BodyPart> = { core: "Core", chest: "Chest", arms: "Arms", back: "Back", legs: "Legs", glutes: "Glutes" };
