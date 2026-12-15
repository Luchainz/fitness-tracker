// Giddit's ready suggestions (owner, Dec 12): "always have some recommendations ready… if there's no warm up maybe you
// want one? Notice their workout and suggest their workout if it makes sense and if it's needed." Built only from
// this person's own history on this phone. One suggestion per spot at most, only when it makes sense, and a dismissed
// one stays away for a week so it never nags.
import type { Data, Workout } from "./types";
import { addDays, todayKey } from "./dates";
import { totals } from "./food";
import { gidWeek } from "./gid";
import { LIBRARY } from "./content/library";
import { similarItems } from "./learn";

export type Suggestion = {
  key: string; // stable id, for "not now"
  icon: string;
  text: string;
  sub?: string;
  href?: string; // where the tap lands
  label?: string; // the button
  op?: "warmup" | "cooldown" | "bump"; // a change to the workout on screen (with Undo)
};

const MAIN = ["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core"];
const DAY = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
const dow = (k: string) => new Date(`${k}T12:00:00`).getDay();
const done = (d: Data) => Object.values(d.workouts).filter((w) => w.status === "completed").sort((a, b) => (a.date < b.date ? -1 : 1));
const partsOf = (w: Workout) => [...new Set(w.blocks.filter((b) => b.from !== "Cardio").map((b) => b.part as string))];

/** Hidden for 7 days after "Not now". */
export const hidden = (d: Data, key: string, today = todayKey()) => { const k = d.hints?.[key]; return !!k && k > addDays(today, -7); };
export const dismiss = (d: Data, key: string, today = todayKey()) => { (d.hints ??= {})[key] = today; };

/** What to train next, from your own pattern: rest after a long streak, your usual for this weekday, or the body
 *  part that balances your week (push without pull, upper without legs). Null when nothing makes sense yet. */
export function nextUp(d: Data, today = todayKey(), similar: string[] = typeof window === "undefined" ? [] : similarItems()): Suggestion | null {
  const all = done(d).filter((w) => w.date <= today);
  if (all.length < 2) return likeYou(d, all, similar);
  const days = new Set(all.map((w) => w.date));
  let streak = 0;
  for (let k = days.has(today) ? today : addDays(today, -1); days.has(k); k = addDays(k, -1)) streak++;
  if (streak >= 4) return { key: `rest:${today}`, icon: "🧘", text: `${streak} days in a row. Nice. A stretch or rest day?`, sub: "Muscles grow while you recover", href: "/workout/browse?c=mobility", label: "Stretch" };
  // Your usual for this weekday: the same body part on 2+ of the last 6 same weekdays.
  const wd = dow(today);
  const same = all.filter((w) => w.date > addDays(today, -42) && w.date < today && dow(w.date) === wd);
  const count = new Map<string, number>();
  for (const w of same) for (const p of partsOf(w)) if (MAIN.includes(p)) count.set(p, (count.get(p) ?? 0) + 1);
  const usual = [...count.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0];
  // Already on the calendar in the next couple of days? Then it's handled.
  const soon = new Set(Object.values(d.workouts).filter((w) => w.status !== "completed" && w.date >= today && w.date <= addDays(today, 2)).flatMap(partsOf));
  if (usual && !days.has(today) && !soon.has(usual[0])) {
    const last = [...same].reverse().find((w) => partsOf(w).includes(usual[0]))!;
    return { key: `habit:${usual[0]}:${wd}`, icon: "🔁", text: `You usually do ${usual[0].toLowerCase()} on ${DAY[wd]}.`, sub: `Go again: ${last.name || "Workout"}`, href: `/workout/${last.id}`, label: "Go again" };
  }
  // Balance the week.
  const week = all.filter((w) => w.date > addDays(today, -7));
  const hit = new Set(week.flatMap(partsOf));
  const pair: [string, string][] = [["Chest", "Back"], ["Back", "Chest"], ["Arms", "Legs"], ["Chest", "Legs"], ["Back", "Legs"]];
  const gap = pair.find(([a, b]) => hit.has(a) && !hit.has(b) && !soon.has(b));
  if (gap) return { key: `balance:${gap[1]}:${today}`, icon: "⚖️", text: `${gap[1]} hasn't had a turn this week.`, sub: `Balances out your ${gap[0].toLowerCase()} work`, href: `/workout/browse?part=${gap[1]}`, label: `${gap[1]} workouts` };
  return likeYou(d, all, similar);
}

/** What works for people starting where you are (owner, Dec 15): a ready-made workout that 5+ similar people kept
 *  doing. Never says who or how it was worked out. Skips ones you've done in the last 2 weeks. */
function likeYou(d: Data, all: Workout[], similar: string[]): Suggestion | null {
  const recent = new Set(all.slice(-10).map((w) => w.libraryId));
  const pick = similar.map((k) => LIBRARY.find((w) => w.key === k)).find((w) => w && !recent.has(w.key) && !(d.limits ?? []).length);
  return pick ? { key: `like:${pick.key}`, icon: "✨", text: "Works well for people starting where you are", sub: pick.name, href: `/workout/browse/${pick.key}`, label: "Try it" } : null;
}

/** On a workout you haven't started: a warm-up if there isn't one, next-step weight if last time felt easy, a
 *  stretch at the end of a leg day. */
export function forWorkout(d: Data, w: Workout): Suggestion | null {
  if (w.status === "completed" || !w.blocks.length) return null;
  const started = w.blocks.some((b) => b.exercises.some((e) => e.sets.some((s) => s.done)));
  if (started) return null;
  const warm = w.extras.some((x) => x.where === "warmup");
  if (!warm) return { key: `warmup:${w.id}`, icon: "🔥", text: "No warm-up yet. Want one?", sub: "5 minutes helps you avoid injury", label: "Add one", op: "warmup" };
  const before = done(d).filter((x) => x.id !== w.id && x.date <= w.date && (x.name || "").toLowerCase() === (w.name || "").toLowerCase()).pop();
  const heavy = w.blocks.some((b) => b.exercises.some((e) => e.sets.some((s) => Number(s.weight) > 0)));
  if (before?.effort === "easy" && heavy) return { key: `bump:${w.id}`, icon: "📈", text: "Last time felt easy. Go up 5 lb?", sub: `From ${new Date(`${before.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`, label: "+5 lb", op: "bump" };
  if (before?.effort === "tough") return { key: `tough:${w.id}`, icon: "💪", text: "Last time was tough. Same weights is a win today." };
  const legs = w.blocks.some((b) => b.part === "Legs" || b.part === "Glutes" || b.part === "Full body");
  if (legs && !w.extras.some((x) => x.where === "after")) return { key: `cool:${w.id}`, icon: "🤸", text: "Leg day. Stretch at the end?", sub: "Less sore tomorrow", label: "Add it", op: "cooldown" };
  return null;
}

/** After a workout: a stretch if you skipped the cool-down, else what's next. */
export function afterWorkout(d: Data, w: Workout, today = todayKey()): Suggestion | null {
  const cool = w.extras.filter((x) => x.where === "after");
  if (!cool.some((x) => x.done)) return { key: `after-stretch:${w.id}`, icon: "🤸", text: "Stretch 5 minutes now?", sub: "Your body will thank you tomorrow", href: "/workout/browse?c=mobility", label: "Stretches" };
  const n = nextUp(d, addDays(today, 1));
  return n && { ...n, text: `Next time: ${n.text.charAt(0).toLowerCase()}${n.text.slice(1)}` };
}

/** "What should I eat?" Up to 3 meals you've eaten before (or from your meal plan) that fit what's left today. Real
 *  numbers only: meals without counted calories are left out. Skips anything on your avoid list. */
export function eatPicks(d: Data, today = todayKey()): { left: number; protein: number; picks: { text: string; kcal: number; protein: number; from: string }[] } {
  const t = gidWeek(d, today)[0];
  const eaten = totals(d.journal[today]?.meals ?? []);
  const left = Math.max(0, t.kcal - eaten.kcal), protein = Math.max(0, t.protein - eaten.protein);
  if (left < 150) return { left, protein, picks: [] };
  const avoid = (d.foodAvoid ?? []).map((a) => a.toLowerCase()).filter(Boolean);
  const ok = (s: string) => !avoid.some((a) => s.toLowerCase().includes(a));
  const todayText = new Set((d.journal[today]?.meals ?? []).map((m) => m.text.toLowerCase()));
  const seen = new Map<string, { text: string; kcal: number; protein: number; from: string; n: number }>();
  for (const m of d.mealPlan?.meals ?? []) if (m.kcal) seen.set(m.items.toLowerCase(), { text: m.items, kcal: m.kcal, protein: m.protein, from: "Your plan", n: 3 });
  for (const j of Object.values(d.journal)) {
    if (j.date >= today || j.date < addDays(today, -30)) continue;
    for (const m of j.meals) {
      if (!m.kcal || m.counted === "none" || !m.text.trim()) continue;
      const k = m.text.toLowerCase();
      const cur = seen.get(k);
      if (cur) cur.n++; else seen.set(k, { text: m.text, kcal: Math.round(m.kcal), protein: Math.round(m.protein ?? 0), from: "You've had it", n: 1 });
    }
  }
  const picks = [...seen.entries()].filter(([k, m]) => !todayText.has(k) && ok(m.text) && m.kcal <= left + 100)
    .sort((a, b) => b[1].protein / Math.max(1, b[1].kcal) + b[1].n * 0.01 - (a[1].protein / Math.max(1, a[1].kcal) + a[1].n * 0.01))
    .slice(0, 3).map(([, m]) => ({ text: m.text, kcal: m.kcal, protein: m.protein, from: m.from }));
  return { left, protein, picks };
}

/** What they usually eat (last 30 days, most often first), for Giddit's swaps: "same protein from a peanut butter
 *  smoothie". Real logged numbers only. */
export function usualFoods(d: Data, today = todayKey(), n = 8): string[] {
  const c = new Map<string, { text: string; kcal: number; protein: number; n: number }>();
  for (const j of Object.values(d.journal)) {
    if (j.date > today || j.date < addDays(today, -30)) continue;
    for (const m of j.meals) {
      if (!m.text.trim()) continue;
      const k = m.text.toLowerCase(), cur = c.get(k);
      if (cur) cur.n++; else c.set(k, { text: m.text.slice(0, 40), kcal: Math.round(m.kcal ?? 0), protein: Math.round(m.protein ?? 0), n: 1 });
    }
  }
  return [...c.values()].sort((a, b) => b.n - a.n).slice(0, n).map((m) => `${m.text}${m.kcal ? ` (${m.kcal} cal, ${m.protein}g protein)` : ""}`);
}

/** A new best, the moment you check the set off (Dec 12: "at the gym we're looking for encouragement"). True when
 *  this weight beats every weight you've finished for this move before. Needs at least one earlier session. */
export function newBest(d: Data, workoutId: string, exerciseId: string, weight: string): boolean {
  const lb = Number(weight);
  if (!(lb > 0)) return false;
  let prev = 0, seen = false;
  for (const w of Object.values(d.workouts)) {
    if (w.id === workoutId || w.status !== "completed") continue;
    for (const b of w.blocks) for (const e of b.exercises) if (e.exerciseId === exerciseId) for (const st of e.sets) if (st.done) { seen = true; prev = Math.max(prev, Number(st.weight) || 0); }
  }
  return seen && prev > 0 && lb > prev;
}
