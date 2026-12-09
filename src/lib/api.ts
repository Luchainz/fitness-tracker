"use client";

import { sb } from "./supabase";

/** Call one of the app's server routes as the signed-in person. */
export async function api<T = Record<string, unknown>>(path: string, body?: unknown): Promise<T & { error?: string }> {
  const c = sb();
  const token = c ? (await c.auth.getSession()).data.session?.access_token : undefined;
  try {
    const r = await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return (await r.json()) as T & { error?: string };
  } catch {
    return { error: "Couldn't reach GIDDIT. Check your connection." } as T & { error?: string };
  }
}

/** Tell a friend's phone something happened (the server checks it, and their switches). Never blocks the app. */
export function notify(kind: "request" | "sent" | "cheer" | "together", to: string | null | undefined, ref: string | null | undefined) {
  if (!to || !ref) return;
  void api("/api/notify", { kind, to, ref }).catch(() => {});
}
