// Ready-made meal plans (owner, Dec 16: "we don't necessarily have finished meal plan products… a few or two designated
// to each body type… hide these things or show them, but not overcrowd"). Two per goal (lose, maintain, gain), like the
// curated workouts. Plain words only: the numbers are looked up in USDA / Open Food Facts when you use one, never typed
// here. Everything stays editable once it's yours.
export type ReadyPlan = { id: string; name: string; goal: "lose" | "maintain" | "gain"; why: string; meals: { label: string; items: string }[] };

export const READY_PLANS: ReadyPlan[] = [
  { id: "lean-simple", name: "Lean & simple", goal: "lose", why: "High protein, lots of veggies.", meals: [
    { label: "Breakfast", items: "1 cup greek yogurt\n1 cup blueberries\n1 tbsp honey" },
    { label: "Lunch", items: "6 oz chicken breast\n2 cups mixed salad greens\n1 medium tomato\n1 tbsp olive oil" },
    { label: "Snack", items: "1 apple\n1 oz almonds" },
    { label: "Dinner", items: "6 oz salmon\n1 cup broccoli\n1 medium sweet potato" },
  ] },
  { id: "light-fill", name: "Light but filling", goal: "lose", why: "Big portions, fewer calories.", meals: [
    { label: "Breakfast", items: "1 cup egg whites\n2 cups spinach\n1 slice whole wheat bread" },
    { label: "Lunch", items: "1 can tuna\n1/2 cup black beans\n2 cups mixed salad greens\n2 tbsp salsa" },
    { label: "Snack", items: "1 cup cottage cheese\n1 cup strawberries" },
    { label: "Dinner", items: "4 oz ground turkey\n1 cup brown rice\n1 bell pepper\n1/2 onion" },
  ] },
  { id: "steady", name: "Steady week", goal: "maintain", why: "Balanced plates, every day.", meals: [
    { label: "Breakfast", items: "3 eggs\n1/2 cup oats\n1 banana\n1 cup milk" },
    { label: "Lunch", items: "6 oz chicken breast\n1 cup white rice\n1 cup broccoli" },
    { label: "Snack", items: "1 cup greek yogurt\n1 oz almonds\n1 apple" },
    { label: "Dinner", items: "4 oz lean beef\n1/2 cup black beans\n1 cup white rice\n1 oz cheddar cheese\n2 tbsp salsa" },
  ] },
  { id: "everyday", name: "Everyday easy", goal: "maintain", why: "Few foods, one shopping trip.", meals: [
    { label: "Breakfast", items: "1/2 cup oats\n2 tbsp peanut butter\n1 banana" },
    { label: "Lunch", items: "1 can tuna\n2 flour tortillas\n1 oz cheddar cheese\n2 cups spinach" },
    { label: "Snack", items: "1 apple\n1 oz cheddar cheese" },
    { label: "Dinner", items: "4 oz tofu\n1 cup brown rice\n1 cup broccoli\n1 tbsp olive oil" },
  ] },
  { id: "build", name: "Muscle builder", goal: "gain", why: "Extra protein and carbs.", meals: [
    { label: "Breakfast", items: "3 eggs\n1 cup oats\n1 banana\n1 cup milk" },
    { label: "Lunch", items: "6 oz chicken breast\n1.5 cups white rice\n1/2 avocado" },
    { label: "Snack", items: "1 scoop whey protein\n1 cup milk\n2 tbsp peanut butter" },
    { label: "Dinner", items: "6 oz salmon\n1 medium sweet potato\n1 cup broccoli" },
  ] },
  { id: "bulk-easy", name: "Easy bulk", goal: "gain", why: "More calories, easy to eat.", meals: [
    { label: "Breakfast", items: "1 cup greek yogurt\n1/2 cup oats\n2 tbsp honey\n1 oz almonds" },
    { label: "Lunch", items: "4 oz lean beef\n1 cup pasta\n1 oz cheddar cheese" },
    { label: "Snack", items: "2 tbsp peanut butter\n2 slices whole wheat bread\n1 banana" },
    { label: "Dinner", items: "6 oz chicken breast\n1 medium potato\n1 tbsp butter\n1 cup broccoli" },
  ] },
];

const avoid = (words: string, foodAvoid: string[] = []) => foodAvoid.some((a) => a.trim() && words.toLowerCase().includes(a.trim().toLowerCase()));

/** The ready-made plans for your goal first (maintain if not set), leaving out any with foods you avoid. */
export function readyFor(aim: ReadyPlan["goal"] | undefined, foodAvoid?: string[]): ReadyPlan[] {
  const ok = READY_PLANS.filter((p) => !p.meals.some((m) => avoid(m.items, foodAvoid)));
  const goal = aim ?? "maintain";
  return [...ok.filter((p) => p.goal === goal), ...ok.filter((p) => p.goal !== goal)];
}
export const GOAL_WORD: Record<ReadyPlan["goal"], string> = { lose: "Lose fat", maintain: "Stay steady", gain: "Build muscle" };
