// Giddit's free brain (owner, Dec 15): "a fully free option, weaker answers would be fine". No AI bill: rules plus
// search over a map of everything you can do in the app ("nodes") and everything the app already knows (the Learn
// articles, What to eat & why, the workout and exercise library). He only says what's written in the app, and points
// to where he read it. When nothing fits, he offers the 2 closest things instead of guessing.
//
// The paid AI (/api/assistant) is an optional boost: used only when the owner has set a key; any error, a spend limit
// reached or no key at all, and Giddit quietly uses this instead.
import { LESSONS, type Lesson } from "./content/learn";
import { EAT_BOOKS } from "./content/eat";
import { PLACES, localAnswer, localSectionEdits, mealCatOf, placeFor, targetOf, type AiAnswer, type AiEdit } from "./assistant";
import { findHits } from "./search";
import { pocketFor, type PocketCtx } from "./content/pocket";
import { ageNow, heightOf, weightOf } from "./body";
import { maintenance } from "./nutrition";
import { LIMITS, type LimitKey } from "./limits";
import type { BodyPart, Data } from "./types";

const none = (): AiAnswer => ({ reply: "", workout: null, meals: null, log: null, person: null, program: null, edits: null });
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean);
const STOP = new Set("a an the and or to of in on for my me i is it do does how why what when should can you your this that are be with about at from get".split(" "));

// ---------- Plain words (owner, Dec 15: "understands simple grammar") ----------
// Filler is dropped and everyday words are mapped to the ones the nodes know, so "um can you like pull up my
// journal real quick" reads as "open my journal". Only used to understand; what they said is kept as they said it.
const FILLER = /\b(um+|uh+|erm|hey giddit|giddit|okay|ok|please|pls|real quick|kinda|sorta|can you|could you|would you|will you|i want you to|i need you to|go ahead and|for me)\b[,]?/g;
const SYN: [RegExp, string][] = [
  [/\b(i wanna|i want to|i'd like to|i would like to|i need to|let me|let's|lets)\s+/g, ""],
  [/\b(routine|session|sesh)\b/g, "workout"],
  [/\bwork out\b/g, "workout"],
  [/\b(begin|kick off|fire up|go live)\b/g, "start"],
  [/\b(pull up|bring up|show me|open up)\b/g, "open"],
  [/\b(get rid of|ditch|lose the|delete)\b/g, "remove"],
  [/\b(switch out|trade out|substitute|sub out|change out)\b/g, "swap"],
  [/\b(brekkie|brekky)\b/g, "breakfast"],
  [/\bh2o\b/g, "water"],
];
export function plain(text: string): string {
  let t = ` ${text.toLowerCase().replace(/[’]/g, "'")} `;
  t = t.replace(FILLER, " ");
  for (const [re, to] of SYN) t = t.replace(re, to);
  t = t.replace(/\s+/g, " ").trim().replace(/^(so|and|like|just|hey|yo)\s+/, "").replace(/\s+(please|thanks|thank you)$/, "");
  return t.replace(/\blike\s+(?=\d|a |some )/g, "").trim();
}
/** The same ask always gives the same key, for learned phrases. */
export const phraseKey = (text: string) => plain(text).replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();

const FOOD_GROUPS: Record<string, string[]> = {
  meat: ["meat", "beef", "pork", "chicken", "turkey", "bacon", "ham", "steak", "sausage", "jerky"],
  fish: ["fish", "salmon", "tuna", "shrimp", "tilapia", "cod"],
  dairy: ["milk", "cheese", "yogurt", "whey", "cottage cheese", "butter"],
  eggs: ["egg"],
  pork: ["pork", "bacon", "ham", "sausage"],
  gluten: ["bread", "pasta", "bagel", "wrap", "cereal", "oats"],
};

// ---------- Nodes: the things you can ask him to do, by plain words ----------
type Node = { k: string; test: (t: string) => boolean; run: (d: Data, text: string, t: string) => AiAnswer | null };

const MEAL_RE = /\b(?:log|put|add|had|ate|eating|i'm having|im having)\s+(.+?)\s+(?:for|at|as)\s+(?:my\s+)?(breakfast|lunch|dinner|supper|a snack|snack)\b/;
const MEAL_RE2 = /\b(breakfast|lunch|dinner|supper|snack)\s*(?:was|is|:|-)\s*(.+)$/;
const MEAL_RE3 = /^(.{3,80}?)\s+for\s+(?:my\s+)?(breakfast|lunch|dinner|supper|a snack|snack)$/;

const NODES: Node[] = [
  // Undo: "undo", "never mind", "put it back"
  { k: "undo", test: (t) => /^(undo|never ?mind|put it back|take that back|undo that)\b/.test(t), run: () => ({ ...none(), reply: "Undone.", undo: true }) },
  // Your name: "call me Sam", "my name is Sam", "change my name to Sam"
  { k: "name", test: (t) => /\b(call me|my name is|change my name to|rename me to)\b/.test(t), run: (_d, text) => {
    const m = /(?:call me|my name is|change my name to|rename me to)\s+([A-Za-z][A-Za-z' -]{0,30})/i.exec(text);
    const n = m?.[1].trim().split(/\s+/)[0];
    return n ? { ...none(), reply: `Got it, ${cap(n)}.`, name: cap(n) } : null;
  } },
  // Meals in the Journal: "put eggs and toast for breakfast", "lunch was chicken and rice". Words only: the app fills
  // the real numbers from the food databases (never Giddit's own).
  { k: "meal", test: (t) => !/^(what|why|how|should|can|which|is|are)\b/.test(t) && (MEAL_RE.test(t) || MEAL_RE2.test(t) || MEAL_RE3.test(t)), run: (_d, _text, t) => {
    const a = MEAL_RE.exec(t) ?? MEAL_RE3.exec(t), b = a ? null : MEAL_RE2.exec(t);
    const food = (a?.[1] ?? b?.[2] ?? "").replace(/^(some|a|an)\s+/, "").trim();
    const slot = a?.[2] ?? b?.[1] ?? "snack";
    if (!food) return null;
    const cat = mealCatOf(slot);
    return { ...none(), reply: `${cap(cat)}: ${food}`, log: { meals: [{ text: food, kcal: 0, protein: 0, cat }], waterOz: 0, weightLb: 0, note: "" } };
  } },
  // A note in the Journal: "note: felt strong today", "add a note ..."
  { k: "note", test: (t) => /^(note|journal|add a note|write down)\b/.test(t), run: (_d, text) => {
    const n = text.replace(/^(note|journal|add a note( that)?|write down)\s*[:,-]?\s*/i, "").trim();
    return n ? { ...none(), reply: "Note saved", log: { meals: [], waterOz: 0, weightLb: 0, note: n } } : null;
  } },
  // Level and water goal: "set my level to beginner", "water goal 100 oz"
  { k: "settings", test: (t) => /\b(level|water goal)\b/.test(t) && /\b(set|change|make|switch|put|to)\b/.test(t), run: (_d, _x, t) => {
    const level = /beginner|brand new/.test(t) ? "beginner" : /intermediate/.test(t) ? "intermediate" : /advanced/.test(t) ? "advanced" : "";
    const oz = /water goal[^\d]*(\d{2,3})/.exec(t);
    if (!level && !oz) return null;
    return { ...none(), reply: "Changed", settings: { level, waterGoalOz: oz ? Number(oz[1]) : 0, kcal: 0, protein: 0 } };
  } },
  // Mid-workout: "swap squats, my knee hurts", "replace bench with push-ups", "remove planks", "drop the warm-up"
  { k: "live", test: (t) => /\b(swap|replace|switch|change|remove|drop|skip|take out|add|more|less|heavier|lighter|sets?|reps?)\b/.test(t), run: (d, text, t) => {
    const w = targetOf(d);
    if (!w) return null;
    // One exercise first ("swap squats" means the squat, not the whole legs section); sections only when no
    // exercise in the workout is named.
    const names = w.blocks.flatMap((b) => b.exercises.map((e) => ({ name: e.name, part: b.part })));
    const ex = names.find((n) => words(n.name).filter((x) => x.length > 3 && !/^(barbell|dumbbell|machine|cable|seated|standing)$/.test(x)).some((x) => t.includes(x.replace(/s$/, ""))));
    if (!ex) return /warm[- ]?up|cool[- ]?down|section|\b(run|jog|bike|row)\b|\b(chest|back|shoulders|arms|legs|glutes|core|abs|full body) (section|part|day)?\b/.test(t) && !/\b(squats?|bench|press|curls?|rows?|lunges?|deadlifts?|planks?)\b/.test(t) ? localSectionEdits(text) : null;
    const base = { move: ex.name, part: ex.part as BodyPart, sets: 0, reps: 0, weight: "" };
    let e: AiEdit | null = null;
    const to = /\b(?:with|for|to)\s+([a-z][a-z -]{2,40})$/.exec(t)?.[1];
    if (/\b(remove|drop|skip|take out)\b/.test(t)) e = { ...base, action: "remove" };
    else if (/\b(replace|switch)\b/.test(t) && to) e = { ...base, action: "replace", to };
    else if (/\b(swap|replace|switch|change)\b/.test(t) || /hurt|pain|sore|can't|cant/.test(t)) e = { ...base, action: "swap" };
    if (!e) return null;
    return { ...none(), reply: e.action === "remove" ? `${ex.name} is out` : `Swapped ${ex.name}`, edits: [e] };
  } },
  // Foods to leave out: "leave out meat", "I'm vegetarian", "I don't eat pork". Not when it's part of a question.
  { k: "avoid", test: (t) => !QUESTION.test(t) && !/\b(plan|week|what|should)\b/.test(t) && /\b(leave out|leave off|no more|i don't eat|i do not eat|i can't eat|i'm allergic to|allergic to|i'm (vegetarian|vegan|pescatarian))\b/.test(t), run: (_d, _x, t) => {
    const diet = /\bvegan\b/.test(t) ? ["meat", "fish", "dairy", "eggs"] : /\bvegetarian\b/.test(t) ? ["meat", "fish"] : /\bpescatarian\b/.test(t) ? ["meat"] : [];
    const said = /(?:leave out|leave off|no more|don't eat|do not eat|can't eat|allergic to)\s+(?:any\s+)?([a-z ,]+?)(?:\s+(?:in|from|out of)\b.*)?$/.exec(t)?.[1] ?? "";
    const items = [...diet, ...said.split(/,|\band\b|\bor\b/).map((x) => x.trim().replace(/^(any|the|my)\s+/, "")).filter((x) => x && x.length < 24)];
    const list = [...new Set(items.flatMap((x) => FOOD_GROUPS[x] ?? FOOD_GROUPS[x.replace(/s$/, "")] ?? [x.replace(/s$/, "")]))];
    return list.length ? { ...none(), reply: `Left out of your food picks: ${[...new Set(items.length ? items : list)].join(", ")}`, avoid: list } : null;
  } },
  // Injuries and limits: "work around my knees", "add back to my limits"
  { k: "limits", test: (t) => /\b(work around|go easy on|protect|add .{1,12} to my limits)\b/.test(t) && /\b(knees?|back|shoulders?|wrists?|elbows?|ankles?|feet|foot|jumping|impact)\b/.test(t), run: (_d, _x, t) => {
    const keys = LIMITS.filter((l) => new RegExp(`\\b(${{ knees: "knees?", back: "back", shoulders: "shoulders?", wrists: "wrists?|elbows?", ankles: "ankles?|feet|foot", impact: "jumping|impact", seated: "seated|wheelchair" }[l.k]})\\b`).test(t)).map((l) => l.k as LimitKey);
    return keys.length ? { ...none(), reply: `Working around ${keys.map((k) => LIMITS.find((l) => l.k === k)!.word).join(" and ")}`, limits: keys } : null;
  } },
  // Start vs open vs build (owner, Dec 15: "open up a workout versus go live"): clear words go straight there;
  // "workout" on its own asks once, "Which one?", with 3 taps. The pick is learned for next time.
  { k: "workout", test: (t) => /\bworkout\b/.test(t) && !QUESTION.test(t) && !/\b(build|make|create|plan|swap|remove|replace|add|log|save|share|find|search|browse|where)\b/.test(t) && !placeFor(t) && !/\b(chest|back|legs?|arms?|shoulders?|glutes?|core|abs|full body|upper|lower|hiit|cardio|yoga|stretch|pilates|run|\d+ ?min\w*|mon|tue|wed|thu|fri|sat|sun)\w*\b/.test(t) && t.split(" ").length <= 7, run: (d, text, t) => {
    if (/\bstart\b/.test(t)) { const w = targetOf(d); return { ...none(), reply: w ? `Here's ${w.name || "your workout"}.` : "Here's today's workout.", go: "train" }; }
    if (/\bopen\b/.test(t) && /\b(my|today's|todays)\b/.test(t)) return { ...none(), reply: "Here's today's workout.", go: "train" };
    return { ...none(), reply: "Which one?", learn: text, choices: [
      { label: "Start today's workout", say: "start my workout" },
      { label: "Find a workout", say: "take me to workouts" },
      { label: "Build my own", say: "take me to build a workout" },
    ] };
  } },
  // Taking you somewhere: "take me to my journal", "where's settings"
  { k: "go", test: (t) => /\b(take me|go to|open|where)\b/.test(t) && !!placeFor(t), run: (_d, _text, t) => { const p = placeFor(t); return p ? { ...none(), reply: `Here's ${PLACES[p].name}.`, go: p } : null; } },
];

// ---------- Knowledge: answers come from the app's own articles ----------
function lessonScore(l: Lesson, ws: string[]): number {
  const title = words(`${l.title} ${l.short} ${l.topic}`);
  const body = words(`${l.why} ${(l.dos ?? []).join(" ")} ${(l.tryList ?? []).join(" ")} ${(l.muscles ?? []).join(" ")}`);
  let s = 0;
  for (const w of ws) {
    const root = w.replace(/(ing|ed|es|s)$/, "");
    if (root.length < 3) continue;
    if (title.some((x) => x.startsWith(root))) s += 3;
    else if (body.some((x) => x.startsWith(root))) s += 1;
  }
  return s;
}
const firstSentences = (s: string, n = 2) => (s.match(/[^.!?]+[.!?]+/g) ?? [s]).slice(0, n).join(" ").trim();

/** "why do I need protein", "how long should I rest", "what is a superset": the best Learn article, in its own words. */
export function knowledge(text: string): { reply: string; find: string } | null {
  const ws = words(text).filter((w) => !STOP.has(w));
  if (!ws.length) return null;
  const ranked = LESSONS.map((l) => ({ l, s: lessonScore(l, ws) })).filter((x) => x.s >= 3).sort((a, b) => b.s - a.s);
  const best = ranked[0]?.l;
  if (!best) return null;
  const book = EAT_BOOKS.find((b) => b.lesson === best.id);
  return { reply: `${best.short} ${firstSentences(best.why)}`, find: book ? book.title : best.title };
}

const QUESTION = /^(why|what|how|when|should|is|are|does|do|can|which|explain|tell me)\b|\?$/;

function one(d: Data, text: string): AiAnswer | null {
  const t = plain(text);
  for (const n of NODES) {
    if (!n.test(t)) continue;
    const a = n.run(d, text, t);
    if (a) return { ...a, free: true };
  }
  return null;
}

/** Several asks at once: "log eggs for breakfast, then set my water goal to 100". Each part has to be understood,
 *  else the whole thing goes on as one ask. */
function merge(list: AiAnswer[]): AiAnswer {
  const out: AiAnswer = { ...none(), free: true };
  const replies: string[] = [];
  for (const a of list) {
    if (a.reply) replies.push(a.reply);
    if (a.log) out.log = out.log ? { meals: [...out.log.meals, ...a.log.meals], waterOz: out.log.waterOz + a.log.waterOz, weightLb: a.log.weightLb || out.log.weightLb, note: [out.log.note, a.log.note].filter(Boolean).join(" ") } : a.log;
    if (a.edits) out.edits = [...(out.edits ?? []), ...a.edits];
    if (a.settings) out.settings = out.settings ? { level: a.settings.level || out.settings.level, waterGoalOz: a.settings.waterGoalOz || out.settings.waterGoalOz, kcal: a.settings.kcal || out.settings.kcal, protein: a.settings.protein || out.settings.protein } : a.settings;
    if (a.avoid) out.avoid = [...(out.avoid ?? []), ...a.avoid];
    if (a.limits) out.limits = [...(out.limits ?? []), ...a.limits];
    if (a.name) out.name = a.name;
    if (a.go) out.go = a.go;
    if (a.undo) out.undo = true;
  }
  out.reply = replies.join(" · ");
  return out;
}
const SPLIT = /\s*(?:;|\.\s+|,?\s+and then\s+|,?\s+then\s+|,?\s+and also\s+|,?\s+also\s+)\s*/i;

/** Only the do-it nodes (no chat): used before the AI too, so quick things are instant and free. */
export function brainQuick(d: Data, text: string): AiAnswer | null {
  // Their own words, learned when they picked after "Which one?" (owner, Dec 15).
  const learned = d.gidPhrases?.[phraseKey(text)];
  if (learned && phraseKey(learned) !== phraseKey(text)) { const a = one(d, learned); if (a) return a; }
  const parts = text.split(SPLIT).map((x) => x.trim()).filter((x) => x.length > 2);
  if (parts.length > 1 && parts.length <= 4) {
    const all = parts.map((p) => one(d, p));
    if (all.every(Boolean) && !all.some((a) => a!.choices)) return merge(all as AiAnswer[]);
  }
  return one(d, text);
}

function ctxOf(d: Data): PocketCtx {
  const lb = weightOf(d), heightIn = heightOf(d), age = ageNow(d);
  const sex = d.foodGoal?.sex ?? (d.mapBody === "female" ? "f" : d.mapBody === "male" ? "m" : undefined);
  const m = lb ? maintenance(lb, { heightIn: heightIn ?? undefined, sex, age }) : null;
  return { lb, heightIn, age, level: d.profile?.level ?? 0, kcal: m?.kcal ?? null, kcalHow: m ? (m.how === "Mifflin-St Jeor" ? " from your height, weight and age" : " from your weight") : "", live: !!targetOf(d) };
}

const SORRY = "I'm sorry, I'm not sure how to answer that one. I can build workouts, log meals, change your workout, find anything in the app, or answer fitness and food questions.";

/** The whole free brain: a node that does it, else a ready-made answer from the pocket, else the app's knowledge,
 *  else the old offline asks, else "Did you mean" with the 2 closest, else an honest "not sure". Never made up. */
export function brainAnswer(d: Data, text: string): AiAnswer {
  const t = plain(text);
  const q = brainQuick(d, text);
  if (q) return q;
  const why = /^(why|what is|what are|what's|explain)\b/.test(t);
  if (why) {
    const k = knowledge(t);
    if (k) return { ...none(), reply: k.reply, find: k.find, free: true };
  }
  const p = pocketFor(t);
  if (p) return { ...none(), reply: p.reply(ctxOf(d)), find: p.find ?? null, choices: p.choices, free: true };
  if (QUESTION.test(t)) {
    const k = knowledge(t);
    if (k) return { ...none(), reply: k.reply, find: k.find, free: true };
  }
  const old = localAnswer(t);
  if (old.workout || old.log || old.go || old.find) return { ...old, free: true };
  const hits = findHits(d, t, 2);
  if (hits.length) return { ...none(), reply: "Did you mean one of these?", find: t, free: true };
  const k = knowledge(t);
  if (k) return { ...none(), reply: k.reply, find: k.find, free: true };
  return { ...none(), reply: SORRY, free: true, choices: [{ label: "Build me a workout", say: "build me a full body workout" }, { label: "Find a workout", say: "take me to workouts" }, { label: "What to eat & why", say: "take me to what to eat" }] };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
