// Filtering and sorting ready-made workouts (owner, Dec 9): the groups for the Filter sheet, "Fits my place"
// (every move needs only what that place has, before any swaps), and the sorts.
import type { Group, Pick } from "@/components/FilterSheet";
import { CATEGORIES, GOAL_FILTERS, placesOf, plan, type Fit, type LibWorkout } from "./library";
import { matchExercise, parseMove } from "./moves";
import { PARTS, workoutsFor } from "./parts";
import type { BodyPart, Data, Exercise } from "./types";
import { placeFits } from "./places";
import { STARTER } from "./workouts";

export const WORKOUT_SORTS = ["Best for you", "Shortest first", "Longest first", "Not done yet", "Most done by me", "A to Z"];

export function workoutGroups(d: Data, hide: ("cats" | "parts")[] = []): Group[] {
  return [
    ...(hide.includes("cats") ? [] : [{ key: "cats", title: "Category", options: CATEGORIES.map((c) => [c.key, c.name] as [string, string]) }]),
    ...(hide.includes("parts") ? [] : [{ key: "parts", title: "Body part", options: PARTS.map((p) => [p.part, p.part] as [string, string]) }]),
    { key: "goals", title: "Goal", options: GOAL_FILTERS.map((g) => [g.key, g.label] as [string, string]) },
    { key: "time", title: "Time", options: [["short", "25 min or less"], ["mid", "30–45 min"], ["long", "45+ min"]] },
    { key: "place", title: "Fits my place", note: "Only workouts you can do with what's there, no swaps needed. Change what's at each place in More → Where I train.", options: placesOf(d).map((p) => [p.id, `Fits ${p.name}`] as [string, string]) },
    { key: "gear", title: "Equipment", options: [["none", "No equipment"], ["home", "At home"], ["gym", "Full gym"]] },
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
  const goalCats = new Set(GOAL_FILTERS.filter((g) => (s.goals ?? []).includes(g.key)).flatMap((g) => g.cats));
  const places = placesOf(d).filter((pl) => (s.place ?? []).includes(pl.id));
  const out = list.filter((w) => {
    if (s.cats?.length && !s.cats.includes(w.cat)) return false;
    if (partSets.length && !partSets.some((ps) => ps.has(w.key))) return false;
    if (s.goals?.length && !goalCats.has(w.cat)) return false;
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
