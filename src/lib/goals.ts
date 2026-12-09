// My goals (3.12) and Weight goal (3.11): the maths.
import { addDays, fromKey, toKey } from "./dates";
import { weighIns } from "./journal";
import { exerciseSeries } from "./progress";
import type { Data, Goal, WeightGoal } from "./types";

export function addMonths(date: string, months: number): string {
  const t = fromKey(date);
  t.setMonth(t.getMonth() + months);
  return toKey(t);
}
const days = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 864e5);
const dateAt = (a: string, b: string, k: number) => addDays(a, Math.round(days(a, b) * k));

/** Strength steps: each next weight and the date to aim for, spread evenly to the end date. */
export function strengthSteps(g: Pick<Goal, "start" | "goal" | "step" | "startDate" | "endDate">): { lb: number; date: string }[] {
  const up = g.goal >= g.start ? 1 : -1;
  const step = Math.max(1, Math.abs(g.step)) * up;
  const out: { lb: number; date: string }[] = [];
  for (let v = g.start + step; up > 0 ? v < g.goal : v > g.goal; v += step) out.push({ lb: v, date: "" });
  out.push({ lb: g.goal, date: "" });
  return out.map((s, i) => ({ ...s, date: dateAt(g.startDate, g.endDate, (i + 1) / out.length) }));
}

/** Fitness checkpoints every 4 weeks, then the goal. */
export function fitnessCheckpoints(g: Pick<Goal, "start" | "goal" | "startDate" | "endDate">): { v: number; date: string }[] {
  const total = days(g.startDate, g.endDate);
  const out: { v: number; date: string }[] = [];
  for (let dd = 28; dd < total - 7; dd += 28) out.push({ v: Math.round(g.start + ((g.goal - g.start) * dd) / total), date: addDays(g.startDate, dd) });
  out.push({ v: g.goal, date: g.endDate });
  return out;
}

/** Where a goal is now: for strength, the best of what was typed and the top weight logged since it started. */
export function goalNow(d: Data, g: Goal): number {
  if (g.type !== "strength" || !g.exerciseId) return g.now;
  const tops = exerciseSeries(d, g.exerciseId).filter((p) => p.date >= g.startDate && p.top !== null).map((p) => p.top as number);
  return Math.max(g.now, ...tops);
}

export function goalPct(g: Goal, now: number): number {
  if (g.type === "custom") return g.done ? 100 : 0;
  if (g.goal === g.start) return 100;
  return Math.max(0, Math.min(100, Math.round(((now - g.start) / (g.goal - g.start)) * 100)));
}

// ---------- weight goal ----------
export function weightPlan(w: WeightGoal) {
  const endDate = addMonths(w.startDate, w.months);
  const total = days(w.startDate, endDate);
  const perDay = (w.targetLb - w.startLb) / total;
  const planAt = (date: string) => {
    const k = Math.max(0, Math.min(total, days(w.startDate, date)));
    return w.startLb + perDay * k;
  };
  return { endDate, total, perDay, perWeek: perDay * 7, perMonth: perDay * 30.44, planAt };
}

export function weightStatus(d: Data, w: WeightGoal, today: string) {
  const p = weightPlan(w);
  const ins = weighIns(d).filter((x) => x.date >= w.startDate);
  const last = ins[ins.length - 1];
  const now = last?.y ?? w.startLb;
  const losing = w.targetLb < w.startLb;
  const pct = w.targetLb === w.startLb ? 100 : Math.max(0, Math.min(100, Math.round(((now - w.startLb) / (w.targetLb - w.startLb)) * 100)));
  const toGo = Math.abs(w.targetLb - now);
  const weeksLeft = Math.max(0, Math.ceil(days(today, p.endDate) / 7));
  const behind = last ? (losing ? last.y - p.planAt(last.date) : p.planAt(last.date) - last.y) : 0;
  return { ...p, ins, last, now, losing, pct, toGo, weeksLeft, behind };
}

/** Rows for the Days / Weeks / Months table: the last weigh-in in each period vs the plan on that date. */
export function weightRows(d: Data, w: WeightGoal, today: string, by: "days" | "weeks" | "months") {
  const { planAt } = weightPlan(w);
  const ins = weighIns(d).filter((x) => x.date >= w.startDate && x.date <= today);
  const losing = w.targetLb < w.startLb;
  const rows: { label: string; plan: number; weighed: number | null; diff: number | null }[] = [];
  const periods: [string, string, string][] = []; // [label, from, to]
  if (by === "days") for (let i = 0; i < 7; i++) { const k = addDays(today, -i); periods.push([k, k, k]); }
  if (by === "weeks") for (let i = 0; i < 6; i++) {
    const t = fromKey(today);
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7) - 7 * i);
    const from = toKey(t);
    periods.push([`Week of ${from}`, from, addDays(from, 6)]);
  }
  if (by === "months") for (let i = 0; i < 6; i++) {
    const t = fromKey(today);
    t.setDate(1);
    t.setMonth(t.getMonth() - i);
    const from = toKey(t);
    const end = new Date(t.getFullYear(), t.getMonth() + 1, 0);
    periods.push([from.slice(0, 7), from, toKey(end)]);
  }
  for (const [label, from, to] of periods) {
    if (to < w.startDate) break;
    const inP = ins.filter((x) => x.date >= from && x.date <= to);
    const last = inP[inP.length - 1];
    const planDate = last?.date ?? (to > today ? today : to);
    const plan = planAt(planDate);
    rows.push({ label, plan, weighed: last?.y ?? null, diff: last ? (losing ? last.y - plan : plan - last.y) : null });
  }
  return rows;
}
