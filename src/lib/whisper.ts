// "Busy week? Swap" (Luchainz, Dec 16): one quiet card on Home, from plain rules (no AI). When 2+ planned days in the
// last week were missed, offer to swap your next workout for a short Quick Workout that works the same area. One tap
// swaps it (with Undo), × hides it for the week. Off with Giddit's suggestions.
import { addDays } from "./dates";
import { defaultFit, libWorkout, toWorkout } from "./library";
import { wants } from "./helpWith";
import { update } from "./store";
import type { Data, Workout } from "./types";
import { lookOf } from "./weekLook";
import { estimateSeconds } from "./workouts";

const UPPER = new Set(["Chest", "Back", "Shoulders", "Arms", "Biceps", "Triceps", "Forearms", "Upper body"]);
const LOWER = new Set(["Legs", "Glutes", "Quads", "Hamstrings", "Calves", "Lower body"]);
// Quick Workouts (lib/curated.ts "quick"): no equipment, some equipment, gym.
const QUICK = {
  upper: ["q-pushup-circuit", "q-dips-dumbbells", "q-gym-upper"],
  lower: ["q-legs-bodyweight", "q-legs-dumbbells", "q-gym-legs"],
  full: ["q-full-dumbbell", "q-full-dumbbell", "q-full-dumbbell"],
} as const;

export type Whisper = { key: string; target: Workout; swapTo: string; name: string; area: string; mins: number };

const weekKey = (today: string) => `whisper:busy:${addDays(today, -((new Date(`${today}T12:00:00`).getDay() + 6) % 7))}`;

export function busyWeek(d: Data, today: string): Whisper | null {
  if (!wants(d, "tips")) return null;
  const key = weekKey(today);
  if (d.hints?.[key]) return null;
  const ws = Object.values(d.workouts);
  if (ws.some((w) => w.status === "in_progress" || w.status === "paused")) return null;
  const missed = ws.filter((w) => w.status === "planned" && w.date < today && w.date >= addDays(today, -7)).length;
  if (missed < 2) return null;
  const target = ws.filter((w) => w.status === "planned" && w.date >= today && w.date <= addDays(today, 2) && !w.libraryId?.startsWith("q-"))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)[0];
  if (!target) return null;
  const n = new Map<string, number>();
  for (const b of target.blocks) n.set(b.part, (n.get(b.part) ?? 0) + b.exercises.length);
  let up = 0, low = 0;
  for (const [p, c] of n) { if (UPPER.has(p)) up += c; else if (LOWER.has(p)) low += c; }
  const look = lookOf(target.blocks, target.kind, target.name);
  if (["Yoga", "Pilates", "Mobility", "Cardio"].includes(look.label)) return null;
  const area = up > low * 2 ? "upper" : low > up * 2 ? "lower" : "full";
  const at = d.trainAt === "gym" || !d.trainAt ? 2 : d.trainAt === "home" ? 1 : 0;
  const swapTo = QUICK[area][at];
  const lib = libWorkout(swapTo);
  if (!lib) return null;
  const preview = toWorkout(lib, defaultFit(d), target.date, "planned");
  const mins = Math.max(10, Math.round(estimateSeconds(preview.blocks, preview.extras) / 300) * 5);
  return { key, target, swapTo, name: lib.name, mins, area: area === "upper" ? "Upper Body" : area === "lower" ? "Legs" : "Full Body" };
}

/** Swap it: the quick one takes the same day. Returns Undo. */
export function swapToQuick(d: Data, w: Whisper): () => void {
  const lib = libWorkout(w.swapTo)!;
  const made = toWorkout(lib, defaultFit(d), w.target.date, "planned");
  const old = w.target;
  update((x) => { delete x.workouts[old.id]; x.workouts[made.id] = made; });
  return () => update((x) => { delete x.workouts[made.id]; x.workouts[old.id] = old; });
}

export const hideWhisper = (key: string, today: string) => update((x) => { (x.hints ??= {})[key] = today; });
