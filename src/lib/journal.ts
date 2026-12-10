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

// ---------- Day logs (owner, Dec 10): every item keeps each entry with its time ----------
export type LogKind = "steps" | "weight" | "mood" | "notes";
type Row = { uid: string; time: string };
const newId = () => Math.random().toString(36).slice(2, 10);
const byTime = <T extends Row>(xs: T[]) => [...xs].sort((a, b) => (a.time || "").localeCompare(b.time || ""));

/** Older entries (one value, no log) become a one-entry log, so nothing logged before is lost. */
function migrate(e: JournalEntry) {
  if (!e.stepsLog && e.steps) e.stepsLog = [{ uid: newId(), time: e.times?.steps ?? "", n: e.steps }];
  if (!e.weightLog && e.weight) e.weightLog = [{ uid: newId(), time: e.times?.weight ?? "", lb: e.weight }];
  if (!e.moodLog && e.mood) e.moodLog = [{ uid: newId(), time: e.times?.mood ?? "", v: e.mood }];
  if (!e.noteLog && e.notes?.trim()) e.noteLog = [{ uid: newId(), time: "", text: e.notes.trim() }];
}
/** The day's summary values follow the logs: the latest steps, weight and mood; all notes joined. */
function sync(e: JournalEntry) {
  const last = <T extends Row>(xs?: T[]) => (xs?.length ? byTime(xs)[xs.length - 1] : undefined);
  const s = last(e.stepsLog), w = last(e.weightLog), m = last(e.moodLog);
  e.steps = s?.n; e.weight = w?.lb; e.mood = m?.v;
  e.times = { ...(e.times ?? {}), steps: s?.time || undefined, weight: w?.time || undefined, mood: m?.time || undefined };
  e.notes = byTime(e.noteLog ?? []).map((x) => x.text).join("\n\n");
}
export function logValue(e: JournalEntry, kind: LogKind, value: number | string, time: string) {
  migrate(e);
  const uid = newId();
  if (kind === "steps") e.stepsLog = [...(e.stepsLog ?? []), { uid, time, n: Math.round(Number(value)) }];
  if (kind === "weight") e.weightLog = [...(e.weightLog ?? []), { uid, time, lb: Math.round(Number(value) * 10) / 10 }];
  if (kind === "mood") e.moodLog = [...(e.moodLog ?? []), { uid, time, v: Number(value) }];
  if (kind === "notes") e.noteLog = [...(e.noteLog ?? []), { uid, time, text: String(value).trim() }];
  sync(e);
}
/** Weight and steps (owner, Dec 10: "only input when we want to change it, time doesn't matter"): one value a day. */
export function setValue(e: JournalEntry, kind: "steps" | "weight", value: number) {
  if (kind === "steps") e.stepsLog = value > 0 ? [{ uid: newId(), time: "", n: Math.round(value) }] : [];
  else e.weightLog = value > 0 ? [{ uid: newId(), time: "", lb: Math.round(value * 10) / 10 }] : [];
  sync(e);
}
export function removeLog(e: JournalEntry, kind: LogKind, uid: string) {
  migrate(e);
  if (kind === "steps") e.stepsLog = e.stepsLog?.filter((x) => x.uid !== uid);
  if (kind === "weight") e.weightLog = e.weightLog?.filter((x) => x.uid !== uid);
  if (kind === "mood") e.moodLog = e.moodLog?.filter((x) => x.uid !== uid);
  if (kind === "notes") e.noteLog = e.noteLog?.filter((x) => x.uid !== uid);
  sync(e);
}
/** What was logged, earliest first, for the Journal cards and the sheets (reads older entries too). */
export function logsOf(e: JournalEntry | undefined, kind: LogKind): { uid: string; time: string; value: number | string }[] {
  if (!e) return [];
  const c = structuredClone(e);
  migrate(c);
  type R = { uid: string; time: string; value: number | string };
  const rows: R[] | undefined = kind === "steps" ? c.stepsLog?.map((x) => ({ uid: x.uid, time: x.time, value: x.n }))
    : kind === "weight" ? c.weightLog?.map((x) => ({ uid: x.uid, time: x.time, value: x.lb }))
    : kind === "mood" ? c.moodLog?.map((x) => ({ uid: x.uid, time: x.time, value: x.v }))
    : c.noteLog?.map((x) => ({ uid: x.uid, time: x.time, value: x.text }));
  return byTime<R>(rows ?? []);
}
