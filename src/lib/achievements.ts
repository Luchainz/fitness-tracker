// Achievements (3.20): streak, badges, milestones. All calculated from saved workouts, weigh-ins and the journal.
import { addDays, fromKey, todayKey } from "./dates";
import { hasContent, weighIns } from "./journal";
import { exerciseSeries } from "./progress";
import type { Data, Workout } from "./types";

const done = (d: Data) => Object.values(d.workouts).filter((w) => w.status === "completed").sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.finishedAt ?? 0) - (b.finishedAt ?? 0)));

/** Monday of the week a day is in. */
export function weekStart(key: string) {
  const t = fromKey(key);
  return addDays(key, -((t.getDay() + 6) % 7));
}

/**
 * Streak rule (3.20): rest days don't break a streak; a missed workout day does, unless it was made up that week.
 * Without a plan we treat gaps of up to 2 days with nothing on them as rest. Counted in workout days.
 */
export function streaks(d: Data, today = todayKey()) {
  const days = [...new Set(done(d).map((w) => w.date))].sort();
  const missed = new Set(Object.values(d.workouts).filter((w) => (w.status === "planned" || w.status === "incomplete") && w.date < today).map((w) => w.date));
  const madeUp = (k: string) => days.some((x) => x > k && weekStart(x) === weekStart(k));
  const breaksBetween = (a: string, b: string) => {
    // a < b, both workout days: anything between them that breaks the run?
    const gap = Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 864e5) - 1;
    if (gap > 2) return true;
    for (let k = addDays(a, 1); k < b; k = addDays(k, 1)) if (missed.has(k) && !madeUp(k)) return true;
    return false;
  };
  let best = 0, run = 0, bestEnd = "";
  const runs: { end: string; len: number }[] = [];
  days.forEach((k, i) => {
    run = i > 0 && !breaksBetween(days[i - 1], k) ? run + 1 : 1;
    runs.push({ end: k, len: run });
    if (run > best) { best = run; bestEnd = k; }
  });
  const last = days[days.length - 1];
  const now = last && !breaksBetween(last, addDays(today, 1)) ? runs[runs.length - 1].len : 0;
  return { now, best, bestEnd, runs };
}

/** This week Monday–Sunday for the streak strip: done, rest (a past day with nothing), today, or later. */
export function weekStrip(d: Data, today = todayKey()) {
  const mon = weekStart(today);
  const dates = new Set(done(d).map((w) => w.date));
  return Array.from({ length: 7 }, (_, i) => {
    const k = addDays(mon, i);
    return { key: k, letter: "MTWTFSS"[i], state: dates.has(k) ? "done" : k === today ? "today" : k < today ? "rest" : "later" } as const;
  });
}

export const SHAPES = {
  hex: "M12 1.5l9 5.2v10.6L12 22.5l-9-5.2V6.7z",
  shield: "M12 1.5l8.5 3v6.5c0 5.5-3.8 9.5-8.5 11.5-4.7-2-8.5-6-8.5-11.5V4.5z",
  circle: "M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21z",
  diamond: "M12 1l11 11-11 11L1 12z",
};

export type Badge = { name: string; shape: keyof typeof SHAPES; mark: string; color: string; have: number; need: number; how: string; earned?: string };

/** Kind of training for "Try 5 kinds", from the kind of day and the blocks. */
export function kindOf(w: Workout): string {
  const t = `${w.kind} ${w.name}`.toLowerCase();
  if (/box|kick/.test(t)) return "Boxing";
  if (/pilates/.test(t)) return "Pilates";
  if (/yoga|stretch|mobility|flow|recovery/.test(t)) return "Stretch";
  if (/hiit/.test(t) || w.blocks.every((b) => b.part === "HIIT")) return "HIIT";
  if (/cardio|run|bike|interval|steady|rope|rower/.test(t)) return "Cardio";
  return "Strength";
}

export function badges(d: Data): Badge[] {
  const ws = done(d);
  const n = ws.length;
  const nth = (k: number) => (n >= k ? ws[k - 1].date : undefined);
  const st = streaks(d);
  const streakDate = (len: number) => st.runs.find((r) => r.len >= len)?.end;
  // Full week: a past Monday–Sunday with at least 2 workouts on the calendar, all of them finished.
  const weeks = new Map<string, Workout[]>();
  for (const w of Object.values(d.workouts)) {
    if (w.date >= weekStart(todayKey())) continue;
    const k = weekStart(w.date);
    weeks.set(k, [...(weeks.get(k) ?? []), w]);
  }
  const fullWeek = [...weeks.entries()].filter(([, list]) => list.length >= 2 && list.every((w) => w.status === "completed")).map(([k]) => addDays(k, 6)).sort()[0];
  const hourOf = (w: Workout) => (w.finishedAt ? new Date(w.finishedAt).getHours() : null);
  const early = ws.find((w) => { const h = hourOf(w); return h !== null && h < 7; });
  const late = ws.find((w) => { const h = hourOf(w); return h !== null && h >= 21; });
  const kinds: string[] = [];
  let kinds5: string | undefined;
  for (const w of ws) { const k = kindOf(w); if (!kinds.includes(k)) { kinds.push(k); if (kinds.length === 5) kinds5 = w.date; } }
  const programDone = d.programs.filter((p) => {
    const list = Object.values(d.workouts).filter((w) => w.programId === p.id);
    return list.length > 0 && list.every((w) => w.status === "completed");
  }).map((p) => Object.values(d.workouts).filter((w) => w.programId === p.id).map((w) => w.date).sort().pop()!).sort()[0];
  // Journal week: 7 days in a row with something written.
  const jdays = Object.values(d.journal).filter(hasContent).map((e) => e.date).sort();
  let jrun = 0, jbest = 0, jdate: string | undefined;
  jdays.forEach((k, i) => { jrun = i > 0 && addDays(jdays[i - 1], 1) === k ? jrun + 1 : 1; jbest = Math.max(jbest, jrun); if (jrun >= 7 && !jdate) jdate = k; });
  const bday = d.profile?.birthday ? d.profile.birthday.slice(5) : "";
  const onBirthday = bday ? ws.find((w) => w.date.slice(5) === bday) : undefined;

  const b = (name: string, shape: Badge["shape"], mark: string, color: string, have: number, need: number, how: string, earned?: string): Badge =>
    ({ name, shape, mark, color, have: Math.min(have, need), need, how, earned: have >= need ? earned : undefined });
  return [
    b("First workout", "circle", "1st", "#B7F43C", n, 1, "Finish your first workout in GIDDIT.", nth(1)),
    b("3 in a row", "hex", "3", "#FF9F43", st.best, 3, "Work out 3 days in a row. Rest days in between don't break it.", streakDate(3)),
    b("7-day streak", "hex", "7", "#FF9F43", st.best, 7, "Keep your streak going for 7 workout days. Rest days count.", streakDate(7)),
    b("30-day streak", "hex", "30", "#FF5A4E", st.best, 30, "A whole month without breaking your streak.", streakDate(30)),
    b("10 workouts", "shield", "10", "#5BA8FF", n, 10, "Finish 10 workouts.", nth(10)),
    b("25 workouts", "shield", "25", "#5BA8FF", n, 25, "Finish 25 workouts.", nth(25)),
    b("50 workouts", "shield", "50", "#A98BFF", n, 50, "Finish 50 workouts.", nth(50)),
    b("Full week", "diamond", "WK", "#4FE0C2", fullWeek ? 1 : 0, 1, "Do every workout you planned in one week (at least 2).", fullWeek),
    b("Early bird", "circle", "AM", "#FFD84D", early ? 1 : 0, 1, "Finish a workout before 7 AM.", early?.date),
    b("Night owl", "circle", "PM", "#A98BFF", late ? 1 : 0, 1, "Finish a workout after 9 PM.", late?.date),
    b("Try 5 kinds", "diamond", "5", "#F38BD4", kinds.length, 5, `Try 5 kinds of training${kinds.length ? `: you've done ${kinds.join(", ").toLowerCase()}` : ""}.`, kinds5),
    b("Program done", "shield", "PRO", "#B7F43C", programDone ? 1 : 0, 1, "Finish every workout of a program.", programDone),
    b("Journal week", "diamond", "J7", "#A98BFF", jbest, 7, "Write in your journal 7 days in a row.", jdate),
    b("Birthday", "circle", "B-DAY", "#F38BD4", onBirthday ? 1 : 0, 1, d.profile?.birthday ? "Work out on your birthday." : "Work out on your birthday. Add it in Settings (it's only used for this).", onBirthday?.date),
  ];
}

export type Milestone = { name: string; have: number; need: number; note?: string; earned?: string };

export function milestones(d: Data): Milestone[] {
  const ins = weighIns(d);
  const start = d.weightGoal?.startLb ?? ins[0]?.y;
  const out: Milestone[] = [];
  if (start && ins.length) {
    const lost = (to: number) => ins.find((x) => start - x.y >= to)?.date;
    const now = Math.max(0, start - ins[ins.length - 1].y);
    out.push({ name: "Lost 5 lb", have: Math.min(now, 5), need: 5, earned: lost(5) });
    out.push({ name: "Lost 10 lb", have: Math.min(now, 10), need: 10, earned: lost(10) });
    if (d.weightGoal && d.weightGoal.targetLb < d.weightGoal.startLb) {
      const need = d.weightGoal.startLb - d.weightGoal.targetLb;
      out.push({ name: `Goal weight: ${d.weightGoal.targetLb} lb`, have: Math.min(now, need), need, note: `at ${ins[ins.length - 1].y} lb`, earned: lost(need) });
    }
  }
  for (const [name, id, target] of [["Squat", "0043", 135], ["Bench", "0025", 135], ["Deadlift", "0032", 225]] as const) {
    const pts = exerciseSeries(d, id).filter((p) => p.top !== null);
    const best = Math.max(0, ...pts.map((p) => p.top as number));
    out.push({ name: `${name} ${target} lb`, have: Math.min(best, target), need: target, note: best ? `best ${best} lb` : "not logged yet", earned: pts.find((p) => (p.top ?? 0) >= target)?.date });
  }
  return out;
}
