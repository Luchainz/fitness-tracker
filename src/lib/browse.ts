// Filtering and sorting ready-made workouts (owner, Dec 9): the groups for the Filter sheet, "Only what I have"
// (every move needs only your equipment, before any swaps), and the sorts.
import type { Group, Pick } from "@/components/FilterSheet";
import { CATEGORIES, GOAL_FILTERS, OLD_GOAL, fitsCategory, placesOf, plan, type Fit, type LibWorkout } from "./library";
import { matchExercise, parseMove } from "./moves";
import { PARTS, workoutsFor } from "./parts";
import type { BodyPart, Data, Exercise } from "./types";
import { placeFits } from "./places";
import { STARTER } from "./workouts";
import { ENVS, FOCUSES, POPS, envOf, focusOf, goalsOf, popsOf } from "./tags";

export const WORKOUT_SORTS = ["Best for you", "Shortest first", "Longest first", "Not done yet", "Most done by me", "A to Z"];

export function workoutGroups(d: Data, hide: ("cats" | "parts")[] = []): Group[] {
  return [
    ...(hide.includes("cats") ? [] : [{ key: "cats", title: "Category", options: CATEGORIES.map((c) => [c.key, c.name] as [string, string]) }]),
    ...(hide.includes("parts") ? [] : [{ key: "parts", title: "Body part", options: PARTS.map((p) => [p.part, p.part] as [string, string]) }]),
    // The Master Taxonomy filters (owner, Dec 12): found in Filter, never in the way of the main list.
    { key: "goals", title: "Goal", options: GOAL_FILTERS.map((g) => [g.key, g.label] as [string, string]) },
    { key: "env", title: "Where", options: ENVS.map(([k, l]) => [k, l] as [string, string]) },
    { key: "place", title: "What I have", note: "Only workouts you can do with what you have, no swaps needed. Change it in More → Equipment.", options: placesOf(d).map((p) => [p.id, "Only what I have"] as [string, string]) },
    { key: "who", title: "Who it's for", note: "Pre & postnatal: check with your doctor or midwife first.", options: POPS.filter(([k]) => k !== "all").map(([k, l]) => [k, l] as [string, string]) },
    ...(hide.includes("parts") ? [] : [{ key: "focus", title: "Body focus", options: FOCUSES.map(([k, l]) => [k, l] as [string, string]) }]),
    { key: "time", title: "Time", options: [["short", "25 min or less"], ["mid", "30–45 min"], ["long", "45+ min"]] },
    { key: "more", title: "More", options: [["low", "Low impact only"]] },
  ];
}

/** The library exercises a workout's moves need, as written. Named moves (stretches, runs, drills) need nothing. */
const needCache = new Map<string, Exercise[]>();
function needs(w: LibWorkout, fit: Fit): Exercise[] {
  const k = `${w.key}|${fit.level}`;
  if (!needCache.has(k)) {
    const p = plan(w, { ...fit, have: undefined, swaps: undefined, mins: null });
    const out: Exercise[] = [];
    for (const l of p.blocks.flatMap((b) => b.lines)) {
      const id = matchExercise(parseMove(l.text).name).id;
      const e = STARTER.find((x) => x.id === id);
      if (e && e.equipment !== "Bodyweight") out.push(e);
    }
    needCache.set(k, out);
  }
  return needCache.get(k)!;
}

export function filterWorkouts(list: LibWorkout[], p: Pick, fit: Fit, d: Data): LibWorkout[] {
  const s = p.sel;
  const partSets = (s.parts ?? []).map((x) => new Set(workoutsFor(x as BodyPart, fit).map((w) => w.key)));
  const places = placesOf(d).filter((pl) => (s.place ?? []).includes(pl.id));
  const out = list.filter((w) => {
    if (s.cats?.length && !s.cats.some((c) => fitsCategory(w, c))) return false;
    if (partSets.length && !partSets.some((ps) => ps.has(w.key))) return false;
    if (s.goals?.length && !goalsOf(w).some((g) => s.goals!.map((x) => OLD_GOAL[x] ?? x).includes(g))) return false;
    if (s.env?.length && !s.env.includes(envOf(w))) return false;
    if (s.who?.length && !popsOf(w).some((p) => s.who!.includes(p))) return false;
    if (s.focus?.length && !focusOf(w).some((f) => s.focus!.includes(f))) return false;
    if (s.more?.includes("low") && w.impact !== "low") return false;
    if (s.gear?.length && !s.gear.some((g) => (g === "none" ? w.gear === "none" : g === "home" ? w.gear !== "gym" : w.gear === "gym"))) return false;
    if (places.length && !places.some((pl) => needs(w, fit).every((e) => placeFits(pl, e)))) return false;
    if (s.time?.length) {
      const m = plan(w, fit).minutes;
      if (!s.time.some((t) => (t === "short" ? m <= 25 : t === "mid" ? m > 25 && m <= 45 : m > 45))) return false;
    }
    return true;
  });
  const done = (w: LibWorkout) => Object.values(d.workouts).filter((x) => x.libraryId === w.key && x.status === "completed").length;
  const mins = (w: LibWorkout) => plan(w, fit).minutes;
  switch (p.sort) {
    case "Shortest first": return out.sort((a, b) => mins(a) - mins(b));
    case "Longest first": return out.sort((a, b) => mins(b) - mins(a));
    case "Not done yet": return out.sort((a, b) => Number(done(a) > 0) - Number(done(b) > 0));
    case "Most done by me": return out.sort((a, b) => done(b) - done(a));
    case "A to Z": return out.sort((a, b) => a.name.localeCompare(b.name));
    default: return out;
  }
}
