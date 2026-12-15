// Ready-made workouts that fit the person (Workout tab 3.4, changed Dec 9): level picks the version of each move,
// sets and reps; "Easy on joints" swaps jumping and running for low-impact moves; "Short on time" drops a round.
import { L } from "./content/programs";
import { barFor, gearPlace, placesFrom, type Place, myGear } from "./places";
import { CATEGORIES, LIBRARY, LIBRARY_ALL, SHOWN_CATEGORIES, normCat, type Amount, type CategoryKey, type LibItem, type LibWorkout, type Three } from "./content/library";
import { matchExercise, parseMove, toExercise } from "./moves";
import { swapOptions } from "./swap";
import { uid, update } from "./store";
import { STARTER_BY_ID, STARTER_BY_NAME, estimateSeconds } from "./workouts";
import { todayKey } from "./dates";
import { fitsMe } from "./limits";
import type { Block, BodyPart, Data, Equipment, Extra, Profile, Workout } from "./types";

export { CATEGORIES, LIBRARY, SHOWN_CATEGORIES, normCat };
export type { CategoryKey, LibWorkout };

export type Level = 0 | 1 | 2;
export const LEVEL_NAMES = ["Beginner", "Intermediate", "Advanced"] as const;
/**
 * How a ready-made workout is fitted to the person: level, easy on joints, a time to aim for (null = as written),
 * the equipment where they are (moves needing anything else are swapped), and swaps they chose "Always".
 */
export type Fit = { level: Level; joints: boolean; mins: number | null; have?: Equipment[]; swaps?: Record<string, string>; items?: string[] /* GEAR ids, for bars (dips, pull-ups) */; adds?: Record<number, LibItem> /* a "Giddit recommends" move added to a part (superset) */ };

export function category(key: string) {
  const k = normCat(key);
  return CATEGORIES.find((c) => c.key === k);
}
export function libWorkout(key: string) {
  return LIBRARY_ALL.find((w) => w.key === key);
}
/** A category's workouts: its own first, then ones from other categories that also fit it (owner, Dec 12). */
export function inCategory(c: CategoryKey | string) {
  const cat = normCat(c);
  if (!cat) return [];
  return [...LIBRARY.filter((w) => w.cat === cat), ...LIBRARY.filter((w) => w.cat !== cat && w.also?.includes(cat))];
}
export const fitsCategory = (w: LibWorkout, c: string) => { const cat = normCat(c); return !!cat && (w.cat === cat || !!w.also?.includes(cat)); };

export function ageOf(p: Profile | null): number | null {
  if (p?.age && p.age > 0) return p.age; // asked as a plain number (Dec 15)
  if (!p?.birthday) return null;
  const b = new Date(`${p.birthday}T12:00:00`);
  if (Number.isNaN(b.getTime())) return null;
  const now = new Date();
  let a = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
  return a;
}

/** What a workout starts fitted to: the person's level. "Easy on joints" was removed (owner, Dec 15); injuries and
 *  "No jumping" in Settings > Injuries & limits cover it. */
export function defaultFit(d: Data): Fit {
  const base: Fit = { level: (d.profile?.level ?? 0) as Level, joints: false, mins: null, have: placeOf(d)?.equipment };
  return withTrainAt(d, base);
}

// Where you train (owner, Dec 15): one switch on Workouts. Gym = every move as written; Home with some equipment =
// only what you ticked; Home, no equipment = bodyweight. Every workout swaps what you can't do there.
export const TRAIN_AT: { key: "gym" | "home" | "none"; name: string; short: string }[] = [
  { key: "gym", name: "Gym", short: "Gym" },
  { key: "home", name: "Home, I have some equipment", short: "Home gear" },
  { key: "none", name: "Home, no equipment", short: "No equipment" },
];
export const HOME_GEAR_START = ["dumbbells", "bands", "mat"];
export function trainAtPlace(d: Data): Place | undefined {
  if (d.trainAt === "home") return gearPlace(d.homeGear ?? HOME_GEAR_START);
  if (d.trainAt === "none") return gearPlace([]);
  return undefined;
}
/** The fit with the Workouts switch applied (it wins over the older "Only what I have"). */
export function withTrainAt(d: Data, f: Fit): Fit {
  if (!d.trainAt) return f;
  const p = trainAtPlace(d);
  return { ...f, have: p?.equipment, items: p?.items };
}

const pick = <T,>(v: Three<T>, lv: Level): T => (Array.isArray(v) ? (v as [T, T, T])[lv] : v);

// Jumping and running → the same idea without the landing.
const LOW_IMPACT: [RegExp, string][] = [
  [/^burpee tuck jumps?$|^burpees?$/i, "Step-back burpee (no jump)"],
  [/^jump squat$|^squat jump.*/i, "Bodyweight squat"],
  [/^jump lunge$/i, "Reverse lunge"],
  [/^skater jumps$/i, "Skater step-touch"],
  [/^high knees$/i, "March in place, knees high"],
  [/^sprint in place$/i, "Fast march"],
  [/^jumping jacks$/i, "Step jacks (no jump)"],
  [/^box jump$/i, "Step-up"],
  [/^plank jack \+ climber$|^mountain climbers?$/i, "Step-back mountain climber"],
  [/^jump rope$/i, "Boxer shuffle (no jump)"],
  [/^jump rope or boxer shuffle$/i, "Boxer shuffle (no jump)"],
  [/^clap push-up$/i, "Push-up"],
  [/^sprawl$/i, "Step-back sprawl"],
  [/^a-skips$/i, "High-knee march"],
  [/^hill run, up$/i, "Hill walk, fast"],
  [/^run, (fast|tempo)$/i, "Power walk, fast"],
  [/^run, easy$/i, "Brisk walk"],
  [/^kettlebell swing$/i, "Kettlebell deadlift"],
];

export function moveText(move: Three<string>, fit: Fit): string {
  let t = pick(move, fit.level);
  if (t.startsWith("@")) t = L[t.slice(1)]?.[fit.level] ?? t.slice(1);
  if (fit.joints) {
    const name = t.split("·")[0].trim();
    const hit = LOW_IMPACT.find(([re]) => re.test(name));
    if (hit) t = t.replace(name, hit[1]);
  }
  return t;
}

/** "30s" → 30, "2min" → 120, 8 → null (reps). */
function seconds(a: Amount): number | null {
  if (typeof a === "number") return null;
  const m = /^(\d+)\s*(s|min)$/.exec(a.trim());
  return m ? Number(m[1]) * (m[2] === "min" ? 60 : 1) : null;
}
export function timeText(s: number) {
  if (s >= 60 && s % 60 === 0) return `${s / 60} min`;
  if (s > 60) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min`;
  return `${s} seconds`;
}

export type Line = { name: string; extra: string; amount: string; note?: string; reps: number; secs: number | null; text: string; was?: string };

// A trainer's swap for each kind of move when the gear isn't there (owner, Dec 15: home with some equipment, or
// none at all). First choice whose gear you have wins; null = needs nothing. Used before the generic swap finder.
const SMART: [RegExp, [string, string | null][]][] = [
  [/hip thrust/i, [["Dumbbell hip thrust", "dumbbells"], ["Band hip thrust (kneeling)", "bands"], ["Glute bridge, feet raised", null]]],
  [/romanian deadlift|\bdeadlift|pull through|good morning/i, [["Dumbbell romanian deadlift", "dumbbells"], ["Kettlebell deadlift", "kettlebells"], ["Single-leg romanian deadlift", null]]],
  [/clean|snatch/i, [["Dumbbell hang clean", "dumbbells"], ["Kettlebell swing", "kettlebells"], ["Squat jump", null]]],
  [/swing/i, [["Kettlebell swing", "kettlebells"], ["Dumbbell romanian deadlift", "dumbbells"], ["Glute bridge", null]]],
  [/leg press|hack squat|back squat|front squat|goblet squat|smith|thruster/i, [["Dumbbell goblet squat", "dumbbells"], ["Kettlebell goblet squat", "kettlebells"], ["Bodyweight squat", null]]],
  [/leg extension/i, [["Split squat", null]]],
  [/leg curl/i, [["Stability ball leg curl", "ball"], ["Sliding leg curl", null]]],
  [/abduction/i, [["Mini band side walk", "minibands"], ["Side-lying leg raise", null]]],
  [/adduction/i, [["Side-lying inner thigh raise", null]]],
  [/(cable|glute) kickback/i, [["Donkey kick", null]]],
  [/calf raise/i, [["Dumbbell standing calf raise", "dumbbells"], ["Single-leg calf raise", null]]],
  [/(?<!leg |nordic )curl/i, [["Dumbbell biceps curl", "dumbbells"], ["Band alternating biceps curl", "bands"], ["Chin-up", "pullupbar"], ["Towel curl", null]]],
  [/triceps|pushdown|skull/i, [["Dumbbell seated triceps extension", "dumbbells"], ["Band triceps pushdown", "bands"], ["Triceps dip", "dipbars"], ["Bench dip on floor", null]]],
  [/chest dip|\bdips?\b/i, [["Chest dip (lean forward)", "dipbars"], ["Decline push-up", null]]],
  [/lateral raise|front raise/i, [["Dumbbell lateral raise", "dumbbells"], ["Band lateral raise", "bands"], ["Lying Y-T raise", null]]],
  [/shoulder press|overhead press|arnold|landmine press/i, [["Dumbbell seated shoulder press", "dumbbells"], ["Band shoulder press", "bands"], ["Pike push-up", null]]],
  [/rear delt|face pull|reverse fly|pull-apart/i, [["Dumbbell rear delt raise", "dumbbells"], ["Band face pull", "bands"], ["Lying Y-T raise", null]]],
  [/bench press|chest press|fly|pec deck|crossover/i, [["Dumbbell bench press", "dumbbells"], ["Band bench press", "bands"], ["Push-up", null]]],
  [/pulldown|pull-up|chin-up|dead hang/i, [["Pull-up", "pullupbar"], ["Band close-grip pulldown", "bands"], ["Superman pull", null]]],
  [/\brow\b/i, [["One-arm dumbbell row", "dumbbells"], ["Band one arm standing low row", "bands"], ["Inverted row under a sturdy table", null]]],
  [/halo|kettlebell/i, [["Dumbbell goblet squat", "dumbbells"], ["Bodyweight squat", null]]],
  [/crunch|pallof|woodchop|oblique twist/i, [["Russian twist", null]]],
  [/lunge|split squat/i, [["Dumbbell lunge", "dumbbells"], ["Reverse lunge", null]]],
];
/** The gear a move's name asks for: each entry is "any one of these" (GEAR ids). */
function gearIn(name: string): string[][] {
  const out: string[][] = [];
  if (/dumbbell/i.test(name)) out.push(["dumbbells"]);
  if (/kettlebell/i.test(name)) out.push(["kettlebells"]);
  if (/barbell|ez-bar|smith/i.test(name)) out.push(["barbell"]);
  if (/cable/i.test(name)) out.push(["cable"]);
  if (/machine|leg press|pec deck|hack squat/i.test(name)) out.push(["m-legs", "m-chest", "m-back", "m-arms"]);
  if (/\bband|mini band/i.test(name)) out.push(["bands", "minibands"]);
  if (/medicine ball|med ball/i.test(name)) out.push(["medball", "ball"]);
  return out;
}
function smartSwap(name: string, items: string[]): string | null {
  const hit = SMART.find(([re]) => re.test(name));
  if (!hit) return null;
  const opt = hit[1].find(([to, need]) => (need === null || items.includes(need)) && to.toLowerCase() !== name.toLowerCase() && gearIn(to).every((g) => g.some((id) => items.includes(id))));
  return opt ? opt[0] : null;
}

/** The move to do: your "Always" swap first, then a swap if your place doesn't have the equipment. */
function fitted(text: string, fit: Fit): { text: string; was?: string } {
  const name = parseMove(text).name;
  const mine = fit.swaps?.[name];
  if (mine) return { text: mine, was: name };
  // Dips need dip bars, pull-ups need a bar (owner, Dec 15: some homes have dip bars, most don't).
  const bar = fit.items ? barFor(name) : null;
  if (bar && !fit.items!.includes(bar)) {
    const smart = smartSwap(name, fit.items!);
    if (smart && !barFor(smart)) return { text: smart, was: name };
    const m = matchExercise(name);
    const opt = swapOptions(null, { exerciseId: m.id, name, equipment: m.equipment } as never, "none", [], fit.have).find((o) => !barFor(o.ex.name));
    if (opt) return { text: opt.ex.name, was: name };
  }
  // Where you train is known (owner, Dec 15): any move whose name says gear you don't have gets a trainer's swap.
  if (fit.items) {
    const need = gearIn(name);
    if (need.some((g) => !g.some((id) => fit.items!.includes(id)))) {
      const smart = smartSwap(name, fit.items);
      if (smart && gearIn(smart).every((g) => g.some((id) => fit.items!.includes(id))) && !(barFor(smart) && !fit.items.includes(barFor(smart)!))) return { text: smart, was: name };
    }
  }
  // The name says gear you have (a dumbbell hip thrust at home with dumbbells): do it as written.
  if (fit.items && gearIn(name).length && gearIn(name).every((g) => g.some((id) => fit.items!.includes(id))) && !barFor(name)) return { text };
  if (fit.have) {
    const m = matchExercise(name);
    // Only moves that clearly need equipment: an exact library name, or the name says what it's done with.
    const exact = STARTER_BY_NAME.has(name.toLowerCase());
    const says = /dumbbell|barbell|kettlebell|cable|machine|band|leg press|pulldown|ez-bar/i.test(name);
    if (!m.id.startsWith("move:") && (exact || says) && !fit.have.includes(m.equipment as Equipment)) {
      const smart = fit.items ? smartSwap(name, fit.items) : null;
      if (smart && !(barFor(smart) && !fit.items!.includes(barFor(smart)!))) return { text: smart, was: name };
      const opt = swapOptions(null, { exerciseId: m.id, name, equipment: m.equipment } as never, "none", [], fit.have).find((o) => !fit.items || !barFor(o.ex.name) || fit.items.includes(barFor(o.ex.name)!));
      if (opt) return { text: opt.ex.name, was: name };
    }
  }
  return { text };
}

export function line(it: LibItem, fit: Fit): Line {
  const f = fitted(moveText(it[0], fit), fit);
  const text = f.text;
  const m = parseMove(text);
  const s = m.seconds ?? seconds(pick(it[1], fit.level));
  const reps = typeof pick(it[1], fit.level) === "number" ? (pick(it[1], fit.level) as number) : 0;
  const extra = text.includes("·") ? text.split("·").slice(1).join("·").trim() : "";
  return {
    name: m.name, extra: s !== null && /\d+\s*(s|min)\b/.test(extra) ? "" : extra,
    amount: s !== null ? timeText(s) : `${reps}x`, note: it[2], reps, secs: s, text, was: f.was,
  };
}

export type PlanBlock = { name: string; rounds: number; rest: number; lines: Line[]; items: LibItem[]; part: Block["part"] };
export type Plan = { prep: Line[]; blocks: PlanBlock[]; cool: Line[]; minutes: number };

/** "How much time?" choices that the workout can really hit (owner, Dec 10: if it says 20 min, it's 20 min or less).
 * Runs and long holds can't be squeezed much, so their shorter choices are left out. */
export function timeOptions(w: LibWorkout, fit: Fit): { mins: number | null; minutes: number }[] {
  const asWritten = plan(w, { ...fit, mins: null }).minutes;
  return [null, 20, 30, 45, 60]
    .map((m) => ({ mins: m, minutes: plan(w, { ...fit, mins: m }).minutes }))
    .filter((o) => o.mins === null || (o.minutes <= o.mins && o.minutes !== asWritten) || (o.mins >= asWritten && o.minutes <= o.mins + 3 && o.minutes > asWritten));
}

export function plan(w: LibWorkout, fit: Fit): Plan {
  const make = (f: number): Plan => {
    const trim = f < 0.8;
    const blocks = w.blocks.map((b, bi) => {
      const full = pick(b.rounds, fit.level);
      const items = fit.adds?.[bi] ? [...b.items, fit.adds[bi]] : b.items;
      return {
        name: b.name, rounds: Math.max(1, Math.round(full * f)), rest: b.rest,
        lines: items.map((it) => line(it, fit)), items, part: b.part ?? (w.cat === "hiit" ? "HIIT" : "Full body"),
      };
    });
    const prep = (trim ? w.prep.slice(0, 2) : w.prep).map((it) => line(it, fit));
    const cool = (trim ? w.cool.slice(0, 2) : w.cool).map((it) => line(it, fit));
    const base = { prep, blocks, cool, minutes: 0 };
    return { ...base, minutes: Math.max(5, Math.round(estimateSeconds(buildBlocks(base), buildExtras(base)) / 60)) };
  };
  if (!fit.mins) return make(1);
  // Aim for the time asked: more or fewer rounds, and a shorter warm-up and cooldown when it's tight.
  let best = make(1);
  for (const f of [0.34, 0.5, 0.67, 0.8, 1.25, 1.5, 1.75, 2]) {
    const p = make(f);
    if (Math.abs(p.minutes - fit.mins) < Math.abs(best.minutes - fit.mins)) best = p;
  }
  return best;
}

/** How many moves were changed to fit the person's place or their "Always" swaps. */
export function swappedCount(p: Plan) {
  return [...p.prep, ...p.cool, ...p.blocks.flatMap((b) => b.lines)].filter((l) => l.was).length;
}

/** Done on each side? A note can be for one version only: "Each side for split squats", "Archer: each side". */
export function sided(name: string, note?: string): boolean {
  if (!note || !/each side|each way/i.test(note)) return false;
  const m = /each side for ([a-z-]+)|([a-z-]+): each side/i.exec(note);
  if (!m) return true;
  return name.toLowerCase().includes((m[1] ?? m[2]).toLowerCase().replace(/s$/, ""));
}

function buildBlocks(p: Plan): Block[] {
  const letters = "ABCDEFGHIJ";
  let li = 0;
  return p.blocks.map((b) => {
    const circuit = b.lines.length > 1 && b.rounds > 1;
    const letter = circuit ? letters[li++ % letters.length] : undefined;
    return {
      uid: uid(), part: b.part,
      exercises: b.lines.map((l, i) => {
        const last = i === b.lines.length - 1;
        const e = toExercise(l.text, {
          sets: b.rounds, reps: l.reps || 10, rest: circuit && !last ? 0 : b.rest || (circuit ? 0 : 60),
          timed: l.secs ?? undefined, hiit: b.part === "HIIT" && l.secs !== null,
        });
        return { ...e, superset: letter, perSide: sided(l.name, l.note) || undefined };
      }),
    };
  });
}

function buildExtras(p: Plan): Extra[] {
  const extra = (l: Line, where: Extra["where"]): Extra => ({
    uid: uid(), name: l.name, details: [l.amount, l.note].filter(Boolean).join(" · "), where, done: false,
  });
  return [...p.prep.map((l) => extra(l, "warmup")), ...p.cool.map((l) => extra(l, "after"))];
}

/** A real workout to start now or put on a day. Circuits become supersets, prep and cooldown become the lists. */
export function toWorkout(w: LibWorkout, fit: Fit, date: string, status: Workout["status"]): Workout {
  const p = plan(w, fit);
  const now = Date.now();
  return {
    id: uid(), name: w.name, kind: category(w.cat)!.name, date, status, createdAt: now, elapsedMs: 0,
    startedAt: status === "in_progress" ? now : undefined, runningSince: status === "in_progress" ? now : undefined,
    blocks: buildBlocks(p), extras: buildExtras(p), note: "", libraryId: w.key,
  };
}

// Take one part of a ready-made workout (owner, Dec 10): "+ Add to my workout" on a section puts just that circuit,
// with its rounds and reps, into the workout being built (d.draft). Its label says where it came from.
export const sectionFrom = (w: LibWorkout, section: string) => `${w.name} · ${section}`;
export function sectionInDraft(d: Data, w: LibWorkout, section: string): boolean {
  return !!d.draft?.blocks.some((b) => b.from === sectionFrom(w, section));
}
/** Add (or take back out) section `bi` of the plan. */
export function toggleSection(w: LibWorkout, fit: Fit, bi: number) {
  const p = plan(w, fit);
  const sec = p.blocks[bi];
  if (!sec) return;
  const label = sectionFrom(w, sec.name);
  update((d) => {
    if (d.draft?.blocks.some((b) => b.from === label)) {
      d.draft.blocks = d.draft.blocks.filter((b) => b.from !== label);
      return;
    }
    const blk = { ...buildBlocks({ ...p, blocks: [sec] })[0], from: label };
    d.draft ??= { name: "", kind: "", date: todayKey(), blocks: [], extras: [] };
    d.draft.blocks.push(blk);
  });
}

/** Put the whole workout in the queue (owner, Dec 11): every part not already there, plus its warm-up and cooldown.
 *  The day is picked at the end of the queue. */
export function addWholeToDraft(w: LibWorkout, fit: Fit) {
  const p = plan(w, fit);
  update((d) => {
    d.draft ??= { name: "", kind: "", date: todayKey(), blocks: [], extras: [] };
    const dr = d.draft;
    if (!dr.name && !dr.blocks.length) { dr.name = w.name; dr.kind = category(w.cat)?.name ?? ""; }
    for (const sec of p.blocks) {
      const label = sectionFrom(w, sec.name);
      if (dr.blocks.some((b) => b.from === label)) continue;
      dr.blocks.push({ ...buildBlocks({ ...p, blocks: [sec] })[0], from: label });
    }
    for (const x of buildExtras(p)) if (!dr.extras.some((y) => y.where === x.where && y.name === x.name)) dr.extras.push(x);
  });
}

/** How many times this ready-made workout was finished, and when last. */
export function libraryHistory(d: Data, key: string) {
  const done = Object.values(d.workouts).filter((w) => w.libraryId === key && w.status === "completed");
  const last = done.map((w) => w.date).sort().pop();
  return { times: done.length, last };
}

export type Filter = { gear: "any" | "none" | "home" | "gym"; time: "any" | "short" | "mid" | "long"; low: boolean };
export function matches(w: LibWorkout, f: Filter, fit: Fit): boolean {
  if (f.gear === "none" && w.gear !== "none") return false;
  if (f.gear === "home" && w.gear === "gym") return false;
  if (f.gear === "gym" && w.gear !== "gym") return false;
  if (f.low && w.impact !== "low") return false;
  if (f.time !== "any") {
    const m = plan(w, fit).minutes;
    if (f.time === "short" && m > 25) return false;
    if (f.time === "mid" && (m <= 25 || m > 45)) return false;
    if (f.time === "long" && m <= 45) return false;
  }
  return true;
}

const FROM_ENJOYS: Record<string, CategoryKey[]> = {
  Lifting: ["strength"], HIIT: ["hiit"], Pilates: ["pilates"], "Yoga + stretch": ["yoga", "mobility"], Plyometrics: ["athletic"], Seated: ["adaptive"], Boxing: ["cross"], Cardio: ["cardio", "hiit"],
};
const FIRSTS = ["str-full-body-db", "hiit-low-impact", "run-walk-starter", "pil-core-foundations", "yoga-morning", "cross-boxing", "gym-home-total"];
const FROM_GOALS: Record<string, CategoryKey[]> = {
  "Build muscle": ["strength"], "Lose fat": ["hiit", "cardio", "cross"], "Get stronger": ["strength"],
  "Tone up": ["pilates", "strength", "hiit"], "Move more": ["cardio", "mobility", "yoga"], "Learn the basics": ["strength", "mobility"],
};

/**
 * Today's pick, like a trainer would choose: from what you enjoy and your goals, not the same kind as your last
 * workout (a hard day after a hard day gets recovery), and the ones you've done least first. Same pick all day.
 */
export function todaysPick(d: Data, today: string): LibWorkout {
  const p = d.profile;
  const want = new Set<CategoryKey>([...(p?.enjoys ?? []).flatMap((e) => FROM_ENJOYS[e] ?? []), ...(p?.goals ?? []).flatMap((g) => FROM_GOALS[g] ?? [])]);
  if (!want.size) ["strength", "hiit", "mobility", "cardio"].forEach((k) => want.add(k as CategoryKey));
  const done = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date < today).sort((a, b) => (a.date < b.date ? 1 : -1));
  const last = done[0];
  const lastCat = last?.libraryId ? libWorkout(last.libraryId)?.cat : undefined;
  const hardYesterday = last && last.date >= addDaysKey(today, -1) && done.filter((w) => w.date >= addDaysKey(today, -3)).length >= 3;
  let pool = LIBRARY.filter((w) => (hardYesterday ? w.cat === "mobility" || w.cat === "yoga" : want.has(w.cat) && w.cat !== lastCat));
  if (!pool.length) pool = LIBRARY.filter((w) => want.has(w.cat));
  // Injuries & limits (owner, Dec 12): only pick what fits; seated people get Seated & Adaptive.
  const lim = (d.limits ?? []) as string[];
  if (lim.length) { const ok = pool.filter((w) => fitsMe(d, w)); pool = ok.length ? ok : LIBRARY.filter((w) => fitsMe(d, w) && !isRebuild(w)); if (!pool.length) pool = LIBRARY.filter((w) => w.cat === "lowimpact"); }
  // Never trained here yet: a real first workout that fits what they want (owner, Dec 9), not a stretch session.
  if (!done.length && !lim.length) { const first = pool.filter((w) => FIRSTS.includes(w.key)); if (first.length) pool = first; }
  const times = (k: string) => done.filter((w) => w.libraryId === k).length;
  const least = Math.min(...pool.map((w) => times(w.key)));
  pool = pool.filter((w) => times(w.key) === least);
  // Favour workouts for muscles that have rested (Phase 6: muscle freshness).
  const fit = defaultFit(d);
  const fr = freshness(d, today);
  const restScore = (w: LibWorkout) => fr.reduce((t, a) => t + areaScore(w, a.key, fit) * (a.fresh ? 1 : -2), 0);
  const top = Math.max(...pool.map(restScore));
  if (!hardYesterday) pool = pool.filter((w) => restScore(w) >= top - 1);
  const seed = [...today].reduce((t, ch) => t * 31 + ch.charCodeAt(0), 7);
  return pool[Math.abs(seed) % pool.length];
}

/** Muscle freshness: days since each area was trained. Fresh = 2+ days of rest (or never trained). */
export function freshness(d: Data, today: string) {
  const last: Record<string, string> = {};
  for (const w of Object.values(d.workouts)) {
    if (w.status !== "completed" || w.date > today) continue;
    for (const b of w.blocks) for (const e of b.exercises) {
      if (!e.sets.some((x) => x.done)) continue;
      const part = STARTER_BY_ID.get(e.exerciseId)?.body_part ?? (b.part !== "HIIT" && b.part !== "Full body" ? b.part : null);
      for (const a of AREAS) if (part && a.parts.includes(part) && (!last[a.key] || last[a.key] < w.date)) last[a.key] = w.date;
    }
  }
  return AREAS.map((a) => {
    const days = last[a.key] ? Math.round((Date.parse(today) - Date.parse(last[a.key])) / 864e5) : null;
    return { ...a, days, fresh: days === null || days >= 2 };
  });
}

/** Three other workouts to switch to (Phase 6): same category first, then ones like today's pick, never this one. */
export function switchOptions(d: Data, today: string, from: LibWorkout | undefined): LibWorkout[] {
  const out: LibWorkout[] = [];
  const add = (w?: LibWorkout) => { if (w && w.key !== from?.key && !out.includes(w)) out.push(w); };
  if (from) for (const w of LIBRARY.filter((x) => x.cat === from.cat)) add(w);
  add(todaysPick(d, today));
  const seed = [...today].reduce((t, ch) => t * 31 + ch.charCodeAt(0), 7);
  for (let k = 0; out.length < 6 && k < LIBRARY.length; k++) add(LIBRARY[(Math.abs(seed) + k * 7) % LIBRARY.length]);
  return [out[0], out.find((w) => w.cat !== from?.cat), out[1]].filter((w, i, a): w is LibWorkout => !!w && a.indexOf(w) === i).slice(0, 3);
}
function addDaysKey(day: string, n: number) {
  const t = new Date(`${day}T12:00:00`);
  t.setDate(t.getDate() + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}


/** Home, Gym, Outdoors and what each has (lib/places.ts; old Travel becomes Outdoors). */
export function placesOf(d: Data): Place[] {
  return placesFrom(d);
}
/** Fit to what I have, or nothing set = no limits (every move as written). */
export function placeOf(d: Data) {
  return d.place ? myGear(d) : undefined;
}

// ---------- Target an area (Phase 5) ----------
export type AreaKey = "core" | "chest" | "arms" | "back" | "legs" | "glutes";
export const AREAS: { key: AreaKey; name: string; fig: string; parts: string[] }[] = [
  { key: "core", name: "Abs & Core", fig: "0274", parts: ["Core"] },
  { key: "chest", name: "Chest", fig: "0662", parts: ["Chest"] },
  { key: "arms", name: "Arms & Shoulders", fig: "0294", parts: ["Arms", "Shoulders"] },
  { key: "back", name: "Back", fig: "0150", parts: ["Back"] },
  { key: "legs", name: "Legs", fig: "1760", parts: ["Legs"] },
  { key: "glutes", name: "Glutes", fig: "1409", parts: ["Glutes"] },
];
export const area = (k: string) => AREAS.find((a) => a.key === k);

/** The body part of each move in a workout at this level (null when unknown). Cached: the shelves and body-part
 * pages score every ready-made workout for every part, which was freezing the Workouts tab for seconds. */
const movePartsCache = new Map<string, (string | null)[]>();
function moveParts(w: LibWorkout, fit: Fit): (string | null)[] {
  const k = `${w.key}|${fit.level}|${fit.joints ? 1 : 0}`;
  const hit = movePartsCache.get(k);
  if (hit) return hit;
  const parts: (string | null)[] = [];
  for (const b of w.blocks) {
    for (const it of b.items) {
      const name = parseMove(moveText(it[0], { ...fit, have: undefined, swaps: undefined })).name;
      const ex = STARTER_BY_ID.get(matchExercise(name).id);
      parts.push(ex?.body_part ?? (b.part && b.part !== "HIIT" && b.part !== "Full body" ? b.part : null));
    }
  }
  movePartsCache.set(k, parts);
  return parts;
}

/** How many moves in a workout work this area (by each move's body part; Pilates and core blocks count as core). */
export function areaScore(w: LibWorkout, k: AreaKey, fit: Fit): number {
  const a = area(k)!;
  let n = 0;
  for (const part of moveParts(w, fit)) if (part && a.parts.includes(part)) n++;
  if (k === "core" && w.cat === "pilates") n += 2;
  return n;
}
/** How many moves in a workout work exactly this body part (Pilates counts toward core). */
export function partScore(w: LibWorkout, part: BodyPart, fit: Fit): number {
  let n = 0;
  for (const p of moveParts(w, fit)) if (p === part) n++;
  if (part === "Core" && w.cat === "pilates") n += 2;
  return n;
}

// ---------- Goals as filters (Master Taxonomy, owner Dec 12) ----------
// The 5 primary goals. A workout counts for a goal when its home or any "also" category serves it.
export const GOAL_FILTERS: { key: string; label: string; cats: CategoryKey[] }[] = [
  { key: "muscle", label: "Build muscle", cats: ["strength"] },
  { key: "cardio", label: "Cardio & conditioning", cats: ["hiit", "cardio", "cross"] },
  { key: "fat", label: "Fat loss", cats: ["hiit", "cardio", "cross"] },
  { key: "mobility", label: "Mobility & pain-free", cats: ["mobility", "yoga", "pilates", "lowimpact"] },
  { key: "power", label: "Sport speed & power", cats: ["athletic"] },
];
/** Old saved goal filters (strong, tone, move) open as the nearest new one. */
export const OLD_GOAL: Record<string, string> = { strong: "muscle", tone: "muscle", move: "mobility" };
/** Physio-style comeback plans (Rebuild: Knee…), not everyday workouts. */
export const isRebuild = (w: LibWorkout) => w.key.startsWith("rehab-");

/** One move of a ready-made workout, as it would land in your workout (owner, Dec 15: "Add to my workout" on any move). */
export function planMove(w: LibWorkout, fit: Fit, bi: number, name: string, j: number): { e: Block["exercises"][number]; part: Block["part"] } | null {
  const p = plan(w, fit);
  const sec = p.blocks[bi];
  if (!sec) return null;
  const b = buildBlocks({ ...p, blocks: [sec] })[0];
  if (!b) return null;
  const e = b.exercises.find((x) => x.name === name) ?? b.exercises[j];
  return e ? { e, part: b.part } : null;
}
