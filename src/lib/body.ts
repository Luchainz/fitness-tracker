// Height, weight and age (owner, Dec 15): "a person's height and weight together gives you better odds" for
// workouts, meals and Giddit's suggestions. All optional, set once at sign-up or in Settings, never shown to anyone.
import { ageOf } from "./library";
import { latestLb } from "./nutrition";
import type { Data } from "./types";

/** Height in inches: the profile first, then the old food-goals field. */
export const heightOf = (d: Data): number | null => d.profile?.heightIn || d.foodGoal?.heightIn || null;
export const weightOf = (d: Data): number | null => latestLb(d);
export const ageNow = (d: Data): number | null => ageOf(d.profile);

export const fmtHeight = (inch: number) => `${Math.floor(inch / 12)}′${inch % 12}″`;

/** Coarse groups for anonymous learning: never the real number. 0 = not given. */
export function heightBand(inch: number | null): number {
  if (!inch) return 0;
  return inch < 62 ? 1 : inch < 66 ? 2 : inch < 70 ? 3 : inch < 74 ? 4 : 5;
}
export function weightBand(lb: number | null): number {
  if (!lb) return 0;
  return lb < 130 ? 1 : lb < 160 ? 2 : lb < 190 ? 3 : lb < 230 ? 4 : 5;
}
export function ageBand(age: number | null): number {
  if (!age) return 0;
  return age < 18 ? 1 : age < 30 ? 2 : age < 45 ? 3 : age < 60 ? 4 : 5;
}

/** Body mass index, only as a rough number for Giddit's own choices (never shown as a label or judgement). */
export function bmiOf(d: Data): number | null {
  const h = heightOf(d), w = weightOf(d);
  return h && w ? Math.round((703 * w) / (h * h) * 10) / 10 : null;
}
