import { caller, isAdmin, json, sql } from "@/lib/server";

// Admin (3.16). Every call checks that the caller is an active admin, then reads or changes GIDDIT's own tables with
// the server's database connection. Logins themselves belong to Neon Auth: this route reads them (email, how they
// sign in, last sign-in) but never changes them.

export type AdminUser = {
  id: string; email: string; name: string; role: "member" | "admin"; provider: string; status: "active" | "off" | "invited";
  lastActive: string | null; createdAt: string; sendAs: string; workouts: number; sent: number; joined: number;
};

async function guard(req: Request) {
  if (!sql()) return { err: json({ error: "The server database isn't set up." }, 503) };
  const me = await caller(req);
  if (!me) return { err: json({ error: "Sign in first." }, 401) };
  if (!(await isAdmin(me.id))) return { err: json({ error: "Admins only." }, 403) };
  return { me };
}

export async function GET(req: Request) {
  const g = await guard(req);
  if (g.err) return g.err;
  const db = sql()!;
  const rows = await db`
    select p.id, coalesce(u.email, p.email, '') as email, p.first_name, p.last_name, p.role, p.status, p.provider, p.send_as,
      greatest(p.last_active, (select max(s."updatedAt") from neon_auth.session s where s."userId" = p.id)) as last_active,
      p.created_at,
      (select count(*) from jsonb_each(coalesce(d.data -> 'workouts', '{}'::jsonb)) w where w.value ->> 'status' = 'completed')::int as workouts,
      (select count(*) from public.assignments a where a.sender_id = p.id)::int as sent,
      (select count(*) from public.shared_blocks b where b.owner_id = p.id or b.friend_id = p.id)::int as joined
    from public.profiles p
    left join neon_auth."user" u on u.id = p.id
    left join public.user_data d on d.user_id = p.id`;
  const [{ n: totalSent }] = await db`select count(*)::int as n from public.assignments`;
  const weekAgo = Date.now() - 7 * 864e5;
  const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
  const list: AdminUser[] = rows.map((p) => ({
    id: p.id as string,
    email: p.email as string,
    name: `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim(),
    role: p.role === "admin" ? "admin" : "member",
    provider: (p.provider as string) || "email",
    status: p.status === "off" ? "off" : p.status === "invited" ? "invited" : "active",
    lastActive: iso(p.last_active),
    createdAt: iso(p.created_at) ?? "",
    sendAs: (p.send_as as string) || "",
    workouts: p.workouts as number,
    sent: p.sent as number,
    joined: p.joined as number,
  }));
  list.sort((a, b) => (b.lastActive ?? "").localeCompare(a.lastActive ?? ""));
  return json({
    me: g.me!.id,
    stats: { users: list.length, activeWeek: list.filter((u) => u.lastActive && Date.parse(u.lastActive) > weekAgo).length, sent: totalSent as number },
    users: list,
  });
}

export async function POST(req: Request) {
  const g = await guard(req);
  if (g.err) return g.err;
  const db = sql()!;
  const body = (await req.json().catch(() => ({}))) as { action?: string; id?: string; email?: string; role?: string };
  const self = body.id === g.me!.id;
  if (body.id !== undefined && !/^[0-9a-f-]{36}$/i.test(body.id)) return json({ error: "Unknown person." }, 400);

  switch (body.action) {
    case "invite":
    case "resend": {
      // Neon Auth has no "invite by email", so GIDDIT doesn't send one: the admin shares the link. Someone who already
      // has a login is added as invited and becomes active the first time they open GIDDIT.
      const email = (body.email ?? "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "That doesn't look like an email." }, 400);
      const [u] = await db`select id from neon_auth."user" where lower(email) = ${email} limit 1`;
      if (u) {
        await db`insert into public.profiles (id, email, status) values (${u.id}, ${email}, 'invited') on conflict (id) do nothing`;
        return json({ ok: true, message: "They already have an account. Send them the GIDDIT link." });
      }
      return json({ ok: true, message: "No account yet. Send them the GIDDIT link so they can sign up." });
    }
    case "role": {
      if (self) return json({ error: "You can't change your own role." }, 400);
      if (body.role !== "member" && body.role !== "admin") return json({ error: "Unknown role." }, 400);
      await db`update public.profiles set role = ${body.role} where id = ${body.id}`;
      return json({ ok: true });
    }
    case "off":
    case "on": {
      // GIDDIT only: lib/server.ts caller() and the database policies (is_active) stop a turned-off person from
      // changing anything. Their login itself isn't touched.
      if (self) return json({ error: "You can't turn off your own account." }, 400);
      await db`update public.profiles set status = ${body.action === "off" ? "off" : "active"} where id = ${body.id}`;
      if (body.action === "off") await db`delete from public.push_subscriptions where user_id = ${body.id}`;
      return json({ ok: true });
    }
    case "delete": {
      // Deletes their GIDDIT profile; the database removes all of their GIDDIT data with it.
      if (self) return json({ error: "Delete your own account from Profile." }, 400);
      await db`delete from public.profiles where id = ${body.id}`;
      return json({ ok: true });
    }
    default:
      return json({ error: "Unknown action." }, 400);
  }
}
