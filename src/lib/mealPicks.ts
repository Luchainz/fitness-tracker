// Giddit recommends, for food (owner, Dec 15: "2 suggestions how we have for the workout and exercises that help a
// person build out a meal plan or meal"). Two picks, never a list, each with one line on why. First your own meals
// (saved or eaten before) that fit what's left today; then simple starters in plain words. Starters carry no numbers:
// tapping one looks them up in the food databases like anything you type. Foods you avoid are left out.
import { addDays, todayKey } from "./dates";
import { dayTotals, mealGroups, recentGroups, type MealGroup } from "./dayMeals";
import { perServing, mealsOf } from "./meals";
import { targets } from "./nutrition";
import type { Data, MealCategory, SavedMeal } from "./types";

export type MealPick = {
  key: string; name: string; why: string;
  items: string; // plain words
  n?: { kcal: number; protein: number; carbs: number; fat: number }; // only when the numbers are already known
  from: "saved" | "recent" | "starter";
  meal?: SavedMeal; group?: MealGroup;
};

const STARTERS: Record<"breakfast" | "main" | "snack", { name: string; items: string; why: string; workout?: boolean; protein?: boolean }[]> = {
  breakfast: [
    { name: "Eggs, toast & fruit", items: "3 eggs\n1 slice whole wheat toast\n1 banana", why: "Protein to start the day, easy to make.", protein: true },
    { name: "Yogurt bowl", items: "1 cup greek yogurt\n1/2 cup oats\n1 cup blueberries", why: "High protein, no cooking.", protein: true },
    { name: "Oats & peanut butter", items: "1/2 cup oats\n2 tbsp peanut butter\n1 banana", why: "Slow carbs that last until lunch.", workout: true },
  ],
  main: [
    { name: "Chicken rice bowl", items: "6 oz chicken breast\n1 cup white rice\n1 cup broccoli", why: "Lean protein and carbs, easy to meal prep.", protein: true, workout: true },
    { name: "Taco bowl", items: "4 oz ground beef\n1/2 cup black beans\n1/2 cup white rice\n2 tbsp salsa", why: "Protein and fiber in one bowl.", protein: true },
    { name: "Tofu stir-fry", items: "4 oz tofu\n1 cup brown rice\n1 bell pepper\n1 cup broccoli", why: "Plant protein and lots of veggies.", protein: true },
    { name: "Salmon & sweet potato", items: "6 oz salmon\n1 medium sweet potato\n2 cups spinach", why: "Good fats and carbs to refuel.", workout: true },
  ],
  snack: [
    { name: "Apple & peanut butter", items: "1 apple\n2 tbsp peanut butter", why: "Quick and filling." },
    { name: "Greek yogurt & berries", items: "1 cup greek yogurt\n1 cup strawberries", why: "A protein snack.", protein: true },
    { name: "Banana & almonds", items: "1 banana\n1 oz almonds", why: "Quick fuel before a workout.", workout: true },
  ],
};

const avoids = (d: Data, words: string) => (d.foodAvoid ?? []).some((a) => a.trim() && words.toLowerCase().includes(a.trim().toLowerCase()));
const hasWorkout = (d: Data, date: string) => Object.values(d.workouts).some((w) => w.date === date || w.date === addDays(date, 1));

/** Up to 2 picks for this meal on this day. */
export function mealPicks(d: Data, date: string, cat: MealCategory, n = 2): MealPick[] {
  const g = targets(d);
  const t = dayTotals(d, date);
  const used = t.eaten.kcal + t.planned.kcal;
  const proteinLeft = Math.max(0, g.protein - t.eaten.protein - t.planned.protein);
  const have = new Set((d.journal[date]?.meals ?? []).map((m) => m.cat));
  const slots = Math.max(1, (["breakfast", "lunch", "dinner"] as MealCategory[]).filter((c) => !have.has(c)).length);
  const aim = g.kcal ? Math.max(150, (g.kcal - used) / (cat === "snack" ? 4 : slots)) : cat === "snack" ? 250 : 600;
  const today = new Set([...(d.journal[date]?.meals ?? []).map((m) => m.text.toLowerCase()), ...mealGroups(d, date).map((x) => x.text.toLowerCase())]);

  const own: MealPick[] = [
    ...mealsOf(d).filter((m) => m.kcal > 0).map((m) => ({ key: `s:${m.id}`, name: m.name, items: m.items, n: perServing(m), from: "saved" as const, meal: m, why: "" })),
    ...recentGroups(d, date).filter((r) => r.date !== date).filter((r) => r.cat === cat || (cat !== "snack" && r.cat !== "snack" && r.cat !== "breakfast")).map((r) => ({ key: `r:${r.date}:${r.cat}`, name: r.text, items: r.items, n: { kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat }, from: "recent" as const, group: r, why: "" })),
  ].filter((p) => !avoids(d, p.items) && !today.has(p.name.toLowerCase()));

  const out: MealPick[] = [];
  const fit = [...own].sort((a, b) => Math.abs(a.n!.kcal - aim) - Math.abs(b.n!.kcal - aim))[0];
  if (fit && Math.abs(fit.n!.kcal - aim) <= aim * 0.5) out.push({ ...fit, why: g.kcal ? `Fits the ${Math.round(aim / 10) * 10} cal you have left for ${cat === "snack" ? "a snack" : `${cat}`}.` : fit.from === "saved" ? "One of your saved meals." : "You had it before." });
  if (proteinLeft >= 25) {
    const pro = own.filter((p) => !out.some((o) => o.key === p.key) && p.n!.protein >= 20).sort((a, b) => b.n!.protein / Math.max(1, b.n!.kcal) - a.n!.protein / Math.max(1, a.n!.kcal))[0];
    if (pro) out.push({ ...pro, why: `${pro.n!.protein} g protein, with ${proteinLeft} g to go ${date === todayKey() ? "today" : "that day"}.` });
  }
  const workout = hasWorkout(d, date);
  const list = STARTERS[cat === "breakfast" ? "breakfast" : cat === "snack" || cat === "beverage" ? "snack" : "main"].filter((s) => !avoids(d, s.items) && !own.some((o) => o.name.toLowerCase() === s.name.toLowerCase()));
  const ranked = [...list].sort((a, b) => score(b) - score(a));
  function score(s: (typeof list)[number]) { return (workout && s.workout ? 2 : 0) + (proteinLeft >= 25 && s.protein ? 1 : 0); }
  for (const s of ranked) {
    if (out.length >= n) break;
    out.push({ key: `p:${s.name}`, name: s.name, items: s.items, from: "starter", why: workout && s.workout ? `Workout day: ${s.why.charAt(0).toLowerCase()}${s.why.slice(1)}` : s.why });
  }
  return out.slice(0, n);
}

/** "Find a meal" (Dec 16): Giddit, already told what's left today, what you avoid and what time it is, so the answer
 *  fits ("Quick high-protein dinner under 550 cal"). With Giddit off it opens What to eat & why instead. */
export function mealAsk(d: Data, kcalLeft: number, proteinLeft: number): string {
  const h = new Date().getHours();
  const when = h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 17 ? "snack" : "dinner";
  const cap = kcalLeft > 150 ? ` under ${Math.round(Math.min(kcalLeft, when === "snack" ? 350 : 900) / 50) * 50} cal` : "";
  const protein = proteinLeft >= 20 ? " high-protein" : "";
  const avoid = (d.foodAvoid ?? []).filter(Boolean);
  return `Find me a quick${protein} ${when}${cap}.${proteinLeft > 0 ? ` I have ${Math.round(proteinLeft)} g of protein left today.` : ""}${avoid.length ? ` Leave out ${avoid.join(", ")}.` : ""}`;
}
