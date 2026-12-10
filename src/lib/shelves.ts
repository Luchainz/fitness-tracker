// Shelves (owner, Dec 10): one rule per shelf, used by both the shelf row (first 8) and its "›" page
// (/workout/browse?shelf=<key>, every match). So "Quick hits · 20 min or less" opens a list of exactly those, and the
// page doesn't carry over filters from other visits.
import { LIBRARY, plan, type Fit, type LibWorkout } from "./library";
import type { Data } from "./types";

export type ShelfKey = "quick" | "calm" | "start" | "again";
export type ShelfDef = { key: ShelfKey; title: string; line: string; beginner?: boolean };

export const SHELVES: Record<ShelfKey, ShelfDef> = {
  quick: { key: "quick", title: "Quick hits · 20 min or less", line: "Every workout here takes 20 minutes or less at your level." },
  calm: { key: "calm", title: "Pilates, yoga & stretch", line: "Pilates, yoga, mobility and recovery." },
  start: { key: "start", title: "New to training? Start here", line: "Beginner versions, 25 minutes or less, easy on joints first.", beginner: true },
  again: { key: "again", title: "Jump back in", line: "Ready-made workouts you've done, newest first." },
};

/** Which week of the year (Mon start): "New this week" turns over every Monday. */
export function weekNumber(date = new Date()): number {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day + 3);
  const first = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d.getTime() - first.getTime()) / 864e5 - 3 + ((first.getDay() + 6) % 7)) / 7);
}

/** The fit a shelf shows minutes and level with (Start here shows the beginner version). */
export const shelfFit = (key: ShelfKey, fit: Fit): Fit => (SHELVES[key].beginner ? { ...fit, level: 0 } : fit);

/** Take turns across categories (owner, Dec 10: not five Mobility cards in a row), keeping each category's order. */
function mix(list: LibWorkout[]): LibWorkout[] {
  const by = new Map<string, LibWorkout[]>();
  for (const w of list) by.set(w.cat, [...(by.get(w.cat) ?? []), w]);
  const out: LibWorkout[] = [];
  const queues = [...by.values()];
  while (queues.some((q) => q.length)) for (const q of queues) { const w = q.shift(); if (w) out.push(w); }
  return out;
}

/** Every workout on a shelf, in shelf order. */
export function shelfList(key: ShelfKey, d: Data, fit: Fit): LibWorkout[] {
  const f = shelfFit(key, fit);
  const mins = (w: LibWorkout) => plan(w, f).minutes;
  switch (key) {
    case "quick": return mix(LIBRARY.filter((w) => mins(w) <= 20).sort((a, b) => mins(a) - mins(b)));
    case "calm": return LIBRARY.filter((w) => w.cat === "pilates" || w.cat === "yoga" || w.cat === "mobility");
    case "start": return LIBRARY.filter((w) => mins(w) <= 25).sort((a, b) => (a.impact === "low" ? 0 : 1) - (b.impact === "low" ? 0 : 1) || mins(a) - mins(b));
    case "again": {
      const done = Object.values(d.workouts).filter((w) => w.libraryId && w.status === "completed").sort((a, b) => (a.date < b.date ? 1 : -1));
      return [...new Set(done.map((w) => w.libraryId!))].map((k) => LIBRARY.find((w) => w.key === k)).filter((w): w is LibWorkout => !!w);
    }
  }
}
