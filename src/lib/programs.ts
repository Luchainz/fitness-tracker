// Programs (3.19): levels go up week by week; edit any day for every week or one week. Logic from Programs.dc.html.
import { addDays, todayKey } from "./dates";
import { DAYS, HARD, KINDS, L, LV, MUSCLE, SCHEME, WD } from "./content/programs";
import { toExercise, type Scheme } from "./moves";
import { uid } from "./store";
import type { Block, BlockPart, ProgramChoice, ProgramItem, Workout } from "./types";

export const LEVELS = LV;

export function endLevel(c: ProgramChoice) {
  return Math.min(2, c.lv + (c.weeks >= 3 ? 2 : 1));
}
/** The level of week w as a number between levels (e.g. 0.5 = between Beginner and Intermediate). */
export function weekLevel(c: ProgramChoice, w: number) {
  const end = endLevel(c);
  return c.weeks === 1 ? c.lv : c.lv + ((end - c.lv) * w) / (c.weeks - 1);
}
/** Each training day's level in week w: in a between week the harder days go up first. */
export function dayLevels(c: ProgramChoice, w: number): number[] {
  const days = WD[c.days];
  const v = weekLevel(c, w), lo = Math.floor(v + 1e-9), hi = Math.min(2, lo + 1), k = Math.round((v - lo) * days.length);
  const up = HARD.filter((i) => i < days.length).slice(0, k);
  return days.map((_, i) => (up.includes(i) ? hi : lo));
}
export function levelName(v: number) {
  const lo = Math.floor(v + 1e-9);
  return v - lo < 0.01 ? LV[lo][0] : `${LV[lo][0]} → ${LV[lo + 1][0]}`;
}

export function listFor(c: ProgramChoice, name: string, w: number): ProgramItem[] {
  return c.ov[`${name}|w${w}`] || c.ov[`${name}|all`] || DAYS[name].map((slot) => ({ slot, lv: null }));
}
export function moveName(it: ProgramItem, dayLv: number) {
  return it.own || L[it.slot!][it.lv == null ? dayLv : it.lv];
}

export type ProgramDay = { weekday: string; name: string; level: number | "easy"; items: ProgramItem[]; moves: string[]; scheme: string; edited: boolean };

export function programWeek(c: ProgramChoice, w: number): ProgramDay[] {
  const K = KINDS[c.kind];
  const days = WD[c.days];
  const dl = dayLevels(c, w);
  const sameAsLast = w > 0 && dayLevels(c, w - 1).join() === dl.join();
  return days.map((weekday, i) => {
    const name = c.days === 7 && i === 6 ? "Recovery" : K.cyc[i % K.cyc.length];
    const lv = name === "Recovery" ? 0 : dl[i];
    const items = listFor(c, name, w);
    const plus = sameAsLast && lv === 2 ? w - firstWeekAt(c, 2) : 0;
    return {
      weekday, name, level: name === "Recovery" ? "easy" : lv, items,
      moves: items.map((it) => moveName(it, lv) + (it.sets || it.reps ? ` (${it.sets ?? "·"}×${it.reps ?? "·"})` : "") + (it.wt ? ` · ${it.wt} lb` : "")),
      scheme: name === "Recovery" ? "Easy pace, then stretch. Muscles grow while they rest." : SCHEME[K.type][lv] + (plus > 0 ? ` · +${plus * 5} lb from week ${w - plus + 1}` : ""),
      edited: !!(c.ov[`${name}|all`] || c.ov[`${name}|w${w}`]),
    };
  });
}
function firstWeekAt(c: ProgramChoice, lv: number) {
  for (let w = 0; w < c.weeks; w++) if (dayLevels(c, w).every((x) => x >= lv)) return w;
  return 0;
}

export function weekNote(c: ProgramChoice, w: number) {
  const dl = dayLevels(c, w);
  if (w === 0) return dl[0] >= 2 ? "Week 1: find your working weights; leave 1–2 reps in the tank." : "Week 1: learn the exercises and find your weights.";
  if (dayLevels(c, w - 1).join() === dl.join()) return "Same exercises as last week, a little heavier (or 1–2 more reps).";
  if (dl.some((x, i) => x !== dl[0] && !(c.days === 7 && i === 6))) return "A between week: some days stay where they were and the harder days move up first.";
  return `Everything moves up to ${LV[dl[0]][0]}.`;
}

/** Edit a day's list (every week, or week w only). Returns the new edits map. */
export function editDay(c: ProgramChoice, name: string, w: number, scope: "all" | "week", fn: (list: ProgramItem[]) => ProgramItem[]) {
  const key = `${name}|${scope === "all" ? "all" : `w${w}`}`;
  const ov = { ...c.ov, [key]: fn(listFor(c, name, w).slice()) };
  if (scope === "all") delete ov[`${name}|w${w}`];
  return ov;
}

/** Swap / add suggestions (3.19 step 7): easier and harder versions first, then same muscles, then moves used elsewhere. */
export function suggestions(c: ProgramChoice, name: string, w: number, dayLv: number, idx: number | null, muscle: string, lvf: number) {
  const items = listFor(c, name, w);
  const cur = idx !== null ? items[idx] : null;
  const home = cur && cur.slot ? MUSCLE[cur.slot] : MUSCLE[(items.find((x) => x.slot) ?? {}).slot ?? ""] || "Core";
  const want = muscle === "same" ? home : muscle;
  const used = items.map((x) => `${x.slot}:${x.lv == null ? dayLv : x.lv}`);
  const opts: { slot: string; l: number; why: string; rank: number }[] = [];
  for (const slot of Object.keys(L)) {
    if (want !== "All" && MUSCLE[slot] !== want) continue;
    for (const l of [0, 1, 2]) {
      if (lvf >= 0 && l !== lvf) continue;
      if (used.includes(`${slot}:${l}`)) continue;
      const curLv = cur ? (cur.lv == null ? dayLv : cur.lv) : dayLv;
      const why = cur && cur.slot === slot ? (l > curLv ? "Harder version of this exercise" : "Easier version of this exercise") : MUSCLE[slot] === home ? "Same muscles" : MUSCLE[slot];
      const rank = cur && cur.slot === slot ? 0 : DAYS[name].includes(slot) ? 2 : 1;
      opts.push({ slot, l, why, rank });
    }
  }
  opts.sort((a, b) => a.rank - b.rank || a.l - b.l);
  return { home, options: opts };
}

export function countEdits(c: ProgramChoice) {
  return Object.keys(c.ov).length;
}

/** The scheme for logging a day: sets, reps, rest or timed rounds, by program type and level. */
export function schemeFor(type: "lift" | "hiit" | "mat" | "box", lv: number): Scheme {
  if (type === "lift") return [{ sets: 3, reps: 11, rest: 90 }, { sets: 4, reps: 9, rest: 75 }, { sets: 5, reps: 6, rest: 120 }][lv];
  if (type === "hiit") return [{ sets: 3, reps: 0, rest: 30, timed: 30, hiit: true }, { sets: 4, reps: 0, rest: 20, timed: 40, hiit: true }, { sets: 5, reps: 0, rest: 15, timed: 45, hiit: true }][lv];
  if (type === "mat") return [{ sets: 2, reps: 7, rest: 30 }, { sets: 2, reps: 10, rest: 30 }, { sets: 2, reps: 12, rest: 30 }][lv];
  return [{ sets: 3, reps: 0, rest: 60, timed: 120 }, { sets: 5, reps: 0, rest: 60, timed: 120 }, { sets: 6, reps: 0, rest: 45, timed: 180 }][lv];
}

const PART: Record<string, BlockPart> = { Chest: "Chest", Back: "Back", Shoulders: "Shoulders", Arms: "Arms", Legs: "Legs", Glutes: "Glutes", Core: "Core", Cardio: "Full body", Mobility: "Full body" };

/** The Monday after `from` (a program or planned week starts there). */
export function nextMonday(from = todayKey()): string {
  const day = new Date(`${from}T12:00:00`).getDay(); // 0 Sun … 6 Sat
  return addDays(from, (8 - day) % 7 || 7);
}
const OFFSET: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

/** Every day of the program as a planned workout, from the Monday it starts. */
export function programWorkouts(c: ProgramChoice, programId: string, startMonday: string): Workout[] {
  const K = KINDS[c.kind];
  const out: Workout[] = [];
  for (let w = 0; w < c.weeks; w++) {
    for (const day of programWeek(c, w)) {
      const lv = day.level === "easy" ? 0 : day.level;
      const s = day.name === "Recovery" ? { sets: 1, reps: 0, rest: 0, timed: 600 } : schemeFor(K.type, lv);
      const plus = /\+(\d+) lb from/.exec(day.scheme);
      const blocksByPart = new Map<BlockPart, Block>();
      day.items.forEach((it) => {
        const text = moveName(it, lv);
        // A trainer's own sets × reps for this move win over the day's scheme (owner, Dec 9).
        const ex = toExercise(text, { ...s, sets: it.sets ?? s.sets, reps: it.reps ?? s.reps, timed: s.timed && it.reps ? it.reps : s.timed });
        if (it.wt) ex.sets = ex.sets.map((x) => ({ ...x, weight: String(it.wt) })); // your own starting weight (owner, Dec 12)
        if (plus && /^\d+$/.test(ex.sets[0]?.weight ?? "")) ex.sets = ex.sets.map((x) => ({ ...x, weight: String(Number(x.weight) + Number(plus[1])) }));
        const part: BlockPart = K.type === "hiit" ? "HIIT" : PART[it.slot ? MUSCLE[it.slot] : "Core"] ?? "Full body";
        const b = blocksByPart.get(part) ?? { uid: uid(), part, exercises: [] };
        b.exercises.push(ex);
        blocksByPart.set(part, b);
      });
      const date = addDays(startMonday, w * 7 + OFFSET[day.weekday]);
      out.push({
        id: uid(), name: `${c.name || K.name} · W${w + 1} ${day.name}`, kind: day.name, date, status: "planned", createdAt: Date.now(),
        elapsedMs: 0, blocks: [...blocksByPart.values()], extras: [], note: "", programId,
      });
    }
  }
  return out;
}
