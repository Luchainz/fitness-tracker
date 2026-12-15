// Giddit's ready-made answers "in our pocket" (owner, Dec 15): "options in our pocket for all case scenarios…
// always be encouraging… kind and motivating and inspirational", especially about weight. Every line here comes from
// the app's own Learn articles and food books (lib/content/learn.ts, eat.ts) and the same rules the app already uses
// (protein 0.8–1 g per lb, about 1 lb a week, +5 lb when it felt easy). Nothing medical. When a person has told us
// their height, weight or age, the numbers are worked out for them and always called an estimate.
//
// Each answer: a short kind reply, up to 2 cards to tap (find), and up to 3 one-tap next steps (choices).

export type PocketCtx = { lb: number | null; heightIn: number | null; age: number | null; level: 0 | 1 | 2; kcal: number | null; kcalHow: string; live: boolean };
export type Choice = { label: string; say?: string; href?: string };
export type Pocket = { k: string; test: RegExp; reply: (c: PocketCtx) => string; find?: string; choices?: Choice[] };

const proteinFor = (lb: number) => `about ${Math.round(lb * 0.8)}–${Math.round(lb)} g`;

export const POCKET: Pocket[] = [
  // 11. Supplements and medicine: the honest edge. First, so it's never answered with a guess.
  {
    k: "medical",
    test: /\b(supplements?|creatine|pre-?workout powder|fat burners?|steroids?|sarms?|pills?|medication|medicine|prescription|diabet\w*|blood pressure|pregnan\w*|heart condition|chest pain|dizz\w*|faint\w*)\b/,
    reply: () => "That one's for a doctor or a registered dietitian, so I won't guess. What I can do: keep your workouts and food simple and steady. If something hurts sharply, feels dizzy or your chest hurts, stop and get checked.",
    find: "When to see a professional",
    choices: [{ label: "What to eat & why", say: "take me to what to eat" }, { label: "Something gentle today", href: "/workout/curated/stretch" }],
  },
  // 5. Injuries: kind, never a diagnosis; offers to work around it everywhere.
  {
    k: "injury",
    test: /\b(hurts?|hurting|pain(ful)?|injur\w*|sprain\w*|strain\w*|tweak\w*|pulled|torn|sore (knee|back|shoulder|wrist|ankle)s?|bad (knee|back|shoulder|wrist|ankle)s?|surgery)\b/,
    reply: () => "Sorry it's bothering you. Let's train around it, not through it. A little soreness is normal; sharp or growing pain means stop. I can keep exercises that load it out of your picks.",
    find: "Pain rules: how much is okay?",
    choices: [{ label: "Work around my knees", say: "work around my knees" }, { label: "Work around my back", say: "work around my back" }, { label: "Work around my shoulders", say: "work around my shoulders" }],
  },
  // 1. Diets and foods they don't eat.
  {
    k: "diet",
    test: /\b(vegetarian|vegan|plant[- ]based|no meat|don'?t eat (meat|pork|beef|dairy|eggs|fish)|without meat|meatless|halal|kosher|keto|gluten[- ]free|dairy[- ]free|lactose|pescatarian|allerg\w*)\b/,
    reply: () => "Easy, we'll work with what you eat. Protein still matters most: beans, lentils, tofu, Greek yogurt, eggs or fish all count, whatever fits you. Tell me what to leave out and I'll keep it out of every food pick.",
    find: "How much protein do I need?",
    choices: [{ label: "Leave meat out", say: "leave out meat" }, { label: "Open my meal plan", say: "take me to my meal plan" }, { label: "What to eat after training", say: "take me to what to eat" }],
  },
  // 2. Losing weight: never shaming. A journey, small steps.
  {
    k: "lose",
    test: /\b(lose|losing|drop|shed|burn)\b.{0,20}\b(weight|fat|pounds|lbs?|belly|stomach)\b|\b(weight loss|fat loss|slim down|get lean(er)?|cut(ting)? (weight|fat))\b/,
    reply: (c) => `Love that you're going for it. It's a journey, and steady wins: about 1 lb a week. Eat a little less, keep lifting so you keep your muscle, keep protein high${c.lb ? ` (${proteinFor(c.lb)} a day for you)` : ""}, and move every day.${c.kcal ? ` To lose about 1 lb a week, aim near ${c.kcal - 500} calories a day (an estimate${c.kcalHow}).` : ""} Be proud of every week you show up.`,
    find: "Losing fat without losing muscle",
    choices: [{ label: "Set my food goal", say: "take me to food goals" }, { label: "A quick workout now", href: "/workout/curated/quick" }],
  },
  // 3. Gaining weight or size.
  {
    k: "gain",
    test: /\b(gain|put on|add)\b.{0,20}\b(weight|size|mass|muscle|pounds|lbs?)\b|\b(bulk(ing)?|too skinny|hard ?gainer|get bigger)\b/,
    reply: (c) => `You can do this. Eat a little more than you burn, every day${c.kcal ? ` (about ${c.kcal + 300} calories a day for you, an estimate${c.kcalHow})` : ""}, lift close to your limit, and keep protein at every meal${c.lb ? ` (${proteinFor(c.lb)} a day)` : ""}. Sleep is where it all comes together.`,
    find: "How to build muscle",
    choices: [{ label: "Build me a muscle workout", say: "build me a full body workout" }, { label: "Set my food goal", say: "take me to food goals" }],
  },
  // 6a. How much to eat (worked out when we know them).
  {
    k: "eat",
    test: /\bhow (much|many calories)\b.{0,25}\b(eat|calories|food)\b|\bhow many calories\b|\bcalories (do|should) i\b/,
    reply: (c) => c.kcal
      ? `About ${c.kcal} calories a day keeps you where you are (an estimate${c.kcalHow}). Eat a little less to lose, a little more to gain, and check your weight once a week to adjust. Protein: ${c.lb ? proteinFor(c.lb) : "about 0.8–1 g per lb of body weight"} a day.`
      : "It depends on your size and how active you are. Add your height, weight and age in Settings and I'll work out an estimate for you. Until then: protein at every meal, plenty of plants, and water.",
    find: "Calories in plain words",
    choices: [{ label: "Set my food goal", say: "take me to food goals" }, { label: "Add my height and weight", say: "take me to settings" }],
  },
  // 6b. How much to lift.
  {
    k: "lift",
    test: /\bhow (much|heavy)\b.{0,20}\b(lift|weight|should i (use|do|start))\b|\bwhat weight should\b|\bstarting weight\b/,
    reply: (c) => `Pick a weight you can do for every rep with about 2 left in the tank. ${c.level === 0 ? "Starting out, go lighter than you think and nail the form." : "Stay there until every set feels solid, then add 5 lb."} If the last reps get ugly, it's too heavy. I'll remember what you used each time.`,
    find: "Progressive overload: how you improve",
    choices: [{ label: "How to lift safely", say: "how do i lift safely" }],
  },
  // 7. Motivation: kind, small step, no guilt.
  {
    k: "motivation",
    test: /\b(motivat\w*|lazy|don'?t feel like|not feeling it|can'?t get (myself )?(going|started)|fell off|gave up|giving up|keep quitting|no energy|unmotivated|stuck|plateau\w*)\b/,
    reply: () => "Totally normal, it happens to everyone. Life happens, and you can pick up right where you left off. Start tiny: 10 to 15 minutes counts. Showing up is the win, and every time you do, it gets easier. You've got this, and I'm here.",
    choices: [{ label: "Something quick, 15 minutes", href: "/workout/curated/quick" }, { label: "Just a stretch", href: "/workout/curated/stretch" }],
  },
  // 8. Little or no equipment.
  {
    k: "gear",
    test: /\b(no (equipment|gear|weights|gym|dumbbells)|at home|home workouts?|without (equipment|weights|a gym)|only (have )?(dumbbells|bands?|a band|a kettlebell))\b/,
    reply: () => "No problem at all. What you have is plenty to build strength. Set the switch at the top of Workouts to Home, tick what you own once, and every workout swaps in what you can do there.",
    find: "home",
    choices: [{ label: "Open Workouts", say: "take me to workouts" }, { label: "Something quick at home", href: "/workout/curated/quick" }],
  },
  // 9. Sports goals.
  {
    k: "sport",
    test: /\b(basketball|football|soccer|baseball|softball|tennis|volleyball|hockey|track and field|sprint(ing|er)?|jump higher|vertical|run faster|faster mile|5k|10k|marathon|athlete|athletic|agility|speed)\b/,
    reply: () => "Let's get you game-ready. Athlete workouts build power, speed, balance and hand-eye work for any sport. Two to three a week next to practice is a great start, with a rest day before games.",
    choices: [{ label: "Athlete workouts", href: "/workout/curated/athlete" }, { label: "Plan a run", say: "take me to runs" }],
  },
  // 10. Sleep, stress and recovery.
  {
    k: "rest",
    test: /\b(sleep|tired|exhausted|stress(ed)?|anxious|burn(ed|t)? ?out|recover(y|ing)?|rest days?|sore|overtrain\w*)\b/,
    reply: () => "Rest is part of the program, not a break from it. Muscles rebuild while you sleep, so most adults do best with 7 to 9 hours. On a rough day, a walk or a stretch still counts, and that's a win.",
    find: "Sleep is where you grow",
    choices: [{ label: "Stretch & recover", href: "/workout/curated/stretch" }, { label: "Why rest days matter", say: "why do rest days matter" }],
  },
  // 4. Body types, ages and where to start.
  {
    k: "start",
    test: /\b(where (do|should) i start|new to (this|working out|the gym)|beginner|never (worked out|lifted)|first time|i'?m (old|older|over \d\d)|seniors?|body type|ectomorph|mesomorph|endomorph|skinny fat)\b/,
    reply: (c) => `Everybody starts somewhere, and starting is the hardest part, so you're already there. ${c.level === 0 ? "Do a bit less than you think you can, 2 or 3 days a week, and build from there." : "Keep it steady and add a little each week."} Every category is for everyone.`,
    find: "Start slow: your first month",
    choices: [{ label: "Pick my first workout", href: "/workout/curated/quick" }, { label: "Take the tour", href: "/tour" }],
  },
];

/** The pocket answer for this ask, or null. Only questions and "I want…" statements, never a do-it command. */
export function pocketFor(t: string): Pocket | null {
  return POCKET.find((p) => p.test.test(t)) ?? null;
}
