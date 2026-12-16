// Food targets and food search (Food tab, owner Dec 12: "know what I should be eating or how much to eat if I'm
// trying to get the gains or lose weight"). Targets come from body weight and the aim: maintenance is about 15 kcal
// per lb a day for an active adult; lose takes 500 off per lb a week, gain adds 250–300. Protein 1 g per lb on a cut
// or a bulk (0.8 to maintain), fat ~28% of calories, carbs the rest. Search: your recent foods, a built-in list of
// everyday foods, then Open Food Facts (free, open database of packaged foods; same one the barcode scan uses).
import type { Data, FoodGoal, SavedFood } from "./types";
import { weighIns } from "./journal";
import { ageOf } from "./library";
import { microsFromOff, scaleMicros } from "./micros";

export type Aim = NonNullable<FoodGoal["aim"]>;

/** Body details for the Mifflin-St Jeor equation (the standard way dietitians estimate daily calories). */
export type Body = { heightIn?: number; sex?: "m" | "f"; age?: number | null };

/** Calories burned in a day: Mifflin-St Jeor × 1.55 (works out 3–5 days a week) when height, sex and age are known,
 *  otherwise the rule of thumb of 15 kcal per lb. Always an estimate: check your weight weekly and adjust. */
export function maintenance(weightLb: number, b: Body = {}): { kcal: number; how: "Mifflin-St Jeor" | "rule of thumb" } {
  if (b.heightIn && b.sex && b.age) {
    const bmr = 10 * (weightLb * 0.4536) + 6.25 * (b.heightIn * 2.54) - 5 * b.age + (b.sex === "m" ? 5 : -161);
    return { kcal: Math.round((bmr * 1.55) / 10) * 10, how: "Mifflin-St Jeor" };
  }
  return { kcal: Math.round((weightLb * 15) / 10) * 10, how: "rule of thumb" };
}

/** 4/4/9 check (accuracy, Dec 12): protein and carbs are 4 kcal a gram, fat 9. Flags numbers that don't add up, or a
 *  serving that's hard to believe, so they're confirmed before logging. Null when they look right. */
export function macroCheck(f: { kcal: number; protein: number; carbs: number; fat: number }, servings = 1): string | null {
  const kcal = f.kcal * servings;
  const fromMacros = (f.protein * 4 + f.carbs * 4 + f.fat * 9) * servings;
  if (kcal > 2500) return `${Math.round(kcal).toLocaleString()} cal in one go is a lot. Check the serving.`;
  if (servings > 12) return `${+servings.toFixed(2)} servings is a lot. Check the amount.`;
  if (kcal + fromMacros < 40) return null;
  if (Math.abs(kcal - fromMacros) > Math.max(40, 0.25 * Math.max(kcal, fromMacros))) return `The calories (${Math.round(kcal)}) don't match the protein, carbs and fat (about ${Math.round(fromMacros)}). Check the label.`;
  return null;
}

export function suggestTargets(weightLb: number, aim: Aim, rate = aim === "lose" ? 1 : aim === "gain" ? 0.5 : 0, body: Body = {}) {
  const m = maintenance(weightLb, body);
  const maintain = m.kcal;
  const kcal = Math.max(1200, Math.round((maintain + (aim === "lose" ? -500 * rate : aim === "gain" ? 500 * rate : 0)) / 10) * 10);
  const protein = Math.round(weightLb * (aim === "maintain" ? 0.8 : 1));
  const fat = Math.round((kcal * 0.28) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { maintain, kcal, protein, carbs, fat, how: m.how };
}

export const latestLb = (d: Data) => { const w = weighIns(d); return w.length ? w[w.length - 1].y : null; };

/** The targets in use: what you set, or a suggestion from your weight once you've weighed in. */
export function targets(d: Data): { kcal: number; protein: number; carbs: number; fat: number; set: boolean } {
  const g = d.foodGoal ?? {};
  const lb = latestLb(d);
  const s = lb ? suggestTargets(lb, g.aim ?? "maintain", g.rate, { heightIn: g.heightIn ?? d.profile?.heightIn, sex: g.sex ?? (d.mapBody === "female" ? "f" : d.mapBody === "male" ? "m" : undefined), age: ageOf(d.profile) }) : null;
  return {
    kcal: g.kcal ?? s?.kcal ?? 2000, protein: g.protein ?? s?.protein ?? 120,
    carbs: g.carbs ?? s?.carbs ?? 230, fat: g.fat ?? s?.fat ?? 65, set: !!g.kcal,
  };
}

const r = (n?: number) => Math.round(Number(n) || 0);

/** Everyday foods with honest numbers (USDA), so search works offline and without brands. */
export const COMMON: SavedFood[] = [
  ["Chicken breast, cooked", "6 oz", 280, 52, 0, 6], ["Eggs", "2 large", 143, 13, 1, 10], ["Egg whites", "1 cup", 126, 26, 2, 0],
  ["Greek yogurt, plain nonfat", "1 cup", 130, 23, 9, 0], ["Ground turkey 93%, cooked", "4 oz", 220, 28, 0, 11], ["Salmon, cooked", "6 oz", 350, 38, 0, 21],
  ["Lean beef 90%, cooked", "4 oz", 240, 30, 0, 13], ["Tuna, canned in water", "1 can (5 oz)", 120, 26, 0, 1], ["Tofu, firm", "4 oz", 100, 11, 2, 6],
  ["Whey protein", "1 scoop (31 g)", 120, 24, 3, 1], ["Cottage cheese 2%", "1 cup", 180, 24, 9, 5], ["Milk 2%", "1 cup", 122, 8, 12, 5],
  ["White rice, cooked", "1 cup", 205, 4, 45, 0], ["Brown rice, cooked", "1 cup", 218, 5, 46, 2], ["Oats, dry", "1/2 cup (40 g)", 150, 5, 27, 3],
  ["Sweet potato, baked", "1 medium", 115, 2, 27, 0], ["Potato, baked", "1 medium", 160, 4, 37, 0], ["Pasta, cooked", "1 cup", 220, 8, 43, 1],
  ["Whole wheat bread", "1 slice", 80, 4, 14, 1], ["Bagel", "1 medium", 270, 11, 53, 2], ["Tortilla, flour", "1 medium", 140, 4, 24, 3],
  ["Quinoa, cooked", "1 cup", 222, 8, 39, 4], ["Banana", "1 medium", 105, 1, 27, 0], ["Apple", "1 medium", 95, 0, 25, 0],
  ["Blueberries", "1 cup", 85, 1, 21, 0], ["Strawberries", "1 cup", 50, 1, 12, 0], ["Orange", "1 medium", 62, 1, 15, 0],
  ["Broccoli", "1 cup", 30, 3, 6, 0], ["Spinach", "2 cups raw", 14, 2, 2, 0], ["Mixed salad greens", "2 cups", 15, 1, 3, 0],
  ["Avocado", "1/2 medium", 120, 1, 6, 11], ["Peanut butter", "2 tbsp", 190, 7, 7, 16], ["Almonds", "1 oz (23)", 165, 6, 6, 14],
  ["Olive oil", "1 tbsp", 120, 0, 0, 14], ["Cheddar cheese", "1 oz", 115, 7, 0, 9], ["Butter", "1 tbsp", 100, 0, 0, 11],
  ["Black beans, cooked", "1/2 cup", 114, 8, 20, 0], ["Lentils, cooked", "1 cup", 230, 18, 40, 1], ["Hummus", "2 tbsp", 70, 2, 4, 5],
  ["Protein bar", "1 bar", 200, 20, 22, 7], ["Granola", "1/2 cup", 210, 5, 32, 7], ["Honey", "1 tbsp", 64, 0, 17, 0],
  ["Coffee, black", "1 cup", 2, 0, 0, 0], ["Orange juice", "1 cup", 112, 2, 26, 0], ["Sports drink", "20 oz", 140, 0, 34, 0],
].map(([name, serving, kcal, protein, carbs, fat]) => ({ name: name as string, serving: serving as string, kcal: kcal as number, protein: protein as number, carbs: carbs as number, fat: fat as number, src: "USDA" }));

/** Your foods first (recent), then everyday foods, matching every word typed. */
export function localFoods(d: Data, q: string): SavedFood[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (f: SavedFood) => words.every((w) => `${f.brand ?? ""} ${f.name}`.toLowerCase().includes(w));
  const seen = new Set<string>();
  return [...(d.recentFoods ?? []), ...COMMON].filter((f) => hit(f) && !seen.has(f.name.toLowerCase()) && seen.add(f.name.toLowerCase())).slice(0, 12);
}

type OffProduct = { code?: string; product_name?: string; brands?: string; serving_size?: string; nutriments?: Record<string, number>; product_quantity?: number | string; serving_quantity?: number | string };
function fromOff(p: OffProduct): SavedFood | null {
  const n = p.nutriments ?? {};
  const per = n["energy-kcal_serving"] !== undefined ? "_serving" : "_100g";
  if (n[`energy-kcal${per}`] === undefined || !p.product_name?.trim()) return null;
  return {
    name: p.product_name.trim(), brand: p.brands?.split(",")[0]?.trim() || undefined, code: p.code,
    serving: per === "_serving" ? (p.serving_size || "1 serving") : "100 g",
    kcal: r(n[`energy-kcal${per}`]), protein: r(n[`proteins${per}`]), carbs: r(n[`carbohydrates${per}`]), fat: r(n[`fat${per}`]),
    micros: microsFromOff(n, per),
    src: `Open Food Facts${p.brands?.split(",")[0]?.trim() ? ` · ${p.brands.split(",")[0].trim()}` : ""}`,
  };
}

/** Packaged foods by name from Open Food Facts. Empty if offline. */
export async function searchPackaged(q: string, signal?: AbortSignal): Promise<SavedFood[]> {
  if (q.trim().length < 3) return [];
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q.trim())}&search_simple=1&action=process&json=1&page_size=15&fields=code,product_name,brands,serving_size,nutriments`;
    const res = await fetch(url, { signal });
    const data = (await res.json()) as { products?: OffProduct[] };
    return (data.products ?? []).map(fromOff).filter((f): f is SavedFood => !!f);
  } catch {
    return [];
  }
}

/** The same barcode written the other ways shops print it: UPC-A (12) ⇄ EAN-13 (a leading 0), and GTIN-14. */
export function codeVariants(code: string): string[] {
  const c = code.replace(/\D/g, "");
  const out = [c];
  if (c.length === 12) out.push(`0${c}`);
  if (c.length === 13 && c.startsWith("0")) out.push(c.slice(1));
  if (c.length === 14 && c.startsWith("0")) out.push(c.slice(1), c.slice(2));
  return [...new Set(out)];
}

/** Check digit of an EAN-8 / UPC-A / EAN-13 / GTIN-14, so a misread scan is caught before it's looked up. */
export function validCode(code: string): boolean {
  const c = code.replace(/\D/g, "");
  if (![8, 12, 13, 14].includes(c.length)) return false;
  const digits = c.split("").map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

const timed = (ms: number) => (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(ms) : undefined);

/** How many servings the whole container holds, from the label's weights (owner, Dec 16: "say you'll be using half").
 *  Only when the label gives both; otherwise ¼ ½ ¾ All isn't offered. */
export function packOf(p: { product_quantity?: number | string; serving_quantity?: number | string }, serving: string): number | undefined {
  const whole = Number(p.product_quantity);
  const one = serving === "100 g" ? 100 : Number(p.serving_quantity);
  if (!(whole > 0) || !(one > 0)) return undefined;
  const n = Math.round((whole / one) * 10) / 10;
  return n > 1 ? n : undefined;
}

/** A barcode → the product (per serving when the label gives one, else per 100 g). Open Food Facts first (free, open,
 *  worldwide), then USDA's Branded Foods (free, US labels) through /api/food-lookup. Tries the UPC and EAN forms. */
export async function scanCode(code: string): Promise<SavedFood | { error: string }> {
  const clean = code.replace(/\D/g, "");
  if (clean.length < 6) return { error: "That doesn't look like a barcode." };
  let reached = false;
  for (const c of codeVariants(clean)) {
    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${c}.json?fields=code,product_name,product_name_en,brands,serving_size,nutriments,product_quantity,serving_quantity`, { signal: timed(8000) });
      reached = true;
      if (!res.ok) continue;
      const data = (await res.json()) as { status?: number; product?: OffProduct & { product_name_en?: string } };
      const p = data.product;
      const f0 = data.status && p ? fromOff({ ...p, product_name: p.product_name || p.product_name_en, code: clean }) : null;
      if (f0) return { ...f0, pack: packOf(p!, f0.serving), src: `Label scan · Open Food Facts${f0.brand ? ` · ${f0.brand}` : ""}` };
    } catch { /* try the next form, then USDA */ }
  }
  try {
    const res = await fetch(`/api/food-lookup?upc=${clean}`, { signal: timed(10000) });
    reached = reached || res.ok;
    const { product: u } = (await res.json()) as { product: null | { name: string; brand?: string; per100: { kcal: number; protein: number; carbs: number; fat: number; micros?: Record<string, number> }; servingGrams: number | null; servingText: string | null } };
    if (u) {
      const g = u.servingGrams ?? 100;
      const k = g / 100;
      return {
        name: u.name, brand: u.brand, code: clean, serving: u.servingGrams ? `${u.servingText && !/^\d+(\.\d+)?\s*g$/i.test(u.servingText) ? `${u.servingText} (${Math.round(g)} g)` : `${Math.round(g)} g`}` : "100 g",
        kcal: r(u.per100.kcal * k), protein: r(u.per100.protein * k), carbs: r(u.per100.carbs * k), fat: r(u.per100.fat * k),
        micros: scaleMicros(u.per100.micros, k), src: `Label scan · USDA${u.brand ? ` · ${u.brand}` : ""}`,
      };
    }
  } catch { /* offline */ }
  return reached ? { error: "Not in the free food databases yet. Search it by name, or type the numbers from the label." } : { error: "Couldn't reach the food database. Check your connection." };
}

/** Grams in a serving text, when it says ("100 g", "1 scoop (31 g)"), so 150 g of a per-100 g food scales right. */
export const gramsIn = (serving: string) => { const m = /(\d+(?:\.\d+)?)\s*g\b/i.exec(serving); return m ? Number(m[1]) : null; };
