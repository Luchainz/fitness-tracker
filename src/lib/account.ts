"use client";

import { useEffect, useSyncExternalStore } from "react";
import { badges, streaks } from "./achievements";
import { fromCloud, getData, onChange, replaceFromCloud } from "./store";
import { settingsOf } from "./theme";
import { receiveTogether, shareTogether } from "./together";
import { sb, type Session } from "./backend";
import type { Data, JournalEntry } from "./types";

// Accounts (3.15) and keeping this device in step with the account. Personal data is one JSON document per person
// (table user_data); what friends may see is published separately to the activity table.

let session: Session | null = null;
let ready = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

const SYNC_KEY = "giddit:sync"; // { user, at }: which account this device last synced with, and the server time
type SyncMark = { user: string; at: string };
const readMark = (): SyncMark | null => {
  try {
    return JSON.parse(localStorage.getItem(SYNC_KEY) || "null");
  } catch {
    return null;
  }
};
const writeMark = (m: SyncMark | null) => {
  try {
    if (m) localStorage.setItem(SYNC_KEY, JSON.stringify(m));
    else localStorage.removeItem(SYNC_KEY);
  } catch {}
};

export type SyncState = "off" | "syncing" | "saved" | "error";
let syncState: SyncState = "off";
const setSync = (s: SyncState) => {
  syncState = s;
  tell();
};

let started = false;
function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const c = sb();
  if (!c) {
    ready = true;
    tell();
    return;
  }
  c.auth.getSession().then(({ data }) => {
    session = data.session;
    ready = true;
    tell();
    if (session) void pull();
  });
  c.auth.onAuthStateChange((event, s) => {
    const was = session?.user.id;
    session = s;
    ready = true;
    tell();
    if (s && s.user.id !== was) void pull();
    if (!s) setSync("off");
    if (event === "SIGNED_OUT") {
      writeMark(null);
      ensuredFor = null;
    }
  });
  onChange(() => {
    if (!fromCloud && session) schedulePush();
  });
  window.addEventListener("focus", () => {
    if (session) void pull();
  });
}

export function useAccount() {
  useEffect(start, []);
  const sub = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  const s = useSyncExternalStore(sub, () => session, () => null);
  const r = useSyncExternalStore(sub, () => ready, () => false);
  const sync = useSyncExternalStore(sub, () => syncState, () => "off" as SyncState);
  return { session, user: s?.user ?? null, ready: r, sync, backend: !!sb() };
}

// Merging two copies -------------------------------------------------------------------------------------------
// Used the first time a device meets an account (both may have data). Records keyed by id are combined; on a clash
// the newer one wins (journal by updatedAt, workouts by finishedAt / createdAt).
function newer<T>(a: T | undefined, b: T | undefined, at: (x: T) => number): T | undefined {
  if (!a) return b;
  if (!b) return a;
  return at(b) > at(a) ? b : a;
}
function byId<T extends { id: string }>(a: T[], b: T[]): T[] {
  const m = new Map<string, T>();
  for (const x of a) m.set(x.id, x);
  for (const x of b) if (!m.has(x.id)) m.set(x.id, x);
  return [...m.values()];
}
export function merge(local: Data, remote: Data): Data {
  const out: Data = { ...remote, profile: remote.profile ?? local.profile };
  out.workouts = { ...local.workouts };
  for (const [id, w] of Object.entries(remote.workouts)) out.workouts[id] = newer(out.workouts[id], w, (x) => x.finishedAt ?? x.createdAt)!;
  out.routines = { ...local.routines, ...remote.routines };
  out.journal = { ...local.journal };
  for (const [k, j] of Object.entries(remote.journal)) out.journal[k] = newer<JournalEntry>(out.journal[k], j, (x) => x.updatedAt ?? 0)!;
  out.schedules = byId(remote.schedules, local.schedules);
  out.goals = byId(remote.goals, local.goals);
  out.programs = byId(remote.programs, local.programs);
  out.ownGoals = byId(remote.ownGoals, local.ownGoals);
  out.customExercises = byId(remote.customExercises, local.customExercises);
  out.favourites = [...new Set([...remote.favourites, ...local.favourites])];
  out.saved = [...new Set([...remote.saved, ...local.saved])];
  out.weightGoal = remote.weightGoal ?? local.weightGoal;
  out.learn = {
    read: [...new Set([...remote.learn.read, ...local.learn.read])],
    saved: [...new Set([...remote.learn.saved, ...local.learn.saved])],
    requests: [...remote.learn.requests, ...local.learn.requests.filter((r) => !remote.learn.requests.some((x) => x.text === r.text))],
    checkRequested: remote.learn.checkRequested ?? local.learn.checkRequested,
  };
  return out;
}

// Opening GIDDIT signed in -------------------------------------------------------------------------------------
// A Neon Auth login doesn't come with a GIDDIT profile. Before the first pull or push for an account, ask the
// database to make the caller's profiles row if it's missing (ensure_profile in db/0001_giddit.sql).
// It also links friend requests and workouts sent to their email before they joined, and marks them active.
let ensuredFor: string | null = null;
let ensuring: Promise<boolean> | null = null;
async function ensureProfile(me: string): Promise<boolean> {
  const c = sb();
  if (!c) return false;
  if (ensuredFor === me) return true;
  ensuring ??= Promise.resolve(c.rpc("ensure_profile"))
    .then(({ error }) => {
      if (error) return false;
      ensuredFor = me;
      return true;
    })
    .finally(() => {
      ensuring = null;
    });
  return ensuring;
}

// Pull and push ------------------------------------------------------------------------------------------------
let pulling: Promise<void> | null = null;
export function pull(): Promise<void> {
  pulling ??= doPull()
    .then(() => receiveTogether().catch(() => {}))
    .finally(() => {
      pulling = null;
    });
  return pulling;
}
async function doPull() {
  const c = sb();
  if (!c || !session) return;
  const me = session.user.id;
  setSync("syncing");
  if (!(await ensureProfile(me))) return setSync("error");
  const { data: row, error } = await c.from("user_data").select("data, updated_at").eq("user_id", me).maybeSingle();
  if (error) return setSync("error");
  const mark = readMark();
  const local = getData();
  if (!row) {
    // A new account: this device's data becomes the account's.
    await push();
    return;
  }
  const remote = row.data as Data;
  if (mark?.user === me) {
    if (mark.at === row.updated_at) return setSync("saved"); // nothing new
    replaceFromCloud(remote); // another device saved since; theirs is newer than what we last sent
  } else {
    // First time this device meets this account.
    const localHasData = !!local.profile || Object.keys(local.workouts).length > 0;
    replaceFromCloud(localHasData ? merge(local, remote) : remote);
    writeMark({ user: me, at: row.updated_at });
    if (localHasData) return push();
  }
  writeMark({ user: me, at: row.updated_at });
  setSync("saved");
}

let timer: ReturnType<typeof setTimeout> | null = null;
function schedulePush() {
  if (timer) clearTimeout(timer);
  setSync("syncing");
  timer = setTimeout(() => void push(), 1500);
}

export async function push() {
  const c = sb();
  if (!c || !session) return;
  const me = session.user.id;
  if (!(await ensureProfile(me))) return setSync("error");
  const d = getData();
  const at = new Date().toISOString();
  const { error } = await c.from("user_data").upsert({ user_id: me, data: d, updated_at: at });
  if (error) return setSync("error");
  writeMark({ user: me, at });
  setSync("saved");
  void publish(d).catch(() => {});
  void reportSent(d).catch(() => {});
  void shareTogether(d, d.profile?.firstName || "A friend").catch(() => {});
}

// Workouts someone sent: tell the sender when they're started and finished (3.13 status chips).
const reported = new Map<string, string>();
async function reportSent(d: Data) {
  const c = sb();
  if (!c) return;
  const best = new Map<string, string>();
  const rank = { accepted: 0, in_progress: 1, completed: 2 } as const;
  for (const w of Object.values(d.workouts)) {
    if (!w.sent) continue;
    const st = w.status === "completed" ? "completed" : w.status === "in_progress" || w.status === "paused" ? "in_progress" : "accepted";
    const was = best.get(w.sent.rid) as keyof typeof rank | undefined;
    if (!was || rank[st] > rank[was]) best.set(w.sent.rid, st);
  }
  for (const [rid, st] of best) {
    if (st === "accepted" || reported.get(rid) === st) continue;
    const { error } = await c.from("assignment_recipients").update({ status: st, updated_at: new Date().toISOString() }).eq("id", rid);
    if (!error) reported.set(rid, st);
  }
}

// What friends see (3.23 "This week"): finished workouts, badges, programs started. Never the journal or weight.
async function publish(d: Data) {
  const c = sb();
  if (!c || !session) return;
  const me = session.user.id;
  // What friends can see (owner, Dec 10): past workouts (90 days, or only this week), badges, plans. All on unless turned off.
  const share = { history: d.share?.history !== false, badges: d.share?.badges !== false, plans: d.share?.plans !== false };
  const since = new Date(Date.now() - (share.history ? 90 : 7) * 864e5).toISOString().slice(0, 10);
  const rows: { user_id: string; kind: string; title: string; detail: string; day: string; ref: string }[] = [];
  for (const w of Object.values(d.workouts)) {
    if (w.status !== "completed" || w.date < since) continue;
    const n = w.blocks.reduce((t, b) => t + b.exercises.length, 0);
    // Friends see the numbers (owner, Dec 10): the top set of up to 3 lifts, heaviest first.
    const tops = w.blocks.flatMap((b) => b.exercises).map((e) => {
      const best = e.sets.filter((x) => x.done && Number(x.weight) > 0).sort((x, y) => Number(y.weight) - Number(x.weight))[0];
      return best ? { name: e.name.replace(/^(Barbell|Dumbbell|Kettlebell|Cable|Machine) /i, ""), w: Number(best.weight), r: best.target } : null;
    }).filter((x): x is { name: string; w: number; r: number } => !!x).sort((x, y) => y.w - x.w).slice(0, 3);
    const nums = tops.map((t) => `${t.name} ${Math.round(t.w)}×${t.r}`).join(" · ");
    rows.push({ user_id: me, kind: "workout", title: w.name, detail: `${n} exercise${n === 1 ? "" : "s"}${w.elapsedMs ? ` · ${Math.round(w.elapsedMs / 60000)} min` : ""}${nums ? ` · ${nums}` : ""}`, day: w.date, ref: `w:${w.id}` });
  }
  for (const b of share.badges ? badges(d) : []) {
    if (b.earned && b.earned >= since) rows.push({ user_id: me, kind: "badge", title: b.name, detail: b.how, day: b.earned, ref: `b:${b.name}` });
  }
  for (const p of d.programs) {
    if (p.startDate && p.startDate >= since && p.status !== "saved") rows.push({ user_id: me, kind: "program", title: p.name, detail: `${p.weeks} weeks · ${p.days} days a week`, day: p.startDate, ref: `p:${p.id}` });
  }
  if (rows.length) await c.from("activity").upsert(rows, { onConflict: "user_id,kind,ref", ignoreDuplicates: true });
  // Turned something off: take what was already shared back down (own rows only; RLS allows owners to delete).
  try {
    if (!share.history) await c.from("activity").delete().eq("user_id", me).eq("kind", "workout").lt("day", since);
    if (!share.badges) await c.from("activity").delete().eq("user_id", me).eq("kind", "badge");
    if (!share.plans) await c.from("activity").delete().eq("user_id", me).eq("kind", "plan");
  } catch { /* offline: next sync tries again */ }
  // What I plan this week, so friends see "Plans today" (needs migration 0003; skipped quietly until it's run).
  const week = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const plans = Object.values(d.workouts).filter((w) => w.status === "planned" && w.date >= today && w.date <= week)
    .filter(() => share.plans).map((w) => ({ user_id: me, kind: "plan", title: w.name || w.kind || "Workout", detail: `${w.blocks.reduce((t, b) => t + b.exercises.length, 0)} exercises`, day: w.date, ref: `plan:${w.id}` }));
  if (plans.length) { try { await c.from("activity").upsert(plans, { onConflict: "user_id,kind,ref" }); } catch { /* migration 0003 not run yet */ } }
  const last = Object.values(d.workouts).filter((w) => w.status === "completed").sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  await c.from("profiles").update({
    first_name: d.profile?.firstName ?? "", last_name: d.profile?.lastName ?? "",
    streak: streaks(d).now, last_workout: last ? `${last.name} · ${last.date}` : "", last_active: new Date().toISOString(),
  }).eq("id", me);
  // Notification switches live on the profile too, so the server knows what to send (needs migration 0002).
  await c.from("profiles").update({ notify: settingsOf(d).notify }).eq("id", me);
}

// Signing in and out -------------------------------------------------------------------------------------------
export async function signUp(name: string, email: string, password: string) {
  // Neon Auth keeps one name; ensure_profile splits it into first and last name.
  return sb()!.auth.signUp({ email, password, options: { data: { displayName: name.trim() }, emailRedirectTo: `${location.origin}/welcome` } });
}
export async function signIn(email: string, password: string) {
  return sb()!.auth.signInWithPassword({ email, password });
}
export async function signInWithGoogle() {
  return sb()!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/` } });
}
// Password reset: Neon Auth emails a link that comes back to /account?token=…; the new password is saved with that
// token (Neon Auth doesn't change passwords through updateUser).
export async function sendReset(email: string) {
  return sb()!.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/account` });
}
export const resetToken = () => (typeof window === "undefined" ? null : new URLSearchParams(location.search).get("token"));
export async function setPassword(password: string): Promise<{ error: { message: string } | null }> {
  const token = resetToken();
  if (!token) return { error: { message: "This reset link has expired. Ask for a new one." } };
  const r = await sb()!.auth.getBetterAuthInstance().resetPassword({ newPassword: password, token });
  if (r.error) return { error: { message: r.error.message || "Couldn't save the password. Ask for a new link." } };
  history.replaceState(null, "", "/account");
  return { error: null };
}
/** After Delete my account: ask Neon Auth to remove the sign-in too. GIDDIT's data is already gone by then. */
export async function removeLogin() {
  await sb()?.auth.getBetterAuthInstance().deleteUser({});
}
export async function signOut() {
  if (timer) {
    clearTimeout(timer);
    await push();
  }
  await sb()?.auth.signOut();
}
