import { adminClient, caller, json } from "@/lib/server";

// Delete my account (3.22 step 9). Removes the person and everything of theirs (profile, synced data, friends,
// shared activity). Workouts they sent stay with the people they sent them to (assignments keep no sender).
export async function POST(req: Request) {
  const c = adminClient();
  if (!c) return json({ error: "The server key isn't set up." }, 503);
  const me = await caller(req);
  if (!me) return json({ error: "Sign in first." }, 401);
  const body = (await req.json().catch(() => ({}))) as { confirm?: string };
  if (body.confirm !== "DELETE") return json({ error: "Type DELETE to confirm." }, 400);
  const { error } = await c.auth.admin.deleteUser(me.id);
  return error ? json({ error: error.message }, 400) : json({ ok: true });
}
