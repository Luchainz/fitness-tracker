// Everything you build is yours to keep (owner, Dec 12): "Let all workouts built ever be able to be re-used, edited,
// added on… or built into day or week long programs. Name them, send them, save them. Maybe I'm making my own 7 day
// push and pull with core added, but next time I want to do it with some yoga added."
// Your workouts are routines (d.routines). Your plans (d.myPlans) put any of them on the days of a week, several on one
// day if you like. A copy of a plan or workout is a new one you can change without touching the first.
import { addDays, todayKey } from "./dates";
import { defaultFit, libWorkout, toWorkout } from "./library";
import { partColor } from "./parts";
import { nextMonday } from "./programs";
import { getData, uid, update } from "./store";
import { sharedBlocks, type SharedMyPlan } from "./share";
import type { Block, Data, Extra, MyPlan, Routine, Workout } from "./types";
import { copyBlocks } from "./workouts";

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const PLAN_WEEKS = [2, 4, 8, 12, 26, 52];

const clean = (blocks: Block[]) => copyBlocks(blocks.filter((b) => b.exercises.length)).map((b) => ({ ...b, from: undefined }));
const freshExtras = (xs: Extra[] = []) => xs.map((x) => ({ ...x, uid: uid(), done: false, skipped: undefined }));

/** Your workouts, newest use first. Days made for a running plan stay out of the list. */
export function myRoutines(d: Data): Routine[] {
  return Object.values(d.routines).filter((r) => !r.planDay);
}

/** A name that isn't taken yet: "Push day" → "Push day 2". */
export function freeName(names: string[], want: string): string {
  const base = want.trim().replace(/\s+\d+$/, "") || "My workout";
  if (!names.includes(want.trim()) && want.trim()) return want.trim();
  for (let i = 2; ; i++) if (!names.includes(`${base} ${i}`)) return `${base} ${i}`;
}

/** Keep any workout as your own: from the builder, a finished day, or a ready-made one. Returns its id. */
export function keepWorkout(src: { name: string; kind: string; blocks: Block[]; extras?: Extra[]; libraryId?: string }): string {
  const id = uid();
  update((d) => {
    d.routines[id] = {
      id, name: src.name.trim() || "My workout", kind: src.kind, blocks: clean(src.blocks), extras: freshExtras(src.extras),
      libraryId: src.libraryId, createdAt: Date.now(), timesUsed: 0,
    };
  });
  return id;
}

/** Change one of your workouts in place (name, kind, moves). Running plans pick it up from their next day. */
export function saveWorkoutChanges(id: string, src: { name: string; kind: string; blocks: Block[] }) {
  update((d) => {
    const r = d.routines[id];
    if (!r) return;
    r.name = src.name.trim() || r.name; r.kind = src.kind; r.blocks = clean(src.blocks);
    refreshPlansUsing(d, id);
  });
}

/** A copy of one of your workouts, to change without touching the first. Returns the new id. */
export function copyWorkout(id: string): string | null {
  const r = getData().routines[id];
  if (!r) return null;
  const names = myRoutines(getData()).map((x) => x.name);
  return keepWorkout({ ...r, name: freeName(names, `${r.name} 2`) });
}

/** A ready-made workout as one of yours (reuses the one you already kept). */
export function keepReadyMade(key: string): string | null {
  const d = getData();
  const had = myRoutines(d).find((r) => r.libraryId === key);
  if (had) return had.id;
  const w = libWorkout(key);
  if (!w) return null;
  const made = toWorkout(w, defaultFit(d), todayKey(), "planned");
  return keepWorkout({ name: w.name, kind: made.kind, blocks: made.blocks, extras: made.extras, libraryId: key });
}

export function deleteWorkout(id: string) {
  update((d) => {
    delete d.routines[id];
    d.schedules = d.schedules.filter((s) => s.routineId !== id);
    d.saved = d.saved.filter((k) => k !== `r:${id}`);
    for (const p of d.myPlans ?? []) p.days = p.days.map((day) => day.filter((x) => x !== id));
    for (const c of d.collections ?? []) c.routineIds = c.routineIds.filter((x) => x !== id);
  });
}

// ---------- plans ----------
export const emptyDays = () => Array.from({ length: 7 }, () => [] as string[]);

export function newPlan(name = ""): string {
  const id = uid();
  update((d) => {
    const names = (d.myPlans ?? []).map((p) => p.name);
    (d.myPlans ??= []).unshift({ id, name: freeName(names, name || "My plan"), days: emptyDays(), createdAt: Date.now() });
  });
  return id;
}

/** "Same plan, but with yoga added": a copy with its own name, not started. */
export function copyPlan(id: string): string | null {
  const p = (getData().myPlans ?? []).find((x) => x.id === id);
  if (!p) return null;
  const nid = uid();
  update((d) => {
    const names = (d.myPlans ?? []).map((x) => x.name);
    (d.myPlans ??= []).unshift({ id: nid, name: freeName(names, `${p.name} 2`), days: p.days.map((x) => [...x]), createdAt: Date.now() });
  });
  return nid;
}

export function editPlan(id: string, f: (p: MyPlan) => void) {
  update((d) => {
    const p = (d.myPlans ?? []).find((x) => x.id === id);
    if (!p) return;
    f(p);
    if (p.startDate) applyPlan(d, p);
  });
}

export function deletePlan(id: string) {
  update((d) => {
    const p = (d.myPlans ?? []).find((x) => x.id === id);
    if (p) stopPlanIn(d, p);
    d.myPlans = (d.myPlans ?? []).filter((x) => x.id !== id);
  });
}

/** A plan's colour: the body part of its first workout (owner, Dec 12: colour-code everything). */
export function planColor(p: MyPlan): string {
  const first = p.days.flat().map((id) => getData().routines[id]).find(Boolean);
  return partColor(first?.blocks[0]?.part ?? "Full body");
}

export const planWorkouts = (p: MyPlan) => p.days.reduce((n, day) => n + (day.length ? 1 : 0), 0);
export const planDayName = (d: Data, ids: string[]) => ids.map((id) => d.routines[id]?.name).filter(Boolean).join(" + ");
export const planEnd = (p: MyPlan) => (p.startDate ? addDays(p.startDate, (p.weeks ?? 4) * 7 - 1) : undefined);

/** One workout for a day of the plan: every workout on that day, one after another, as one session. */
function dayRoutine(d: Data, p: MyPlan, i: number): Routine | null {
  const parts = p.days[i].map((id) => d.routines[id]).filter((r): r is Routine => !!r);
  if (!parts.length) return null;
  return {
    id: "", name: parts.map((r) => r.name).join(" + "), kind: parts[0].kind, createdAt: Date.now(), timesUsed: 0,
    blocks: parts.flatMap((r) => copyBlocks(r.blocks, parts.length > 1 ? r.name : undefined)),
    extras: [...parts.flatMap((r) => (r.extras ?? []).filter((x) => x.where === "warmup")), ...parts.flatMap((r) => (r.extras ?? []).filter((x) => x.where === "after"))],
    planDay: `${p.id}:${i}`,
  };
}

/** Put the plan on the calendar (or bring it up to date after a change): one weekly day per training day. */
function applyPlan(d: Data, p: MyPlan) {
  const start = p.startDate!, until = planEnd(p)!;
  for (let i = 0; i < 7; i++) {
    const key = `${p.id}:${i}`;
    const made = dayRoutine(d, p, i);
    const old = Object.values(d.routines).find((r) => r.planDay === key);
    if (!made) {
      if (old) { delete d.routines[old.id]; d.schedules = d.schedules.filter((s) => s.routineId !== old.id); }
      continue;
    }
    const id = old?.id ?? uid();
    d.routines[id] = { ...made, id, timesUsed: old?.timesUsed ?? 0, lastUsed: old?.lastUsed };
    const s = d.schedules.find((x) => x.routineId === id);
    if (s) s.until = until;
    else d.schedules.push({ id: uid(), routineId: id, date: addDays(start, i), repeat: "weekly", skip: [], until });
  }
}

function refreshPlansUsing(d: Data, routineId: string) {
  for (const p of d.myPlans ?? []) if (p.startDate && p.days.some((day) => day.includes(routineId))) applyPlan(d, p);
}

function stopPlanIn(d: Data, p: MyPlan) {
  const keys = new Set(Array.from({ length: 7 }, (_, i) => `${p.id}:${i}`));
  const ids = Object.values(d.routines).filter((r) => r.planDay && keys.has(r.planDay)).map((r) => r.id);
  // Days already done or opened stay as they are; only what's still coming up goes.
  for (const id of ids) delete d.routines[id];
  d.schedules = d.schedules.filter((s) => !ids.includes(s.routineId));
  p.startDate = undefined;
}

/** Start the plan for `weeks` weeks from a Monday (next Monday unless it's Monday today). */
export function startPlan(id: string, weeks: number, start = nextMondayOrToday()) {
  update((d) => {
    const p = (d.myPlans ?? []).find((x) => x.id === id);
    if (!p) return;
    if (p.startDate) stopPlanIn(d, p);
    p.weeks = weeks; p.startDate = start;
    applyPlan(d, p);
  });
}

export function stopPlan(id: string) {
  update((d) => { const p = (d.myPlans ?? []).find((x) => x.id === id); if (p) stopPlanIn(d, p); });
}

export function nextMondayOrToday(today = todayKey()): string {
  return new Date(`${today}T12:00:00`).getDay() === 1 ? today : nextMonday(today);
}

/** A finished or planned day you'd like to keep: is it already one of yours? */
export function keptFrom(d: Data, w: Workout): boolean {
  const r = w.routineId ? d.routines[w.routineId] : undefined;
  return !!r && !r.planDay;
}

/** Save a plan someone sent you: its workouts land in My workouts, the plan in My plans (not started). */
export function savePlanFrom(o: SharedMyPlan): string {
  const ids = o.ws.map((w) => keepWorkout({ name: w.name, kind: w.kind, blocks: sharedBlocks(w, uid) }));
  const id = uid();
  update((d) => {
    const names = (d.myPlans ?? []).map((p) => p.name);
    (d.myPlans ??= []).unshift({ id, name: freeName(names, o.name), days: Array.from({ length: 7 }, (_, i) => (o.days[i] ?? []).map((k) => ids[k]).filter(Boolean)), weeks: o.weeks, from: o.from, createdAt: Date.now() });
  });
  return id;
}
