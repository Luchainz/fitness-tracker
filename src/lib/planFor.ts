// "Add a workout on Sat, Dec 12" (owner, Dec 10): when they choose "Pick a ready-made workout" for a day, that day is
// remembered for this visit, so the workout they open is planned for it. Session only; cleared once it's planned.
import { todayKey } from "./dates";

const KEY = "giddit-plan-for";

export function setPlanFor(date: string | null) {
  try {
    if (date) sessionStorage.setItem(KEY, date);
    else sessionStorage.removeItem(KEY);
  } catch { /* private mode: they pick the day on the workout instead */ }
}

/** The day being planned for, if it's today or later. */
export function getPlanFor(): string | null {
  try {
    const v = sessionStorage.getItem(KEY);
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= todayKey() ? v : null;
  } catch { return null; }
}
