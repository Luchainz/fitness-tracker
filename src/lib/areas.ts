// One exercises list per area (owner, Dec 15), shared by Build my own and the Workouts find box.
import { muscle, partInfo, partsIn, type PartName } from "./parts";
import type { Exercise } from "./types";

const NAME: Record<string, string> = { Core: "Abs & core" };
const label = (n: string) => NAME[n] ?? n;
// One moves page for every area (owner, Dec 15: one way to show the same thing): a muscle (Biceps), a body part
// (Chest) or a whole group (All upper body) all open here with their moves; ready-made workouts live in Find a workout.
const LINE: Record<string, string> = {
  Core: "Abs and deep core: they brace your spine.", Back: "Upper, mid and lower back: rows and pulls.",
  Shoulders: "Front, side and rear delts: presses and raises.", Chest: "Pushing: presses, push-ups and flys.",
};
const UPPER = new Set(["Chest", "Back", "Shoulders", "Arms"]);
export type Area = { name: string; line: string; has: (e: Exercise) => boolean; up: string };
/** Moves whose main job is this area first (owner, Dec 15 walkthrough: a glutes list should open on hip thrusts
 *  and bridges, not squats), then the big moves that also work it. */
export function sortArea(list: Exercise[], n: string): Exercise[] {
  const main = (e: Exercise) => (n === "Glutes" ? e.body_part === "Glutes" : (e.target ?? "").toLowerCase() === n.toLowerCase());
  return [...list.filter(main), ...list.filter((e) => !main(e))];
}
export function areaFor(n: string): Area | undefined {
  const m = muscle(n);
  if (m) return { name: m.name, line: m.line, has: m.has, up: m.part === "Arms" ? "Arms" : "Lower body" };
  if (n === "Upper body" || n === "Lower body" || n === "Arms") return { name: `All ${n.toLowerCase()}`, line: `The best exercises for each area. Search for the rest.`, has: (e) => (partsIn(n as PartName) as readonly string[]).includes(e.body_part), up: n === "Arms" ? "Arms" : n };
  const p = partInfo(n);
  if (!p || !["Chest", "Back", "Shoulders", "Core"].includes(n)) return undefined;
  return { name: label(n), line: LINE[n] ?? p.line, has: (e) => e.body_part === n, up: UPPER.has(n) ? "Upper body" : "" };
}

