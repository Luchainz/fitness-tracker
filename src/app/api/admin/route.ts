import type { User } from "@supabase/supabase-js";
import { adminClient, caller, isAdmin, json } from "@/lib/server";

// Admin (3.16). Every call checks that the caller is an active admin, then uses the service key.

export type AdminUser = {
  id: string; email: string; name: string; role: "member" | "admin"; provider: string; status: "active" | "off" | "invited";
  lastActive: string | null; createdAt: string; sendAs: string; workouts: number; sent: number; joined: number;
};

// GIDDIT shares its logins with the DJ app (docs/BACKEND_HANDOFF.md §3). This route only ever lists, changes or
// deletes rows in the giddit schema: it never lists every login, never bans a login and never deletes one.

/** Login details (email, created, last sign-in) for GIDDIT's own people only, a few at a time. */
async function loginsFor(ids: string[]): Promise<Map<string, User>> {
  const c = adminClient()!;
  const out = new Map<string, User>();
  for (let i = 0; i < ids.length; i += 10) {
    const got = await Promise.all(ids.slice(i, i + 10).map((id) => c.auth.admin.getUserById(id)));
    for (const { data } of got) if (data.user) out.set(data.user.id, data.user);
  }
  return out;
}

async function guard(req: Request) {
  if (!adminClient()) return { err: json({ error: "The server key isn't set up." }, 503) };
  const me = await caller(req);
  if (!me) return { err: json({ error: "Sign in first." }, 401) };
  if (!(await isAdmin(me.id))) return { err: json({ error: "Admins only." }, 403) };
  return { me };
}

export async function GET(req: Request) {
  const g = await guard(req);
  if (g.err) return g.err;
  const c = adminClient()!;
  const [{ data: profiles, error }, { data: docs }, { data: sends }, { data: shared }] = await Promise.all([
    c.from("profiles").select("id, email, first_name, last_name, role, status, provider, send_as, last_active, created_at"),
    c.from("user_data").select("user_id, workouts:data->workouts"),
    c.from("assignments").select("sender_id"),
    c.from("shared_blocks").select("owner_id, friend_id"),
  ]);
  if (error) return json({ error: error.message }, 500);
  const logins = await loginsFor((profiles ?? []).map((p) => p.id as string));
  const logged = new Map<string, number>();
  for (const d of docs ?? []) {
    const ws = Object.values((d.workouts ?? {}) as Record<string, { status?: string }>);
    logged.set(d.user_id as string, ws.filter((w) => w.status === "completed").length);
  }
  const count = (rows: Record<string, unknown>[] | null, key: string) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) if (r[key]) m.set(r[key] as string, (m.get(r[key] as string) ?? 0) + 1);
    return m;
  };
  const sent = count(sends, "sender_id");
  const joinedA = count(shared, "owner_id"), joinedB = count(shared, "friend_id");
  const weekAgo = Date.now() - 7 * 864e5;

  const list: AdminUser[] = (profiles ?? []).map((p) => {
    const id = p.id as string;
    const u = logins.get(id);
    const lastActive = [p.last_active as string | null, u?.last_sign_in_at ?? null].filter(Boolean).sort().pop() ?? null;
    return {
      id,
      email: u?.email ?? (p.email as string) ?? "",
      name: `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim(),
      role: p.role === "admin" ? "admin" : "member",
      provider: (u?.app_metadata?.provider as string) || (p.provider as string) || "email",
      status: p.status === "off" ? "off" : p.status === "invited" ? "invited" : "active",
      lastActive,
      createdAt: (p.created_at as string) ?? u?.created_at ?? "",
      sendAs: (p.send_as as string) || "",
      workouts: logged.get(id) ?? 0,
      sent: sent.get(id) ?? 0,
      joined: (joinedA.get(id) ?? 0) + (joinedB.get(id) ?? 0),
    };
  });
  list.sort((a, b) => (b.lastActive ?? "").localeCompare(a.lastActive ?? ""));
  return json({
    me: g.me!.id,
    stats: { users: list.length, activeWeek: list.filter((u) => u.lastActive && Date.parse(u.lastActive) > weekAgo).length, sent: sends?.length ?? 0 },
    users: list,
  });
}

export async function POST(req: Request) {
  const g = await guard(req);
  if (g.err) return g.err;
  const c = adminClient()!;
  const body = (await req.json().catch(() => ({}))) as { action?: string; id?: string; email?: string; role?: string };
  const origin = new URL(req.url).origin;
  const self = body.id === g.me!.id;

  switch (body.action) {
    case "invite":
    case "resend": {
      const email = (body.email ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "That doesn't look like an email." }, 400);
      // Already has a login (most likely from the DJ app): an invite email would fail, so just add them to GIDDIT as
      // invited. They become active the first time they open GIDDIT and sign in.
      const { data: existing, error: lookErr } = await c.rpc("login_id_for_email", { e: email });
      if (lookErr) return json({ error: lookErr.message }, 400);
      if (existing) {
        const { data: had } = await c.from("profiles").select("status").eq("id", existing).maybeSingle();
        if (!had) {
          const { error } = await c.from("profiles").insert({ id: existing, email, status: "invited" });
          if (error) return json({ error: error.message }, 400);
        }
        return json({ ok: true, existing: true, message: "They already have an account. Send them the GIDDIT link." });
      }
      const { data, error } = await c.auth.admin.inviteUserByEmail(email, { redirectTo: `${origin}/account?reset=1` });
      if (error) return json({ error: error.message }, 400);
      if (data.user) {
        const { error: pErr } = await c.from("profiles").upsert({ id: data.user.id, email, status: "invited" }, { onConflict: "id", ignoreDuplicates: true });
        if (pErr) return json({ error: pErr.message }, 400);
      }
      return json({ ok: true });
    }
    case "reset": {
      const { error } = await c.auth.resetPasswordForEmail(body.email ?? "", { redirectTo: `${origin}/account?reset=1` });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    case "role": {
      if (self) return json({ error: "You can't change your own role." }, 400);
      if (body.role !== "member" && body.role !== "admin") return json({ error: "Unknown role." }, 400);
      const { error } = await c.from("profiles").update({ role: body.role }).eq("id", body.id);
      return error ? json({ error: error.message }, 400) : json({ ok: true });
    }
    case "off":
    case "on": {
      // GIDDIT only: the login stays, so they can still use the DJ app. lib/server.ts caller() and the database
      // policies (giddit.is_active) stop a turned-off person from changing anything in GIDDIT.
      if (self) return json({ error: "You can't turn off your own account." }, 400);
      const { error } = await c.from("profiles").update({ status: body.action === "off" ? "off" : "active" }).eq("id", body.id);
      if (error) return json({ error: error.message }, 400);
      if (body.action === "off") await c.from("push_subscriptions").delete().eq("user_id", body.id);
      return json({ ok: true });
    }
    case "delete": {
      // Deletes their GIDDIT profile; the database removes all of their GIDDIT data with it. The login stays.
      if (self) return json({ error: "Delete your own account from Profile." }, 400);
      const { error } = await c.from("profiles").delete().eq("id", body.id);
      return error ? json({ error: error.message }, 400) : json({ ok: true });
    }
    default:
      return json({ error: "Unknown action." }, 400);
  }
}
