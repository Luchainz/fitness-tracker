// Search by keyword (owner, Dec 12): workouts, exercises, plans, saved, and your past workouts (to do one again).
// No journal or food: only what helps you find a workout.
// Results are grouped by section so a word like "arm" doesn't flood the screen.
import { CATEGORIES, LIBRARY } from "./content/library";
import { PRESETS } from "./content/programs";
import { allExercises } from "./workouts";
import { shortDate } from "./dates";
import type { Data } from "./types";

export type Hit = { title: string; sub: string; href: string };
export type Group = { key: string; label: string; hits: Hit[] };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ");
// Words people use for what the app calls something else ("stretch" → the Mobility & Recovery workouts).
const SYN: Record<string, string[]> = {
  stretch: ["stretch", "mobility", "flexibility"], stretching: ["stretch", "mobility", "flexibility"],
  cardio: ["cardio", "hiit", "running", "run", "conditioning"], abs: ["abs", "core"], booty: ["glute", "booty"],
  injury: ["rebuild", "injury", "rehab", "pain"], hurt: ["rebuild", "injury", "pain"], sore: ["recovery", "soreness", "foam"],
  program: ["plan", "program"], plans: ["plan", "program"],
};
// Words that don't narrow anything down ("a 10 minute stretch for my week").
const STOP = new Set(["a", "an", "the", "for", "my", "me", "and", "or", "to", "of", "in", "on", "with", "some", "i", "want", "need", "minute", "minutes", "min", "mins", "week", "weeks", "day", "days", "workout", "workouts", "quick", "good", "best", "show", "find", "something"]);
/** Every word typed must appear (start of a word), so "arm" finds "Arms" and "arm circles", not "warm-up". */
export function matches(text: string, q: string): boolean {
  const words = norm(q).split(/\s+/).filter((w) => w && !STOP.has(w) && !/^\d+$/.test(w));
  if (!words.length) return false;
  const hay = " " + norm(text).replace(/\s+/g, " ");
  return words.every((w) => (SYN[w] ?? [w]).some((x) => hay.includes(" " + x)));
}
const catText = (key: string) => { const c = CATEGORIES.find((x) => x.key === key); return c ? `${c.name} ${c.line}` : key; };

export function searchAll(d: Data, q: string): Group[] {
  if (!q.trim()) return [];
  const groups: Group[] = [];
  const add = (key: string, label: string, hits: Hit[]) => { if (hits.length) groups.push({ key, label, hits }); };

  add("workouts", "Workouts", LIBRARY.filter((w) => matches(`${w.name} ${w.focus} ${w.cat} ${catText(w.cat)} ${w.format} ${w.equipment}`, q))
    .map((w) => ({ title: w.name, sub: w.focus, href: `/workout/browse/${w.key}` })));

  add("exercises", "Exercises", allExercises(d).filter((e) => matches(`${e.name} ${e.body_part} ${e.target} ${e.secondary.join(" ")} ${e.equipment}`, q))
    .map((e) => ({ title: e.name, sub: `${e.body_part} · ${e.equipment}`, href: `/exercises/${encodeURIComponent(e.id)}` })));

  add("plans", "Plans", PRESETS.map((p, i) => ({ p, i })).filter(({ p }) => matches(`${p[0]} ${p[1]} plan program`, q))
    .map(({ p, i }) => ({ title: p[0], sub: `${p[2]} days a week`, href: `/programs?p=${i}` })));

  const saved: Hit[] = [];
  for (const r of Object.values(d.routines)) if (matches(`${r.name} ${r.kind}`, q)) saved.push({ title: r.name, sub: "Your routine", href: "/saved" });
  for (const k of d.saved) {
    const w = k.startsWith("l:") ? LIBRARY.find((x) => x.key === k.slice(2)) : undefined;
    if (w && matches(`${w.name} ${w.focus} ${w.cat}`, q)) saved.push({ title: w.name, sub: "Saved", href: `/workout/browse/${w.key}` });
  }
  add("saved", "Saved", saved);

  // Your past workouts that had it in them: tap one to open it and do it again.
  const past = Object.values(d.workouts).filter((w) => w.status === "completed" || w.blocks.some((b) => b.exercises.some((e) => e.sets.some((s) => s.done))))
    .filter((w) => matches(`${w.name} ${w.kind} ${w.blocks.flatMap((b) => [b.part, ...b.exercises.map((e) => e.name)]).join(" ")}`, q))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map((w) => ({ title: w.name || "Workout", sub: shortDate(w.date), href: `/workout/${w.id}` }));
  add("past", "Your past workouts", past);
  return groups;
}

/** The top few things in the app for some words, workouts and plans first: what Gid's replies land on. */
export function findHits(d: Data, q: string, n = 3): (Hit & { group: string })[] {
  const order = ["workouts", "plans", "saved", "exercises", "past"];
  return searchAll(d, q).sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
    .flatMap((g) => g.hits.map((h) => ({ ...h, group: g.label }))).slice(0, n);
}
