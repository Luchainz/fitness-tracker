// GIDDIT's tables live in their own Postgres schema inside the DJ app's Supabase database (docs/BACKEND_HANDOFF.md).
// Both Supabase clients use it, so every .from() and .rpc() call reaches giddit.<name> and never `public`.
// The schema must be listed in Supabase → Project Settings → Data API → Exposed schemas.
export const DB_SCHEMA = "giddit";

// A Supabase client whose default schema is giddit (no generated database types, as before).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type GidditClient = import("@supabase/supabase-js").SupabaseClient<any, any, typeof DB_SCHEMA>;
