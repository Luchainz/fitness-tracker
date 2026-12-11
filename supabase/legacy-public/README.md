Don't run; GIDDIT now lives in the `giddit` schema (`supabase/giddit/`). These files are kept for history only.
They were written for a database GIDDIT had to itself: they create objects in `public`, add a trigger on `auth.users`
and copy every login into `profiles`, which would damage the DJ app on the shared database.
