import { caller, json, pushTo, sql } from "@/lib/server";

// Push a notification to a friend after something happened (3.22 step 6). The server checks that it really
// happened, from the caller to that person, before sending anything.
type Body = { kind?: "request" | "sent" | "cheer" | "together"; to?: string; ref?: string };
const UUID = /^[0-9a-f-]{36}$/i;

export async function POST(req: Request) {
  const db = sql();
  if (!db) return json({ ok: false });
  const me = await caller(req);
  if (!me) return json({ error: "Sign in first." }, 401);
  const b = (await req.json().catch(() => ({}))) as Body;
  if (!b.to || !b.ref || !UUID.test(b.to) || !UUID.test(b.ref)) return json({ error: "Missing details." }, 400);
  const [p] = await db`select first_name from public.profiles where id = ${me.id}`;
  const name = `${p?.first_name ?? ""}`.trim() || "A friend";
  const fresh = new Date(Date.now() - 10 * 60e3).toISOString();

  if (b.kind === "request") {
    const rows = await db`select id from public.friend_requests
      where id = ${b.ref} and from_id = ${me.id} and to_id = ${b.to} and status = 'pending' and created_at >= ${fresh}`;
    if (!rows.length) return json({ ok: false });
    return json({ sent: await pushTo(b.to, "requests", { title: "New friend request", body: `${name} wants to be friends on GIDDIT.`, url: "/friends" }) });
  }
  if (b.kind === "sent") {
    const [r] = await db`select r.id, a.from_name from public.assignment_recipients r join public.assignments a on a.id = r.assignment_id
      where r.id = ${b.ref} and r.receiver_id = ${b.to} and a.sender_id = ${me.id} and a.created_at >= ${fresh}`;
    if (!r) return json({ ok: false });
    return json({ sent: await pushTo(b.to, "sent", { title: `From ${r.from_name}`, body: "You've been sent a workout. Open it to accept, pick or mix.", url: `/sent/${r.id}` }) });
  }
  if (b.kind === "cheer") {
    const [a] = await db`select a.title from public.activity a join public.cheers c on c.activity_id = a.id
      where a.id = ${b.ref} and a.user_id = ${b.to} and c.user_id = ${me.id} and c.created_at >= ${fresh}`;
    if (!a) return json({ ok: false });
    return json({ sent: await pushTo(b.to, "cheers", { title: "👏 Cheer", body: `${name} cheered your ${a.title}.`, url: "/friends" }) });
  }
  if (b.kind === "together") {
    const [s] = await db`select workout_name from public.shared_blocks
      where id = ${b.ref} and owner_id = ${me.id} and friend_id = ${b.to} and created_at >= ${fresh}`;
    if (!s) return json({ ok: false });
    return json({ sent: await pushTo(b.to, "sent", { title: "Trained together", body: `${name} saved your sets from ${s.workout_name || "your workout"}. They're on your calendar.`, url: "/calendar" }) });
  }
  return json({ error: "Unknown kind." }, 400);
}
