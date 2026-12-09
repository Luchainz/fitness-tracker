import { adminClient, caller, json, pushTo } from "@/lib/server";

// Push a notification to a friend after something happened (3.22 step 6). The server checks that it really
// happened, from the caller to that person, before sending anything.
type Body = { kind?: "request" | "sent" | "cheer" | "together"; to?: string; ref?: string };

export async function POST(req: Request) {
  const c = adminClient();
  if (!c) return json({ ok: false });
  const me = await caller(req);
  if (!me) return json({ error: "Sign in first." }, 401);
  const b = (await req.json().catch(() => ({}))) as Body;
  if (!b.to || !b.ref) return json({ error: "Missing details." }, 400);
  const { data: p } = await c.from("profiles").select("first_name, last_name").eq("id", me.id).maybeSingle();
  const name = `${p?.first_name ?? ""}`.trim() || "A friend";
  const fresh = new Date(Date.now() - 10 * 60e3).toISOString();

  if (b.kind === "request") {
    const { data } = await c.from("friend_requests").select("id").eq("id", b.ref).eq("from_id", me.id).eq("to_id", b.to).eq("status", "pending").gte("created_at", fresh).maybeSingle();
    if (!data) return json({ ok: false });
    return json({ sent: await pushTo(b.to, "requests", { title: "New friend request", body: `${name} wants to be friends on GIDDIT.`, url: "/friends" }) });
  }
  if (b.kind === "sent") {
    const { data: r } = await c.from("assignment_recipients").select("id, assignment_id").eq("id", b.ref).eq("receiver_id", b.to).maybeSingle();
    if (!r) return json({ ok: false });
    const { data: a } = await c.from("assignments").select("from_name, sender_id, created_at").eq("id", r.assignment_id).maybeSingle();
    if (!a || a.sender_id !== me.id || a.created_at < fresh) return json({ ok: false });
    return json({ sent: await pushTo(b.to, "sent", { title: `From ${a.from_name}`, body: "You've been sent a workout. Open it to accept, pick or mix.", url: `/sent/${r.id}` }) });
  }
  if (b.kind === "cheer") {
    const { data: a } = await c.from("activity").select("title, user_id").eq("id", b.ref).eq("user_id", b.to).maybeSingle();
    const { data: ch } = await c.from("cheers").select("user_id").eq("activity_id", b.ref).eq("user_id", me.id).gte("created_at", fresh).maybeSingle();
    if (!a || !ch) return json({ ok: false });
    return json({ sent: await pushTo(b.to, "cheers", { title: "👏 Cheer", body: `${name} cheered your ${a.title}.`, url: "/friends" }) });
  }
  if (b.kind === "together") {
    const { data: s } = await c.from("shared_blocks").select("workout_name, friend_id, owner_id, created_at").eq("id", b.ref).maybeSingle();
    if (!s || s.owner_id !== me.id || s.friend_id !== b.to || s.created_at < fresh) return json({ ok: false });
    return json({ sent: await pushTo(b.to, "sent", { title: "Trained together", body: `${name} saved your sets from ${s.workout_name || "your workout"}. They're on your calendar.`, url: "/calendar" }) });
  }
  return json({ error: "Unknown kind." }, 400);
}
