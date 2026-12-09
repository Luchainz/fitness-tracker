// Journal helpers (3.8). An entry's body weight is also that day's weigh-in for the weight goal (3.11).
import { duration } from "./dates";
import { uid } from "./store";
import type { Data, JournalEntry, Workout } from "./types";
import { elapsedSeconds } from "./workouts";

export const FEELINGS = ["", "😫", "😕", "🙂", "💪", "🔥"];

export function blankEntry(date: string): JournalEntry {
  return { date, meals: [{ uid: uid(), cat: "breakfast", time: "", text: "" }], notes: "", updatedAt: 0 };
}

export const hasContent = (e: JournalEntry) =>
  !!(e.sleepMin || e.weight || e.wake || e.notes.trim() || e.meals.some((m) => m.text.trim()) || e.diet || e.feel);

export const workoutLength = (w: Workout) => duration(elapsedSeconds(w));

/** Weigh-ins from the journal, oldest first. */
export function weighIns(d: Data): { date: string; y: number }[] {
  return Object.values(d.journal)
    .filter((e) => typeof e.weight === "number" && e.weight > 0)
    .map((e) => ({ date: e.date, y: e.weight as number }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}
