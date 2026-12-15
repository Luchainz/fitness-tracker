// Build on this (owner, Dec 12): you did (or picked) one workout; here's how to grow it into a few days, a week, or a
// plan of 1 to 2 months, with a plain reason for every step. All of it lands as normal planned workouts you can change.
import { addDays, todayKey } from "./dates";
import { LIBRARY, plan, toWorkout, type CategoryKey, type Fit, type LibWorkout } from "./library";
import type { AiProgram, DayStyle } from "./assistant";
import { update } from "./store";
import type { Workout } from "./types";

export type Span = "next" | "week" | "month" | "2months";
export const SPANS: { key: Span; title: string; line: string }[] = [
  { key: "next", title: "Next time", line: "Do it again in 2 days. Same exercises, so you can add a rep or a little weight." },
  { key: "week", title: "This week", line: "Two more days: a partner workout that balances this one, then this one again." },
  { key: "month", title: "4 weeks", line: "3 days a week. Weeks 1–2 learn it, weeks 3–4 a step harder." },
  { key: "2months", title: "8 weeks", line: "Two 4-week blocks: build the habit, then push it. Pick only the weeks you want." },
];

// What balances what: strength days pair with mobility, cardio with strength, stretch days with strength.
const PARTNER: Record<CategoryKey, CategoryKey[]> = {
  strength: ["mobility", "hiit"], hiit: ["strength", "mobility"], cardio: ["strength", "mobility"],
  cross: ["strength", "mobility"], pilates: ["strength", "yoga"], yoga: ["strength", "pilates"], mobility: ["strength", "pilates"],
  athletic: ["strength", "mobility"], lowimpact: ["mobility", "pilates"], adaptive: ["adaptive"],
};
const WHY_PARTNER: Record<CategoryKey, string> = {
  strength: "Strength days pair with mobility so muscles recover and joints stay loose.",
  hiit: "Hard cardio pairs with strength: muscle makes the intervals easier and protects joints.",
  cardio: "Cardio pairs with strength: it prevents the common running and overuse injuries.",
  cross: "Conditioning pairs with strength so you build muscle, not just sweat.",
  pilates: "Pilates pairs with strength: a strong core plus stronger legs and arms.",
  yoga: "Yoga pairs with strength so flexibility comes with muscle to control it.",
  mobility: "Moving well comes first; a light strength day makes it stick.",
  athletic: "Jump and sprint days pair with strength and stretching: strong legs land safer.",
  lowimpact: "Gentle days pair with mobility and core work so joints stay happy.",
  adaptive: "Mix seated strength, cardio and stretching through your week.",
};

/** A partner workout that balances this one: similar length and kit, different kind. n picks the 1st, 2nd… choice. */
export function partnerFor(w: LibWorkout, fit: Fit, n = 0): LibWorkout {
  const mins = plan(w, fit).minutes;
  const pool = PARTNER[w.cat as CategoryKey].flatMap((c) =>
    LIBRARY.filter((x) => x.cat === c && x.key !== w.key && !x.key.startsWith("rehab"))
      .sort((a, b) => (a.gear === w.gear ? 0 : 1) - (b.gear === w.gear ? 0 : 1) || Math.abs(plan(a, fit).minutes - mins) - Math.abs(plan(b, fit).minutes - mins)));
  return pool[n % Math.max(1, pool.length)] ?? w;
}

export const whyPartner = (w: LibWorkout) => WHY_PARTNER[w.cat as CategoryKey];

/** Next time / This week: planned workouts from tomorrow on, no program needed (your current program stays). */
export function shortBuild(w: LibWorkout, fit: Fit, span: "next" | "week", today = todayKey()): Workout[] {
  const days: [number, LibWorkout][] = span === "next" ? [[2, w]] : [[2, partnerFor(w, fit)], [4, w]];
  const out = days.map(([n, lw]) => toWorkout(lw, fit, addDays(today, n), "planned"));
  update((x) => { for (const nw of out) x.workouts[nw.id] = nw; });
  return out;
}

/** 4 or 8 weeks as a program (Mon / Wed / Fri), so you can pick weeks and see it in Programs. */
export function longBuild(w: LibWorkout, fit: Fit, span: "month" | "2months"): AiProgram {
  const lv = fit.level;
  const up = (Math.min(2, lv + 1)) as 0 | 1 | 2;
  const p1 = partnerFor(w, fit), p2 = partnerFor(w, fit, 1);
  const day = (weekday: "Mon" | "Wed" | "Fri", x: LibWorkout, level: 0 | 1 | 2) => ({
    weekday, name: x.name, style: (x.cat === "strength" ? "lift" : x.cat) as DayStyle, parts: [], minutes: 0, lib: x.key, lv: level,
  });
  const phases: AiProgram["phases"] = [
    { name: "Learn it", weeks: 2, goal: "tone", focus: `Get the exercises right in ${w.name}. Stop each set with 2 reps left.`, days: [day("Mon", w, lv), day("Wed", p1, lv), day("Fri", w, lv)] },
    { name: "Step it up", weeks: 2, goal: "tone", focus: up > lv ? "Harder versions of the same exercises." : "Same exercises: add a rep or a little weight each week.", days: [day("Mon", w, up), day("Wed", p1, lv), day("Fri", w, up)] },
  ];
  if (span === "2months") phases.push(
    { name: "Build", weeks: 2, goal: "tone", focus: `A second partner day (${p2.name}) for more variety.`, days: [day("Mon", w, up), day("Wed", p2, up), day("Fri", w, up)] },
    { name: "Push it", weeks: 2, goal: "tone", focus: "Your strongest weeks: beat what you did in week 1.", days: [day("Mon", w, up), day("Wed", p1, up), day("Fri", p2, up)] },
  );
  return { name: `Build on ${w.name}`, expect: `${span === "month" ? "4" : "8"} weeks, 3 days a week. ${whyPartner(w)}`, phases };
}

