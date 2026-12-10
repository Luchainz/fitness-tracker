// How each day looks in Home's week (owner, Dec 10: "muscle colour tiles"): the colour of what you trained, a gym icon,
// done / planned / part done, and how much of it you finished.
import { occurrences } from "./routines";
import { partColor } from "./parts";
import { workoutsOn } from "./workouts";
import type { Block, Data } from "./types";
import type { GymIcon } from "@/components/GymIcons";

export type Look = { label: string; color: string; icon: GymIcon; status: "done" | "plan" | "part"; pct: number };

const RUN = "#2f8cff", HIIT = "#ff6a3d", CALM = "#18b6a4";

/** The main thing a workout trains, from its sections (most exercises wins; three or more parts = Full body). */
export function lookOf(blocks: Block[], kind = "", name = ""): Omit<Look, "status" | "pct"> {
  const words = `${kind} ${name}`.toLowerCase();
  if (/yoga|stretch|mobility|pilates|recovery|rehab/.test(words)) return { label: /pilates/.test(words) ? "Pilates" : /yoga/.test(words) ? "Yoga" : "Mobility", color: CALM, icon: "yoga" };
  if (blocks.some((b) => b.from === "Run") || /\brun|running|cardio/.test(words)) return { label: "Cardio", color: RUN, icon: "run" };
  const n = new Map<string, number>();
  for (const b of blocks) n.set(b.part, (n.get(b.part) ?? 0) + b.exercises.length);
  const parts = [...n.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (!parts.length) return { label: "Workout", color: "#94a3b8", icon: "dumbbell" };
  if (parts[0][0] === "HIIT") return { label: "HIIT", color: HIIT, icon: "heart" };
  if (parts.length >= 3) return { label: "Full body", color: partColor("Full body"), icon: "barbell" };
  const p = parts[0][0];
  return { label: p, color: partColor(p), icon: p === "Legs" || p === "Glutes" ? "kettlebell" : p === "Core" ? "plate" : "dumbbell" };
}

/** Everything on one day, done first. */
export function dayLooks(d: Data, key: string): Look[] {
  const out: Look[] = [];
  for (const w of workoutsOn(d, key)) {
    const sets = w.blocks.flatMap((b) => b.exercises.flatMap((e) => e.sets));
    const done = sets.filter((s) => s.done).length;
    const status = w.status === "completed" ? "done" : w.status === "planned" ? "plan" : "part";
    out.push({ ...lookOf(w.blocks, w.kind, w.name), status, pct: status === "done" ? 1 : sets.length ? done / sets.length : 0 });
  }
  for (const o of occurrences(d, key, key)) out.push({ ...lookOf(o.routine.blocks, o.routine.kind, o.routine.name), status: "plan", pct: 0 });
  return out.sort((a, b) => (a.status === "done" ? -1 : 0) - (b.status === "done" ? -1 : 0));
}

/** Dark text on light colours (lime, yellow), white on the rest. */
export function inkOn(hex: string): string {
  const c = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? "#0c1400" : "#ffffff";
}
