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

/**
 * A typed time → "HH:MM" (owner, Dec 10: "if I write 510 it's 5:10"). "10:30pm", "1030", "22:30", "510", "7".
 * Without am/pm, a bedtime from 6 to 11 is evening and 12 is midnight; a wake-up is morning (12 is noon).
 */
export function parseClock(text: string, kind: "bed" | "wake"): string | null {
  const m = /^(\d{1,2})(?::?(\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(text.trim().replace(/\s+/g, " "));
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (h > 23 || min > 59) return null;
  const ap = m[3]?.toLowerCase();
  if (ap) { if (h > 12 || h === 0) return null; h = ap === "p" ? (h % 12) + 12 : h % 12; }
  else if (h <= 12) {
    if (kind === "bed") h = h >= 6 && h <= 11 ? h + 12 : h === 12 ? 0 : h;
    else h = h === 12 ? 12 : h;
  }
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** Minutes asleep from bedtime to wake-up, across midnight. */
export function sleepBetween(bed: string, woke: string): number {
  const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const d = (toMin(woke) - toMin(bed) + 1440) % 1440;
  return d === 0 ? 1440 : d;
}
