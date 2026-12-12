// Share a workout or a whole program as a link (owner, Dec 9): trainers make plans for clients and friends without
// accounts. Everything is in the link itself (after the #, so it never reaches a server); opening it on any phone
// shows a preview and adds it there. Version 1: { v: 1, t: "w", ... } or { v: 1, t: "p", c: ProgramChoice }.
import type { Block, ProgramChoice, Workout } from "./types";

export type SharedWorkout = { v: 1; t: "w"; name: string; kind: string; from?: string; note?: string; blocks: SharedBlock[] };
export type SharedProgram = { v: 1; t: "p"; from?: string; c: ProgramChoice };
/** One of your own plans (owner, Dec 12): its workouts once each, and which go on which day of the week. */
export type SharedMyPlan = { v: 1; t: "m"; from?: string; name: string; weeks?: number; ws: SharedWorkout[]; days: number[][] };
export type Shared = SharedWorkout | SharedProgram | SharedMyPlan;
type SharedBlock = { p: Block["part"]; x: [id: string, name: string, equipment: string, kind: "reps" | "timed", rest: number, sets: [target: number, weight: string][], ss?: string][] };

const enc = (o: unknown) => {
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  let s = "";
  bytes.forEach((b) => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const dec = (s: string): unknown => {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0))));
};

export function workoutPayload(w: Pick<Workout, "name" | "kind" | "blocks">, from?: string): SharedWorkout {
  return {
    v: 1, t: "w", name: w.name, kind: w.kind, from,
    blocks: w.blocks.map((b) => ({ p: b.part, x: b.exercises.map((e) => [e.exerciseId, e.name, e.equipment, e.kind, e.rest, e.sets.map((s) => [s.target, s.weight] as [number, string]), e.superset]) })),
  };
}

/** The same link encoding, for other link kinds (Guided Answers plans). */
export const encodeLink = (o: unknown) => enc(o);
export const decodeLink = (s: string): unknown => dec(s);

export const shareUrl = (o: Shared) => `${window.location.origin}/import#${enc(o)}`;

export function readShared(hash: string): Shared | null {
  try {
    const o = dec(hash.replace(/^#/, "")) as Shared;
    if (!o || o.v !== 1 || (o.t !== "w" && o.t !== "p" && o.t !== "m")) return null;
    return o;
  } catch {
    return null;
  }
}

/** The blocks of a shared workout, ready to save (nothing checked off). */
export function sharedBlocks(o: SharedWorkout, uid: () => string): Block[] {
  return o.blocks.map((b) => ({
    uid: uid(), part: b.p,
    exercises: b.x.map(([exerciseId, name, equipment, kind, rest, sets, ss]) => ({
      uid: uid(), exerciseId, name, equipment, kind, rest, superset: ss, sets: sets.map(([target, weight]) => ({ done: false, target, weight })),
    })),
  }));
}

/** Share with the phone's share sheet, or copy the link. Returns what happened, for a one-line message. */
export async function shareLink(title: string, url: string): Promise<string> {
  const nav = navigator as Navigator & { share?: (d: { title: string; url: string }) => Promise<void> };
  if (nav.share) {
    try { await nav.share({ title, url }); return "Shared ✓"; } catch { /* closed the sheet: fall through to copy */ }
  }
  try { await navigator.clipboard.writeText(url); return "Link copied ✓ Paste it in a text or email."; } catch { return url; }
}

/** A plan of yours as a link: each workout once, days point at them. */
export function myPlanPayload(p: { name: string; weeks?: number; days: string[][] }, routines: Record<string, Pick<Workout, "name" | "kind" | "blocks">>, from?: string): SharedMyPlan {
  const ids = [...new Set(p.days.flat())].filter((id) => routines[id]);
  return { v: 1, t: "m", from, name: p.name, weeks: p.weeks, ws: ids.map((id) => workoutPayload(routines[id])), days: p.days.map((day) => day.map((id) => ids.indexOf(id)).filter((i) => i >= 0)) };
}
