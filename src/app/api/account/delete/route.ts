import { caller, json, sql } from "@/lib/server";

// Delete my account (3.22 step 9). Removes the person's GIDDIT profile, and with it everything of theirs in the
// database (synced data, friends, shared activity, devices for notifications). Workouts they sent stay with the
// people they sent them to (assignments keep no sender). The app then asks Neon Auth to remove the sign-in itself.
export async function POST(req: Request) {
  const db = sql();
  if (!db) return json({ error: "The server database isn't set up." }, 503);
  const me = await caller(req);
  if (!me) return json({ error: "Sign in first." }, 401);
  const body = (await req.json().catch(() => ({}))) as { confirm?: string };
  if (body.confirm !== "DELETE") return json({ error: "Type DELETE to confirm." }, 400);
  await db`delete from public.profiles where id = ${me.id}`;
  return json({ ok: true });
}
