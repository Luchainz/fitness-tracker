// "Make it feel alive" (owner, Dec 12, round 24): the Sunday recap and your journey timeline. Everything is worked
// out from what you already logged; nothing is typed twice and nothing is made up.
import { addDays, todayKey } from "./dates";
import { finished, records, setsPerPart } from "./progress";
import { elapsedSeconds } from "./workouts";
import { streaks, weekStart } from "./achievements";
import type { Data } from "./types";

export type Recap = {
  from: string; to: string; workouts: number; minutes: number; sets: number; runs: number; miles: number;
  best: { name: string; text: string } | null; aim: { text: string; href: string }; lastWeek: number;
};

/** Show the recap on Sunday (this week) and Monday (the week that just ended), until you close it. */
export function recapWeek(today = todayKey()): string | null {
  const day = new Date(`${today}T12:00:00`).getDay();
  if (day === 0) return weekStart(today);
  if (day === 1) return addDays(weekStart(today), -7);
  return null;
}

export function weekRecap(d: Data, from: string): Recap {
  const to = addDays(from, 6);
  const inWeek = (k: string) => k >= from && k <= to;
  const ws = finished(d).filter((w) => w.status === "completed" && inWeek(w.date));
  const sets = ws.reduce((t, w) => t + w.blocks.reduce((u, b) => u + b.exercises.reduce((v, e) => v + e.sets.filter((s) => s.done).length, 0), 0), 0);
  const minutes = Math.round(ws.reduce((t, w) => t + elapsedSeconds(w, w.finishedAt ?? Date.now()), 0) / 60);
  const rs = (d.runs ?? []).filter((r) => inWeek(new Date(r.startedAt).toISOString().slice(0, 10)));
  const prs = records(d).filter((r) => inWeek(r.date));
  // Best lift: a new record this week, else the heaviest set you did.
  let best: Recap["best"] = prs.length ? { name: prs[prs.length - 1].name, text: `${prs[prs.length - 1].text} · new best` } : null;
  if (!best) {
    let top = 0;
    for (const w of ws) for (const b of w.blocks) for (const e of b.exercises) for (const s of e.sets) {
      const n = Number(s.weight);
      if (s.done && n > top) { top = n; best = { name: e.name, text: `${n} lb × ${s.target}` }; }
    }
  }
  const prevFrom = addDays(from, -7);
  const lastWeek = finished(d).filter((w) => w.status === "completed" && w.date >= prevFrom && w.date < from).length;
  return { from, to, workouts: ws.length, minutes, sets, runs: rs.length, miles: Math.round(rs.reduce((t, r) => t + r.miles, 0) * 10) / 10, best, aim: aimFor(d, from, ws.length, lastWeek), lastWeek };
}

/** One thing to aim for next week: short, doable, from your own numbers. */
function aimFor(d: Data, from: string, done: number, lastWeek: number): Recap["aim"] {
  if (done === 0) return { text: "One workout this week. Any one counts.", href: "/train" };
  if (done < 3) return { text: `${done + 1} workouts next week. One more than this week.`, href: "/workout" };
  const month = from.slice(0, 7);
  const parts = setsPerPart(d, month);
  const idle = (["Legs", "Back", "Core", "Chest", "Shoulders"] as const).find((p) => !parts.some((x) => x.part === p));
  if (idle) return { text: `Give your ${idle.toLowerCase()} some work. It hasn't had a turn this month.`, href: `/workout/browse?part=${idle}` };
  if (done >= lastWeek && done >= 4) return { text: "Keep the streak and add a stretch day.", href: "/workout/browse?c=mobility" };
  return { text: `Match this week: ${done} workouts.`, href: "/workout" };
}

export type Moment = { date: string; icon: string; title: string; sub?: string; href?: string };
const COUNTS = [1, 5, 10, 25, 50, 75, 100, 150, 200, 300, 500];

/** Your journey, newest first: first workout, workout milestones, new bests, first run and run milestones, streaks. */
export function journey(d: Data, today = todayKey()): Moment[] {
  const out: Moment[] = [];
  const done = finished(d).filter((w) => w.status === "completed").sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt));
  done.forEach((w, i) => {
    const n = i + 1;
    if (COUNTS.includes(n)) out.push({ date: w.date, icon: n === 1 ? "🌱" : "🏁", title: n === 1 ? "Your first workout" : `Workout #${n}`, sub: w.name, href: `/workout/${w.id}` });
  });
  // New bests: keep the first of each move and every one after that, but only the latest per move per week.
  const seen = new Set<string>();
  for (const r of [...records(d)].reverse()) {
    const k = `${r.exerciseId}|${weekStart(r.date)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ date: r.date, icon: "🏆", title: `New best: ${r.name}`, sub: r.text, href: `/workout/${r.workoutId}` });
  }
  const runs = [...(d.runs ?? [])].sort((a, b) => a.startedAt - b.startedAt);
  let miles = 0;
  const mileMarks = [10, 25, 50, 100, 250, 500];
  runs.forEach((r, i) => {
    const day = new Date(r.startedAt).toISOString().slice(0, 10);
    if (i === 0) out.push({ date: day, icon: "👟", title: "Your first run", sub: `${r.miles.toFixed(2)} mi`, href: `/run/${r.id}` });
    const before = miles; miles += r.miles;
    for (const m of mileMarks) if (before < m && miles >= m) out.push({ date: day, icon: "🛣️", title: `${m} miles run`, sub: "All your runs added up" });
  });
  const s = streaks(d, today);
  if (s.best >= 3 && s.bestEnd) out.push({ date: s.bestEnd, icon: "🔥", title: `Best streak: ${s.best} workout days`, sub: "Your longest run of showing up" });
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
