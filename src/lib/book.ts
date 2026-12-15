// The "book" of a category (owner, Dec 12): open any body part, muscle group or style and you get its ready-made
// workouts (the A+ picks) and every move inside them, so you can build your own from the same pages.
import type { LibWorkout } from "./content/library";
import { matchExercise, parseMove } from "./moves";
import { findExercise } from "./workouts";
import type { Data, Exercise } from "./types";
import { LIBRARY } from "./library";
import { popsOf } from "./tags";
import { L } from "./content/programs";

/** A written move, with "@y2"-style shared moves expanded to their names at every level. */
const namesOf = (m: string | string[]): string[] => [...new Set((Array.isArray(m) ? m : [m]).flatMap((n) => (n.startsWith("@") ? [...(L[n.slice(1)] ?? [])] : [n])))];

/** Every real move used in these workouts (all levels), once each, most used first. */
export function movesIn(list: LibWorkout[], d: Data | null): Exercise[] {
  const count = new Map<string, number>();
  for (const w of list) {
    for (const b of w.blocks) for (const [m] of b.items) for (const n of namesOf(m)) {
      const id = matchExercise(parseMove(n).name).id;
      count.set(id, (count.get(id) ?? 0) + 1);
    }
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1])
    .map(([id]) => findExercise(d, id)).filter((e): e is Exercise => !!e);
}

/** Moves in these workouts that aren't in the exercise list (yoga poses, stretches, seated moves, drills). They have
 *  their own how-to page (/moves) and can join a workout too. */
export function otherMovesIn(list: LibWorkout[]): { id: string; name: string }[] {
  const seen = new Map<string, { id: string; name: string; n: number }>();
  for (const w of list) for (const b of w.blocks) for (const [m] of b.items) for (const raw of namesOf(m)) {
    const name = parseMove(raw).name;
    const id = matchExercise(name).id;
    if (!id.startsWith("move:")) continue;
    const had = seen.get(id);
    if (had) had.n++; else seen.set(id, { id, name, n: 1 });
  }
  return [...seen.values()].sort((a, b) => b.n - a.n).map(({ id, name }) => ({ id, name }));
}

/** Special collections that aren't one category (owner, Dec 12: women, disabled, rehab all easy to find). */
export const WHO = {
  women: {
    name: "Women's focus", line: "Glutes, legs and tone, plus full plans. Made with women in mind, open to anyone.",
    color: "#FF6FA8", from: "#e85b93", to: "#4a0d2a",
    list: () => LIBRARY.filter((w) => popsOf(w).includes("women")),
  },
} as const;
export type WhoKey = keyof typeof WHO;
export const whoOf = (k: string | null): WhoKey | null => (k && k in WHO ? (k as WhoKey) : null);
