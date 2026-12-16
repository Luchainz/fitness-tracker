// Food for a day (owner, Dec 15): "maybe I have eaten things OR I plan on eating something… log a meal I might want
// to put on my calendar for another day… take meals I've logged and create them into a meal PLAN" — the same chain as
// workouts: foods → meals → meal plans. A day's foods are grouped by meal (Breakfast, Lunch, Dinner, Snack); each
// group is "a meal" you can eat (✓), plan (○), log again, save, put in a plan, put on the calendar, send or remove.
// Planned foods (a future day, or not eaten yet) don't count toward what you ate until you tick them.
import { addDays, nowHM, todayKey } from "./dates";
import { blankEntry } from "./journal";
import { sumMicros } from "./micros";
import { getData, uid, update } from "./store";
import type { Data, Meal, MealCategory, Micros, PlanMeal, SavedMeal } from "./types";

export const CAT_LABEL: Record<MealCategory, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack", beverage: "Drinks", other: "Other" };
const ORDER: MealCategory[] = ["breakfast", "lunch", "dinner", "snack", "beverage", "other"];

export type MealGroup = {
  date: string; cat: MealCategory; label: string; meals: Meal[];
  planned: boolean; // anything in it not eaten yet
  text: string; // one line: "2 eggs, toast, banana"
  items: string; // plain words the food lookup can read again, one per line
  kcal: number; protein: number; carbs: number; fat: number; micros?: Micros;
  counted: boolean; // every food has numbers
};

/** The words for one food as you'd type it ("1.5 chicken breasts"), else its name with its serving. */
export const wordsOf = (m: Meal) => m.said?.trim() || (m.serving && !/^1 (serving|×)/.test(m.serving) ? `${m.serving.replace(/ × /, " × ")} ${m.text}` : m.text);

export function groupOf(date: string, cat: MealCategory, meals: Meal[]): MealGroup {
  const t = meals.reduce((a, m) => ({ kcal: a.kcal + (m.kcal ?? 0), protein: a.protein + (m.protein ?? 0), carbs: a.carbs + (m.carbs ?? 0), fat: a.fat + (m.fat ?? 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const mic = sumMicros(meals.map((m) => m.micros)).m;
  return {
    date, cat, label: CAT_LABEL[cat], meals, planned: meals.some((m) => m.planned),
    text: meals.map((m) => m.text).join(", "), items: meals.map(wordsOf).join("\n"),
    ...t, micros: Object.keys(mic).length ? mic : undefined,
    counted: meals.every((m) => m.kcal !== undefined),
  };
}

/** A day's meals, in meal order. */
export function mealGroups(d: Data, date: string): MealGroup[] {
  const ms = (d.journal[date]?.meals ?? []).filter((m) => m.text.trim());
  return ORDER.map((c) => ms.filter((m) => m.cat === c)).filter((g) => g.length).map((g) => groupOf(date, g[0].cat, g));
}

/** Eaten and planned totals for a day. */
export function dayTotals(d: Data, date: string) {
  const ms = (d.journal[date]?.meals ?? []).filter((m) => m.text.trim());
  const sum = (xs: Meal[]) => xs.reduce((a, m) => ({ kcal: a.kcal + (m.kcal ?? 0), protein: a.protein + (m.protein ?? 0), carbs: a.carbs + (m.carbs ?? 0), fat: a.fat + (m.fat ?? 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  return { eaten: sum(ms.filter((m) => !m.planned)), planned: sum(ms.filter((m) => m.planned)), micros: sumMicros(ms.filter((m) => !m.planned).map((m) => m.micros)) };
}

/** Meals you had before (newest first, one of each), for one-tap logging. Only ones with numbers. */
export function recentGroups(d: Data, from = todayKey(), days = 21, n = 6): MealGroup[] {
  const seen = new Set<string>();
  const out: MealGroup[] = [];
  for (let i = 0; i <= days && out.length < n; i++) {
    const k = addDays(from, -i);
    for (const g of mealGroups(d, k)) {
      const key = g.text.toLowerCase();
      if (!g.counted || !g.kcal || seen.has(key)) continue;
      seen.add(key);
      out.push(g);
      if (out.length >= n) break;
    }
  }
  return out;
}

/** Copy a meal onto days. Future days (and `planned`) go in as planned; today goes in as eaten. Returns Undo. */
export function copyGroup(g: Pick<MealGroup, "meals">, cat: MealCategory, dates: string[], planned?: boolean): () => void {
  const today = todayKey();
  const made = new Set<string>();
  update((x) => {
    for (const date of dates) {
      const j = (x.journal[date] ??= blankEntry(date));
      const plan = planned ?? date > today;
      for (const m of g.meals) { const id = uid(); made.add(id); j.meals.push({ ...structuredClone(m), uid: id, cat, time: date === today && !plan ? nowHM() : "", planned: plan || undefined }); }
      j.updatedAt = Date.now();
    }
  });
  return () => update((x) => { for (const date of dates) { const j = x.journal[date]; if (j) j.meals = j.meals.filter((m) => !made.has(m.uid)); } });
}

/** One meal with its numbers already known (a saved meal, a plan meal) as one line on a day. */
export function logWhole(date: string, cat: MealCategory, name: string, n: { kcal: number; protein: number; carbs?: number; fat?: number; micros?: Micros }, src: string, said?: string, planned?: boolean): string {
  const plan = planned ?? date > todayKey();
  const id = uid();
  update((x) => {
    const j = (x.journal[date] ??= blankEntry(date));
    j.meals.push({ uid: id, cat, time: date === todayKey() && !plan ? nowHM() : "", text: name, serving: "1 serving", kcal: Math.round(n.kcal), protein: Math.round(n.protein), carbs: Math.round(n.carbs ?? 0), fat: Math.round(n.fat ?? 0), src, ...(n.micros ? { micros: n.micros } : {}), ...(said ? { said } : {}), ...(plan ? { planned: true } : {}) });
    j.updatedAt = Date.now();
  });
  return id;
}

/** Tick a planned meal: eaten. Tick again: back to planned (only when you tapped by mistake). */
export function setEaten(date: string, cat: MealCategory, eaten: boolean) {
  update((x) => {
    const j = x.journal[date];
    if (!j) return;
    for (const m of j.meals) if (m.cat === cat) { m.planned = eaten ? undefined : true; if (eaten && !m.time && date === todayKey()) m.time = nowHM(); }
    j.updatedAt = Date.now();
  });
}

/** Remove a meal from a day; returns Undo. */
export function removeGroup(date: string, cat: MealCategory): () => void {
  const before = structuredClone(getData().journal[date]?.meals ?? []);
  update((x) => { const j = x.journal[date]; if (j) { j.meals = j.meals.filter((m) => m.cat !== cat); j.updatedAt = Date.now(); } });
  return () => update((x) => { const j = (x.journal[date] ??= blankEntry(date)); j.meals = [...before, ...j.meals.filter((m) => !before.some((b) => b.uid === m.uid))]; });
}

/** A good name for a logged meal: its first food, or "Breakfast" with a few. */
export const nameOf = (g: MealGroup) => (g.meals.length === 1 ? g.meals[0].text : g.meals.length === 2 ? `${g.meals[0].text} & ${g.meals[1].text}` : `My ${g.label.toLowerCase()}`);

/** Keep a logged meal as a named meal (numbers come along, so nothing is looked up again). */
export function saveGroup(g: MealGroup, name = nameOf(g)): string {
  const id = uid();
  const meal: SavedMeal = {
    id, name, items: g.items, makes: 1, createdAt: Date.now(), kcal: g.kcal, protein: g.protein, carbs: g.carbs, fat: g.fat, micros: g.micros,
    parts: g.meals.map((m) => ({ text: wordsOf(m), name: m.text, amount: m.serving ?? "", kcal: m.kcal ?? 0, protein: m.protein ?? 0, carbs: m.carbs ?? 0, fat: m.fat ?? 0, src: (m.src ?? "").split(" · ")[0] })),
    checked: g.counted ? g.items : undefined,
  };
  update((x) => { (x.meals ??= []).unshift(meal); });
  return id;
}

/** Put a logged meal into the meal plan (making one if there isn't one). */
export function groupToPlan(g: MealGroup) {
  const pm: PlanMeal = { label: g.label, items: g.items, kcal: g.kcal, protein: g.protein, carbs: g.carbs, fat: g.fat, micros: g.micros, checked: g.counted ? g.items : undefined };
  update((x) => {
    x.mealPlan ??= { id: uid(), createdAt: Date.now(), days: 5, name: "My meal plan", meals: [], shopping: [], by: "me" };
    x.mealPlan.meals.push(pm);
  });
}

/** Put the whole meal plan on the calendar: each day's meals as planned, from `start` for the plan's days. */
export function planOnCalendar(d: Data, dates: string[]): { n: number; undo: () => void } {
  const p = d.mealPlan;
  const made = new Set<string>();
  if (p) for (const date of dates) for (const m of p.meals) if (m.items.trim()) made.add(logWhole(date, catOfLabel(m.label), m.label, m, "Meal plan · USDA / Open Food Facts", m.items, true));
  return { n: made.size ? dates.length : 0, undo: () => update((x) => { for (const date of dates) { const j = x.journal[date]; if (j) j.meals = j.meals.filter((m) => !made.has(m.uid)); } }) };
}

export function catOfLabel(label: string): MealCategory {
  const l = label.toLowerCase();
  return /breakfast|morning/.test(l) ? "breakfast" : /lunch|midday/.test(l) ? "lunch" : /dinner|supper|evening/.test(l) ? "dinner" : "snack";
}
