"use client";

// Git (Master UI, Dec 12): one floating chat for everything AI. The server route /api/assistant reads
// what the person typed or said and answers with a short reply plus, when it fits, a workout to build, a meal-prep
// plan, things to log, or a plan for someone else. Workouts are built here from GIDDIT's own exercise list (lib/coach),
// so every move has Swap <part> (same muscle), Change exercise (another movement) and Remove. Without the server
// (no key, signed out, offline) the simple asks still work: workouts by body part and quick logs.
import { ageOf } from "./library";
import { brainAnswer, brainQuick } from "./brain";
import { nextUp, usualFoods } from "./suggest";
import { helpList, wants } from "./helpWith";
import { addSection, cardioBlock, removeExtras, removeSection, setExtras, swapExtras, swapSection } from "./sections";
import { api } from "./api";
import { exerciseById, focusOf, itemFor, options, pickItems, countFor, toWorkoutFromPlan, dayName, type CoachAnswers, type CoachGoal, type Item } from "./coach";
import { blankEntry, setValue } from "./journal";
import { myGear } from "./places";
import { uid, update } from "./store";
import { autoCount, totals } from "./food";
import { addDays, todayKey } from "./dates";
import { nextMonday } from "./programs";
import { runsOf } from "./run";
import { comeback, gidWeek, waterOzOf, whenWord } from "./gid";
import { swapOptions } from "./swap";
import { allExercises } from "./workouts";
import { defaultFit, inCategory, libWorkout, toWorkout, type CategoryKey } from "./library";
import { BODY_PARTS, type BodyPart, type ProgramRun, type Data, type Meal, type MealCategory, type Routine, type Workout } from "./types";

export type AiWorkout = { name: string; parts: BodyPart[]; minutes: number; goal: CoachGoal; supersets?: boolean; level?: "" | "beginner" | "intermediate" | "advanced" };
export type AiMeal = { label: string; items: string; kcal: number; protein: number };
export type AiMeals = { days: number; meals: AiMeal[]; shopping: { aisle: string; items: string[] }[] };
export type AiLog = { meals: { text: string; kcal: number; protein: number; cat: MealCategory }[]; waterOz: number; weightLb: number; note: string };
export type AiPerson = { name: string; summary: string; weightLb: number; goalLb: number; diet: string; limits: string };
export type Weekday = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
// Day styles Giddit writes (new 10 categories) plus the old words saved plans may still hold; normCat maps both.
export type DayStyle = "lift" | Exclude<CategoryKey, "strength"> | "running" | "plyo" | "seated" | "rehab";
/** lib / lv: a day that is one of GIDDIT's ready-made workouts at a set level ("Build on this", Dec 12). */
export type AiDay = { weekday: Weekday; name: string; style: DayStyle; parts: BodyPart[]; minutes: number; lib?: string; lv?: 0 | 1 | 2 };
export type AiPhase = { name: string; weeks: number; goal: CoachGoal; focus: string; days: AiDay[]; why?: string /* Extend plans: why this week (owner, Dec 15) */ };
export type AiProgram = { name: string; expect: string; phases: AiPhase[] };
export type AiEdit = { action: "swap" | "replace" | "remove" | "add" | "sets" | "timer" | "warmup" | "cooldown" | "section_remove" | "section_swap" | "section_add"; move: string; part: BodyPart; sets: number; reps: number; weight: string;
  to?: string; weights?: string[]; rest?: number; rests?: number[]; seconds?: number; warmup?: { name: string; details: string }[] };
export type AiSettings = { level: "" | "beginner" | "intermediate" | "advanced"; waterGoalOz: number; kcal: number; protein: number };
/** Places Giddit can take you (owner, Dec 12: "he's the guide; we can get anywhere by talking to him"). */
export const PLACES: Record<string, { name: string; href: string; words: RegExp }> = {
  home: { name: "Home", href: "/", words: /\bhome\b/ },
  workouts: { name: "Workouts", href: "/workout", words: /\bworkouts?\b(?! plan)/ },
  browse: { name: "Browse workouts", href: "/workout/browse", words: /\bbrowse|library|categor/ },
  programs: { name: "Programs", href: "/programs", words: /\bprograms?\b|\bmy plan\b/ },
  build: { name: "Build a workout", href: "/workout/categories", words: /\bbuild(er)?\b/ },
  saved: { name: "Saved", href: "/saved", words: /\bsaved|bookmark/ },
  train: { name: "Train", href: "/train", words: /\btrain\b/ },
  run: { name: "Runs", href: "/run", words: /\bruns?\b|running|treadmill/ },
  eat: { name: "What to eat & why", href: "/food/find", words: /what (should|to|do|can) i eat|what to eat|eat (before|after)|foods? for|pre.?workout (food|meal|snack)|post.?workout (food|meal)/ },
  nutrition: { name: "Nutrition", href: "/food", words: /\bnutrition|\bfood\b|calories|macros/ },
  mealplan: { name: "Meal plan", href: "/food/plan", words: /meal ?plan|meal prep/ },
  foodgoals: { name: "Food goals", href: "/food/goals", words: /food goal|calorie goal|macro goal/ },
  you: { name: "You", href: "/progress", words: /\bprogress\b|\bstats?\b|\blifts?\b|\bprs?\b|records|\byou tab\b/ },
  calendar: { name: "History (calendar)", href: "/progress", words: /calendar|history/ },
  journal: { name: "Journal", href: "/journal", words: /journal|diary|sleep|mood/ },
  friends: { name: "Friends", href: "/friends", words: /friends?/ },
  learn: { name: "Learn", href: "/learn", words: /\blearn|lessons?|educat/ },
  equipment: { name: "Equipment", href: "/places", words: /equipment|gear|\bgym\b/ },
  settings: { name: "Settings", href: "/profile", words: /settings?|dark mode|light mode|notifications?|colou?r|theme/ },
  account: { name: "Account", href: "/account", words: /account|sign (in|out)|log ?out/ },
  goals: { name: "Goals", href: "/goals", words: /\bgoals?\b/ },
  weight: { name: "Weight goal", href: "/goals/weight", words: /weigh-?ins?|weight goal|my weight/ },
  badges: { name: "Badges", href: "/achievements", words: /badges?|achievements?|streaks?/ },
  report: { name: "Monthly report", href: "/report", words: /report/ },
  tour: { name: "the tour", href: "/tour", words: /\btour\b/ },
};
export type PlaceKey = keyof typeof PLACES;
/** "take me to my journal", "where's settings", "open my calendar" → that place (works offline too). */
export function placeFor(text: string): PlaceKey | null {
  const t = text.toLowerCase();
  if (!/\b(take me|go to|open|where('?s| is| are| do i| can i)|show me|find|navigate|how do i get)\b/.test(t)) return null;
  const hit = (Object.keys(PLACES) as PlaceKey[]).filter((k) => PLACES[k].words.test(t));
  const order: PlaceKey[] = ["tour", "eat", "mealplan", "foodgoals", "weight", "calendar", "browse", "programs", "build", "saved", "journal", "settings", "account", "equipment", "friends", "learn", "badges", "report", "goals", "run", "nutrition", "you", "workouts", "train", "home"];
  return order.find((k) => hit.includes(k)) ?? null;
}

export type AiAnswer = { reply: string; go?: string | null; find?: string | null; workout: AiWorkout | null; meals: AiMeals | null; log: AiLog | null; person: AiPerson | null; remember?: string[]; program?: AiProgram | null; edits?: AiEdit[] | null; settings?: AiSettings | null; undo?: boolean; name?: string; free?: boolean /* from the free brain (lib/brain) */; choices?: { label: string; say?: string; href?: string }[] /* one-tap next steps or "Which one?" */; learn?: string /* their words, learned when they pick a choice */; avoid?: string[] /* foods to leave out */; limits?: string[] /* areas to work around */ };

/** A built workout in the chat: the moves, editable in place. */
export type ChatPlan = { name: string; parts: BodyPart[]; goal: CoachGoal; items: Item[]; seed: number; supersets?: boolean; level?: 0 | 1 | 2 /* who it's for, when not you */ };

export type ChatMsg = {
  id: string;
  role: "user" | "assistant";
  text: string;
  plan?: ChatPlan;
  meals?: AiMeals;
  log?: AiLog & { saved?: boolean };
  person?: AiPerson;
  program?: AiProgram & { startedId?: string };
  edits?: { list: AiEdit[]; workoutId: string; done?: string[] };
  changed?: string[]; // settings Giddit changed, or "Undone"
  go?: string; // a place in the app (PLACES) Git offers to open
  find?: string; // keywords: the top matching workouts / plans / moves show as cards to tap (Dec 12)
  sharedId?: string; // a plan for someone else, saved under Workouts → Sent & Shared
  choices?: { label: string; say?: string; href?: string }[]; // one-tap next steps (Dec 15), or "Which one?"
  learn?: string; // the words to learn from the pick (Dec 15)
};

export const CAPABILITIES = [
  "Build a workout for any muscle group, or turn a rough idea into a plan that runs months or years",
  "Change your workout mid-session: swap a move, add one, or change sets, reps and weight",
  "Make a meal plan around what you like or have (even eggs all week), with real food numbers",
  "Log meals, water, weight or how you feel, just by saying it",
  "Find anything in the app: \"take me to my journal\", \"where are my lifts?\"",
];

export function answers(d: Data, goal: CoachGoal = "muscle"): CoachAnswers {
  const usual = myGear(d);
  return { parts: [], span: "day", days: 3, start: "today", mins: 45, count: null, equipment: usual.equipment, place: usual, max: null, goal, level: (d.profile?.level ?? 0) as 0 | 1 | 2, warmup: [] };
}

// Built for someone else, or at another level ("for my friend, he's a beginner"): use that level, not yours (Dec 12).
const LV: Record<string, 0 | 1 | 2> = { beginner: 0, intermediate: 1, advanced: 2 };
const answersFor = (d: Data, goal: CoachGoal, level?: 0 | 1 | 2): CoachAnswers => { const a = answers(d, goal); return level == null ? a : { ...a, level }; };

export function buildChatPlan(d: Data, w: AiWorkout, seed = Math.floor(Math.random() * 7)): ChatPlan {
  const lv = w.level ? LV[w.level] : undefined;
  const a = answersFor(d, w.goal, lv);
  const parts = w.parts.length ? w.parts : (["Full body"] as BodyPart[]);
  const n = countFor(w.minutes || 45, w.goal, a.level);
  return { name: w.name || dayName(parts), parts, goal: w.goal, items: pickItems(parts, Math.max(n, parts.length), { ...a, parts }, seed), seed, supersets: !!w.supersets, level: lv };
}

/** Swap [part]: another move for the same muscle (same body part and focus), cycling through them in place. */
export function swapSame(d: Data, p: ChatPlan, i: number): ChatPlan {
  const cur = exerciseById(p.items[i].exId);
  const a = answersFor(d, p.goal, p.level);
  const taken = new Set(p.items.map((it) => it.exId));
  const pool = options(cur.body_part, focusOf(cur), a);
  const free = pool.filter((e) => !taken.has(e.id));
  const all = options(cur.body_part, null, a).filter((e) => !taken.has(e.id));
  const next = free[0] ?? all[0];
  if (!next) return p;
  const items = p.items.slice();
  items[i] = { ...itemFor(next, a), sets: p.items[i].sets };
  return { ...p, items };
}

/** Change exercise: a different movement altogether (another focus, or another part of the workout). */
export function changeMove(d: Data, p: ChatPlan, i: number): ChatPlan {
  const cur = exerciseById(p.items[i].exId);
  const a = answersFor(d, p.goal, p.level);
  const taken = new Set(p.items.map((it) => it.exId));
  const parts = p.parts.includes("Full body") ? (BODY_PARTS.filter((x) => x !== "Full body") as BodyPart[]) : p.parts;
  const others = parts.flatMap((part) => options(part, null, a)).filter((e) => !taken.has(e.id) && focusOf(e) !== focusOf(cur));
  const next = others[(p.seed + i) % Math.max(1, others.length)];
  if (!next) return swapSame(d, p, i);
  const items = p.items.slice();
  items[i] = itemFor(next, a);
  return { ...p, items, seed: p.seed + 1 };
}

export const removeMove = (p: ChatPlan, i: number): ChatPlan => ({ ...p, items: p.items.filter((_, k) => k !== i) });

export function planWorkout(d: Data, p: ChatPlan, status: Workout["status"], date = todayKey()): Workout {
  const w = toWorkoutFromPlan({ date, parts: p.parts, items: p.items }, answersFor(d, p.goal, p.level), status);
  w.name = p.name;
  if (p.supersets) pairUp(w);
  return w;
}

/** Supersets (owner, Dec 12): pair moves back to back, A, B, C… Each pair shares a letter; the first move's rest drops to 0
 *  so you go straight into its partner. An odd one out stays on its own. */
export function pairUp(w: Workout) {
  const all = w.blocks.flatMap((b) => b.exercises);
  for (let i = 0; i + 1 < all.length; i += 2) {
    const L = String.fromCharCode(65 + i / 2);
    all[i].superset = L; all[i + 1].superset = L; all[i].rest = 0;
  }
}

export function planRoutine(d: Data, p: ChatPlan): Routine {
  const w = planWorkout(d, p, "planned");
  return { id: uid(), name: p.name, kind: w.kind, blocks: w.blocks, createdAt: Date.now(), timesUsed: 0 };
}

// ---------- Logging ----------
export function saveLog(log: AiLog, date = todayKey()) {
  update((x) => {
    const e = (x.journal[date] ??= blankEntry(date));
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    for (const m of log.meals) {
      // Never Git's or a plan's own numbers (accuracy, Dec 12): the meal goes in as words and autoCount fills the
      // numbers from the food databases, or marks it not counted.
      const meal: Meal = { uid: uid(), cat: m.cat, time, text: m.text };
      e.meals = [...e.meals, meal];
    }
    if (log.waterOz > 0) {
      e.waterOz = (e.waterOz ?? (e.water ?? 0) * 8) + log.waterOz;
      e.waterLog = [...(e.waterLog ?? []), { uid: uid(), oz: log.waterOz, time }];
    }
    if (log.weightLb > 0) setValue(e, "weight", log.weightLb);
    if (log.note.trim()) {
      e.noteLog = [...(e.noteLog ?? []), { uid: uid(), time, text: log.note.trim() }];
      e.notes = e.noteLog.map((n) => n.text).join("\n");
    }
    e.updatedAt = Date.now();
  });
  if (log.meals.length) void autoCount(date);
}

export function mealsToLog(m: AiMeals): AiLog {
  return { meals: m.meals.slice(0, 6).map((x) => ({ text: x.items, kcal: x.kcal, protein: x.protein, cat: mealCatOf(x.label) })), waterOz: 0, weightLb: 0, note: "" };
}

/** "Breakfast", "Pre-workout snack", "Dinner" → the Journal's meal slot. */
export function mealCatOf(label: string): MealCategory {
  const l = label.toLowerCase();
  return /breakfast|morning/.test(l) ? "breakfast" : /lunch|midday/.test(l) ? "lunch" : /dinner|supper|evening/.test(l) ? "dinner" : "snack";
}

// ---------- Talking to the server, and the offline fallback ----------
const PART_WORDS: [RegExp, BodyPart][] = [
  [/\bchest|pec|bench/i, "Chest"], [/\bback\b|lats?\b|rows?\b|pull/i, "Back"], [/shoulder|delt/i, "Shoulders"],
  [/\barms?\b|bicep|tricep|forearm/i, "Arms"], [/\blegs?\b|quad|hamstring|calf|calves|squat/i, "Legs"], [/glute|booty|hips?\b/i, "Glutes"],
  [/\bcore\b|abs\b|oblique/i, "Core"], [/full[- ]?body|everything|total body/i, "Full body"],
];

/** Offline: whole-section changes to the open workout ("drop the warm-up", "swap legs", "add a 10 min run"). */
export function localSectionEdits(text: string): AiAnswer | null {
  const t = text.toLowerCase();
  const none: AiAnswer = { reply: "", workout: null, meals: null, log: null, person: null, program: null, edits: null };
  const base = { move: "", part: "Full body" as BodyPart, sets: 0, reps: 0, weight: "" };
  const parts = PART_WORDS.filter(([re]) => re.test(t)).map(([, p]) => p);
  const edits: AiEdit[] = [];
  const del = /\b(drop|remove|skip|take out|get rid of|delete|no)\b/.test(t), swap = /\b(swap|change|switch|new|different)\b/.test(t), add = /\b(add|put in|throw in|include)\b/.test(t);
  for (const [re, name] of [[/warm[- ]?up/, "warm-up"], [/cool[- ]?down/, "cool-down"]] as const) {
    if (!re.test(t)) continue;
    if (del) edits.push({ ...base, action: "section_remove", move: name });
    else if (swap) edits.push({ ...base, action: "section_swap", move: name });
    else if (add && name === "cool-down") edits.push({ ...base, action: "cooldown", warmup: [{ name: "Stretching", details: "5–10 min · legs, hips, chest, shoulders" }] });
    else if (add) edits.push({ ...base, action: "warmup", warmup: [{ name: "Dynamic stretches", details: "5 min · arm circles, leg swings, walking lunges, hip openers" }] });
  }
  const cardio = /(\d+)\s*-?\s*min(?:ute)?s?\s*(run|jog|bike|row|walk)|\b(run|jog|bike|row)\b/.exec(t);
  if (add && cardio) edits.push({ ...base, action: "section_add", to: cardio[2] ?? cardio[3], seconds: (Number(cardio[1]) || 10) * 60 });
  for (const p of parts) edits.push({ ...base, part: p, action: del ? "section_remove" : swap ? "section_swap" : "section_add" });
  if (!edits.length || !(del || swap || add)) return null;
  const warmGone = edits.some((e) => e.action === "section_remove" && e.move === "warm-up");
  return { ...none, reply: `Done.${warmGone ? " Warm-up's out. A quick one helps you avoid injury, so add it back any time." : ""} Tap Undo if that's not what you wanted.`, edits };
}

export function localAnswer(text: string): AiAnswer {
  const t = text.toLowerCase();
  const place = placeFor(text);
  if (place) return { reply: `Here's ${PLACES[place].name}.`, go: place, workout: null, meals: null, log: null, person: null, program: null, edits: null };
  const none: AiAnswer = { reply: "", workout: null, meals: null, log: null, person: null, program: null, edits: null };
  const water = /(\d+)\s*(oz|ounces?)\b.*water|water.*?(\d+)\s*(oz|ounces?)/.exec(t);
  const cups = /(\d+)\s*(cups?|glass(es)?)\b.*water/.exec(t);
  const weight = /(?:weigh(?:ed|t)?|scale)[^\d]*(\d{2,3}(?:\.\d)?)/.exec(t);
  if (water || cups || weight) {
    const oz = water ? Number(water[1] ?? water[3]) : cups ? Number(cups[1]) * 8 : 0;
    const lb = weight ? Number(weight[1]) : 0;
    return { ...none, reply: [oz ? `${oz} oz of water` : "", lb ? `weight ${lb} lb` : ""].filter(Boolean).join(" and ") + " — tap Save to log it.", log: { meals: [], waterOz: oz, weightLb: lb, note: "" } };
  }
  const parts = PART_WORDS.filter(([re]) => re.test(t)).map(([, p]) => p);
  const mins = /(\d{2,3})\s*(min|minutes)/.exec(t);
  if (parts.length && /workout|train|work on|hit|day|session|build|routine|exercise/.test(t)) {
    const goal: CoachGoal = /strong|heavy|strength/.test(t) ? "strength" : /tone|endurance|light/.test(t) ? "tone" : "muscle";
    const uniq = [...new Set(parts)];
    const level = /beginner|brand new|never (lifted|trained|worked out)|first time|just starting/.test(t) ? "beginner" : /intermediate|some experience/.test(t) ? "intermediate" : /advanced|experienced|athlete/.test(t) ? "advanced" : "";
    return { ...none, reply: `Here's a ${level ? `${level} ` : ""}${uniq.join(" & ").toLowerCase()} workout. Tap a move to swap or remove it.`, workout: { name: dayName(uniq), parts: uniq, minutes: mins ? Number(mins[1]) : 45, goal, level } };
  }
  // What to eat & why (owner, Dec 12): food questions land on the Nutrition hub, built from GIDDIT's Learn articles.
  if (/\b(eat|eating|food|foods|meal|meals|snack|protein|carbs?|diet)\b/.test(t) && !/\blog|\bate\b|\bhad\b/.test(t))
    return { ...none, reply: "Here are foods that help, and why. Tap one to see its real numbers.", find: t };
  const topic = /stretch|mobility|yoga|pilates|hiit|cardio|boxing|warm[- ]?up|recovery|injur|plan|program|running|run\b/.exec(t);
  if (topic) return { ...none, reply: "Here are a few that fit. Tap one to open it.", find: topic[0] };
  return { ...none, reply: "I can build workouts and log water or weight on this phone. Meal prep and plans for other people need Giddit online, which needs you signed in." };
}

/** The heaviest finished set of each move from your last 10 workouts, newest moves first (up to 12): "Goblet squat 35 lb × 10". */
export function lastWeights(d: Data): string[] {
  const out = new Map<string, string>();
  const done = Object.values(d.workouts).filter((w) => w.status === "completed").sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 10);
  for (const w of done) for (const b of w.blocks) for (const e of b.exercises) {
    if (out.has(e.name)) continue;
    const sets = e.sets.filter((s) => s.done && Number(s.weight) > 0);
    if (!sets.length) continue;
    const top = sets.reduce((m, s) => (Number(s.weight) > Number(m.weight) ? s : m));
    out.set(e.name, `${e.name} ${top.weight} lb × ${top.target}`);
  }
  return [...out.values()].slice(0, 12);
}

/** Where you asked from (owner, Dec 12): in the Arms section, Giddit builds around arms but offers to add more. */
export function whereAmI(loc: { pathname: string; search: string } | null = typeof window === "undefined" ? null : window.location): string {
  if (!loc) return "";
  const q = new URLSearchParams(loc.search);
  if (q.get("part")) return `${q.get("part")} section`;
  const m = /^\/workout\/browse\/([^/?]+)/.exec(loc.pathname);
  if (m) { const w = libWorkout(decodeURIComponent(m[1])); return w ? `workout page: ${w.name} (${w.cat})` : "a workout page"; }
  const names: [RegExp, string][] = [[/^\/$/, "Home"], [/^\/workout\/?$/, "Workouts"], [/^\/train/, "Train"], [/^\/food/, "Nutrition"], [/^\/progress/, "You"], [/^\/saved/, "Saved"], [/^\/run/, "Running"], [/^\/workout\/[^/]+$/, "their workout"]];
  return names.find(([r]) => r.test(loc.pathname))?.[1] ?? loc.pathname;
}

export async function ask(d: Data, history: ChatMsg[]): Promise<AiAnswer> {
  // Quick things never wait for the AI (owner, Dec 15): "eggs and toast for breakfast", "swap squats", "call me Sam",
  // "take me to my journal" are done on the phone, free and instant.
  const lastText = [...history].reverse().find((m) => m.role === "user")?.text ?? "";
  const quick = brainQuick(d, lastText);
  if (quick) return quick;
  const today = todayKey();
  const e = d.journal[today];
  const food = totals(e?.meals ?? []);
  const lastW = Object.values(d.journal).filter((j) => j.weight).sort((x, y) => (x.date < y.date ? 1 : -1))[0]?.weight;
  const context = {
    // What they want help with (everything optional, Dec 12). First, so it's never cut off.
    helpWith: helpList(d),
    // Injuries & limits (owner, Dec 12): what to work around in every workout and swap.
    limits: d.limits ?? [],
    // What they told Giddit before (round 24): he remembers and says so once, so they can trust him.
    remembered: (d.giddFacts ?? []).map((f) => f.text),
    name: d.profile?.firstName ?? "", level: ["beginner", "intermediate", "advanced"][d.profile?.level ?? 0], goals: d.profile?.goals ?? [],
    // Height and age (Dec 15, optional): for starting weights, meal sizes and picks. What they'd like more of, too.
    heightIn: d.profile?.heightIn ?? d.foodGoal?.heightIn ?? null, age: ageOf(d.profile), prefer: d.prefer ?? [],
    weightLb: lastW ?? null, foodGoal: d.foodGoal ?? null, today: { kcal: food.kcal, protein: food.protein, waterOz: e?.waterOz ?? 0 },
    liveWorkout: targetOf(d) ? { ...workoutBrief(targetOf(d)!), sections: sectionsOf(targetOf(d)!) } : null,
    // What a trainer who knows you remembers (owner, Dec 12): your last sessions and the weights you used.
    recent: Object.values(d.workouts).filter((w) => w.status === "completed").sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6)
      .map((w) => `${w.date} ${w.name} (${[...new Set(w.blocks.map((b) => b.part))].join(", ")})${w.noWarmup ? ", skipped warm-up" : ""}${w.effort ? `, felt ${w.effort === "right" ? "just right" : w.effort}` : ""}${w.note ? `: "${w.note.slice(0, 80)}"` : ""}`),
    runs: runsOf(d).slice(0, 3).map((r) => `${new Date(r.startedAt).toISOString().slice(0, 10)} ${r.kind} ${r.miles.toFixed(1)} mi${r.incline ? ` at ${r.incline}% incline` : ""}${r.note ? `: "${r.note.slice(0, 60)}"` : ""}`),
    todayNote: (e?.notes ?? "").slice(0, 200),
    fuelAhead: gidWeek(d).map((x) => ({ when: whenWord(x.offset), workout: x.name ?? "rest", kcalEstimate: x.kcal, protein: x.protein })),
    waterOzToday: waterOzOf(d, todayKey()),
    lifts: lastWeights(d),
    activePlan: d.programs.find((r) => r.status === "active")?.name ?? null,
    screen: whereAmI(),
    comeback: comeback(d),
    foodAvoid: d.foodAvoid ?? [],
    usualFoods: wants(d, "food") ? usualFoods(d) : [],
    // A suggestion Giddit can offer when it fits (lib/suggest): from this person's own pattern only.
    nextUp: nextUp(d)?.text ?? null,
  };
  const res = await api<Partial<AiAnswer> & { message?: string }>("/api/assistant", {
    context, messages: history.slice(-12).map((m) => ({ role: m.role, text: m.text })),
  });
  // No key, a spend limit reached, offline or any error: the free brain answers, quietly (owner, Dec 15).
  if (res.error || typeof res.reply !== "string") {
    const last = [...history].reverse().find((m) => m.role === "user")?.text ?? "";
    return brainAnswer(d, last);
  }
  return { reply: res.reply, settings: (res as { settings?: AiSettings }).settings ?? null, undo: !!(res as { undo?: boolean }).undo, workout: res.workout ?? null, meals: res.meals ?? null, log: res.log ?? null, person: res.person ?? null, remember: (res as { remember?: string[] }).remember ?? [], program: res.program ?? null, edits: res.edits ?? null, go: res.go ?? null, find: (res as { find?: string | null }).find ?? null };
}

/** Settings Giddit can change by asking (owner, Dec 12: "anything I would normally edit"). Returns what changed. */
export function applySettings(st: AiSettings): string[] {
  const out: string[] = [];
  update((x) => {
    if (st.level) { const lv = ["beginner", "intermediate", "advanced"].indexOf(st.level) as 0 | 1 | 2; if (x.profile) x.profile.level = lv; x.track = (["new", "some", "exp"] as const)[lv]; out.push(`Level: ${st.level}`); }
    if (st.waterGoalOz > 0) { x.waterGoal = Math.round(st.waterGoalOz); out.push(`Water goal: ${Math.round(st.waterGoalOz)} oz`); }
    if (st.kcal > 0) { x.foodGoal = { ...(x.foodGoal ?? {}), kcal: Math.round(st.kcal) }; out.push(`Calorie goal: ${Math.round(st.kcal).toLocaleString()}`); }
    if (st.protein > 0) { x.foodGoal = { ...(x.foodGoal ?? {}), protein: Math.round(st.protein) }; out.push(`Protein goal: ${Math.round(st.protein)} g`); }
  });
  return out;
}

// ---------- The workout in progress (changes on the fly) ----------
/** The workout being done right now (live or paused), if any. */
export function liveOf(d: Data): Workout | null {
  return Object.values(d.workouts).find((w) => w.status === "in_progress" || w.status === "paused") ?? null;
}
/** The workout Giddit changes: the one in progress, else the planned one open on screen (owner, Dec 12). */
export function targetOf(d: Data): Workout | null {
  const live = liveOf(d);
  if (live) return live;
  const m = typeof window === "undefined" ? null : /^\/workout\/([^/?#]+)$/.exec(window.location.pathname);
  const w = m ? d.workouts[decodeURIComponent(m[1])] : undefined;
  return w && w.status === "planned" ? w : null;
}
const sectionsOf = (w: Workout) => [
  ...(w.extras.some((x) => x.where === "warmup") ? ["Warm-up: " + w.extras.filter((x) => x.where === "warmup").map((x) => x.name).join(", ")] : []),
  ...w.blocks.map((b) => (b.from === "Cardio" ? `Cardio: ${b.exercises[0]?.name}` : b.part)),
  ...(w.extras.some((x) => x.where === "after") ? ["Cool-down: " + w.extras.filter((x) => x.where === "after").map((x) => x.name).join(", ")] : []),
];
const workoutBrief = (w: Workout) => ({
  name: w.name,
  moves: w.blocks.flatMap((b) => b.exercises.map((e) => ({ name: e.name, part: b.part, sets: e.sets.length, done: e.sets.filter((s) => s.done).length, reps: e.sets[0]?.target ?? 0, weights: e.sets.map((s) => s.weight || "body"), rest: e.rest, timed: e.kind === "timed", superset: e.superset ?? "" }))),
  warmup: w.extras.filter((x) => x.where === "warmup").map((x) => `${x.name}${x.details ? ` (${x.details})` : ""}`),
});
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** A plain line for each change, e.g. "Swap Bench Press", shown before they tap Make the changes. */
export function editLine(e: AiEdit): string {
  if (e.action === "add") return e.to ? `Add ${e.to}` : `Add a ${e.part.toLowerCase()} move`;
  if (e.action === "remove") return `Remove ${e.move}`;
  if (e.action === "swap") return `Swap ${e.move} for another ${e.part.toLowerCase()} move`;
  if (e.action === "replace") return `Swap ${e.move} for ${e.to}`;
  if (e.action === "timer") return e.seconds ? `Rest timer: ${e.seconds >= 60 && e.seconds % 60 === 0 ? `${e.seconds / 60} min` : `${e.seconds} sec`}` : "Stop the timer";
  if (e.action === "warmup") return `Warm-up: ${(e.warmup ?? []).map((x) => x.name).join(", ") || "none"}`;
  if (e.action === "cooldown") return `Cool-down: ${(e.warmup ?? []).map((x) => x.name).join(", ") || "none"}`;
  if (e.action === "section_remove") return `Remove ${/warm/i.test(e.move) ? "the warm-up" : /cool/i.test(e.move) ? "the cool-down" : `the ${e.part.toLowerCase()} section`}`;
  if (e.action === "section_swap") return `New ${e.part.toLowerCase()} section`;
  if (e.action === "section_add") return e.to ? `Add a ${Math.round((e.seconds || 600) / 60)}-min ${e.to.toLowerCase()}` : `Add a ${e.part.toLowerCase()} section`;
  const sec = (n: number) => (n >= 60 && n % 60 === 0 ? `${n / 60} min` : `${n} sec`);
  const bits = [e.sets ? `${e.sets} sets` : "", e.reps ? `${e.reps} reps` : "", e.weight ? (/^body/i.test(e.weight) ? "bodyweight" : `${e.weight} lb`) : "",
    e.weights?.length ? `${e.weights.map((w) => (/^body/i.test(w) ? "BW" : w)).join(" / ")} lb` : "", e.rest ? `rest ${sec(e.rest)}` : "", e.rests?.length ? `rest ${e.rests.map(sec).join(", then ")}` : ""].filter(Boolean);
  return `${e.move}: ${bits.join(", ") || "no change"}`;
}

/** Apply Git's changes to a workout. Finished sets are never touched. Returns what it changed, in words. */
export function applyEdits(d: Data, wid: string, edits: AiEdit[]): string[] {
  const done: string[] = [];
  update((x) => {
    const w = x.workouts[wid];
    if (!w) return;
    const find = (name: string) => {
      const n = norm(name);
      for (const b of w.blocks) for (let i = 0; i < b.exercises.length; i++) {
        const m = norm(b.exercises[i].name);
        if (m === n || m.includes(n) || n.includes(m)) return { b, i, e: b.exercises[i] };
      }
      return null;
    };
    const byName = (name: string) => { const n = norm(name); const all = allExercises(d); return all.find((x) => norm(x.name) === n) ?? all.find((x) => norm(x.name).includes(n) || n.includes(norm(x.name))); };
    for (const ed of edits) {
      if (ed.action === "timer") {
        try {
          const t = ed.seconds ? { mode: "down", label: "Rest", running: true, ref: Date.now() + ed.seconds * 1000, stored: 0 } : null;
          if (t) localStorage.setItem(`giddit:timer:${wid}`, JSON.stringify(t)); else localStorage.removeItem(`giddit:timer:${wid}`);
          window.dispatchEvent(new CustomEvent("giddit:timer", { detail: wid }));
        } catch { /* no storage */ }
        done.push(editLine(ed));
        continue;
      }
      // Whole sections (owner, Dec 12): drop / swap / add the warm-up, a body-part section, cardio or the cool-down.
      if (ed.action === "section_remove") {
        if (/warm/i.test(ed.move)) removeExtras(w, "warmup");
        else if (/cool|after/i.test(ed.move)) removeExtras(w, "after");
        else { const b = w.blocks.find((k) => k.part === ed.part && !k.exercises.some((e) => e.sets.some((s) => s.done))); if (!b) continue; removeSection(w, b.uid); }
        done.push(editLine(ed)); continue;
      }
      if (ed.action === "section_swap") {
        if (/warm/i.test(ed.move)) { swapExtras(w, "warmup"); done.push("New warm-up"); continue; }
        if (/cool|after/i.test(ed.move)) { swapExtras(w, "after"); done.push("New cool-down"); continue; }
        const b = w.blocks.find((k) => k.part === ed.part); if (!b) continue; swapSection(d, w, b.uid); done.push(editLine(ed)); continue;
      }
      if (ed.action === "section_add") {
        if (ed.to && /run|jog|bike|cycle|row|walk|cardio|treadmill/i.test(ed.to)) {
          const name = /bike|cycle/i.test(ed.to) ? "Bike" : /row/i.test(ed.to) ? "Row" : /walk/i.test(ed.to) ? "Walk" : "Run";
          w.blocks.unshift(cardioBlock(name, ed.seconds || 600));
        } else addSection(d, w, ed.part);
        done.push(editLine(ed)); continue;
      }
      if (ed.action === "cooldown") { setExtras(w, "after", ed.warmup ?? []); done.push(editLine(ed)); continue; }
      if (ed.action === "warmup") {
        const keep = w.extras.filter((x) => x.where !== "warmup" || x.done);
        w.extras = [...(ed.warmup ?? []).map((m) => ({ uid: uid(), name: m.name, details: m.details, where: "warmup" as const, done: false })), ...keep];
        delete w.noWarmup;
        done.push(editLine(ed));
        continue;
      }
      if (ed.action === "add" && ed.to) {
        const x0 = byName(ed.to);
        if (x0) {
          const ref = w.blocks.flatMap((b) => b.exercises)[0];
          const n = ed.sets || ref?.sets.length || 3;
          const ex = { uid: uid(), exerciseId: x0.id, name: x0.name, equipment: x0.equipment, kind: (ref?.kind ?? "reps") as "reps" | "timed", rest: ref?.rest ?? 90, sets: Array.from({ length: n }, () => ({ done: false, target: ed.reps || ref?.sets[0]?.target || 10, weight: "" })) };
          const part = (x0.body_part as BodyPart) ?? ed.part;
          const b = w.blocks.find((k) => k.part === part) ?? (w.blocks.push({ uid: uid(), part, exercises: [] }), w.blocks[w.blocks.length - 1]);
          b.exercises.push(ex);
          done.push(`Added ${x0.name}`);
          continue;
        }
      }
      if (ed.action === "add") {
        const plan = buildChatPlan(d, { name: "", parts: [ed.part], minutes: 15, goal: "muscle" });
        const inW = w.blocks.flatMap((b) => b.exercises.map((e) => e.exerciseId));
        const it = plan.items.find((k) => !inW.includes(k.exId)) ?? plan.items[0];
        if (!it) continue;
        const ex = planWorkout(d, { ...plan, items: [it] }, "planned").blocks[0].exercises[0];
        if (ed.sets || ed.reps) ex.sets = Array.from({ length: ed.sets || ex.sets.length }, () => ({ ...ex.sets[0], target: ed.reps || ex.sets[0].target }));
        const b = w.blocks.find((k) => k.part === ed.part) ?? (w.blocks.push({ uid: uid(), part: ed.part, exercises: [] }), w.blocks[w.blocks.length - 1]);
        b.exercises.push(ex);
        done.push(`Added ${ex.name}`);
        continue;
      }
      const hit = find(ed.move);
      if (!hit) continue;
      const { b, i, e } = hit;
      if (ed.action === "remove") {
        if (e.sets.some((s) => s.done)) b.exercises[i] = { ...e, sets: e.sets.filter((s) => s.done) };
        else b.exercises.splice(i, 1);
        done.push(`Removed ${e.name}`);
      } else if (ed.action === "replace" && ed.to && byName(ed.to)) {
        const x0 = byName(ed.to)!;
        const left = e.sets.filter((s) => !s.done);
        const fresh = { ...e, uid: uid(), exerciseId: x0.id, name: x0.name, equipment: x0.equipment, perSide: undefined, sets: left.map((s) => ({ ...s, weight: x0.equipment === "Bodyweight" ? "" : s.weight })) };
        if (left.length < e.sets.length) { b.exercises[i] = { ...e, sets: e.sets.filter((s) => s.done) }; b.exercises.splice(i + 1, 0, fresh); }
        else b.exercises[i] = { ...fresh, uid: e.uid };
        done.push(`Swapped ${e.name} for ${x0.name}`);
      } else if (ed.action === "swap" || ed.action === "replace") {
        const inW = w.blocks.flatMap((k) => k.exercises.map((z) => z.exerciseId));
        const opt = swapOptions(d, e, "change", inW)[0];
        if (!opt) continue;
        const left = e.sets.filter((s) => !s.done);
        const fresh = { ...e, uid: uid(), exerciseId: opt.ex.id, name: opt.ex.name, equipment: opt.ex.equipment, perSide: undefined, sets: left.map((s) => ({ ...s, weight: opt.ex.equipment === "Bodyweight" ? "" : s.weight })) };
        if (left.length < e.sets.length) { b.exercises[i] = { ...e, sets: e.sets.filter((s) => s.done) }; b.exercises.splice(i + 1, 0, fresh); }
        else b.exercises[i] = { ...fresh, uid: e.uid };
        done.push(`Swapped ${e.name} for ${opt.ex.name}`);
      } else {
        const weight = ed.weight ? (/^body/i.test(ed.weight) ? "" : ed.weight.replace(/[^\d.]/g, "")) : null;
        let sets = e.sets.map((s) => (s.done ? s : { ...s, target: ed.reps || s.target, weight: weight ?? s.weight }));
        if (ed.sets && ed.sets > sets.length) sets = [...sets, ...Array.from({ length: ed.sets - sets.length }, () => ({ ...sets[sets.length - 1], done: false, skipped: undefined }))];
        if (ed.sets && ed.sets < sets.length) { const keepDone = sets.filter((s) => s.done); sets = [...keepDone, ...sets.filter((s) => !s.done)].slice(0, Math.max(ed.sets, keepDone.length)); }
        // Per-set weights and rest (owner, Dec 12: "15 for the first set, then up 5"; "1 minute, then 2 minutes").
        let k = 0;
        sets = sets.map((s) => {
          if (s.done) return s;
          const wt = ed.weights?.[k], rs = ed.rests?.[k]; k++;
          return { ...s, ...(wt != null && wt !== "" ? { weight: /^body/i.test(wt) ? "" : wt.replace(/[^\d.]/g, "") } : {}), ...(rs ? { rest: rs } : {}) };
        });
        b.exercises[i] = { ...e, sets, ...(ed.rest ? { rest: ed.rest } : {}) };
        done.push(editLine(ed));
      }
    }
    w.blocks = w.blocks.filter((k) => k.exercises.length);
  });
  return done;
}

// ---------- Long plans (2 weeks to 2 years) ----------
/** Longest plan Giddit puts on the calendar in one go (owner, Dec 12: plans can run for years; two years at a time
 *  keeps the phone's storage sane, and a new plan can follow it). */
export const MAX_WEEKS = 104;
const OFFSET: Record<Weekday, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

export const programWeeks = (p: AiProgram) => Math.min(MAX_WEEKS, p.phases.reduce((t, ph) => t + Math.max(1, Math.round(ph.weeks)), 0));
export const daysPerWeek = (p: AiProgram) => Math.max(...p.phases.map((ph) => new Set(ph.days.map((x) => x.weekday)).size), 0);

/** Git's long plan as a program on the calendar: every day a normal planned workout you can change or swap. Lift days
 *  keep the same moves within a phase (so you can add weight week to week) and change with each phase; HIIT, yoga,
 *  pilates, mobility, running and cross days rotate through GIDDIT's ready-made sessions of that kind. */
export function startProgram(d: Data, p: AiProgram, start = nextMonday(), pick?: number[]): ProgramRun {
  const id = uid();
  // Pick weeks (owner, Dec 12): add only the weeks you choose (say week 1 and week 3); they run back to back.
  const chosen = pick?.length ? new Set(pick) : null;
  const weeks = chosen ? Math.min(chosen.size, programWeeks(p)) : programWeeks(p);
  const run: ProgramRun = { name: p.name, kind: "git", days: daysPerWeek(p), lv: d.profile?.level ?? 0, weeks, body: p.expect || "Built by Giddit", ov: {}, id, status: "active", startDate: start, createdAt: Date.now() };
  const fit = defaultFit(d);
  const turn: Record<string, number> = {};
  const out: Workout[] = [];
  let wk = 0;
  let slot = 0;
  p.phases.forEach((ph, pi) => {
    const days = [...new Map(ph.days.map((x) => [x.weekday, x])).values()];
    const plans = days.map((day, di) => day.lib ? null : (day.style === "lift" || !inCategory(day.style).length)
      ? buildChatPlan(d, { name: day.name, parts: day.parts.length ? day.parts : ["Full body"], minutes: day.minutes || 45, goal: ph.goal }, pi * 3 + di)
      : null);
    for (let k = 0; k < Math.max(1, Math.round(ph.weeks)) && wk < MAX_WEEKS; k++, wk++) {
      if (chosen && !chosen.has(wk + 1)) continue;
      const at = slot++;
      days.forEach((day, di) => {
        const date = addDays(start, at * 7 + OFFSET[day.weekday]);
        let w: Workout;
        const pl = plans[di];
        const lw = day.lib ? libWorkout(day.lib) : undefined;
        if (lw) w = toWorkout(lw, { ...fit, level: day.lv ?? fit.level, mins: day.minutes || null }, date, "planned");
        else if (pl) w = planWorkout(d, pl, "planned", date);
        else {
          const list = inCategory(day.style);
          const n = turn[day.style] = (turn[day.style] ?? -1) + 1;
          w = toWorkout(list[n % list.length], { ...fit, mins: day.minutes || fit.mins }, date, "planned");
        }
        w.name = `${p.name} · W${wk + 1} ${day.name}`;
        w.kind = day.name;
        w.programId = id;
        out.push(w);
      });
    }
  });
  update((x) => {
    for (const r of x.programs) if (r.status === "active") { r.status = "ended"; for (const w of Object.values(x.workouts)) if (w.programId === r.id && w.status === "planned") delete x.workouts[w.id]; }
    x.programs.push(run);
    for (const w of out) x.workouts[w.id] = w;
  });
  return run;
}
