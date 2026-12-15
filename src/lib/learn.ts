// Giddit learns from everyone, anonymously (owner, Dec 12). The phone works out coarse patterns from your own data and
// sends them once each, only when you're signed in and "Help Giddit learn" is on in Settings. Nothing personal goes:
// no names, dates, weights or notes, just level, kind of plan, weeks and days a week.
import type { Data } from "./types";
import { api } from "./api";
import { todayKey } from "./dates";
import { ageBand, ageNow, heightBand, heightOf, weightBand, weightOf } from "./body";

export type Pattern = { kind: "plan_kept" | "plan_dropped" | "level_up" | "workout_kept"; level: number; planKind: string; weeks: number; daysPerWeek: number; hBand?: number; wBand?: number; aBand?: number; goal?: string; item?: string };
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
  // People like you (owner, Dec 15): a ready-made workout done 3+ times, with height, weight and age as bands only.
  const times = new Map<string, number>();
  for (const w of Object.values(d.workouts)) if (w.status === "completed" && w.libraryId && /^[a-z0-9-]{1,48}$/.test(w.libraryId)) times.set(w.libraryId, (times.get(w.libraryId) ?? 0) + 1);
  const bands = { hBand: heightBand(heightOf(d)), wBand: weightBand(weightOf(d)), aBand: ageBand(ageNow(d)) };
  const goal = kindOf(d.profile?.goals?.[0] ?? "");
  for (const [item, n] of times) if (n >= 3 && !sent.includes(`wk:${item}`)) out.push({ key: `wk:${item}`, p: { kind: "workout_kept", level: lv, planKind: "", weeks: 0, daysPerWeek: 0, ...bands, goal, item } });
  return out.slice(0, 10);
}

// ---------- What works for people like you (db/0004) ----------
const SIM = "giddit:similar";
/** The last answer, kept on this phone for a day. Empty until enough similar people exist. */
export function similarItems(): string[] {
  try { const v = JSON.parse(localStorage.getItem(SIM) ?? "null") as { items: string[]; at: number } | null; return v?.items ?? []; } catch { return []; }
}
export async function loadSimilar(d: Data, signedIn: boolean) {
  if (!signedIn || d.shareLearning === false) return;
  try { const v = JSON.parse(localStorage.getItem(SIM) ?? "null") as { at: number } | null; if (v && Date.now() - v.at < 864e5) return; } catch { /* */ }
  const r = await api<{ items?: string[] }>(`/api/similar?level=${d.profile?.level ?? 0}&h=${heightBand(heightOf(d))}&w=${weightBand(weightOf(d))}`);
  if (Array.isArray(r.items)) localStorage.setItem(SIM, JSON.stringify({ items: r.items.slice(0, 3), at: Date.now() }));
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
