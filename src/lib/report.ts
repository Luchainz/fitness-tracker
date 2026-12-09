// Monthly report (3.25): calculated from saved workouts, weigh-ins and journal entries; nothing is saved.
import { badges, kindOf, streaks } from "./achievements";
import { MONTHS, monthCells } from "./dates";
import { settingsOf } from "./theme";
import { weighIns } from "./journal";
import { records, setsPerPart } from "./progress";
import type { Data } from "./types";

export const KIND_COLOR: Record<string, string> = { Strength: "#B7F43C", HIIT: "#FF9F43", Cardio: "#5BA8FF", Boxing: "#FF5A4E", Pilates: "#F38BD4", Stretch: "#4FE0C2" };
const TIP: Record<string, string> = {
  Core: "Core got the fewest sets. Try the Pilates Core Builder program, or add planks to leg day.",
  Legs: "Legs got the fewest sets. Add a leg day, or plug in the Beginner legs block once a week.",
  Back: "Back got the fewest sets. Balance your pushing with a pull day: rows and pulldowns.",
  Chest: "Chest got the fewest sets. Add push-ups or a press to one of your days.",
  Shoulders: "Shoulders got the fewest sets. Add a press or lateral raises to a push day.",
  Arms: "Arms got the fewest sets. Finish a pull or push day with curls and pushdowns.",
  Glutes: "Glutes got the fewest sets. Add hip thrusts or bridges to leg day.",
};

export function reportMonths(d: Data): string[] {
  const set = new Set<string>();
  for (const w of Object.values(d.workouts)) if (w.status === "completed") set.add(w.date.slice(0, 7));
  return [...set].sort();
}

const label = (m: string) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const prevMonth = (m: string) => { const y = Number(m.slice(0, 4)), mo = Number(m.slice(5)); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, "0")}`; };

function stats(d: Data, m: string) {
  const ws = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date.startsWith(m));
  const hours = ws.reduce((t, w) => t + w.elapsedMs, 0) / 36e5;
  const best = Math.max(0, ...streaks(d).runs.filter((r) => r.end.startsWith(m)).map((r) => r.len));
  const earned = badges(d).filter((b) => b.earned?.startsWith(m));
  return { ws, hours, best, earned };
}

export function monthReport(d: Data, m: string) {
  const s = stats(d, m);
  const p = stats(d, prevMonth(m));
  const months = reportMonths(d);
  const isFirst = months[0] === m;
  const isBest = !isFirst && months.filter((x) => x < m).every((x) => stats(d, x).ws.length < s.ws.length);
  const kindsBefore = new Set(Object.values(d.workouts).filter((w) => w.status === "completed" && w.date < `${m}-01`).map(kindOf));
  const kinds = new Map<string, number>();
  for (const w of s.ws) kinds.set(kindOf(w), (kinds.get(kindOf(w)) ?? 0) + 1);
  const newKinds = [...kinds.keys()].filter((k) => !kindsBefore.has(k) && !isFirst);
  const n = s.ws.length;
  const headline = isFirst ? `A solid start: ${n} workout${n === 1 ? "" : "s"}.` : isBest ? `Your best month yet: ${n} workouts.` : `${n} workout${n === 1 ? "" : "s"} this month.`;
  const diff = n - p.ws.length;
  const blurb = isFirst
    ? "Your first month in GIDDIT."
    : `${diff > 0 ? `+${diff} more than` : diff < 0 ? `${-diff} fewer than` : "The same as"} ${MONTHS[Number(prevMonth(m).slice(5)) - 1]}${newKinds.length ? `, and you tried ${newKinds.join(" and ").toLowerCase()} for the first time` : ""}.`;
  const delta = (a: number, b: number, unit = "", f = (x: number) => String(Math.round(x))) =>
    isFirst ? "" : a === b ? "same" : `${a > b ? "▲" : "▼"} ${f(Math.abs(a - b))}${unit}`;
  const tiles = [
    { label: "Workouts", value: String(n), delta: delta(n, p.ws.length) },
    { label: "Time", value: `${s.hours.toFixed(1)} h`, delta: delta(s.hours, p.hours, " h", (x) => x.toFixed(1)) },
    { label: "Best streak", value: `${s.best} day${s.best === 1 ? "" : "s"}`, delta: delta(s.best, p.best) },
    { label: "Badges", value: String(s.earned.length), delta: delta(s.earned.length, p.earned.length) },
  ];
  const [y, mo] = [Number(m.slice(0, 4)), Number(m.slice(5)) - 1];
  const sun = settingsOf(d).weekStart === "sun";
  const cells = monthCells(y, mo, sun);
  const trained = new Set(s.ws.map((w) => w.date));
  const dow = [0, 0, 0, 0, 0, 0, 0];
  for (const k of trained) dow[(new Date(`${k}T12:00:00`).getDay() + 6) % 7]++;
  const busiest = n ? ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"][dow.indexOf(Math.max(...dow))] : "";
  const muscles = setsPerPart(d, m);
  const least = muscles[muscles.length - 1]?.part;
  const prs = records(d).filter((r) => r.date.startsWith(m));
  const ins = weighIns(d).filter((x) => x.date.startsWith(m));
  const entries = Object.values(d.journal).filter((e) => e.date.startsWith(m));
  const sleeps = entries.filter((e) => e.sleepMin).map((e) => e.sleepMin as number);
  const wakes = entries.filter((e) => e.wake).map((e) => e.wake as number);
  const avg = (a: number[]) => a.reduce((t, x) => t + x, 0) / a.length;
  const tip = n < 8 ? "Add one more day a week. Even a 20-minute HIIT counts toward your streak." : (least && TIP[least]) || "Keep it going: try a program that levels up week by week.";
  return {
    label: label(m), headline, blurb, tiles, cells, sun, trained, days: trained.size, len: new Date(y, mo + 1, 0).getDate(), busiest,
    kinds: [...kinds.entries()].sort((a, b) => b[1] - a[1]), muscles, least, prs,
    weight: ins.length ? { start: ins[0].y, end: ins[ins.length - 1].y } : null,
    sleep: sleeps.length ? avg(sleeps) / 60 : null, mood: wakes.length ? avg(wakes) : null,
    badges: s.earned.map((b) => b.name), tip,
  };
}
