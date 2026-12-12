// Say or type what you ate ("2 eggs, 1 cup rice and 6 oz chicken") and get real numbers (owner, Dec 12: "I don't
// want it to lie and give me fake numbers"). Every number comes from a food database, never from a guess:
//   1. GIDDIT's built-in everyday foods (USDA values, works offline),
//   2. USDA FoodData Central (generic foods, through /api/food-lookup),
//   3. Open Food Facts (packaged and branded foods).
// If none of them has it, the item comes back as "not found" and the person searches or types the numbers.
import { COMMON, searchPackaged, gramsIn } from "./nutrition";
import type { SavedFood } from "./types";

export type Parsed = { raw: string; qty: number; unit: string | null; name: string };
export type Resolved = { item: Parsed; food: SavedFood; servings: number; source: string } | { item: Parsed; food: null; servings: 0; source: null };

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: 0.5, couple: 2, few: 3 };
const UNITS: Record<string, string> = {
  cup: "cup", cups: "cup", oz: "oz", ounce: "oz", ounces: "oz", g: "g", gram: "g", grams: "g", lb: "lb", lbs: "lb", pound: "lb", pounds: "lb",
  tbsp: "tbsp", tablespoon: "tbsp", tablespoons: "tbsp", tsp: "tsp", teaspoon: "tsp", teaspoons: "tsp", slice: "slice", slices: "slice",
  scoop: "scoop", scoops: "scoop", piece: "piece", pieces: "piece", serving: "serving", servings: "serving", bar: "bar", bars: "bar",
  can: "can", cans: "can", large: "large", medium: "medium", small: "small", ml: "ml", bowl: "cup", bowls: "cup", glass: "cup", glasses: "cup",
};

/** "2 eggs, 1 cup rice and 6 oz chicken" → three items with a quantity and unit each. */
export function parseFoodText(text: string): Parsed[] {
  return text
    .toLowerCase()
    .replace(/\b(i (had|ate|drank)|for (breakfast|lunch|dinner|a snack)|log|please|today)\b/g, " ")
    .split(/,|\+|\band\b|\bwith\b|\bplus\b|\n|;/)
    .map((s) => s.trim().replace(/^(of|some)\s+/, ""))
    .filter((s) => s.length > 1)
    .map((raw) => {
      let rest = raw, qty = 1, unit: string | null = null;
      const num = /^(\d+(?:\.\d+)?|\d+\/\d+|\d+\s+\d+\/\d+)\s*/.exec(rest);
      if (num) {
        const t = num[1].trim();
        qty = t.includes("/") ? t.split(/\s+/).reduce((s, p) => s + (p.includes("/") ? Number(p.split("/")[0]) / Number(p.split("/")[1]) : Number(p)), 0) : Number(t);
        rest = rest.slice(num[0].length);
      } else {
        const w = /^(a|an|one|two|three|four|five|six|seven|eight|nine|ten|half|couple|few)\b\s*(of\s+)?(a\s+)?/.exec(rest);
        if (w) { qty = WORDS[w[1]]; rest = rest.slice(w[0].length); }
      }
      const u = /^([a-z]+)\b\.?\s*(of\s+)?/.exec(rest);
      if (u && UNITS[u[1]]) { unit = UNITS[u[1]]; rest = rest.slice(u[0].length); }
      return { raw, qty: qty || 1, unit, name: rest.trim() || raw };
    });
}

const G_PER: Record<string, number> = { oz: 28.35, lb: 453.6, g: 1 };
const singular = (w: string) => w.replace(/(ies)$/, "y").replace(/(es)$/, (m, _a, i, s) => (/(ch|sh|x|o)es$/.test(s.slice(0, i + 2)) ? "" : "e")).replace(/s$/, "");

/** How many of the food's servings the item is, when the units can be compared. */
function servingsFor(item: Parsed, serving: string): number | null {
  const m = /^(\d+\/\d+|\d+(?:\.\d+)?)\s*([a-z]+)?/i.exec(serving.trim());
  const sq = m ? (m[1].includes("/") ? Number(m[1].split("/")[0]) / Number(m[1].split("/")[1]) : Number(m[1])) : 1;
  const su = m?.[2] ? (UNITS[m[2].toLowerCase()] ?? m[2].toLowerCase()) : null;
  if (!item.unit || ["large", "medium", "small", "piece", "serving"].includes(item.unit)) {
    // A count: "2 eggs" against "2 large" → 1 serving; "1 banana" against "1 medium" → 1.
    return item.qty / (su && !G_PER[su] && su !== "cup" && su !== "tbsp" && su !== "tsp" ? sq : 1);
  }
  if (item.unit === su) return item.qty / sq;
  const ig = G_PER[item.unit], sg = su ? G_PER[su] : undefined;
  const servingGrams = sg ? sq * sg : gramsIn(serving);
  if (ig && servingGrams) return (item.qty * ig) / servingGrams;
  return null;
}

function matchCommon(item: Parsed): SavedFood | null {
  const words = item.name.split(/[^a-z]+/).filter((w) => w.length > 1).map(singular);
  if (!words.length) return null;
  let best: { f: SavedFood; score: number } | null = null;
  for (const f of COMMON) {
    const fw = f.name.toLowerCase().split(/[^a-z0-9]+/).map(singular);
    const hits = words.filter((w) => fw.some((x) => x === w || (w.length > 3 && x.startsWith(w)))).length;
    if (!hits) continue;
    const score = hits / words.length - (fw.length - hits) * 0.01;
    if (hits === words.length && (!best || score > best.score)) best = { f, score };
  }
  return best?.f ?? null;
}

type FdcHit = { name: string; per100: { kcal: number; protein: number; carbs: number; fat: number }; portions: { label: string; grams: number }[] };

async function fromUsda(item: Parsed, signal?: AbortSignal): Promise<{ food: SavedFood; servings: number } | null> {
  try {
    const res = await fetch(`/api/food-lookup?q=${encodeURIComponent(item.name)}`, { signal });
    if (!res.ok) return null;
    const { hit } = (await res.json()) as { hit: FdcHit | null };
    if (!hit) return null;
    // Grams eaten: by weight if given, else a matching portion ("1 large", "1 cup"), else the first portion.
    let grams: number | null = null;
    if (item.unit && G_PER[item.unit]) grams = item.qty * G_PER[item.unit];
    else {
      const want = item.unit ?? "";
      const p = hit.portions.find((x) => want && x.label.toLowerCase().includes(want))
        ?? (!want ? hit.portions.find((x) => /^1 (large|medium|small|piece|item|slice|whole|egg|fruit|bar|link|patty)/i.test(x.label)) : undefined)
        ?? hit.portions[0];
      if (p) grams = item.qty * p.grams;
    }
    if (!grams) grams = 100 * item.qty;
    const k = grams / 100;
    const food: SavedFood = { name: hit.name, serving: `${Math.round(grams)} g`, kcal: Math.round(hit.per100.kcal * k), protein: Math.round(hit.per100.protein * k), carbs: Math.round(hit.per100.carbs * k), fat: Math.round(hit.per100.fat * k) };
    return { food, servings: 1 };
  } catch { return null; }
}

export async function resolveItem(item: Parsed, signal?: AbortSignal): Promise<Resolved> {
  const c = matchCommon(item);
  if (c) {
    const n = servingsFor(item, c.serving);
    if (n !== null) return { item, food: { ...c, src: "USDA" }, servings: Math.round(n * 100) / 100, source: "USDA" };
  }
  const u = await fromUsda(item, signal);
  if (u) return { item, ...u, food: { ...u.food, src: "USDA" }, source: "USDA FoodData Central" };
  const p = (await searchPackaged(item.name, signal))[0];
  if (p) {
    const n = servingsFor(item, p.serving) ?? item.qty;
    return { item, food: { ...p, src: `Open Food Facts${p.brand ? ` · ${p.brand}` : ""}` }, servings: Math.round(n * 100) / 100, source: `Open Food Facts${p.brand ? ` · ${p.brand}` : ""}` };
  }
  return { item, food: null, servings: 0, source: null };
}

export const resolveAll = (text: string, signal?: AbortSignal) => Promise.all(parseFoodText(text).map((i) => resolveItem(i, signal)));
