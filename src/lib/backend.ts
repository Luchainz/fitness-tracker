"use client";

import { createClient } from "@neon/neon-js/supabase";

// The browser client: Neon Auth for signing in, and Neon's Data API for reading and writing the database
// (docs/NEON_SETUP.md). Neon's Supabase-style client keeps the calls the app already uses (auth.signInWithPassword,
// .from().select(), .rpc()). Row-level security in the database decides what each person may read or change.
// Never put DATABASE_URL in the app.
//
// Sign-in goes through this app's own /api/auth route (src/app/api/auth), so its cookie is first-party.
// The Data API address comes from Neon Console → Data API.
const dataUrl = process.env.NEXT_PUBLIC_NEON_DATA_API_URL;

function make() {
  return createClient({ auth: { url: `${window.location.origin}/api/auth` }, dataApi: { url: dataUrl! } });
}
export type Backend = ReturnType<typeof make>;

let client: Backend | null = null;

/** The backend client, or null when the app runs without a backend (local builds, tests). */
export function sb(): Backend | null {
  if (!dataUrl || typeof window === "undefined") return null;
  client ??= make();
  return client;
}

/** A signed-in session as the client reports it (session.user.id, session.access_token). */
export type Session = NonNullable<Awaited<ReturnType<Backend["auth"]["getSession"]>>["data"]["session"]>;
