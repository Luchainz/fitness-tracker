"use client";

import { createClient } from "@supabase/supabase-js";
import { DB_SCHEMA, type GidditClient } from "./dbSchema";

// The browser client. Only the public URL and the public (anon / publishable) key are used here; row-level
// security in the database decides what each person may read or change. Never put the service-role key in the app.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: GidditClient | null = null;

/** The Supabase client, or null when the app runs without a backend (local builds, tests). */
export function sb(): GidditClient | null {
  if (!url || !key || typeof window === "undefined") return null;
  client ??= createClient(url, key, { db: { schema: DB_SCHEMA }, auth: { persistSession: true, autoRefreshToken: true, storageKey: "giddit:auth" } });
  return client;
}
