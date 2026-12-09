// Ready-made workouts that fit the person (Workout tab 3.4, changed Dec 9): level picks the version of each move,
// sets and reps; "Easy on joints" swaps jumping and running for low-impact moves; "Short on time" drops a round.
import { L } from "./content/programs";
import { CATEGORIES, LIBRARY, type Amount, type CategoryKey, type LibItem, type LibWorkout, type Three } from "./content/library";
import { parseMove, toExercise } from "./moves";
import { uid } from "./store";
import { estimateSeconds } from "./workouts";
import type { Block, Data, Extra, Profile, Workout } from "./types";

export { CATEGORIES, LIBRARY };
export type { CategoryKey, LibWorkout };

export type Level = 0 | 1 | 2;
export const LEVEL_NAMES = ["Beginner", "Intermediate", "Advanced"] as const;
export type Fit = { level: Level; joints: boolean; quick: boolean };

export function category(key: string) {
  return CATEGORIES.find((c) => c.key === key);
}
export function libWorkout(key: string) {
  return LIBRARY.find((w) => w.key === key);
}
export function inCategory(cat: CategoryKey) {
  return LIBRARY.filter((w) => w.cat === cat);
}

export function ageOf(p: Profile | null): number | null {
  if (!p?.birthday) return null;
  const b = new Date(`${p.birthday}T12:00:00`);
  if (Number.isNaN(b.getTime())) return null;
  const now = new Date();
  let a = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
  return a;
}

/** What a workout starts fitted to: the person's level, and easy on joints if they turned it on (or are 65+). */
export function defaultFit(d: Data): Fit {
  const age = ageOf(d.profile);
  return { level: (d.profile?.level ?? 0) as Level, joints: d.fit?.joints ?? (age !== null && age >= 65), quick: false };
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

export type Line = { name: string; extra: string; amount: string; note?: string; reps: number; secs: number | null };

export function line(it: LibItem, fit: Fit): Line {
  const text = moveText(it[0], fit);
  const m = parseMove(text);
  const s = m.seconds ?? seconds(pick(it[1], fit.level));
  const reps = typeof pick(it[1], fit.level) === "number" ? (pick(it[1], fit.level) as number) : 0;
  const extra = text.includes("·") ? text.split("·").slice(1).join("·").trim() : "";
  return {
    name: m.name, extra: s !== null && /\d+\s*(s|min)\b/.test(extra) ? "" : extra,
    amount: s !== null ? timeText(s) : `${reps}x`, note: it[2], reps, secs: s,
  };
}

export type PlanBlock = { name: string; rounds: number; rest: number; lines: Line[]; items: LibItem[]; part: Block["part"] };
export type Plan = { prep: Line[]; blocks: PlanBlock[]; cool: Line[]; minutes: number };

export function plan(w: LibWorkout, fit: Fit): Plan {
  const blocks = w.blocks.map((b) => {
    const full = pick(b.rounds, fit.level);
    return {
      name: b.name, rounds: fit.quick && full > 1 ? Math.max(1, Math.ceil(full * 0.6)) : full, rest: b.rest,
      lines: b.items.map((it) => line(it, fit)), items: b.items, part: b.part ?? (w.cat === "hiit" ? "HIIT" : "Full body"),
    };
  });
  const prep = fit.quick ? w.prep.slice(0, 2).map((it) => line(it, fit)) : w.prep.map((it) => line(it, fit));
  const cool = (fit.quick ? w.cool.slice(0, 2) : w.cool).map((it) => line(it, fit));
  const base = { prep, blocks, cool, minutes: 0 };
  return { ...base, minutes: Math.max(5, Math.round(estimateSeconds(buildBlocks(base, fit), buildExtras(base)) / 60)) };
}

const sided = (note?: string) => !!note && /each side|each way/i.test(note);

function buildBlocks(p: Plan, fit: Fit): Block[] {
  const letters = "ABCDEFGHIJ";
  let li = 0;
  return p.blocks.map((b) => {
    const circuit = b.lines.length > 1 && b.rounds > 1;
    const letter = circuit ? letters[li++ % letters.length] : undefined;
    return {
      uid: uid(), part: b.part,
      exercises: b.items.map((it, i) => {
        const l = b.lines[i];
        const last = i === b.items.length - 1;
        const e = toExercise(moveText(it[0], fit), {
          sets: b.rounds, reps: l.reps || 10, rest: circuit && !last ? 0 : b.rest || (circuit ? 0 : 60),
          timed: l.secs ?? undefined, hiit: b.part === "HIIT" && l.secs !== null,
        });
        return { ...e, superset: letter, perSide: sided(l.note) || undefined };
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
    blocks: buildBlocks(p, fit), extras: buildExtras(p), note: "", libraryId: w.key,
  };
}

/** How many times this ready-made workout was finished, and when last. */
export function libraryHistory(d: Data, key: string) {
  const done = Object.values(d.workouts).filter((w) => w.libraryId === key && w.status === "completed");
  const last = done.map((w) => w.date).sort().pop();
  return { times: done.length, last };
}

export type Filter = { gear: "any" | "none" | "home" | "gym"; time: "any" | "short" | "mid" | "long"; low: boolean };
export const NO_FILTER: Filter = { gear: "any", time: "any", low: false };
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
  Lifting: ["strength", "gym"], HIIT: ["hiit"], Pilates: ["pilates"], "Yoga + stretch": ["yoga", "mobility"], Boxing: ["boxing"], Cardio: ["running", "hiit"],
};
const FROM_GOALS: Record<string, CategoryKey[]> = {
  "Build muscle": ["gym", "strength"], "Lose fat": ["hiit", "running", "boxing"], "Get stronger": ["strength", "gym"],
  "Tone up": ["pilates", "strength", "hiit"], "Move more": ["running", "mobility", "yoga"], "Learn the basics": ["strength", "mobility"],
};

/**
 * Today's pick, like a trainer would choose: from what you enjoy and your goals, not the same kind as your last
 * workout (a hard day after a hard day gets recovery), and the ones you've done least first. Same pick all day.
 */
export function todaysPick(d: Data, today: string): LibWorkout {
  const p = d.profile;
  const want = new Set<CategoryKey>([...(p?.enjoys ?? []).flatMap((e) => FROM_ENJOYS[e] ?? []), ...(p?.goals ?? []).flatMap((g) => FROM_GOALS[g] ?? [])]);
  if (!want.size) ["strength", "hiit", "mobility", "running"].forEach((k) => want.add(k as CategoryKey));
  const done = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date < today).sort((a, b) => (a.date < b.date ? 1 : -1));
  const last = done[0];
  const lastCat = last?.libraryId ? libWorkout(last.libraryId)?.cat : undefined;
  const hardYesterday = last && last.date >= addDaysKey(today, -1) && done.filter((w) => w.date >= addDaysKey(today, -3)).length >= 3;
  let pool = LIBRARY.filter((w) => (hardYesterday ? w.cat === "mobility" || w.cat === "yoga" : want.has(w.cat) && w.cat !== lastCat));
  if (!pool.length) pool = LIBRARY.filter((w) => want.has(w.cat));
  const times = (k: string) => done.filter((w) => w.libraryId === k).length;
  const least = Math.min(...pool.map((w) => times(w.key)));
  pool = pool.filter((w) => times(w.key) === least);
  const seed = [...today].reduce((t, ch) => t * 31 + ch.charCodeAt(0), 7);
  return pool[Math.abs(seed) % pool.length];
}
function addDaysKey(day: string, n: number) {
  const t = new Date(`${day}T12:00:00`);
  t.setDate(t.getDate() + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
