// Progress, made lively (owner, Dec 10): "This week" at a glance, a Strength snapshot of your most-trained lifts
// (no dropdown; tap one for the full chart), and a muscle heat map. All worked out from saved sets.
import { addDays, todayKey } from "./dates";
import { weekStart, streaks } from "./achievements";
import { exerciseSeries, finished, loggedExercises, records } from "./progress";
import { GROUPS_FOR } from "./bodymap";
import { helperMuscles, mainMuscle } from "./muscles";
import { PART_GROUPS } from "@/components/BodyFigure";
import { findExercise } from "./workouts";
import type { Data, Workout } from "./types";

const doneSets = (w: Workout) => w.blocks.reduce((t, b) => t + b.exercises.reduce((u, e) => u + e.sets.filter((s) => s.done).length, 0), 0);
const completed = (d: Data) => finished(d).filter((w) => w.status === "completed" || w.status === "incomplete");

// ---------- This week ----------
export type WeekDay = { date: string; sets: number; workouts: number; isToday: boolean; future: boolean };
export function weekSummary(d: Data, today = todayKey()) {
  const mon = weekStart(today);
  const all = completed(d);
  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(mon, i);
    const ws = all.filter((w) => w.date === date);
    return { date, sets: ws.reduce((t, w) => t + doneSets(w), 0), workouts: ws.length, isToday: date === today, future: date > today };
  });
  const lastMon = addDays(mon, -7);
  const thisWeek = all.filter((w) => w.date >= mon && w.date <= today).length;
  // Last week up to the same weekday, so Wednesday compares with last Wednesday, not a whole week.
  const lastWeek = all.filter((w) => w.date >= lastMon && w.date <= addDays(today, -7)).length;
  const sets = days.reduce((t, x) => t + x.sets, 0);
  const s = streaks(d, today);
  return { days, thisWeek, lastWeek, sets, streak: s.now, best: s.best };
}

// ---------- Strength snapshot ----------
export type LiftCard = {
  id: string; name: string; best: number; bestReps: number; latest: number; spark: number[];
  change: number | null; // est. 1RM change over the last 30 days, in lb
  pr: { date: string; text: string } | null; // a record in the last 14 days
};
export function topLifts(d: Data, n = 4, today = todayKey()): LiftCard[] {
  const recs = records(d);
  const since = addDays(today, -30), recent = addDays(today, -14);
  return loggedExercises(d)
    .map((x) => ({ x, s: exerciseSeries(d, x.id).filter((p) => p.top !== null && p.est !== null) }))
    .filter(({ s }) => s.length > 0)
    .slice(0, n)
    .map(({ x, s }) => {
      const bestP = s.reduce((a, p) => ((p.top ?? 0) > (a.top ?? 0) ? p : a), s[0]);
      const last = s[s.length - 1];
      const before = [...s].reverse().find((p) => p.date < since) ?? s[0];
      const pr = [...recs].reverse().find((r) => r.exerciseId === x.id && r.date >= recent);
      return {
        id: x.id, name: x.name, best: Math.round(bestP.top ?? 0), bestReps: bestP.reps, latest: Math.round(last.est ?? 0),
        spark: s.slice(-8).map((p) => Math.round(p.est ?? 0)),
        change: s.length > 1 && before !== last ? Math.round((last.est ?? 0) - (before.est ?? 0)) : null,
        pr: pr ? { date: pr.date, text: pr.text } : null,
      };
    });
}

// ---------- Muscle heat map ----------
export type MuscleHit = { sets: number; workouts: { id: string; date: string; name: string }[] };
/** Sets per muscle group (body map groups) since `from`. Main muscle counts a full set, helpers half. */
export function muscleSets(d: Data, from: string, today = todayKey()): Record<string, MuscleHit> {
  const out: Record<string, MuscleHit> = {};
  const add = (g: string, n: number, w: Workout) => {
    const h = (out[g] ??= { sets: 0, workouts: [] });
    h.sets += n;
    if (!h.workouts.some((x) => x.id === w.id)) h.workouts.push({ id: w.id, date: w.date, name: w.name || "Workout" });
  };
  for (const w of completed(d)) {
    if (w.date < from || w.date > today) continue;
    for (const b of w.blocks) for (const e of b.exercises) {
      const n = e.sets.filter((s) => s.done).length;
      if (!n) continue;
      const ex = findExercise(d, e.exerciseId);
      const main = ex ? mainMuscle(ex) : null;
      const mainGroups = main ? GROUPS_FOR[main] ?? [] : [];
      if (mainGroups.length) {
        for (const g of mainGroups) add(g, n, w);
        for (const h of ex ? helperMuscles(ex) : []) for (const g of GROUPS_FOR[h] ?? []) add(g, n / 2, w);
      } else {
        // A move we don't have muscles for: count it for its section's body part.
        const pg = PART_GROUPS[b.part === "HIIT" ? "Full body" : b.part] ?? {};
        for (const g of [...new Set([...(pg.front ?? []), ...(pg.back ?? [])])]) add(g, n / 2, w);
      }
    }
  }
  for (const h of Object.values(out)) { h.sets = Math.round(h.sets * 2) / 2; h.workouts.sort((a, b) => (a.date < b.date ? 1 : -1)); }
  return out;
}
