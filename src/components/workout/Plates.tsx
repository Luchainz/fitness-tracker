"use client";

// Barbell plate calculator (Dec 12): tap the underlined weight on a barbell set to see the plates per side.
import type { WorkoutExercise } from "@/lib/types";

const PLATES = [45, 35, 25, 10, 5, 2.5];
/** Plates on each side of a 45 lb bar for a total weight. */
export function platesPerSide(total: number, bar = 45): number[] {
  let side = Math.max(0, (total - bar) / 2);
  const out: number[] = [];
  for (const p of PLATES) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return out;
}
export const isBarbell = (e: WorkoutExercise) => /barbell/i.test(e.equipment) || /barbell/i.test(e.name);
const step = (e: WorkoutExercise) => (/dumbbell|kettlebell/i.test(e.equipment) ? 5 : 5);

export function Plates({ total }: { total: number }) {
  const ps = platesPerSide(total);
  const h: Record<number, number> = { 45: 54, 35: 48, 25: 42, 10: 34, 5: 28, 2.5: 22 };
  const c: Record<number, string> = { 45: "#2563eb", 35: "#eab308", 25: "#16a34a", 10: "#111315", 5: "#ef4444", 2.5: "#6b7280" };
  return (
    <div className="plates" role="img" aria-label={ps.length ? `${ps.join(" + ")} lb on each side of a 45 lb bar` : "Just the 45 lb bar"}>
      <div className="plates-bar">
        <span className="plates-side left">{[...ps].reverse().map((p, i) => <i key={i} style={{ height: h[p], background: c[p] }} />)}</span>
        <span className="plates-shaft" />
        <span className="plates-side">{ps.map((p, i) => <i key={i} style={{ height: h[p], background: c[p] }} />)}</span>
      </div>
      <span className="small num"><b>{ps.length ? `${ps.join(" + ")} lb` : "Empty bar"}</b> per side · 45 lb bar</span>
    </div>
  );
}

