"use client";

// Food (owner, Dec 10): calories, protein, carbs and fat for meals and drinks. Three ways in: type it and let GIDDIT
// estimate, snap a photo, or scan a barcode (Open Food Facts, free and open). Everything stays editable.
import { api } from "./api";
import type { Meal } from "./types";

export type Food = { name: string; serving: string; kcal: number; protein: number; carbs: number; fat: number };
export type Macros = { kcal: number; protein: number; carbs: number; fat: number };

const r = (n: unknown) => Math.max(0, Math.round(Number(n) || 0));

export function totals(meals: Meal[]): Macros {
  return meals.reduce((t, m) => ({ kcal: t.kcal + (m.kcal ?? 0), protein: t.protein + (m.protein ?? 0), carbs: t.carbs + (m.carbs ?? 0), fat: t.fat + (m.fat ?? 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
}
export const sumFoods = (fs: Food[]): Macros => fs.reduce((t, f) => ({ kcal: t.kcal + f.kcal, protein: t.protein + f.protein, carbs: t.carbs + f.carbs, fat: t.fat + f.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
export const macroLine = (m: Partial<Macros>) => [m.kcal ? `${m.kcal.toLocaleString()} cal` : "", m.protein ? `${m.protein}g protein` : "", m.carbs ? `${m.carbs}g carbs` : "", m.fat ? `${m.fat}g fat` : ""].filter(Boolean).join(" · ");

/** Photo or words → foods with their numbers (server route /api/food). */
export async function recognize(input: { image?: string; mediaType?: string; text?: string }): Promise<{ items: Food[]; note?: string } | { error: string }> {
  const res = await api<{ items?: Food[]; note?: string; message?: string }>("/api/food", input);
  if (res.error || !res.items) return { error: res.message ?? res.error ?? "Couldn't estimate that." };
  return { items: res.items.map((f) => ({ name: f.name, serving: f.serving, kcal: r(f.kcal), protein: r(f.protein), carbs: r(f.carbs), fat: r(f.fat) })), note: res.note };
}

/** A barcode → the product, per serving if the label says one, else per 100 g. */
export async function lookupBarcode(code: string): Promise<Food | { error: string }> {
  const clean = code.replace(/\D/g, "");
  if (clean.length < 6) return { error: "That doesn't look like a barcode." };
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=product_name,brands,serving_size,nutriments`);
    const data = (await res.json()) as { status?: number; product?: { product_name?: string; brands?: string; serving_size?: string; nutriments?: Record<string, number> } };
    const p = data.product;
    if (!data.status || !p) return { error: "Not found. Type it instead, or take a photo of the label." };
    const n = p.nutriments ?? {};
    const per = n["energy-kcal_serving"] !== undefined ? "_serving" : "_100g";
    const name = [p.brands?.split(",")[0]?.trim(), p.product_name?.trim()].filter(Boolean).join(" ") || "Scanned item";
    return {
      name, serving: per === "_serving" ? (p.serving_size || "1 serving") : "100 g",
      kcal: r(n[`energy-kcal${per}`]), protein: r(n[`proteins${per}`]), carbs: r(n[`carbohydrates${per}`]), fat: r(n[`fat${per}`]),
    };
  } catch {
    return { error: "Couldn't reach the food database. Check your connection." };
  }
}

/** Shrink a photo to 1024 px JPEG before sending it (fast on a phone connection). */
export async function photoToBase64(file: File): Promise<{ image: string; mediaType: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { image: c.toDataURL("image/jpeg", 0.82).split(",")[1], mediaType: "image/jpeg" };
  } finally {
    URL.revokeObjectURL(url);
  }
}
