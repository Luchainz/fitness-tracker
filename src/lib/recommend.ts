// Giddit recommends (owner, Dec 15): one pick per workout, never a list. "We did biceps, let me recommend throwing a
// triceps in there for a superset": find the first part that works one side of a pair and offer its partner, added to
// that part so the two run back to back. Gentle days (stretch, rehab, yoga, runs) get no pick.
import type { LibItem, LibWorkout } from "./content/library";
import { moveText, type Fit } from "./library";

type Pair = { has: RegExp; missing: RegExp; add: LibItem; what: string; why: string };
const PAIRS: Pair[] = [
  { has: /(?<!leg |nordic |ball leg |sliding leg )curl/i, missing: /triceps|extension|pushdown|dip|kickback|skull/i, add: [["Dumbbell seated triceps extension · 10 lb", "Dumbbell seated triceps extension · 20 lb", "Dumbbell seated triceps extension · 35 lb"], [12, 10, 8]], what: "a triceps extension", why: "Biceps and triceps work opposite sides of the arm. Pairing them pumps the whole arm and rests each side while the other works." },
  { has: /triceps|pushdown|skull/i, missing: /(?<!leg |nordic )curl/i, add: [["Dumbbell biceps curl · 10 lb", "Dumbbell biceps curl · 20 lb", "Dumbbell hammer curl · 30 lb"], [12, 10, 8]], what: "a biceps curl", why: "Pair the back of the arm with the front: a full arm in the same time." },
  { has: /bench press|chest press|push-up|fly|chest dip/i, missing: /row|pull|pulldown/i, add: [["Band one arm standing low row", "One-arm dumbbell row · 30 lb", "One-arm dumbbell row · 50 lb"], [12, 10, 8], "Each side"], what: "a row", why: "Push then pull keeps your shoulders healthy and your posture tall." },
  { has: /lateral raise|shoulder press|overhead press/i, missing: /rear|face pull|pull-apart/i, add: [["Band pull-apart", "Dumbbell rear delt raise · 10 lb", "Dumbbell rear delt raise · 15 lb"], [15, 12, 12]], what: "a rear-shoulder raise", why: "The back of the shoulder gets skipped most. This balances the front and side." },
  { has: /leg extension|leg press|squat|step-up/i, missing: /leg curl|romanian|deadlift|bridge|thrust|hamstring/i, add: [["Glute bridge", "Dumbbell romanian deadlift · 2 × 25 lb", "Dumbbell romanian deadlift · 2 × 40 lb"], [15, 10, 8]], what: "a hamstring exercise", why: "Quads up front, hamstrings behind: balanced legs protect your knees." },
  { has: /thrust|bridge|kickback|abduction/i, missing: /plank|dead bug|crunch|sit-up|leg raise/i, add: [["Forearm plank", "Plank", "Plank shoulder taps"], ["20s", "40s", 20]], what: "a plank", why: "A strong core lets your glutes push harder and protects your lower back." },
];
const GENTLE = new Set(["lowimpact", "mobility", "yoga", "pilates", "adaptive", "cardio", "hiit", "athletic", "cross"]);

export type Pick = { block: number; add: LibItem; what: string; why: string; blockName: string; move: string };

/** The one thing Giddit would add to this workout, or null. */
export function recommendFor(w: LibWorkout, fit: Fit): Pick | null {
  if (GENTLE.has(w.cat) || w.key.startsWith("rehab") || w.key.startsWith("r-")) return null;
  const all = w.blocks.flatMap((b) => b.items.map((it) => moveText(it[0], fit))).join(" | ");
  for (const p of PAIRS) {
    if (p.missing.test(all)) continue;
    const bi = w.blocks.findIndex((b) => b.items.some((it) => p.has.test(moveText(it[0], fit))));
    if (bi < 0) continue;
    const b = w.blocks[bi];
    const hit = b.items.find((it) => p.has.test(moveText(it[0], fit)))!;
    return { block: bi, add: p.add, what: p.what, why: p.why, blockName: b.name, move: moveText(hit[0], fit).split("·")[0].trim() };
  }
  return null;
}
