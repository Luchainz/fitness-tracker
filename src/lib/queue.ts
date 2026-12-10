// Workout queue (owner, Dec 10): tap + on any exercise, from a body part card on the Workout tab, a body part's
// page or the exercise library, and it waits in one queue (`d.picks`). The floating tray shows "3 moves queued ·
// ~21 min · 1 Arms · 1 Legs · 1 Core" with Review & Go; the queue sheet starts it, plans it for a day, saves it as a
// routine, or opens it in the builder to fine-tune. One list, so every screen agrees.
import { todayKey } from "./dates";
import { getData, uid, update } from "./store";
import { BODY_PARTS, type Block, type BodyPart, type Data, type Exercise, type Workout } from "./types";
import { copyBlocks, estimateSeconds, findExercise, newWorkoutExercise, weightText } from "./workouts";
import { FOCUSES, focusOf } from "./coach";

const inDraft = (d: Data, id: string) => !!d.draft?.blocks.some((b) => b.exercises.some((e) => e.exerciseId === id));

export function inQueue(d: Data, id: string) {
  return d.picks.includes(id) || inDraft(d, id);
}

/** Tap + / ✓: in or out of the workout being built (the draft, plus picks not merged into it yet). */
export function toggleQueue(id: string) {
  update((d) => {
    if (d.picks.includes(id)) { d.picks = d.picks.filter((x) => x !== id); return; }
    if (d.draft && inDraft(d, id)) {
      d.draft.blocks = d.draft.blocks.map((b) => ({ ...b, exercises: b.exercises.filter((e) => e.exerciseId !== id) })).filter((b) => b.exercises.length);
      return;
    }
    d.picks = [...d.picks, id];
  });
}
export function removeFromQueue(id: string) {
  update((d) => { d.picks = d.picks.filter((x) => x !== id); });
}
export function clearQueue() {
  update((d) => { d.picks = []; delete d.queueRounds; delete d.draft; });
}

/** Put a saved routine's exercises in the queue (Reusable routines chips), after what's there. */
export function queueRoutine(routineId: string) {
  update((d) => {
    const r = d.routines[routineId];
    if (!r) return;
    const ids = r.blocks.flatMap((b) => b.exercises.map((e) => e.exerciseId)).filter((id) => findExercise(d, id));
    d.picks = [...d.picks, ...ids.filter((id) => !d.picks.includes(id))];
  });
}

export function queuedExercises(d: Data): Exercise[] {
  return d.picks.map((id) => findExercise(d, id)).filter((e): e is Exercise => !!e);
}

/** One block per body part, in the order first picked (same as the builder does with picks). */
export function queueBlocks(d: Data): Block[] {
  const out: Block[] = [];
  for (const ex of queuedExercises(d)) {
    let b = out.find((x) => x.part === ex.body_part);
    if (!b) { b = { uid: uid(), part: ex.body_part, exercises: [] }; out.push(b); }
    const we = newWorkoutExercise(ex);
    const n = roundsFor(d, ex.body_part);
    we.sets = Array.from({ length: n }, () => ({ ...we.sets[0] }));
    b.exercises.push(we);
  }
  return out;
}

/** Sets per move for one body part in the queue (the "⟳ 3x" on its card). */
export function roundsFor(d: Data, part: string): number {
  return d.queueRounds?.[part] ?? 3;
}
/** Tap ⟳ 3x: 3 → 4 → 5 → 1 → 2 → 3. */
export function cycleRounds(part: string) {
  update((d) => {
    const n = roundsFor(d, part);
    d.queueRounds = { ...(d.queueRounds ?? {}), [part]: n >= 5 ? 1 : n + 1 };
  });
}

/** "1 Arms · 1 Legs · 1 Core", in body part order. */
export function balanceText(exs: Exercise[]): string {
  const n: Partial<Record<BodyPart, number>> = {};
  for (const e of exs) n[e.body_part] = (n[e.body_part] ?? 0) + 1;
  return BODY_PARTS.filter((p) => n[p]).map((p) => `${n[p]} ${p}`).join(" · ");
}

export type QueueSummary = { n: number; minutes: number; balance: string; parts: BodyPart[] };
/** The tray: the draft plus picks waiting to go into it. */
export function queueSummary(d: Data): QueueSummary {
  const draftBlocks = d.draft?.blocks ?? [];
  const picked = queueBlocks(d);
  const all = [...draftBlocks, ...picked];
  const exs = all.flatMap((b) => b.exercises.map((e) => findExercise(d, e.exerciseId) ?? ({ id: e.exerciseId, name: e.name, body_part: (b.part === "HIIT" ? "Full body" : b.part) as BodyPart, equipment: "Other" } as Exercise)));
  return {
    n: exs.length,
    minutes: Math.max(exs.length ? 5 : 0, Math.round(estimateSeconds(all, d.draft?.extras ?? []) / 60)),
    balance: balanceText(exs),
    parts: [...new Set(all.map((b) => b.part as BodyPart))],
  };
}

/** Kind of day for the queue: one part → its day, three or more → Full body. */
function kindFor(parts: BodyPart[]): string {
  const one: Partial<Record<BodyPart, string>> = { Legs: "Leg day", Chest: "Push day", Back: "Pull day", Shoulders: "Upper body", Arms: "Arms", Glutes: "Glutes", Core: "Core", "Full body": "Full body" };
  if (parts.length === 1) return one[parts[0]] ?? "Full body";
  const upper = parts.every((p) => ["Chest", "Back", "Shoulders", "Arms"].includes(p));
  return upper ? "Upper body" : "Full body";
}
export function queueName(parts: BodyPart[]): string {
  if (!parts.length) return "My workout";
  if (parts.length <= 3) return parts.join(" + ");
  return "Full body mix";
}

function queueWorkout(d: Data, date: string, status: Workout["status"]): Workout {
  const blocks = queueBlocks(d);
  const parts = blocks.map((b) => b.part as BodyPart);
  const now = Date.now();
  return {
    id: uid(), name: queueName(parts), kind: kindFor(parts), date, status, createdAt: now, elapsedMs: 0,
    startedAt: status === "in_progress" ? now : undefined, runningSince: status === "in_progress" ? now : undefined,
    blocks, extras: [], note: "",
  };
}

/** Start Session: the queue becomes today's workout, running now. Returns its id. The queue empties. */
export function startQueue(): string {
  const w = queueWorkout(getData(), todayKey(), "in_progress");
  update((d) => { d.workouts[w.id] = w; d.picks = []; delete d.queueRounds; });
  return w.id;
}

/** Schedule: the queue becomes a planned workout on that day. */
export function planQueue(date: string): string {
  const w = queueWorkout(getData(), date, "planned");
  update((d) => { d.workouts[w.id] = w; d.picks = []; delete d.queueRounds; });
  return w.id;
}

/** Save Current Mix as Routine: keeps the queue so they can still start it. Returns the routine id. */
export function saveQueueRoutine(name: string): string {
  const d = getData();
  const blocks = queueBlocks(d);
  const parts = blocks.map((b) => b.part as BodyPart);
  const id = uid();
  update((x) => {
    x.routines[id] = { id, name: name.trim() || queueName(parts), kind: kindFor(parts), createdAt: Date.now(), timesUsed: 0, blocks: copyBlocks(blocks).map((b) => ({ ...b, from: undefined })) };
  });
  return id;
}

/** "Last: 50 lb × 12" from the newest finished workout with this exercise (its heaviest done set). */
export function lastLifted(d: Data, exId: string, equipment?: string): string | null {
  const done = Object.values(d.workouts)
    .filter((w) => w.status === "completed" || w.status === "incomplete")
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.finishedAt ?? 0) - (a.finishedAt ?? 0)));
  for (const w of done) {
    for (const b of w.blocks) {
      const e = b.exercises.find((x) => x.exerciseId === exId);
      if (!e) continue;
      const sets = e.sets.filter((s) => s.done);
      if (!sets.length) continue;
      const top = [...sets].sort((a, b) => (Number(b.weight) || 0) - (Number(a.weight) || 0) || b.target - a.target)[0];
      const w8 = weightText(top.weight, equipment);
      return `${w8 === "body" ? "Bodyweight" : w8} × ${top.target}${e.kind === "timed" ? "s" : ""}`;
    }
  }
  return null;
}

/** What one tap of + adds: "3 × 10", or "3 × 30s" for a hold. */
export function planText(e: Exercise): string {
  const we = newWorkoutExercise(e);
  return `${we.sets.length} × ${we.sets[0].target}${we.kind === "timed" ? "s" : ""}`;
}

// ---------- keyword search (owner, Dec 10: "dumbbell or kettlebell would just give us that") ----------
// Each word must match something about the exercise: its name, equipment, main muscle or helpers. Gym shorthand
// counts (db, kb, bb, bw), and an equipment word matches only that equipment, so "dumbbell curl" means dumbbell curls.
const EQUIP_WORDS: [RegExp, Exercise["equipment"]][] = [
  [/^(db|dbs|dumbbells?)$/, "Dumbbells"],
  [/^(kb|kbs|kettlebells?)$/, "Kettlebell"],
  [/^(bb|barbells?|bar)$/, "Barbell"],
  [/^(bands?|resistance)$/, "Bands"],
  [/^(machines?)$/, "Machine"],
  [/^(cables?|pulley)$/, "Cable"],
  [/^(bw|bodyweight|body|none|no-equipment|home)$/, "Bodyweight"],
];
export const KEYWORD_EXAMPLES = ["Dumbbell", "Kettlebell", "Cable", "Bodyweight", "Barbell", "Bands", "Machine"];

const PART_WORDS: [RegExp, BodyPart][] = [
  [/^arms?$/, "Arms"], [/^legs?$/, "Legs"], [/^chest$/, "Chest"], [/^back$/, "Back"],
  [/^shoulders?$/, "Shoulders"], [/^glutes?$/, "Glutes"], [/^core$|^abs$/, "Core"],
];

export function keywordMatch(e: Exercise, query: string): boolean {
  const words = query.toLowerCase().replace(/no equipment/g, "no-equipment").replace(/full body/g, "full-body").split(/[\s,]+/).filter(Boolean);
  if (!words.length) return true;
  // Whole words only, so "arm" doesn't find "farmer carry".
  const hay = [e.name, e.target, ...(e.secondary ?? []), focusOf(e), e.equipment].join(" ").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return words.every((w) => {
    const eq = EQUIP_WORDS.find(([re]) => re.test(w));
    if (eq) return e.equipment === eq[1];
    const part = PART_WORDS.find(([re]) => re.test(w));
    if (part) return e.body_part === part[1];
    if (w === "full-body") return e.body_part === "Full body";
    const stem = w.replace(/(es|s)$/, "");
    return hay.some((h) => h.startsWith(stem) || h.replace(/(es|s)$/, "") === stem);
  });
}

/** Equipment that this part's exercises use, most common first: the one-tap keyword chips. */
export function equipmentIn(exs: Exercise[]): Exercise["equipment"][] {
  const n = new Map<Exercise["equipment"], number>();
  for (const e of exs) n.set(e.equipment, (n.get(e.equipment) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

/** "2 biceps, no triceps yet" while picking one part (owner, Dec 9). */
export function balanceHint(part: BodyPart, exs: Exercise[]): string | null {
  const mine = exs.filter((e) => e.body_part === part);
  if (mine.length < 2 || !FOCUSES[part]) return null;
  const n: Record<string, number> = {};
  for (const e of mine) n[focusOf(e)] = (n[focusOf(e)] ?? 0) + 1;
  const missing = FOCUSES[part].filter((f) => !n[f]);
  const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  if (!missing.length || top[1] < 2) return null;
  return top[1] === mine.length ? `all ${top[0].toLowerCase()}` : `${top[1]} ${top[0].toLowerCase()}, no ${missing.map((m) => m.toLowerCase()).join(" or ")} yet`;
}
