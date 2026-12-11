import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";
import webpush from "web-push";

// Server-side only. DATABASE_URL connects as the database owner, which bypasses row-level security, so every route
// checks who is calling first (caller / isAdmin). Never send DATABASE_URL to the browser.
const dbUrl = process.env.DATABASE_URL;

let sqlFn: NeonQueryFunction<false, false> | null = null;
/** Tagged-template SQL on GIDDIT's Neon database (`await sql()!\`select … where id = ${id}\``), or null without one. */
export function sql(): NeonQueryFunction<false, false> | null {
  if (!dbUrl) return null;
  sqlFn ??= neon(dbUrl);
  return sqlFn;
}

export const json = (body: unknown, status = 200) => Response.json(body, { status });

// Who is calling --------------------------------------------------------------------------------------------------
// The app sends Neon Auth's short-lived JWT (src/lib/api.ts). It's checked against Neon Auth's public keys.
const authUrl = (process.env.NEON_AUTH_BASE_URL || process.env.NEXT_PUBLIC_NEON_AUTH_URL || "").replace(/\/$/, "");
const jwksUrl = process.env.NEON_AUTH_JWKS_URL || (authUrl ? `${authUrl}/.well-known/jwks.json` : "");
let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

export type Caller = { id: string; email: string };

/** The signed-in person making this request, or null. Also null when an admin has turned their GIDDIT account off. */
export async function caller(req: Request): Promise<Caller | null> {
  const db = sql();
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!db || !token || !jwksUrl) return null;
  jwks ??= createRemoteJWKSet(new URL(jwksUrl));
  let sub: string | undefined;
  try {
    const { payload } = await jwtVerify(token, jwks);
    sub = typeof payload.sub === "string" ? payload.sub : undefined;
  } catch {
    return null;
  }
  if (!sub || !/^[0-9a-f-]{36}$/i.test(sub)) return null;
  const rows = await db`select u.email, p.status from neon_auth."user" u left join public.profiles p on p.id = u.id where u.id = ${sub}`;
  if (!rows.length || rows[0].status === "off") return null;
  return { id: sub, email: (rows[0].email as string) ?? "" };
}

export async function isAdmin(id: string): Promise<boolean> {
  const rows = await sql()!`select 1 from public.profiles where id = ${id} and role = 'admin' and status = 'active'`;
  return rows.length > 0;
}

// Push --------------------------------------------------------------------------------------------------------------
const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
let vapidSet = false;

export type NotifyKind = "reminders" | "sent" | "requests" | "cheers" | "tips";

/** Send a push to every device of a person, if they have that kind of notification switched on. */
export async function pushTo(userId: string, kind: NotifyKind, msg: { title: string; body: string; url: string }) {
  const db = sql();
  if (!db || !vapidPublic || !vapidPrivate) return 0;
  if (!vapidSet) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:noreply@giddit.app", vapidPublic, vapidPrivate);
    vapidSet = true;
  }
  const [p] = await db`select notify, status from public.profiles where id = ${userId}`;
  if (!p || p.status === "off" || (p.notify as Record<string, boolean> | null)?.[kind] === false) return 0;
  const subs = await db`select endpoint, sub from public.push_subscriptions where user_id = ${userId}`;
  let n = 0;
  for (const s of subs) {
    try {
      await webpush.sendNotification(s.sub as webpush.PushSubscription, JSON.stringify(msg));
      n++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db`delete from public.push_subscriptions where endpoint = ${s.endpoint}`; // gone
    }
  }
  return n;
}
