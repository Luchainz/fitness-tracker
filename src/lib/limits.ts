// Injuries and limits (owner, Dec 12: "if people get hurt and still want to use the app… even someone in a
// wheelchair"). Set in Settings or at sign-up. Workouts that work a limited area drop out of picks made for you and
// sink to the end of lists with a short note, never hidden from someone looking. Not medical advice.
import { LIBRARY, type LibItem, type LibWorkout } from "./content/library";
import type { Data } from "./types";

export type LimitKey = "knees" | "back" | "shoulders" | "wrists" | "ankles" | "impact" | "seated";
export const LIMITS: { k: LimitKey; name: string; word: string }[] = [
  { k: "knees", name: "Knees", word: "your knees" },
  { k: "back", name: "Lower back", word: "your lower back" },
  { k: "shoulders", name: "Shoulders", word: "your shoulders" },
  { k: "wrists", name: "Wrists & elbows", word: "your wrists" },
  { k: "ankles", name: "Ankles & feet", word: "your ankles" },
  { k: "impact", name: "No jumping", word: "jumping" },
  { k: "seated", name: "Seated / wheelchair", word: "standing" },
];

// Which moves load which area, by name. Kept simple on purpose; "if you can" and "seated" moves are always fine
// for the seated limit.
const LOADS: Record<Exclude<LimitKey, "seated">, RegExp> = {
  knees: /squat|lunge|jump|step-up|leg extension|leg press|run\b|run,|sprint|bound|hop|skater|burpee|pistol|box |box$|stairs|skip/i,
  back: /deadlift|good morning|bent-over|kettlebell swing|clean|snatch|sit-up|superman|back extension|slam|barbell row/i,
  shoulders: /(?<!leg |pallof |anti-rotation )press|push-up|dip\b|pull-up|chin-up|handstand|snatch|lateral raise|overhead|jerk|burpee|plank|throw|slam/i,
  wrists: /push-up|plank|burpee|bear crawl|mountain climber|handstand|downward dog|crawl|bench press|dip\b/i,
  ankles: /jump|hop|run\b|run,|sprint|bound|skip|calf raise|jack|skater|shuffle|line hops/i,
  impact: /jump|hop|bound|skip|burpee|jack|sprint|run\b|run,|pogo|line hops/i,
};

const names = (items: LibItem[]) => items.flatMap(([m]) => (Array.isArray(m) ? m : [m])).filter((m) => !m.startsWith("@"));
const movesOf = (w: LibWorkout) => [...names(w.prep), ...w.blocks.flatMap((b) => names(b.items)), ...names(w.cool)];

const cache = new Map<string, LimitKey[]>();
/** The limits a ready-made workout runs into. */
export function workoutLoads(w: LibWorkout): LimitKey[] {
  const hit = cache.get(w.key);
  if (hit) return hit;
  const ms = movesOf(w).filter((m) => !/if you can/i.test(m));
  const out = (Object.keys(LOADS) as Exclude<LimitKey, "seated">[]).filter((k) => ms.some((m) => !/seated/i.test(m) && LOADS[k].test(m)) || (k === "impact" && w.impact === "high"));
  const all: LimitKey[] = w.seated ? out : [...out, "seated"];
  cache.set(w.key, all);
  return all;
}

export const myLimits = (d: Data): LimitKey[] => (d.limits ?? []) as LimitKey[];
/** The person's limits this workout runs into (empty = fits them). */
export const clashes = (d: Data, w: LibWorkout): LimitKey[] => { const mine = myLimits(d); return mine.length ? workoutLoads(w).filter((k) => mine.includes(k)) : []; };
export const fitsMe = (d: Data, w: LibWorkout) => clashes(d, w).length === 0;
/** Lists: what fits first, the rest after (still there for anyone looking). */
export const fitsFirst = (d: Data, list: LibWorkout[]) => (myLimits(d).length ? [...list.filter((w) => fitsMe(d, w)), ...list.filter((w) => !fitsMe(d, w))] : list);
/** "Works your knees" / "Works your knees and wrists" / "Done standing". */
export function clashLine(ks: LimitKey[]): string {
  if (ks.includes("seated")) return "Done standing";
  const w = ks.map((k) => LIMITS.find((l) => l.k === k)!.word);
  if (ks.length === 1 && ks[0] === "impact") return "Has jumping";
  const parts = w.filter((x) => x !== "jumping");
  return `Works ${parts.join(" and ")}${ks.includes("impact") ? ", has jumping" : ""}`;
}
/** Where to go instead: the matching Rebuild workout, or Seated & Adaptive. */
export function insteadFor(ks: LimitKey[]): { href: string; label: string } {
  if (ks.includes("seated")) return { href: "/workout/browse?c=adaptive", label: "Adaptive & Seated workouts" };
  const map: Partial<Record<LimitKey, string>> = { knees: "rehab-knee", back: "rehab-low-back", shoulders: "rehab-shoulder", wrists: "rehab-wrist-elbow", ankles: "rehab-ankle" };
  const k = ks.find((x) => map[x]);
  const w = k ? LIBRARY.find((x) => x.key === map[k]) : null;
  return w ? { href: `/workout/browse/${w.key}`, label: w.name } : { href: "/workout/browse?c=lowimpact", label: "Low-Impact & Joint-Friendly" };
}
