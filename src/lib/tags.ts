// The Master Taxonomy's 3 filter dimensions (owner, Dec 12): every workout is written once and tagged with
// [A] where you can do it, [B] who it suits, [C] body focus and goal. Most tags are worked out from what the workout
// already says (its gear, impact, moves and categories) so nothing has to be typed twice; `pop` on a workout adds
// what can't be worked out (pre/postnatal is only ever set by hand).
import { GOAL_FILTERS, partScore, type CategoryKey, type Fit, type LibWorkout } from "./library";
import type { BodyPart } from "./types";

export type Env = "gym" | "minimal" | "none";
export type Pop = "all" | "youth" | "aging" | "adaptive" | "natal" | "athlete" | "women";
export type Focus = "full" | "upper" | "lower" | "core" | "push" | "pull";

export const ENVS: [Env, string][] = [["gym", "Full gym"], ["minimal", "Some gear"], ["none", "No equipment"]];
// "Seated & adaptive" is paused for now (owner, Dec 15).
export const POPS: [Pop, string][] = [["all", "All levels"], ["youth", "Teens"], ["aging", "Active aging"], ["natal", "Pre & postnatal"], ["women", "Women's focus"], ["athlete", "Athletes"]];
export const FOCUSES: [Focus, string][] = [["full", "Full body"], ["upper", "Upper body"], ["lower", "Lower body"], ["core", "Core"], ["push", "Push"], ["pull", "Pull"]];

const cats = (w: LibWorkout): CategoryKey[] => [w.cat, ...(w.also ?? [])];
const GENTLE: CategoryKey[] = ["lowimpact", "mobility", "yoga", "pilates", "adaptive"];

/** [A] Where: full gym, some gear (dumbbells, kettlebells, bands, a bench or mat), or nothing at all. */
export const envOf = (w: LibWorkout): Env => (w.gear === "gym" ? "gym" : w.gear === "home" ? "minimal" : "none");

/** [B] Who it suits. Every workout fits all levels (it changes with your level), so "all" is always on. */
export function popsOf(w: LibWorkout): Pop[] {
  const c = cats(w);
  const out = new Set<Pop>(["all", ...(w.pop ?? [])]);
  const rebuild = w.key.startsWith("rehab-");
  if (w.seated) out.add("adaptive");
  if (!rebuild && w.impact === "low" && c.some((x) => GENTLE.includes(x))) out.add("aging");
  if (!rebuild && w.gear !== "gym" && !c.includes("lowimpact") && !w.seated) out.add("youth");
  if (c.includes("athletic") || c.includes("cross") || w.key.startsWith("track-")) out.add("athlete");
  return [...out];
}

const FIT: Fit = { level: 1, joints: false, mins: null };
const focusCache = new Map<string, Focus[]>();
/** [C] Body focus, from what its moves work (2+ moves on a part counts). */
export function focusOf(w: LibWorkout): Focus[] {
  const hit = focusCache.get(w.key);
  if (hit) return hit;
  const on = (p: BodyPart) => partScore(w, p, FIT) >= 2 || (w.parts ?? []).includes(p as never);
  const out = new Set<Focus>();
  const upper = (["Chest", "Back", "Shoulders", "Arms"] as BodyPart[]).filter(on);
  const lower = (["Legs", "Glutes"] as BodyPart[]).filter(on);
  if (upper.length) out.add("upper");
  if (lower.length) out.add("lower");
  if (on("Core") || w.cat === "pilates") out.add("core");
  if (on("Chest") || (on("Shoulders") && !on("Back"))) out.add("push");
  if (on("Back")) out.add("pull");
  if ((upper.length && lower.length) || (w.parts ?? []).includes("Full body") || !out.size) out.add("full");
  const list = [...out];
  focusCache.set(w.key, list);
  return list;
}

/** [C] Goal: the 5 primary goals, from its categories. */
export const goalsOf = (w: LibWorkout): string[] => GOAL_FILTERS.filter((g) => cats(w).some((c) => g.cats.includes(c))).map((g) => g.key);

/** Plain words for search ("senior", "prenatal", "bodyweight" find the right workouts). */
export function tagText(w: LibWorkout): string {
  const env = ENVS.find((e) => e[0] === envOf(w))?.[1] ?? "";
  const pops = popsOf(w).map((p) => POPS.find((x) => x[0] === p)?.[1] ?? "").join(" ");
  const extra = [envOf(w) === "none" ? "bodyweight" : "", popsOf(w).includes("aging") ? "senior seniors older" : "", popsOf(w).includes("natal") ? "prenatal postnatal pregnancy" : "", popsOf(w).includes("women") ? "women woman womens glutes booty butt tone toning" : "", popsOf(w).includes("youth") ? "teen teens kids youth" : ""];
  return [env, pops, ...extra, ...detailsOf(w), w.format].join(" ");
}

// ---------- the small details that tell workouts apart (owner, Dec 12: "which body part, what it's doing, cardio
// or timed, the rest that's included… they differentiate each workout from one another") ----------
const isTimed = (a: unknown) => typeof a === "string" && /\d\s*(s|sec|min)\b/i.test(a);

/** What it works, how you count it and the rest built in, in a few short words: ["Back, Arms", "Reps", "2 min rest"]. */
export function detailsOf(w: LibWorkout): string[] {
  const hit = detailCache.get(w.key);
  if (hit) return hit;
  const PARTS: BodyPart[] = ["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core"];
  const scored = PARTS.map((p) => [p, partScore(w, p, FIT) + ((w.parts ?? []).includes(p as never) ? 2 : 0)] as const).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]);
  const full = (w.parts ?? []).includes("Full body") || scored.length >= 4 || (!scored.length);
  const body = full ? "Full body" : scored.slice(0, 2).map(([p]) => p).join(", ");
  const amounts = w.blocks.flatMap((b) => b.items.map((it) => (Array.isArray(it[1]) ? it[1][1] : it[1])));
  const timed = amounts.filter(isTimed).length, reps = amounts.length - timed;
  const how = timed && reps ? "Reps + timed" : timed ? "Timed" : "Reps";
  const cardio = cats(w).some((c) => c === "cardio" || c === "hiit") ? "Cardio" : "";
  const rest = Math.max(0, ...w.blocks.map((b) => b.rest));
  const restWord = rest ? `${rest >= 60 && rest % 60 === 0 ? `${rest / 60} min` : `${rest} s`} rest` : "No rest stops";
  const out = [body, cardio, how, restWord].filter(Boolean);
  detailCache.set(w.key, out);
  return out;
}
const detailCache = new Map<string, string[]>();
