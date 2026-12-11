import "server-only";
import { createClient, type User } from "@supabase/supabase-js";
import webpush from "web-push";
import { DB_SCHEMA, type GidditClient } from "./dbSchema";

// Server-side only. The service key bypasses row-level security, so every route checks who is calling first.
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

let admin: GidditClient | null = null;
export function adminClient(): GidditClient | null {
  if (!url || !service) return null;
  admin ??= createClient(url, service, { db: { schema: DB_SCHEMA }, auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

export const json = (body: unknown, status = 200) => Response.json(body, { status });

/** The signed-in person making this request (from their access token), or null. Also null when an admin has turned
 *  their GIDDIT account off: the login is shared with the DJ app, so "off" lives on giddit.profiles, not on the login. */
export async function caller(req: Request): Promise<User | null> {
  const c = adminClient();
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!c || !token) return null;
  const { data } = await c.auth.getUser(token);
  if (!data.user) return null;
  const { data: p } = await c.from("profiles").select("status").eq("id", data.user.id).maybeSingle();
  return p?.status === "off" ? null : data.user;
}

export async function isAdmin(id: string): Promise<boolean> {
  const { data } = await adminClient()!.from("profiles").select("role, status").eq("id", id).maybeSingle();
  return data?.role === "admin" && data?.status === "active";
}

// Push --------------------------------------------------------------------------------------------------------------
const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
let vapidSet = false;

export type NotifyKind = "reminders" | "sent" | "requests" | "cheers" | "tips";

/** Send a push to every device of a person, if they have that kind of notification switched on. */
export async function pushTo(userId: string, kind: NotifyKind, msg: { title: string; body: string; url: string }) {
  const c = adminClient();
  if (!c || !vapidPublic || !vapidPrivate) return 0;
  if (!vapidSet) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:noreply@giddit.app", vapidPublic, vapidPrivate);
    vapidSet = true;
  }
  const { data: p } = await c.from("profiles").select("notify, status").eq("id", userId).maybeSingle();
  if (!p || p.status === "off" || (p.notify as Record<string, boolean> | null)?.[kind] === false) return 0;
  const { data: subs } = await c.from("push_subscriptions").select("endpoint, sub").eq("user_id", userId);
  let n = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification(s.sub as webpush.PushSubscription, JSON.stringify(msg));
      n++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await c.from("push_subscriptions").delete().eq("endpoint", s.endpoint); // gone
    }
  }
  return n;
}
