// Giddit calls the shots (owner, Dec 12): "this workout is coming up today… get some water and log it… log what you eat
// today… if they have a meal plan, they're supposed to eat their chicken… make sure you're getting a certain amount of
// calories for the workout today, tomorrow, the arm workout in 2 days. He's involved. He cares."
// Pure: works out today's nudges from your own data. Calorie numbers are the same labelled estimate as Nutrition
// (your set goal, else Mifflin-St Jeor / rule of thumb from your weight); Giddit never invents food numbers.
import { badges } from "./achievements";
import type { Data, Workout } from "./types";
import { addDays, todayKey } from "./dates";
import { occurrences } from "./routines";
import { targets } from "./nutrition";
import { totals } from "./food";
import { giddOn, wants } from "./helpWith";

export type GidDay = { date: string; offset: number; name: string | null; parts: string[]; kcal: number; protein: number };
export type GidTip = { k: "water" | "food" | "meal" | "kcal" | "stretch" | "rest" | "back" | "check"; text: string; sub?: string; done?: boolean; mealIdx?: number };

const partsOf = (blocks: Workout["blocks"]) => [...new Set(blocks.map((b) => b.part))];
const BIG = ["Legs", "Glutes", "Full body"];

/** What's on a day: a planned / live workout, else a scheduled routine. */
function onDay(d: Data, date: string): { name: string; parts: string[]; done: boolean } | null {
  const ws = Object.values(d.workouts).filter((w) => w.date === date);
  const w = ws.find((x) => x.status === "in_progress" || x.status === "paused") ?? ws.find((x) => x.status === "planned") ?? ws.find((x) => x.status === "completed");
  if (w) return { name: w.name || "Workout", parts: partsOf(w.blocks), done: w.status === "completed" };
  const o = occurrences(d, date, date)[0];
  return o ? { name: o.routine.name, parts: partsOf(o.routine.blocks), done: false } : null;
}

/** Training days get your full target (a little more on leg / full-body days); rest days about 10% less. */
export function dayFuel(base: { kcal: number; protein: number }, parts: string[] | null) {
  const f = parts == null ? 0.9 : parts.some((p) => BIG.includes(p)) ? 1.05 : 1;
  return { kcal: Math.round((base.kcal * f) / 10) * 10, protein: base.protein };
}

export const waterOzOf = (d: Data, date: string) => { const e = d.journal[date]; return e?.waterOz ?? Math.round((e?.water ?? 0) * 8); };

/** Today plus the next 3 days, each with its fuel target. */
export function gidWeek(d: Data, today = todayKey()): GidDay[] {
  const base = targets(d);
  return [0, 1, 2, 3].map((n) => {
    const date = addDays(today, n);
    const w = onDay(d, date);
    const f = dayFuel(base, w ? w.parts : null);
    return { date, offset: n, name: w?.name ?? null, parts: w?.parts ?? [], ...f };
  });
}

export const whenWord = (n: number) => (n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`);

/** Coming back after a break (owner, Dec 12: "last time you worked out it was here, your food was here, your numbers
 *  were this. Want to get back to that?"). Null when the last workout was under 2 weeks ago, or there's none. */
export function comeback(d: Data, today = todayKey()) {
  const done = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date <= today).sort((a, b) => (a.date < b.date ? 1 : -1));
  const last = done[0];
  if (!last) return null;
  const days = Math.round((new Date(`${today}T12:00:00`).getTime() - new Date(`${last.date}T12:00:00`).getTime()) / 864e5);
  if (days < 14) return null;
  // Best set of the last session, and what you were eating that week (logged days only).
  let top: { name: string; lb: number } | null = null;
  for (const b of last.blocks) for (const e of b.exercises) for (const st of e.sets) { const lb = Number(st.weight) || 0; if (st.done && lb > (top?.lb ?? 0)) top = { name: e.name, lb }; }
  const wk = Object.values(d.journal).filter((j) => j.date <= last.date && j.date > addDays(last.date, -7) && j.meals.length);
  const kcal = wk.length ? Math.round(wk.reduce((t, j) => t + totals(j.meals).kcal, 0) / wk.length / 10) * 10 : 0;
  const gap = days >= 60 ? `${Math.round(days / 30)} months` : `${Math.round(days / 7)} weeks`;
  return { days, gap, last: { date: last.date, name: last.name || "Workout" }, top, kcal };
}

/** Giddit's headline and to-dos for today. hour lets tests pin the time of day. */
export function gidToday(d: Data, today = todayKey(), hour = new Date().getHours()) {
  const week = gidWeek(d, today);
  const t = week[0];
  const w = onDay(d, today);
  const e = d.journal[today];
  const eaten = totals(e?.meals ?? []);
  const water = waterOzOf(d, today), waterGoal = d.waterGoal ?? 100;
  const next = week.slice(1).find((x) => x.name);
  const first = d.profile?.firstName?.trim();
  const hi = first ? `${first}, ` : "";
  const what = w ? (w.name && w.name !== "Workout" ? w.name : w.parts.slice(0, 2).join(" + ") || "Workout") : null;

  let say: string;
  const back = comeback(d, today);
  const food = wants(d, "food"), wat = wants(d, "water");
  if (back && !w?.done) {
    const when = new Date(`${back.last.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    say = `${first ? `Welcome back, ${first}` : "Welcome back"}. It's been ${back.gap}. Last time was ${back.last.name} on ${when}${back.top ? `, ${back.top.name} at ${back.top.lb} lb` : ""}${food && back.kcal ? `, eating about ${back.kcal.toLocaleString()} cal a day` : ""}. Good to see you. Want to get back there and past it, or go for new goals?`;
  } else if (w?.done) say = `${hi}nice work on ${w.name}!${food ? " Now refuel: get some protein in" : " Now recover"}${wat ? " and finish your water." : "."}`;
  else if (w) say = `${hi}${what} today. Let's get it.${wat ? " Get some water in first" : ""}${wat && food ? ", and eat something about an hour before." : food ? " Eat something about an hour before." : wat ? "." : ""}`;
  else if (next) say = `${hi}rest day today, you earned it. ${next.name} is ${whenWord(next.offset).toLowerCase()}, so ${food ? "eat well and " : ""}stretch.`;
  else say = `${hi}nothing on today. Want me to line something up? Just ask.`;

  const tips: GidTip[] = [];
  if (back && !w?.done) tips.push({ k: "back", text: "Build my comeback plan", sub: "Eases you back in, then past where you were" });
  // One quick check-in every few workouts (round 24): keep going like this, or switch it up? One tap either way.
  const doneN = Object.values(d.workouts).filter((x) => x.status === "completed").length;
  if (!back && giddOn(d) && doneN >= 4 && doneN - (d.giddCheck ?? 0) >= 4) tips.unshift({ k: "check", text: `${doneN} workouts in. Keep going like this or switch it up?`, sub: "Your call. Tell me what you want more of." });
  if (wat) tips.push({ k: "water", text: water >= waterGoal ? "Water done for today" : water ? `Keep drinking: ${water} of ${waterGoal} oz` : w && !w.done ? "Drink 16 oz before you train" : "Log your water", done: water >= waterGoal });
  const plan = food ? d.mealPlan?.meals ?? [] : [];
  const logged = (items: string) => !!e?.meals.some((m) => m.text === items);
  const slot = hour < 10 ? 0 : hour < 14 ? 1 : hour < 18 ? 2 : 3;
  const mi = plan.findIndex((m, i) => !logged(m.items) && i >= Math.min(slot, plan.length - 1));
  const pick = mi >= 0 ? mi : plan.findIndex((m) => !logged(m.items));
  if (pick >= 0) tips.push({ k: "meal", text: `${plan[pick].label}: ${plan[pick].items}`, sub: `Your plan · ${plan[pick].kcal} cal · ${plan[pick].protein}g protein`, mealIdx: pick });
  else if (food && !plan.length) tips.push({ k: "food", text: e?.meals.length ? `Log your next meal` : "Log what you eat today", sub: eaten.kcal ? `${eaten.kcal.toLocaleString()} cal so far` : e?.meals.length ? "Logged. Add the next one when you eat." : "Tell me or scan it. I'll use real numbers.", done: false });
  const left = Math.max(0, t.kcal - eaten.kcal);
  if (food) tips.push({ k: "kcal", text: w ? `Eat about ${t.kcal.toLocaleString()} cal today` : `About ${t.kcal.toLocaleString()} cal on a rest day`, sub: `${left.toLocaleString()} left · ${Math.max(0, t.protein - eaten.protein)}g protein left`, done: eaten.kcal >= t.kcal });
  if (w && !w.done && !Object.values(d.workouts).some((x) => x.date === today && x.status !== "completed" && x.extras.some((e) => e.where === "warmup"))) tips.push({ k: "stretch", text: "No warm-up yet. Want one?", sub: "5 minutes helps you avoid injury" });
  else if (!w) tips.push({ k: "rest", text: "Stretch 10 minutes today", sub: "Helps you recover for the next one" });
  return { say, tips, week, setGoal: targets(d).set };
}

/** Activity's note (owner, Dec 12): a little encouragement, then at most one nudge: a badge you're close to, a body
 *  part that's waited, stretching, or your goal. No "your usual" maths. From your own data only. */
export function gidRead(d: Data, today = todayKey()): { say: string; nudge: string | null; go: { label: string; href: string } | null } {
  const done = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date <= today);
  if (!done.length) return { say: "Your first workout starts it all. You've got this.", nudge: null, go: { label: "Pick your first workout", href: "/workout" } };
  const mon = (() => { const t = new Date(`${today}T12:00:00`); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t.toISOString().slice(0, 10); })();
  const week = done.filter((w) => w.date >= mon).length;
  const say = week ? `${week} workout${week === 1 ? "" : "s"} this week. Nice work, keep showing up.` : "New week, fresh start. Let's get one in.";
  const daysAgo = (k: string) => Math.round((new Date(`${today}T12:00:00`).getTime() - new Date(`${k}T12:00:00`).getTime()) / 864e5);
  // 1. A badge that's close.
  const near = badges(d).filter((b) => !b.earned && b.need - b.have <= 2 && b.have > 0).sort((a, b) => (a.need - a.have) - (b.need - b.have))[0];
  if (near) { const n = near.need - near.have; return { say, nudge: `${n} more and you earn “${near.name}”.`, go: null }; }
  // 2. A body part that's waited 10+ days.
  const lastHit = new Map<string, string>();
  for (const w of done) for (const b of w.blocks) if (!lastHit.has(b.part) || lastHit.get(b.part)! < w.date) lastHit.set(b.part, w.date);
  const waited = [...lastHit.entries()].filter(([p]) => ["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core"].includes(p)).sort((a, b) => (a[1] < b[1] ? -1 : 1))[0];
  if (waited && daysAgo(waited[1]) >= 10) return { say, nudge: `${waited[0]} hasn't had a turn in ${daysAgo(waited[1])} days.`, go: { label: `${waited[0]} workouts`, href: `/workout/browse?part=${encodeURIComponent(waited[0])}` } };
  // 3. Stretching.
  const stretched = done.some((w) => daysAgo(w.date) <= 14 && (/stretch|yoga|mobility|recovery/i.test(w.name || "") || w.blocks.some((b) => /Mobility|Yoga|Stretch/i.test(b.part))));
  if (!stretched) return { say, nudge: "No stretching in a while. Even 10 minutes helps you recover.", go: { label: "Stretching", href: "/workout/browse?c=mobility" } };
  // 4. Your goal.
  const goal = d.profile?.goals?.[0];
  if (goal) return { say, nudge: `Your goal: ${goal.toLowerCase()}. Every workout counts toward it.`, go: null };
  return { say, nudge: null, go: null };
}
