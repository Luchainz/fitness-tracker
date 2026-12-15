// Workout queue (owner, Dec 10): tap + on any exercise, from a body part card on the Workout tab, a body part's
// page or the exercise library, and it waits in one queue (`d.picks`). The floating tray shows "3 moves queued ·
// ~21 min · 1 Arms · 1 Legs · 1 Core" with Review & Go; the queue sheet starts it, plans it for a day, saves it as a
// routine, or opens it in the builder to fine-tune. One list, so every screen agrees.
import { uid, update } from "./store";
import { BODY_PARTS, type Block, type BlockPart, type BodyPart, type Data, type Exercise } from "./types";
import { estimateSeconds, findExercise, newWorkoutExercise, weightText } from "./workouts";
import { FOCUSES, focusOf } from "./coach";
import { barFor } from "./places";
import { todayKey } from "./dates";
import { mergeSameParts } from "./sections";

const inDraft = (d: Data, id: string) => !!d.draft?.blocks.some((b) => b.exercises.some((e) => e.exerciseId === id));

export function inQueue(d: Data, id: string) {
  return d.picks.includes(id) || inDraft(d, id);
}

/** Tap + / ✓: in or out of the workout being built (the draft, plus picks not merged into it yet). */
export function toggleQueue(id: string) {
  update((d) => {
    if (d.picks.includes(id)) {
      d.picks = d.picks.filter((x) => x !== id);
      if (d.pickPairs) d.pickPairs = Object.fromEntries(Object.entries(d.pickPairs).filter(([k, v]) => k !== id && v !== id));
      return;
    }
    if (d.draft && inDraft(d, id)) {
      d.draft.blocks = d.draft.blocks.map((b) => ({ ...b, exercises: b.exercises.filter((e) => e.exerciseId !== id) })).filter((b) => b.exercises.length);
      return;
    }
    d.picks = [...d.picks, id];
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

/** The whole bag as workout sections: the draft, then picks (one section per body part, in the order picked). A pick
 *  paired by "Giddit recommends" goes into its partner's slot, right after it, as a superset (owner, Dec 15). */
export function bagBlocks(d: Data, base: Block[] = d.draft?.blocks ?? []): Block[] {
  const out: Block[] = structuredClone(base);
  const pairs = d.pickPairs ?? {};
  for (const id of d.picks) {
    const ex = findExercise(d, id);
    if (!ex) continue;
    const anchor = pairs[id];
    const host = anchor ? out.find((x) => x.exercises.some((e) => e.exerciseId === anchor)) : undefined;
    if (host) {
      const used = new Set(out.flatMap((b) => b.exercises.map((e) => e.superset)).filter(Boolean) as string[]);
      const at = host.exercises.findIndex((e) => e.exerciseId === anchor);
      const letter = host.exercises[at].superset ?? ("ABCDEFGHIJKLMNOP".split("").find((l) => !used.has(l)) ?? "Z");
      host.exercises[at] = { ...host.exercises[at], superset: letter };
      let end = at + 1;
      while (end < host.exercises.length && host.exercises[end].superset === letter) end++;
      host.exercises.splice(end, 0, { ...newWorkoutExercise(ex), superset: letter });
      continue;
    }
    let b = out.find((x) => x.part === ex.body_part);
    if (!b) { b = { uid: uid(), part: ex.body_part, exercises: [] }; out.push(b); }
    b.exercises.push(newWorkoutExercise(ex));
  }
  mergeSameParts(out);
  return out;
}

/** Sets per move for one body part in the queue (the "⟳ 3x" on its card). */
export function roundsFor(d: Data, part: string): number {
  return d.queueRounds?.[part] ?? 3;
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

const PART_WORDS: [RegExp, BodyPart][] = [
  [/^arms?$/, "Arms"], [/^legs?$/, "Legs"], [/^chest$/, "Chest"], [/^back$/, "Back"],
  [/^shoulders?$/, "Shoulders"], [/^glutes?$/, "Glutes"], [/^core$|^abs$/, "Core"],
];

export function keywordMatch(e: Exercise, query: string): boolean {
  const words = query.toLowerCase().replace(/no equipment/g, "no-equipment").replace(/full body/g, "full-body").replace(/dip bars?/g, "dip-bar").split(/[\s,]+/).filter(Boolean);
  if (!words.length) return true;
  // Whole words only, so "arm" doesn't find "farmer carry".
  const hay = [e.name, e.target, ...(e.secondary ?? []), focusOf(e), e.equipment].join(" ").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return words.every((w) => {
    const eq = EQUIP_WORDS.find(([re]) => re.test(w));
    if (eq) return e.equipment === eq[1];
    const part = PART_WORDS.find(([re]) => re.test(w));
    if (part) return e.body_part === part[1];
    if (w === "full-body") return e.body_part === "Full body";
    if (w === "dip-bar") return barFor(e.name) === "dipbars";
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

// ---------- The gym bag (owner, Dec 11): a small bag with a count, on every screen, that opens the queue so you can
// take moves out one by one or empty it altogether. ----------
export type BagItem = { key: string; exerciseId: string; name: string; equipment?: string; part: string };

/** Everything queued: the draft's moves (by section), then picks not merged into it yet. */
export function bagItems(d: Data): BagItem[] {
  const out: BagItem[] = [];
  for (const b of d.draft?.blocks ?? []) {
    for (const e of b.exercises) out.push({ key: `w:${e.uid}`, exerciseId: e.exerciseId, name: e.name, equipment: e.equipment, part: findExercise(d, e.exerciseId)?.body_part ?? b.part });
  }
  for (const ex of queuedExercises(d)) out.push({ key: `p:${ex.id}`, exerciseId: ex.id, name: ex.name, equipment: ex.equipment, part: ex.body_part });
  return out;
}

/** Tells an open builder to reload what it shows (it keeps its own copy while you edit). */
export const BAG_EVENT = "giddit:bag";
const announce = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event(BAG_EVENT)); };

/** Take one move out of the bag. */
export function removeFromBag(key: string) {
  update((d) => {
    if (key.startsWith("p:")) {
      const id = key.slice(2);
      d.picks = d.picks.filter((x) => x !== id);
      if (d.pickPairs) d.pickPairs = Object.fromEntries(Object.entries(d.pickPairs).filter(([k, v]) => k !== id && v !== id));
      return;
    }
    const u = key.slice(2);
    if (!d.draft) return;
    d.draft.blocks = d.draft.blocks.map((b) => ({ ...b, exercises: b.exercises.filter((e) => e.uid !== u) })).filter((b) => b.exercises.length);
    if (!d.draft.blocks.length && !d.draft.name?.trim() && !d.draft.extras?.length) delete d.draft;
  });
  announce();
}

/** Empty the bag: the workout being built and every pick waiting for it. */
export function clearBag() {
  update((d) => { delete d.draft; d.picks = []; delete d.queueRounds; delete d.pickPairs; });
  announce();
}

/** Add any named move to the workout being built (owner, Dec 12, round 24: "go to one section, add stuff, go to a
 * completely different section, add something, and make a complete workout"). Library moves join the picks; moves
 * that only live in workouts (yoga poses, stretches, drills) go straight into the draft as 3 × 30 s holds. */
export function toggleNamedMove(id: string, name: string, part: BlockPart) {
  if (!id.startsWith("move:")) return toggleQueue(id);
  update((d) => {
    if (inDraft(d, id)) {
      d.draft!.blocks = d.draft!.blocks.map((b) => ({ ...b, exercises: b.exercises.filter((e) => e.exerciseId !== id) })).filter((b) => b.exercises.length);
      return;
    }
    d.draft ??= { name: "", kind: "", date: todayKey(), blocks: [], extras: [] };
    const ex = { uid: uid(), exerciseId: id, name, equipment: "Bodyweight", kind: "timed" as const, rest: 30, sets: Array.from({ length: 3 }, () => ({ done: false, target: 30, weight: "" })) };
    const blk = d.draft.blocks.find((b) => b.part === part && !b.from);
    if (blk) blk.exercises.push(ex); else d.draft.blocks.push({ uid: uid(), part, exercises: [ex] });
  });
  announce();
}
