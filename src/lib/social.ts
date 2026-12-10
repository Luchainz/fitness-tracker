"use client";

import { notify } from "./api";
import { sb } from "./supabase";
import type { Block } from "./types";

// Friends (3.23) and sending workouts (3.13, 3.14). Every call goes through row-level security in the database.

export type Person = { id: string; first_name: string; last_name: string; color: string; send_as?: string; streak?: number; last_workout?: string; last_active?: string | null };
export const PERSON = "id, first_name, last_name, color, send_as, streak, last_workout, last_active";
export const fullName = (p: Pick<Person, "first_name" | "last_name">) => `${p.first_name} ${p.last_name}`.trim() || "Someone";

export type Request = { id: string; from_id: string; to_id: string | null; to_email: string | null; how: string; status: string; created_at: string; from?: Person; to?: Person };
export type Activity = { id: string; user_id: string; kind: "workout" | "badge" | "program" | "record" | "plan"; title: string; detail: string; day: string; cheers: string[] };
export type SentOption = { name: string; kind: string; blocks: Block[] };
export type Meal = { cat: string; time: string; text: string };
export type Choice = { name: string; day: string; time: string; from: string };
export type Assignment = { id: string; sender_id: string; from_name: string; day: string; options: SentOption[]; mixing: boolean; meals: Meal[]; note: string; created_at: string };
export type Recipient = { id: string; assignment_id: string; receiver_id: string | null; receiver_email: string | null; status: string; picks: Choice[]; updated_at: string };

const me = async () => (await sb()!.auth.getUser()).data.user?.id ?? "";

async function people(ids: string[]): Promise<Map<string, Person>> {
  const m = new Map<string, Person>();
  if (!ids.length) return m;
  const { data } = await sb()!.from("profiles").select(PERSON).in("id", [...new Set(ids)]);
  for (const p of (data ?? []) as Person[]) m.set(p.id, p);
  return m;
}

export type Me = Person & { who_sees: string; role?: string; provider?: string };
export async function myProfile(): Promise<Me | null> {
  const c = sb()!;
  const id = await me();
  const full = await c.from("profiles").select(`${PERSON}, who_sees, role, provider`).eq("id", id).maybeSingle();
  if (!full.error) return full.data as Me | null;
  // Before migration 0002 the role / provider columns don't exist yet.
  const { data } = await c.from("profiles").select(`${PERSON}, who_sees`).eq("id", id).maybeSingle();
  return data as Me | null;
}
export async function saveProfile(p: Partial<{ send_as: string; who_sees: string; color: string; first_name: string; last_name: string; notify: Record<string, boolean> }>) {
  return sb()!.from("profiles").update(p).eq("id", await myId());
}
export const myId = me;

export async function loadFriends() {
  const c = sb()!;
  const id = await me();
  const [{ data: f }, { data: r }] = await Promise.all([
    c.from("friendships").select("friend_id, created_at").eq("user_id", id),
    c.from("friend_requests").select("*").eq("status", "pending").or(`from_id.eq.${id},to_id.eq.${id}`),
  ]);
  const reqs = (r ?? []) as Request[];
  const ids = [...(f ?? []).map((x) => x.friend_id as string), ...reqs.flatMap((x) => [x.from_id, x.to_id ?? ""]).filter(Boolean)];
  const ps = await people(ids);
  return {
    me: id,
    friends: (f ?? []).map((x) => ps.get(x.friend_id as string)).filter(Boolean) as Person[],
    incoming: reqs.filter((x) => x.to_id === id).map((x) => ({ ...x, from: ps.get(x.from_id) })),
    outgoing: reqs.filter((x) => x.from_id === id).map((x) => ({ ...x, to: x.to_id ? ps.get(x.to_id) : undefined })),
  };
}

export async function findByEmail(email: string): Promise<Person | null> {
  const { data } = await sb()!.rpc("find_profile_by_email", { e: email });
  return ((data ?? []) as Person[])[0] ?? null;
}
export async function sendRequest(to: { id?: string; email?: string }, how: "email" | "link" = "email") {
  const r = await sb()!.from("friend_requests").insert({ from_id: await me(), to_id: to.id ?? null, to_email: to.email ?? null, how }).select("id").single();
  if (!r.error) notify("request", to.id, r.data?.id as string);
  return r;
}
export async function answerRequest(id: string, accept: boolean) {
  const c = sb()!;
  return accept ? c.rpc("accept_friend_request", { request_id: id }) : c.from("friend_requests").update({ status: "declined" }).eq("id", id);
}
export async function cancelRequest(id: string) {
  return sb()!.from("friend_requests").delete().eq("id", id);
}
export async function removeFriend(id: string) {
  return sb()!.rpc("remove_friend", { other: id });
}

/** Friends' finished workouts, badges and programs from the last 7 days, newest first, with cheers. */
export async function loadFeed(friendIds: string[], days = 7): Promise<Activity[]> {
  if (!friendIds.length) return [];
  const c = sb()!;
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const { data } = await c.from("activity").select("id, user_id, kind, title, detail, day").in("user_id", friendIds).gte("day", since).order("day", { ascending: false }).limit(60);
  const rows = (data ?? []) as Omit<Activity, "cheers">[];
  const { data: ch } = rows.length ? await c.from("cheers").select("activity_id, user_id").in("activity_id", rows.map((r) => r.id)) : { data: [] };
  return rows.map((r) => ({ ...r, cheers: (ch ?? []).filter((x) => x.activity_id === r.id).map((x) => x.user_id as string) }));
}
/** One friend's page (owner, Dec 10): their profile and everything they share from the last 90 days, with cheers. */
export async function friendPage(id: string): Promise<{ person: Person | null; acts: Activity[] }> {
  const c = sb()!;
  const since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  const [{ data: p }, { data }] = await Promise.all([
    c.from("profiles").select(PERSON).eq("id", id).maybeSingle(),
    c.from("activity").select("id, user_id, kind, title, detail, day").eq("user_id", id).gte("day", since).order("day", { ascending: false }).limit(150),
  ]);
  const rows = (data ?? []) as Omit<Activity, "cheers">[];
  const { data: ch } = rows.length ? await c.from("cheers").select("activity_id, user_id").in("activity_id", rows.map((r) => r.id)) : { data: [] };
  return { person: (p as Person) ?? null, acts: rows.map((r) => ({ ...r, cheers: (ch ?? []).filter((x) => x.activity_id === r.id).map((x) => x.user_id) })) };
}

export async function cheer(activityId: string, on: boolean, owner?: string) {
  const c = sb()!;
  const id = await me();
  if (!on) return c.from("cheers").delete().eq("activity_id", activityId).eq("user_id", id);
  const r = await c.from("cheers").insert({ activity_id: activityId, user_id: id });
  if (!r.error && owner) notify("cheer", owner, activityId);
  return r;
}

// Sending -------------------------------------------------------------------------------------------------------
export async function sendAssignment(a: Omit<Assignment, "id" | "sender_id" | "created_at">, to: { ids: string[]; emails: string[] }) {
  const c = sb()!;
  const { data, error } = await c.from("assignments").insert({ ...a, sender_id: await me() }).select("id").single();
  if (error || !data) return { error: error ?? new Error("Not sent") };
  const rows = [
    ...to.ids.map((id) => ({ assignment_id: data.id, receiver_id: id, status: a.options.length > 1 ? "your_pick" : "pending" })),
    ...to.emails.map((e) => ({ assignment_id: data.id, receiver_email: e.toLowerCase(), status: a.options.length > 1 ? "your_pick" : "pending" })),
  ];
  const r = await c.from("assignment_recipients").insert(rows).select("id, receiver_id");
  for (const x of r.data ?? []) notify("sent", x.receiver_id as string | null, x.id as string);
  return { error: r.error, id: data.id as string };
}

export type Sent = Assignment & { recipients: (Recipient & { person?: Person })[] };
export async function loadSent(): Promise<Sent[]> {
  const c = sb()!;
  const { data } = await c.from("assignments").select("*").eq("sender_id", await me()).order("created_at", { ascending: false }).limit(20);
  const as = (data ?? []) as Assignment[];
  if (!as.length) return [];
  const { data: rs } = await c.from("assignment_recipients").select("*").in("assignment_id", as.map((a) => a.id));
  const recs = (rs ?? []) as Recipient[];
  const ps = await people(recs.map((r) => r.receiver_id ?? "").filter(Boolean));
  return as.map((a) => ({ ...a, recipients: recs.filter((r) => r.assignment_id === a.id).map((r) => ({ ...r, person: r.receiver_id ? ps.get(r.receiver_id) : undefined })) }));
}

export type Inbox = Recipient & { a: Assignment };
export async function loadInbox(): Promise<Inbox[]> {
  const c = sb()!;
  const { data } = await c.from("assignment_recipients").select("*").eq("receiver_id", await me()).order("updated_at", { ascending: false }).limit(20);
  const recs = (data ?? []) as Recipient[];
  if (!recs.length) return [];
  const { data: as } = await c.from("assignments").select("*").in("id", recs.map((r) => r.assignment_id));
  return recs.map((r) => ({ ...r, a: ((as ?? []) as Assignment[]).find((a) => a.id === r.assignment_id)! })).filter((x) => x.a);
}
export async function loadOne(recipientId: string): Promise<Inbox | null> {
  const c = sb()!;
  const { data: r } = await c.from("assignment_recipients").select("*").eq("id", recipientId).maybeSingle();
  if (!r) return null;
  const { data: a } = await c.from("assignments").select("*").eq("id", r.assignment_id).maybeSingle();
  return a ? { ...(r as Recipient), a: a as Assignment } : null;
}
export async function setRecipient(id: string, status: string, picks?: Choice[]) {
  return sb()!.from("assignment_recipients").update({ status, ...(picks ? { picks } : {}), updated_at: new Date().toISOString() }).eq("id", id);
}

export const STATUS: Record<string, { text: string; color: string }> = {
  pending: { text: "Pending", color: "var(--text-muted)" },
  your_pick: { text: "Your pick", color: "var(--warn)" },
  accepted: { text: "Accepted", color: "var(--friend)" },
  in_progress: { text: "In progress", color: "var(--warn)" },
  completed: { text: "Completed", color: "var(--accent)" },
  declined: { text: "Declined", color: "var(--danger-text)" },
};
export const LETTER_COLORS = ["#3DDC84", "#5BA8FF", "#F4A06E", "#C58BFF"];
