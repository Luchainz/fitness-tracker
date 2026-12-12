// Giddit learns from everyone, anonymously (owner, Dec 12). The phone works out coarse patterns from your own data and
// sends them once each, only when you're signed in and "Help Giddit learn" is on in Settings. Nothing personal goes:
// no names, dates, weights or notes, just level, kind of plan, weeks and days a week.
import type { Data } from "./types";
import { api } from "./api";
import { todayKey } from "./dates";

export type Pattern = { kind: "plan_kept" | "plan_dropped" | "level_up"; level: number; planKind: string; weeks: number; daysPerWeek: number };
const SENT = "giddit:learned";

const weeksSince = (start: string, today: string) => Math.max(0, Math.floor((new Date(`${today}T12:00:00`).getTime() - new Date(`${start}T12:00:00`).getTime()) / (7 * 864e5)));
const kindOf = (k: string) => k.toLowerCase().replace(/[^a-z ]/g, "").slice(0, 24);

/** The patterns in your data not sent yet, each with a key so it goes only once. Pure, so it can be tested. */
export function patternsOf(d: Data, sent: string[], today = todayKey()): { key: string; p: Pattern }[] {
  const out: { key: string; p: Pattern }[] = [];
  const lv = d.profile?.level ?? 0;
  for (const r of d.programs) {
    if (!r.startDate) continue;
    const wk = Math.min(104, weeksSince(r.startDate, today));
    const base = { level: Math.max(0, Math.min(2, r.lv ?? lv)), planKind: kindOf(r.kind || ""), daysPerWeek: Math.min(7, r.days || 0) };
    // Kept it 4 weeks, then again at 8 and 12 (stuck with it).
    for (const m of [4, 8, 12]) if ((r.status === "active" || r.status === "finished") && wk >= m && !sent.includes(`kept:${r.id}:${m}`)) out.push({ key: `kept:${r.id}:${m}`, p: { kind: "plan_kept", weeks: m, ...base } });
    if (r.status === "ended" && wk < (r.weeks || 99) && !sent.includes(`drop:${r.id}`)) out.push({ key: `drop:${r.id}`, p: { kind: "plan_dropped", weeks: wk, ...base } });
  }
  // Moved up a level: how many weeks after your first workout.
  const first = Object.values(d.workouts).filter((w) => w.status === "completed").map((w) => w.date).sort()[0];
  if (first && lv > 0 && !sent.includes(`lv:${lv}`)) out.push({ key: `lv:${lv}`, p: { kind: "level_up", level: lv, planKind: "", weeks: Math.min(104, weeksSince(first, today)), daysPerWeek: 0 } });
  return out.slice(0, 10);
}

let busy = false;
/** Send anything new (called once per app open). Quietly does nothing when off, signed out or offline. */
export async function shareLearning(d: Data, signedIn: boolean) {
  if (busy || !signedIn || d.shareLearning === false) return;
  let sent: string[] = [];
  try { sent = JSON.parse(localStorage.getItem(SENT) ?? "[]"); } catch { /* */ }
  const todo = patternsOf(d, sent);
  if (!todo.length) return;
  busy = true;
  try {
    const r = await api<{ ok?: boolean }>("/api/learn", { patterns: todo.map((t) => t.p) });
    if (r.ok) localStorage.setItem(SENT, JSON.stringify([...sent, ...todo.map((t) => t.key)].slice(-200)));
  } finally { busy = false; }
}
