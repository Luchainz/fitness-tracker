"use client";

import { notify } from "./api";
import { getData, uid, update } from "./store";
import { sb } from "./supabase";
import type { Block, Data, Partner, SetEntry, Workout } from "./types";

// Train together (3.10, 3.6; handoff section 7 item 4: tag a friend on a block). A friend's sets sit beside yours
// in the block. When the workout is finished, the friend gets their own copy (their sets as theirs, yours as the
// partner) on their calendar, so their history and records count it too.

export type Buddy = { id: string; name: string; color: string };

const freshSets = (sets: SetEntry[]): SetEntry[] => sets.map((s) => ({ ...s, done: false }));

/** A partner for a block, starting from your own targets and weights. */
export function newPartner(b: Block, f: Buddy): Partner {
  const sets: Record<string, SetEntry[]> = {};
  for (const e of b.exercises) sets[e.uid] = freshSets(e.sets);
  return { id: f.id, name: f.name, color: f.color, sets, sharedId: crypto.randomUUID() };
}

/** Partner sets for an exercise, filled in if the exercise was added after the friend joined. */
export function partnerSets(p: Partner, euid: string, mine: SetEntry[]): SetEntry[] {
  return p.sets[euid] ?? freshSets(mine);
}

/** "the last block", "the first block", "every block" (Past day together card). */
export function joinedLine(w: Workout, who: string): string {
  const with_ = w.blocks.map((b) => !!b.partner && b.partner.name === who);
  const n = with_.filter(Boolean).length;
  if (n === w.blocks.length) return n === 1 ? `${who} did it with you` : `${who} joined for every block`;
  if (n === 1) {
    const i = with_.indexOf(true);
    return `${who} joined for the ${i === w.blocks.length - 1 ? "last" : i === 0 ? "first" : ["", "second", "third", "fourth", "fifth"][i] ?? `${i + 1}th`} block`;
  }
  return `${who} joined for ${n} blocks`;
}

// Sharing ------------------------------------------------------------------------------------------------------------
const sentHash = new Map<string, string>();

/** After a save: send each finished together-block to the friend (insert or update by its id). */
export async function shareTogether(d: Data, myName: string, myColor = "#B7F43C") {
  const c = sb();
  if (!c) return;
  const me = (await c.auth.getUser()).data.user?.id;
  if (!me) return;
  const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  // Which of these the friend already has (so a reload doesn't notify them again).
  const ids = Object.values(d.workouts).flatMap((w) => w.blocks.map((b) => b.partner?.sharedId).filter(Boolean)) as string[];
  const known = new Set<string>();
  if (ids.length) {
    const { data } = await c.from("shared_blocks").select("id").in("id", ids.slice(-200));
    for (const r of data ?? []) known.add(r.id as string);
  }
  for (const w of Object.values(d.workouts)) {
    if (w.status !== "completed" || w.date < since || w.together) continue; // a copy you received isn't sent back
    for (const b of w.blocks) {
      const p = b.partner;
      if (!p?.sharedId) continue;
      const theirs: Block = {
        uid: b.uid,
        part: b.part,
        exercises: b.exercises.map((e) => ({ ...e, sets: partnerSets(p, e.uid, e.sets) })),
        partner: { id: me, name: myName, color: myColor, sets: Object.fromEntries(b.exercises.map((e) => [e.uid, e.sets])) },
      };
      const row = { id: p.sharedId, owner_id: me, friend_id: p.id, from_name: myName, day: w.date, workout_name: w.name, kind: w.kind, block: theirs, updated_at: new Date().toISOString() };
      const hash = JSON.stringify([row.day, row.workout_name, theirs]);
      if (sentHash.get(p.sharedId) === hash) continue;
      const first = !known.has(p.sharedId) && !sentHash.has(p.sharedId);
      const { error } = await c.from("shared_blocks").upsert(row);
      if (error) continue;
      sentHash.set(p.sharedId, hash);
      if (first) notify("together", p.id, p.sharedId);
    }
  }
}

/** Put blocks friends logged with you on your calendar (once each). Several blocks from one workout join up. */
export async function receiveTogether() {
  const c = sb();
  if (!c) return;
  const me = (await c.auth.getUser()).data.user?.id;
  if (!me) return;
  const seen = new Set(getData().sharedSeen ?? []);
  const { data, error } = await c.from("shared_blocks").select("id, from_name, day, workout_name, kind, block, owner_id, created_at").eq("friend_id", me).order("created_at").limit(100);
  if (error || !data) return;
  const fresh = data.filter((r) => !seen.has(r.id as string));
  if (!fresh.length) return;
  update((d) => {
    d.sharedSeen = [...(d.sharedSeen ?? []), ...fresh.map((r) => r.id as string)].slice(-500);
    for (const r of fresh) {
      const block = r.block as Block;
      const key = `${r.owner_id}|${r.day}|${r.workout_name}`;
      // Another block of the same session goes into the same workout.
      const same = Object.values(d.workouts).find((w) => w.together && `${w.together.ownerId}|${w.date}|${w.together.name}` === key);
      const b: Block = { ...block, uid: uid(), exercises: block.exercises.map((e) => ({ ...e, uid: e.uid })) };
      if (same) {
        same.blocks.push(b);
        continue;
      }
      const id = uid();
      d.workouts[id] = {
        id, name: `${r.workout_name || b.part} with ${r.from_name}`, kind: (r.kind as string) || "", date: r.day as string, status: "completed",
        createdAt: Date.now(), finishedAt: Date.now(), elapsedMs: 0, blocks: [b], extras: [], note: "",
        together: { from: r.from_name as string, sharedId: r.id as string, ownerId: r.owner_id as string, name: r.workout_name as string },
      };
    }
  });
}

/** Friends you can train with, for the block picker. */
export async function buddies(): Promise<Buddy[]> {
  const { loadFriends, fullName } = await import("./social");
  const f = await loadFriends();
  return f.friends.map((p) => ({ id: p.id, name: p.first_name || fullName(p), color: p.color }));
}
