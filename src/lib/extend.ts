// Extend (owner, Dec 15): every workout is one day, and any of them can grow: 1, 2, 3, 5 or 7 days on the days you
// pick, or 2 weeks up to 3 months as a plan written out week by week (what we do, why, what goes up). What Giddit
// suggests is marked "Giddit recommends"; people can always change it. Everything lands as normal planned workouts.
import { addDays, todayKey } from "./dates";
import { homeOf, subOf, subWorkouts, type Curated } from "./curated";
import { libWorkout, toWorkout, type Fit, type LibWorkout } from "./library";
import { partnerFor } from "./buildOn";
import type { AiPhase, AiProgram } from "./assistant";
import { update } from "./store";
import type { Workout } from "./types";

export type ShortN = 1 | 2 | 3 | 5 | 7;
export type LongW = 2 | 4 | 8 | 12;
export const SHORT: { n: ShortN; title: string; line: string }[] = [
  { n: 1, title: "1 more day", line: "This workout again on the day you pick." },
  { n: 2, title: "2 days", line: "This one plus its partner." },
  { n: 3, title: "3 days", line: "All 3 workouts in this group." },
  { n: 5, title: "5 days", line: "The 3, plus 2 that balance them." },
  { n: 7, title: "7 days", line: "A full week: 5 training, 1 recovery, 1 rest." },
];
export const LONG: { w: LongW; title: string; line: string }[] = [
  { w: 2, title: "2 weeks", line: "Learn it, then a first step up." },
  { w: 4, title: "1 month", line: "Learn, build, step up, check in." },
  { w: 8, title: "2 months", line: "Build for 7 weeks, then test yourself." },
  { w: 12, title: "3 months", line: "The full plan, week by week." },
];

/** One day of a short extend: a workout, an easy recovery day, or rest. */
export type Slot = { kind: "train" | "recovery" | "rest"; w?: LibWorkout; why: string };

const RECOVERY_KEY = "mob-recovery";

/** The workouts that go with this one: its 2 sisters in the group, then 2 from groups that balance it. */
export function family(w: LibWorkout, fit: Fit): { sisters: LibWorkout[]; balance: LibWorkout[]; c: Curated | null } {
  const home = homeOf(w.key);
  if (!home) return { sisters: [partnerFor(w, fit), partnerFor(w, fit, 1)], balance: [partnerFor(w, fit, 2), partnerFor(w, fit, 3)], c: null };
  const sisters = subWorkouts(home.s).filter((x) => x.key !== w.key);
  const bal = (home.s.balance ?? []).map((k) => subOf(home.c, k)).filter((s) => !!s);
  const balance = bal.map((s, i) => subWorkouts(s!)[i % 3]).filter((x) => x && x.key !== w.key);
  return { sisters, balance, c: home.c };
}

export type SevenChoice = { recovery: "recovery" | "workout"; rest: "rest" | "workout" };
export const RECOMMENDED_SEVEN: SevenChoice = { recovery: "recovery", rest: "rest" };

/** What goes on each day, in order, for a short extend. Hard days are spread so the same muscles get a break. */
export function shortSlots(w: LibWorkout, fit: Fit, n: ShortN, seven: SevenChoice = RECOMMENDED_SEVEN): Slot[] {
  const { sisters, balance } = family(w, fit);
  const s1 = sisters[0] ?? w, s2 = sisters[1] ?? s1, b1 = balance[0] ?? s1, b2 = balance[1] ?? s2;
  const again: Slot = { kind: "train", w, why: "Same exercises again. Add a rep to each set first; once every set hits the top of the range, add a little weight." };
  const T = (x: LibWorkout, why: string): Slot => ({ kind: "train", w: x, why });
  const sis = "Same goal, different exercises, with a day between so those muscles get about 48 hours to recover.";
  const bals = "Splits the week like upper/lower or push/pull/legs, so each area gets about 48 hours before it works hard again.";
  if (n === 1) return [again];
  if (n === 2) return [T(w, "Day 1."), T(s1, sis)];
  if (n === 3) return [T(w, "Day 1."), T(s1, sis), T(s2, sis)];
  const five = [T(w, "Day 1."), T(b1, bals), T(s1, sis), T(b2, bals), T(s2, sis)];
  if (n === 5) return five;
  const rec = libWorkout(RECOVERY_KEY);
  const recovery: Slot = seven.recovery === "recovery" && rec
    ? { kind: "recovery", w: rec, why: "Easy movement and stretching. Blood flow helps you recover faster than sitting still." }
    : T(b1, "You chose another workout here instead of recovery.");
  const rest: Slot = seven.rest === "rest" ? { kind: "rest", why: "A full day off. Rest is where the muscle you worked for gets built." } : T(s2, "You chose another workout here instead of rest.");
  return [five[0], five[1], five[2], recovery, five[3], five[4], rest];
}

/** Giddit's suggested days for a short extend, starting tomorrow: every other day for 1–3, then back to back. */
export function suggestedDays(n: ShortN, today = todayKey()): string[] {
  const gap = n <= 3 ? 2 : 1;
  return Array.from({ length: n }, (_, i) => addDays(today, 1 + i * gap));
}

/** Put a short extend on the calendar: the slots in order on the days picked (sorted). Rest days add nothing. */
export function addShort(slots: Slot[], days: string[], fit: Fit): Workout[] {
  const sorted = [...days].sort();
  const out: Workout[] = [];
  slots.forEach((s, i) => {
    if (!s.w || !sorted[i]) return;
    const nw = toWorkout(s.w, fit, sorted[i], "planned");
    if (s.kind === "recovery") nw.kind = "Recovery day";
    out.push(nw);
  });
  update((x) => { for (const nw of out) x.workouts[nw.id] = nw; });
  return out;
}

// ---------- 2 weeks to 3 months ----------
type Week = { stage: string; what: string; why: string; up: 0 | 1 };
const BUILD: Week[] = [
  { stage: "Learn it", what: "Light weight, 2 sets of 12–15. Stop each set with 2–3 reps left.", why: "Learn the form and keep soreness low so you come back.", up: 0 },
  { stage: "Settle in", what: "Same weights. Add 1 set to each exercise.", why: "About 10 hard sets per muscle each week is what builds it.", up: 0 },
  { stage: "First step up", what: "Add 1–2 reps a set. When every set hits the top of the range, add a little weight.", why: "Reps first, then weight: the job gets a bit harder each week.", up: 0 },
  { stage: "Check-in", what: "Hold the weights. Write down your best set of each exercise.", why: "A lighter week lets your body catch up, and gives you a starting number.", up: 0 },
  { stage: "Build", what: "3–4 sets of 8–12. Harder versions of a few exercises.", why: "A new challenge for the same muscles.", up: 1 },
  { stage: "Build", what: "Add weight again on your main exercises.", why: "Keep the climb going.", up: 1 },
  { stage: "Build", what: "Lower every rep slowly (3 seconds) or pause at the hardest point.", why: "Harder without needing heavier gear.", up: 1 },
  { stage: "Recover", what: "About 20% lighter, same exercises.", why: "Rest is where the gains settle in.", up: 0 },
  { stage: "Strong", what: "4 sets of 6–10, heavier.", why: "Now we push strength.", up: 1 },
  { stage: "Strong", what: "Add a superset or a finisher at the end.", why: "More work in the same time.", up: 1 },
  { stage: "Peak", what: "Your heaviest week.", why: "Put the last 10 weeks to work.", up: 1 },
  { stage: "Test", what: "Repeat your week 4 best sets and compare.", why: "See how far you came. Then extend again for the next 3 months.", up: 1 },
];
const REHAB: Week[] = [
  { stage: "Calm it down", what: "Easiest versions, small pain-free range, light or no weight.", why: "Gentle movement helps healing more than full rest.", up: 0 },
  { stage: "Range", what: "Same exercises, a little more range if it stays pain-free.", why: "Get the joint moving fully again before loading it.", up: 0 },
  { stage: "Control", what: "Slow every rep: 3 seconds down. Add balance holds.", why: "Control protects the joint when you load it later.", up: 0 },
  { stage: "Check-in", what: "Hold steady. Note how it feels the next morning.", why: "No flare-up the next day means you're ready for more.", up: 0 },
  { stage: "Strengthen", what: "Next version of each exercise, a little weight.", why: "Muscles around the injury take the load off it.", up: 1 },
  { stage: "Strengthen", what: "Add 1 set or a few reps.", why: "Steady, small steps. No big jumps.", up: 1 },
  { stage: "Longer muscles", what: "Work through the full range, slow on the way down.", why: "Strength at long lengths is what prevents re-injury.", up: 1 },
  { stage: "Ease off", what: "Lighter week, keep the stretching.", why: "Let the new strength settle.", up: 0 },
  { stage: "Return", what: "Harder versions. Start light speed or jumping work only if pain-free.", why: "Get back to what you did before the injury.", up: 1 },
  { stage: "Return", what: "Add speed or weight slowly.", why: "Your body needs to trust the joint again.", up: 1 },
  { stage: "Full go", what: "Your normal training, with this as your warm-up.", why: "Keep the strength you rebuilt.", up: 1 },
  { stage: "Test", what: "Repeat week 4 and compare how it feels.", why: "See how far you came. Keep a day of this each week.", up: 1 },
];
const STRETCH: Week[] = [
  { stage: "Learn it", what: "Easy holds of 20–30 seconds. Breathe slowly.", why: "Your body relaxes into a stretch when it feels safe.", up: 0 },
  { stage: "Settle in", what: "Same flows, hold a little longer.", why: "Time in the stretch is what changes flexibility.", up: 0 },
  { stage: "Go deeper", what: "Ease a little further in each hold.", why: "Small gains add up week by week.", up: 0 },
  { stage: "Check-in", what: "Try a toe touch or a deep squat and remember how it felt.", why: "A number to look back on.", up: 0 },
  { stage: "Build", what: "Harder versions of the poses and planks.", why: "Strength in a stretch keeps the new range.", up: 1 },
  { stage: "Build", what: "Hold 45 seconds where it feels good.", why: "Longer holds for tight spots.", up: 1 },
  { stage: "Build", what: "Add balance and slow control.", why: "Control makes flexibility useful.", up: 1 },
  { stage: "Recover", what: "Gentle week, longer breathing.", why: "Calm the body and let it settle.", up: 0 },
  { stage: "Strong & loose", what: "Full flows, the harder versions.", why: "Now flexibility and strength together.", up: 1 },
  { stage: "Strong & loose", what: "Add a pose or two you couldn't do in week 1.", why: "Proof of progress.", up: 1 },
  { stage: "Peak", what: "Your longest, deepest week.", why: "Put the last 10 weeks to work.", up: 1 },
  { stage: "Test", what: "Repeat the week 4 check and compare.", why: "See how far you came, then keep going.", up: 1 },
];
const PICK: Record<LongW, number[]> = { 2: [0, 2], 4: [0, 1, 2, 3], 8: [0, 1, 2, 3, 4, 5, 6, 11], 12: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] };
const WEEKDAYS: Record<number, ("Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat")[]> = {
  2: ["Mon", "Thu"], 3: ["Mon", "Wed", "Fri"], 4: ["Mon", "Tue", "Thu", "Fri"], 5: ["Mon", "Tue", "Wed", "Thu", "Fri"], 6: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};
export const RECOMMENDED_PER_WEEK = 3;
export const NOT_GUARANTEED = "Results depend on consistency, discipline, body type and genetics, so they aren't guaranteed.";

/** 2 weeks to 3 months as a plan, one week at a time: what we do, why, and the level going up when it's time. */
export function longPlan(w: LibWorkout, fit: Fit, weeks: LongW, perWeek: number): AiProgram {
  const { sisters, balance, c } = family(w, fit);
  const flavor = c?.flavor ?? (w.cat === "lowimpact" ? "rehab" : w.cat === "yoga" || w.cat === "mobility" || w.cat === "pilates" ? "stretch" : "build");
  const tpl = flavor === "rehab" ? REHAB : flavor === "stretch" ? STRETCH : BUILD;
  const rec = libWorkout(RECOVERY_KEY);
  const order = [w, balance[0] ?? sisters[0], sisters[0], balance[1] ?? sisters[1], sisters[1], rec ?? w].filter((x): x is LibWorkout => !!x);
  const n = Math.max(2, Math.min(6, perWeek));
  const days = WEEKDAYS[n];
  const base = flavor === "rehab" ? 0 : fit.level;
  const phases: AiPhase[] = PICK[weeks].map((ti, i) => {
    const t = tpl[ti];
    const lv = Math.min(2, base + t.up) as 0 | 1 | 2;
    return {
      name: `Week ${i + 1}: ${t.stage}`, weeks: 1, goal: "tone", focus: t.what, why: t.why,
      days: days.map((wd, di) => { const x = order[di % order.length]; return { weekday: wd, name: x.name, style: "lift" as const, parts: [], minutes: 0, lib: x.key, lv }; }),
    };
  });
  const span = weeks === 2 ? "2 weeks" : weeks === 4 ? "1 month" : `${weeks / 4} months`;
  return { name: `${w.name}: ${span}`, expect: `${n} days a week, built around ${w.name}. ${NOT_GUARANTEED}`, phases };
}
