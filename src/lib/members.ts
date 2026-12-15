"use client";

// Made by members (owner, Dec 15). Only what a member chooses to share, with their first name, after an admin
// approves it. Every call goes through the database's row-level security (db/0003_members.sql).
import { sb } from "./backend";
import { encodeLink, type Shared } from "./share";

export type MemberItem = { id: string; author_id: string | null; from_name: string; title: string; kind: "w" | "m" | "c" | "x"; item: Shared; status: "pending" | "approved" | "hidden"; saves: number; created_at: string };
const COLS = "id, author_id, from_name, title, kind, item, status, saves, created_at";

const uidOf = async () => (await sb()!.auth.getUser()).data.user?.id ?? "";

/** Share with members: goes in waiting for an admin. Returns an error message, or "". */
export async function shareWithMembers(item: Shared, title: string, firstName: string): Promise<string> {
  const c = sb();
  if (!c) return "Sign in to share with members.";
  const author_id = await uidOf();
  if (!author_id) return "Sign in to share with members.";
  const { error } = await c.from("member_items").insert({ author_id, from_name: (firstName.trim() || "A member").slice(0, 40), title: title.trim().slice(0, 80) || "Workout", kind: item.t === "p" ? "w" : item.t, item });
  return error ? "Couldn't share it. Try again in a moment." : "";
}

/** The shelf: approved items, newest first. */
export async function loadShelf(limit = 12): Promise<MemberItem[]> {
  const c = sb();
  if (!c) return [];
  const { data } = await c.from("member_items").select(COLS).eq("status", "approved").order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as MemberItem[];
}

/** Yours, in any state, so you can see what's waiting and take one down. */
export async function loadMine(): Promise<MemberItem[]> {
  const c = sb();
  if (!c) return [];
  const id = await uidOf();
  const { data } = await c.from("member_items").select(COLS).eq("author_id", id).order("created_at", { ascending: false });
  return (data ?? []) as MemberItem[];
}

export async function takeDown(id: string) { await sb()?.from("member_items").delete().eq("id", id); }
export async function reportItem(id: string, reason = "") {
  const c = sb();
  if (!c) return;
  await c.from("member_reports").insert({ item_id: id, user_id: await uidOf(), reason: reason.slice(0, 200) });
}
export async function countSave(id: string) { await sb()?.rpc("count_member_save", { iid: id }); }

/** Admin: everything waiting or hidden, with how many reports. */
export async function loadReview(): Promise<(MemberItem & { reports: number })[]> {
  const c = sb();
  if (!c) return [];
  const [{ data: items }, { data: reps }] = await Promise.all([
    c.from("member_items").select(COLS).neq("status", "approved").order("created_at", { ascending: true }),
    c.from("member_reports").select("item_id"),
  ]);
  const n = new Map<string, number>();
  for (const r of (reps ?? []) as { item_id: string }[]) n.set(r.item_id, (n.get(r.item_id) ?? 0) + 1);
  return ((items ?? []) as MemberItem[]).map((x) => ({ ...x, reports: n.get(x.id) ?? 0 }));
}
export async function review(id: string, status: "approved" | "hidden") {
  const c = sb();
  if (!c) return;
  await c.from("member_items").update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
  if (status === "approved") await c.from("member_reports").delete().eq("item_id", id);
}

/** Open a member's item the same way a share link opens. */
export const openHref = (x: MemberItem) => `/import?m=${x.id}#${encodeLink(x.item)}`;
export const KIND_WORD: Record<MemberItem["kind"], string> = { w: "Workout", m: "Plan", c: "Collection", x: "Exercises" };
