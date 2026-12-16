"use client";

// Food (owner, Dec 10): calories, protein, carbs and fat for meals and drinks. Three ways in: type it and let GIDDIT
// estimate, snap a photo, or scan a barcode (Open Food Facts, free and open). Everything stays editable.
import { api } from "./api";
import { getData, update } from "./store";
import type { Meal } from "./types";
import { resolveAll, type Resolved } from "./foodLookup";
import { scanCode } from "./nutrition";
import { scaleMicros, sumMicros } from "./micros";

export type Food = { name: string; serving: string; kcal: number; protein: number; carbs: number; fat: number };
export type Macros = { kcal: number; protein: number; carbs: number; fat: number };

const r = (n: unknown) => Math.max(0, Math.round(Number(n) || 0));

/** What you ate: planned foods (owner, Dec 15) don't count until you tick them. */
export function totals(meals: Meal[]): Macros {
  return meals.filter((m) => !m.planned).reduce((t, m) => ({ kcal: t.kcal + (m.kcal ?? 0), protein: t.protein + (m.protein ?? 0), carbs: t.carbs + (m.carbs ?? 0), fat: t.fat + (m.fat ?? 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
}
export const sumFoods = (fs: Food[]): Macros => fs.reduce((t, f) => ({ kcal: t.kcal + f.kcal, protein: t.protein + f.protein, carbs: t.carbs + f.carbs, fat: t.fat + f.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
export const macroLine = (m: Partial<Macros>) => [m.kcal ? `${m.kcal.toLocaleString()} cal` : "", m.protein ? `${m.protein}g protein` : "", m.carbs ? `${m.carbs}g carbs` : "", m.fat ? `${m.fat}g fat` : ""].filter(Boolean).join(" · ");

/** Photo or words → foods with their numbers (server route /api/food). */
export async function recognize(input: { image?: string; mediaType?: string; text?: string }): Promise<{ items: Food[]; note?: string } | { error: string; code?: string }> {
  const res = await api<{ items?: Food[]; note?: string; message?: string }>("/api/food", input);
  if (res.error || !res.items) return { error: res.message ?? res.error ?? "Couldn't estimate that.", code: res.error };
  return { items: res.items.map((f) => ({ name: f.name, serving: f.serving, kcal: r(f.kcal), protein: r(f.protein), carbs: r(f.carbs), fat: r(f.fat) })), note: res.note };
}

/** A barcode → the product, per serving if the label says one, else per 100 g (same lookup as Add food's Scan). */
export async function lookupBarcode(code: string): Promise<Food | { error: string }> {
  const f = await scanCode(code);
  if ("error" in f) return f;
  const name = f.brand && !f.name.toLowerCase().includes(f.brand.toLowerCase()) ? `${f.brand} ${f.name}` : f.name;
  return { name, serving: f.serving, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat };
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

// ---------- Automatic numbers (owner, Dec 10; accuracy, Dec 12) ----------
// A meal typed or said without numbers is counted once in the background, but only from the food databases (built-in
// USDA foods, USDA FoodData Central, Open Food Facts via lib/foodLookup), never from an AI guess. If every food in it
// is found, the numbers fill in with their source; if any isn't, nothing is filled in and it shows as not counted, so
// you can search it or type the numbers. Numbers you typed yourself are never touched.
const asking = new Set<string>();
export async function autoCount(date: string) {
  if (typeof window === "undefined") return;
  const todo = (getData().journal[date]?.meals ?? []).filter((m) => m.text.trim() && m.kcal === undefined && !m.counted && !asking.has(m.uid)).slice(0, 6);
  for (const m of todo) {
    asking.add(m.uid);
    let res: Resolved[] = [];
    try { res = await resolveAll(m.text.replace(/\s\+\s/g, ", ")); } catch { /* offline: try again next visit */ asking.delete(m.uid); return; }
    asking.delete(m.uid);
    const found = res.length > 0 && res.every((r) => r.food);
    const t = res.reduce((a, r) => (r.food ? { kcal: a.kcal + r.food.kcal * r.servings, protein: a.protein + r.food.protein * r.servings, carbs: a.carbs + r.food.carbs * r.servings, fat: a.fat + r.food.fat * r.servings } : a), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
    const srcs = [...new Set(res.map((r) => (r.food?.src ?? "").split(" · ")[0]).filter(Boolean))];
    update((x) => {
      const mm = x.journal[date]?.meals.find((y) => y.uid === m.uid);
      if (!mm || mm.kcal !== undefined || mm.text !== m.text) return;
      if (!found) { mm.counted = "none"; return; }
      const micros = sumMicros(res.map((r) => scaleMicros(r.food?.micros, r.servings))).m;
      Object.assign(mm, { kcal: Math.round(t.kcal), protein: Math.round(t.protein), carbs: Math.round(t.carbs), fat: Math.round(t.fat), counted: "auto" as const, src: srcs.join(" + "), ...(Object.keys(micros).length ? { micros } : {}) });
    });
  }
}
