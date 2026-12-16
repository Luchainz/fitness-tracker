// The rest of the label (owner, Dec 15: "track our macros and micros… without being too much over the top"). Calories,
// protein, carbs and fat stay up front; these sit behind one tap. Daily values are the FDA's label numbers for adults.
// Only filled in when USDA or Open Food Facts gave them; a food without them simply doesn't add to the totals.
import type { Micros } from "./types";

export type MicroKey = keyof Micros;
export const MICROS: { k: MicroKey; label: string; unit: "g" | "mg" | "mcg"; dv: number; usda: string[]; off: string; offScale: number }[] = [
  { k: "fiber", label: "Fiber", unit: "g", dv: 28, usda: ["291"], off: "fiber", offScale: 1 },
  { k: "sugar", label: "Sugar", unit: "g", dv: 50, usda: ["269", "269.3"], off: "sugars", offScale: 1 },
  { k: "satFat", label: "Saturated fat", unit: "g", dv: 20, usda: ["606"], off: "saturated-fat", offScale: 1 },
  { k: "sodium", label: "Sodium", unit: "mg", dv: 2300, usda: ["307"], off: "sodium", offScale: 1000 },
  { k: "cholesterol", label: "Cholesterol", unit: "mg", dv: 300, usda: ["601"], off: "cholesterol", offScale: 1000 },
  { k: "potassium", label: "Potassium", unit: "mg", dv: 4700, usda: ["306"], off: "potassium", offScale: 1000 },
  { k: "calcium", label: "Calcium", unit: "mg", dv: 1300, usda: ["301"], off: "calcium", offScale: 1000 },
  { k: "iron", label: "Iron", unit: "mg", dv: 18, usda: ["303"], off: "iron", offScale: 1000 },
  { k: "vitC", label: "Vitamin C", unit: "mg", dv: 90, usda: ["401"], off: "vitamin-c", offScale: 1000 },
  { k: "vitD", label: "Vitamin D", unit: "mcg", dv: 20, usda: ["328"], off: "vitamin-d", offScale: 1_000_000 },
];

const round = (k: MicroKey, v: number) => (MICROS.find((m) => m.k === k)!.unit === "g" ? Math.round(v * 10) / 10 : Math.round(v));

/** Every value times k (a serving count or grams / 100). Undefined stays undefined. */
export function scaleMicros(m: Micros | undefined, k: number): Micros | undefined {
  if (!m) return undefined;
  const out: Micros = {};
  for (const [key, v] of Object.entries(m) as [MicroKey, number][]) if (typeof v === "number" && isFinite(v)) out[key] = round(key, v * k);
  return Object.keys(out).length ? out : undefined;
}

/** Totals over many foods, and how many of them had any of these numbers. */
export function sumMicros(list: (Micros | undefined)[]): { m: Micros; withData: number } {
  const m: Micros = {};
  let withData = 0;
  for (const x of list) {
    if (!x || !Object.keys(x).length) continue;
    withData++;
    for (const [k, v] of Object.entries(x) as [MicroKey, number][]) m[k] = round(k, (m[k] ?? 0) + v);
  }
  return { m, withData };
}

/** Open Food Facts nutriments (grams) → micros, for "_serving" or "_100g". */
export function microsFromOff(n: Record<string, number>, per: "_serving" | "_100g"): Micros | undefined {
  const out: Micros = {};
  for (const d of MICROS) { const v = n[`${d.off}${per}`]; if (typeof v === "number" && isFinite(v)) out[d.k] = round(d.k, v * d.offScale); }
  return Object.keys(out).length ? out : undefined;
}
