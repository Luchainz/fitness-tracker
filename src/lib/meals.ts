"use client";

// Named meals and meal prep (owner, Dec 15): "I'll make taco bowls… I can have the ingredients… and send it to another
// member… it saves under their meal plans." A meal is a name plus the foods in it, typed in plain words. Numbers come
// only from the food databases (lib/foodLookup), never guessed. A meal can go into the meal plan, be logged, or be
// shared as a link; the person who opens the link saves it to Saved › Meals.
import { resolveAll } from "./foodLookup";
import { scaleMicros, sumMicros } from "./micros";
import { getData, uid, update } from "./store";
import type { Data, MealPart, MealPlan, Micros, SavedMeal } from "./types";

export const mealsOf = (d: Data): SavedMeal[] => d.meals ?? [];
export const findMeal = (d: Data, id: string) => mealsOf(d).find((m) => m.id === id);

/** One food per line, or commas / + between them. */
export const ingredientLines = (items: string) => items.split(/\n|,|\s\+\s/).map((s) => s.trim()).filter(Boolean);

export type Counted = { kcal: number; protein: number; carbs: number; fat: number; micros?: Micros; parts: MealPart[]; missing: string[] };

/** Look up every food in the words. Totals are for everything typed (the whole recipe). */
export async function countFoods(items: string): Promise<Counted> {
  const text = ingredientLines(items).join(", ");
  if (!text) return { kcal: 0, protein: 0, carbs: 0, fat: 0, parts: [], missing: [] };
  const res = await resolveAll(text);
  const parts: MealPart[] = [];
  const missing: string[] = [];
  for (const r of res) {
    if (!r.food) { missing.push(r.item.raw); continue; }
    const n = r.servings;
    parts.push({
      text: r.item.raw, name: r.food.brand ? `${r.food.brand} ${r.food.name}` : r.food.name,
      amount: n === 1 ? r.food.serving : `${+n.toFixed(2)} × ${r.food.serving}`,
      kcal: Math.round(r.food.kcal * n), protein: Math.round(r.food.protein * n), carbs: Math.round(r.food.carbs * n), fat: Math.round(r.food.fat * n),
      src: (r.source ?? "").split(" · ")[0],
    });
  }
  const t = parts.reduce((a, p) => ({ kcal: a.kcal + p.kcal, protein: a.protein + p.protein, carbs: a.carbs + p.carbs, fat: a.fat + p.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const micros = sumMicros(res.map((r) => scaleMicros(r.food?.micros, r.servings))).m;
  return { ...t, micros: Object.keys(micros).length ? micros : undefined, parts, missing };
}

export const perServing = (m: Pick<SavedMeal, "kcal" | "protein" | "carbs" | "fat" | "makes">) => {
  const k = Math.max(1, m.makes || 1);
  return { kcal: Math.round(m.kcal / k), protein: Math.round(m.protein / k), carbs: Math.round(m.carbs / k), fat: Math.round(m.fat / k) };
};

export function newMeal(name = "", items = "", makes = 1, from?: string): string {
  const id = uid();
  update((x) => { (x.meals ??= []).unshift({ id, name: name.trim() || "My meal", items, makes, from, createdAt: Date.now(), kcal: 0, protein: 0, carbs: 0, fat: 0 }); });
  return id;
}
export const editMeal = (id: string, fn: (m: SavedMeal) => void) => update((x) => { const m = x.meals?.find((y) => y.id === id); if (m) fn(m); });

/** Count a meal's foods and keep the numbers, unless the words changed while we looked. */
export async function countSavedMeal(id: string) {
  const m = findMeal(getData(), id);
  if (!m) return;
  const items = m.items;
  const c = await countFoods(items);
  editMeal(id, (x) => {
    if (x.items !== items) return;
    Object.assign(x, { kcal: c.kcal, protein: c.protein, carbs: c.carbs, fat: c.fat, micros: c.micros, parts: c.parts, missing: c.missing.length ? c.missing : undefined, checked: items });
  });
}

/** Remove a meal; returns Undo. */
export function removeMeal(id: string): () => void {
  const d = getData();
  const i = mealsOf(d).findIndex((m) => m.id === id);
  if (i < 0) return () => {};
  const copy = structuredClone(d.meals![i]);
  update((x) => { x.meals = (x.meals ?? []).filter((m) => m.id !== id); });
  return () => update((x) => { (x.meals ??= []).splice(Math.min(i, x.meals.length), 0, copy); });
}

/** Put one serving of a meal into the meal plan (making a plan if there isn't one). */
export function addToPlan(m: SavedMeal) {
  update((x) => {
    x.mealPlan ??= { id: uid(), createdAt: Date.now(), days: 5, name: "Meal prep", meals: [], shopping: [], by: "me" };
    x.mealPlan.meals.push({ label: m.name, items: m.items, makes: m.makes > 1 ? m.makes : undefined, kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });
}

/** Keep a meal plan: the one in use if you have none, otherwise in Saved › Meals to switch to later. */
export function keepPlan(p: MealPlan): "using" | "kept" {
  let r: "using" | "kept" = "kept";
  update((x) => {
    const plan = { ...p, id: p.id ?? uid() };
    if (!x.mealPlan || !x.mealPlan.meals.some((m) => m.items.trim())) { x.mealPlan = plan; r = "using"; }
    else (x.mealPlans ??= []).unshift(plan);
  });
  return r;
}

/** Switch to a kept plan; the one in use is kept in its place. */
export function switchPlan(id: string) {
  update((x) => {
    const i = (x.mealPlans ?? []).findIndex((p) => p.id === id);
    if (i < 0) return;
    const [next] = x.mealPlans!.splice(i, 1);
    if (x.mealPlan) x.mealPlans!.unshift({ ...x.mealPlan, id: x.mealPlan.id ?? uid() });
    x.mealPlan = next;
  });
}

/** Food groups to build from without typing (owner: "find some nice categories that I could pull from"). Each line is
 *  plain words the lookup reads, so the numbers still come from the food databases. */
export const FOOD_GROUPS: { k: string; ic: string; foods: string[] }[] = [
  { k: "Protein", ic: "🍗", foods: ["6 oz chicken breast", "4 oz ground beef", "4 oz ground turkey", "6 oz salmon", "2 eggs", "1 can tuna", "4 oz tofu", "1 scoop whey protein"] },
  { k: "Carbs", ic: "🍚", foods: ["1 cup white rice", "1 cup brown rice", "1 medium sweet potato", "1 medium potato", "1 cup pasta", "1 flour tortilla", "1/2 cup oats", "1 cup quinoa"] },
  { k: "Veggies & beans", ic: "🥦", foods: ["1 cup broccoli", "2 cups spinach", "1 medium tomato", "1/2 cup black beans", "2 cups mixed salad greens", "1/2 cup corn", "1/2 onion", "1 bell pepper"] },
  { k: "Fruit", ic: "🍓", foods: ["1 banana", "1 apple", "1 cup blueberries", "1 cup strawberries", "1 orange"] },
  { k: "Dairy & fats", ic: "🧀", foods: ["1 cup greek yogurt", "1 oz cheddar cheese", "1/2 avocado", "1 tbsp olive oil", "2 tbsp peanut butter", "1 oz almonds", "1 cup milk"] },
  { k: "Sauces & extras", ic: "🌶️", foods: ["2 tbsp salsa", "2 tbsp hummus", "1 tbsp honey", "2 tbsp sour cream", "1 tbsp butter"] },
];

// ---------- Starting a meal plan (owner, Dec 16): the same chain as exercises → workouts. "Are we building a plan? Do
// we want to use something we already have, or start from scratch?" The plan in use is never lost: starting another
// keeps it in My plans.
const keepCurrent = (x: Data) => { if (x.mealPlan && x.mealPlan.meals.some((m) => m.items.trim())) (x.mealPlans ??= []).unshift({ ...x.mealPlan, id: x.mealPlan.id ?? uid() }); };

/** A new plan in use: empty (to fill from your meals) or the usual 4 meals to type into. */
export function newPlan(from: "meals" | "scratch") {
  update((x) => {
    keepCurrent(x);
    x.mealPlan = { id: uid(), createdAt: Date.now(), days: 5, name: "My meal plan", by: "me", shopping: [],
      meals: from === "meals" ? [] : ["Breakfast", "Lunch", "Snack", "Dinner"].map((label) => ({ label, items: "", kcal: 0, protein: 0, carbs: 0, fat: 0 })) };
  });
}

/** A copy of one of your plans (the one in use or a kept one), to change without losing the old one. */
export function copyPlan(src: MealPlan) {
  update((x) => {
    const copy: MealPlan = { ...structuredClone(src), id: uid(), createdAt: Date.now(), name: `${src.name?.trim() || "Meal plan"} (copy)`, from: undefined };
    keepCurrent(x);
    x.mealPlan = copy;
  });
}

/** Use a ready-made plan: its words become your plan; numbers are looked up on the plan page. */
export function takeReadyPlan(p: { name: string; meals: { label: string; items: string }[] }) {
  update((x) => {
    keepCurrent(x);
    x.mealPlan = { id: uid(), createdAt: Date.now(), days: 5, name: p.name, by: "me", from: "Giddit", shopping: [], meals: p.meals.map((m) => ({ label: m.label, items: m.items, kcal: 0, protein: 0, carbs: 0, fat: 0 })) };
  });
}

/** Every plan you have, the one in use first. */
export const plansOf = (d: Data): MealPlan[] => [...(d.mealPlan ? [d.mealPlan] : []), ...(d.mealPlans ?? [])];
