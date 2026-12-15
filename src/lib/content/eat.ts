// What to eat & why (owner, Dec 12): the same hub idea as Workouts. Pick a moment or a goal, open its "book":
// why it matters, a few plain tips, and everyday foods with one line on why each helps. Built from GIDDIT's own Learn
// articles (lib/content/learn.ts). No numbers here, ever: tap a food to see its real numbers from USDA / Open Food
// Facts on the food search page, and log it if you track food.
import { LESSONS, type Lesson } from "./learn";

export type EatFood = { name: string; why: string };
export type EatBook = {
  key: string; title: string; emoji: string; line: string; color: string;
  lesson: string; // the Learn article it comes from
  more?: string[]; // other articles worth reading
  foods?: EatFood[]; // when the article's list isn't foods
  tipsFrom?: string; // article whose list is tips, not foods
  ask: string; // what to say to Giddit from here
};

/** "Banana + peanut butter: quick sugar…" → { name, why }. */
const split = (s: string): EatFood => { const i = s.indexOf(":"); return { name: s.slice(0, i).trim(), why: s.slice(i + 1).trim().replace(/^./, (c) => c.toUpperCase()) }; };

export const EAT_BOOKS: EatBook[] = [
  { key: "before", title: "Before a workout", emoji: "🍌", color: "#F5B83D", line: "Carbs for energy, a little protein to keep it going.", lesson: "fuelfoods", more: ["timing", "water"], tipsFrom: "timing",
    ask: "What should I eat before my workout today?" },
  { key: "after", title: "After a workout", emoji: "🍳", color: "#FF7A3D", line: "Protein to rebuild, carbs to refuel.", lesson: "recoverfoods", more: ["timing", "protein"], tipsFrom: "timing",
    ask: "What should I eat after my workout?" },
  { key: "protein", title: "Build muscle", emoji: "🍗", color: "#A8E030", line: "Protein at every meal, lift hard, sleep well.", lesson: "protein", more: ["build", "sleep"], tipsFrom: "protein",
    ask: "Help me eat to build muscle.",
    foods: [
      { name: "Chicken breast", why: "Lean protein that goes with almost anything: rice, wraps, salads, pasta." },
      { name: "Eggs", why: "Cheap, quick protein for any meal of the day." },
      { name: "Greek yogurt", why: "Protein and carbs in one cup; add fruit or granola." },
      { name: "Salmon", why: "Complete protein plus healthy omega-3 fats." },
      { name: "Beans", why: "Plant protein and slow carbs together; beans and rice make a full meal." },
      { name: "Tofu", why: "Plant protein that takes on any flavour." },
      { name: "Turkey", why: "Lean protein with B vitamins; great in sandwiches." },
      { name: "Cottage cheese", why: "Slow, steady protein; a good snack before bed." },
    ] },
  { key: "fuel", title: "Fuel & energy", emoji: "🍚", color: "#3DB2FF", line: "Carbs and fats are fuel. Neither one is the enemy.", lesson: "macros", more: ["cal", "timing"], tipsFrom: "macros",
    ask: "What are good carbs and fats for my training?",
    foods: [
      { name: "Oatmeal", why: "Whole-grain carbs that give steady energy; great for early workouts." },
      { name: "Rice", why: "Easy carbs that refill your muscles after training." },
      { name: "Sweet potato", why: "Carbs with fibre, so the energy comes in slowly." },
      { name: "Banana", why: "Quick, easy carbs you can carry anywhere." },
      { name: "Olive oil", why: "A healthy fat for cooking and dressings." },
      { name: "Almonds", why: "Healthy fats and some protein in a handful." },
      { name: "Avocado", why: "Healthy fats that help you absorb vitamins." },
    ] },
  { key: "lose", title: "Lose fat, keep muscle", emoji: "⚖️", color: "#2CC9B0", line: "Eat a little less, keep lifting, keep protein high.", lesson: "fat", more: ["cal", "spot", "protein"], tipsFrom: "fat",
    ask: "Help me eat to lose fat without losing muscle.",
    foods: [
      { name: "Chicken breast", why: "Lots of protein for the energy, so you keep your muscle." },
      { name: "Broccoli", why: "Fills your plate and keeps you full for very little energy." },
      { name: "Egg whites", why: "Almost pure protein; mix with whole eggs for taste." },
      { name: "Berries", why: "Sweet, full of fibre and vitamins." },
      { name: "Lentils", why: "Protein and fibre together keep you full for hours." },
      { name: "Popcorn", why: "A big, crunchy snack for little energy (go easy on the butter)." },
    ] },
  { key: "gain", title: "Gain weight & size", emoji: "🥜", color: "#B07CFF", line: "Hard to gain? Eat a little more than you burn, every day.", lesson: "ecto", more: ["cal", "build", "protein"], tipsFrom: "ecto",
    ask: "Help me eat to gain weight and muscle.",
    foods: [
      { name: "Whole milk", why: "Protein, carbs and fats you can drink with any meal." },
      { name: "Peanut butter", why: "Lots of energy in a spoonful; add it to toast, oats or shakes." },
      { name: "Oatmeal", why: "Easy to make bigger: add milk, nuts and fruit." },
      { name: "Trail mix", why: "Nuts and dried fruit: an easy snack between meals." },
      { name: "Pasta", why: "A big, easy plate of carbs; add meat or beans for protein." },
      { name: "Salmon", why: "Protein plus healthy fats in one." },
    ] },
  { key: "water", title: "Stay hydrated", emoji: "💧", color: "#7B93FF", line: "Drink before you're thirsty.", lesson: "water", more: ["timing"], tipsFrom: "water",
    ask: "How much water should I drink?",
    foods: [
      { name: "Water", why: "Sip before, during and after training." },
      { name: "Milk", why: "Fluid plus protein; chocolate milk is a classic after a workout." },
      { name: "Watermelon", why: "Mostly water, plus a little natural sugar." },
      { name: "Oranges", why: "Juicy fruit that adds fluid and vitamin C." },
    ] },
];

export const lesson = (id: string): Lesson | undefined => LESSONS.find((l) => l.id === id);
export const eatBook = (k: string | null) => EAT_BOOKS.find((b) => b.key === k);

/** The foods in a book: its own list, or the article's list when the article is a food list. */
export function foodsIn(b: EatBook): EatFood[] {
  if (b.foods) return b.foods;
  return (lesson(b.lesson)?.dos ?? []).filter((s) => s.includes(":")).map(split);
}
/** Tips for a book (never foods): the article's list. */
export function tipsIn(b: EatBook): string[] {
  const l = lesson(b.tipsFrom ?? b.lesson);
  return (l?.dos ?? []).filter((s) => b.tipsFrom || !s.includes(":")).slice(0, 4);
}
/** Leaves out anything in Foods I avoid (allergies, dislikes). */
export function withoutAvoided(list: EatFood[], avoid: string[] = []): EatFood[] {
  const words = avoid.map((a) => a.toLowerCase().trim()).filter(Boolean);
  return list.filter((f) => !words.some((w) => f.name.toLowerCase().includes(w) || w.includes(f.name.toLowerCase())));
}
