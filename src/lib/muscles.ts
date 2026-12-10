import type { BodyPart, Exercise } from "./types";

// Target a muscle (3.26). The exercise data names muscles several ways; these are the tidy names people see.
const ALIASES: Record<string, string> = {
  pectorals: "Chest", chest: "Chest",
  delts: "Shoulders", deltoids: "Shoulders", shoulders: "Shoulders", "rear deltoids": "Shoulders",
  traps: "Traps", trapezius: "Traps",
  lats: "Lats",
  "upper back": "Upper back", rhomboids: "Upper back",
  "lower back": "Lower back",
  biceps: "Biceps", triceps: "Triceps", forearms: "Forearms",
  quads: "Quads", quadriceps: "Quads",
  hamstrings: "Hamstrings", glutes: "Glutes", abductors: "Hip abductors", adductors: "Inner thighs",
  calves: "Calves", soleus: "Calves",
  abs: "Abs", core: "Abs", obliques: "Obliques", "hip flexors": "Hip flexors",
  "cardiovascular system": "Heart and lungs",
};

export function muscleName(raw: string | null | undefined): string | null {
  if (!raw) return null;
  return ALIASES[raw.toLowerCase()] ?? null;
}

export function mainMuscle(e: Exercise): string | null {
  return muscleName(e.target);
}

export function helperMuscles(e: Exercise): string[] {
  const main = mainMuscle(e);
  return [...new Set(e.secondary.map(muscleName).filter((m): m is string => !!m && m !== main))];
}

/** The muscles offered for each body part, most asked-for first. */
export const MUSCLES_BY_PART: Record<BodyPart, string[]> = {
  Chest: ["Chest"],
  Back: ["Lats", "Upper back", "Traps", "Lower back"],
  Shoulders: ["Shoulders", "Traps"],
  Arms: ["Biceps", "Triceps", "Forearms"],
  Legs: ["Quads", "Hamstrings", "Glutes", "Calves"],
  Glutes: ["Glutes", "Hamstrings", "Hip abductors"],
  Core: ["Abs", "Obliques", "Hip flexors", "Lower back"],
  "Full body": ["Heart and lungs", "Quads", "Shoulders"],
};

/** Exercises for one muscle: where it's the main muscle, and where it only helps (from any body part). */
export function forMuscle(all: Exercise[], muscle: string, opts: { exclude?: Set<string>; helpers?: number } = {}) {
  const exclude = opts.exclude ?? new Set<string>();
  const main = all.filter((e) => !exclude.has(e.id) && mainMuscle(e) === muscle);
  const also = all.filter((e) => !exclude.has(e.id) && mainMuscle(e) !== muscle && helperMuscles(e).includes(muscle));
  // Spread the picks over different main muscles (one from each in turn), so they feel like new ideas.
  const groups = new Map<string, Exercise[]>();
  for (const e of also) {
    const k = mainMuscle(e) ?? "";
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  const queues = [...groups.values()];
  const spread: Exercise[] = [];
  while (queues.some((q) => q.length)) {
    for (const q of queues) {
      // Within a muscle, take equipment not picked yet first.
      const used = new Set(spread.map((x) => x.equipment));
      const i = Math.max(0, q.findIndex((x) => !used.has(x.equipment)));
      if (q.length) spread.push(q.splice(i, 1)[0]);
    }
  }
  return { main, also: spread.slice(0, opts.helpers ?? 3) };
}

/** "Other ways to work" a muscle, for the how-to page (3.26 step 4): other equipment first. */
export function swapsFor(all: Exercise[], e: Exercise) {
  const m = mainMuscle(e);
  if (!m) return { muscle: null, main: [], also: [] };
  const { main, also } = forMuscle(all, m, { exclude: new Set([e.id]) });
  const sorted = [...main].sort((a, b) => Number(a.equipment === e.equipment) - Number(b.equipment === e.equipment));
  return { muscle: m, main: sorted.slice(0, 5), also };
}
