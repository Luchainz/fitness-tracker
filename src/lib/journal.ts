// Journal helpers (3.8). An entry's body weight is also that day's weigh-in for the weight goal (3.11).
import { duration } from "./dates";
import type { Data, JournalEntry, Workout } from "./types";
import { elapsedSeconds } from "./workouts";

export const FEELINGS = ["", "😫", "😕", "🙂", "💪", "🔥"];

export function blankEntry(date: string): JournalEntry {
  return { date, meals: [], notes: "", updatedAt: 0 };
}

/** Quick check-in (owner, Dec 9): log the day in two taps so you can get off your phone. */
export const MOODS = [
  { v: 5, e: "🔥", t: "Great" }, { v: 4, e: "💪", t: "Good" }, { v: 3, e: "🙂", t: "Okay" }, { v: 2, e: "😕", t: "Hard" }, { v: 1, e: "😫", t: "Rough" },
];
export const DAY_TAGS = [
  "Easy day", "Hard day", "Slept well", "Slept badly", "Lots of energy", "Tired", "Sore", "Stressed", "Calm", "Ate well", "Drank enough water", "Rest day",
];

export const hasContent = (e: JournalEntry) =>
  !!(e.sleepMin || e.weight || e.wake || e.notes.trim() || e.meals.some((m) => m.text.trim()) || e.diet || e.feel || e.mood || e.tags?.length);

export const workoutLength = (w: Workout) => duration(elapsedSeconds(w));

/** Weigh-ins from the journal, oldest first. */
export function weighIns(d: Data): { date: string; y: number }[] {
  return Object.values(d.journal)
    .filter((e) => typeof e.weight === "number" && e.weight > 0)
    .map((e) => ({ date: e.date, y: e.weight as number }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}
