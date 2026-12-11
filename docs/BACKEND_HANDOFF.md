# GIDDIT: backend handoff (shared database), Dec 10, 2026

**Read this first.** It covers taking over GIDDIT, hosting it on your own Vercel, putting its backend in the **same
Supabase database as the DJ app**, and building the rest. It's written so you (and your coding agent) can do all of it
without going back to Lamar. Product details (screens, design system, data model, tests) are in
`docs/HANDOFF_FULL.md`. Read that second. Where the two disagree about setup or the backend, **this file wins**.

> **Status (Dec 11, v7.71):** the code side of steps 1, 4 and 5 is done on branch `claude/giddit-schema`:
> `supabase/giddit/0001_giddit.sql` (tested on a throwaway Postgres with `tests/db/run.sh`, 36 checks, and proof
> that nothing outside `giddit` changes), old files moved to `supabase/legacy-public/`, both clients on the `giddit`
> schema, `ensure_profile` before the first sync, and Admin / Delete my account only touching GIDDIT rows. What's
> left needs the owner's accounts: step 2, step 3 (look + **backup**), step 4.3–4.5 (run the file, expose the
> schema, check), and steps 6–8.

> **Agent:** read this whole file, then `docs/HANDOFF_FULL.md`, before you change anything. The rules in §3 are
> hard rules. A mistake there damages the DJ app, which is live and not part of this repo.

---

## 1. Decisions already made (don't re-open them)

| Decision | What it means |
|---|---|
| **You own GIDDIT now** | Backend and any further frontend work. Work on branches, open pull requests and **merge them yourself**. Lamar doesn't need to review. |
| **Hosting: your Vercel** | A new Vercel project in your account, imported from this GitHub repo (`lamboprogramming/fitness-tracker`, branch `main`). This is the same setup as the DJ app. |
| **Database: the DJ app's Supabase project** | No new database. GIDDIT gets its **own Postgres schema, `giddit`**. Every GIDDIT table, function and policy lives there. GIDDIT never reads or writes the DJ app's schemas (`public` or anything else). |
| **Logins are shared** | Supabase has one sign-in system per project, so someone with a DJ app login can sign in to GIDDIT with the same email and password. GIDDIT only knows the people who actually **opened GIDDIT** (they have a row in `giddit.profiles`). It never lists, bans or deletes logins. |
| **Backend style stays** | Supabase Auth plus row-level security (RLS), and Next.js server routes for anything that needs a secret. Don't add Prisma, Drizzle or a separate API server. |
| **Lamar's old database** | GIDDIT is currently connected to a Supabase database in **Lamar's** Vercel. Ignore it. Lamar will delete it after your version is live. Nothing in it needs moving: people's data lives on their phones and uploads by itself the first time they sign in to the new backend (sync rule "new account → push this device's data", HANDOFF_FULL §9.2). |

---

## 2. Step by step (do these in order)

### Step 1: get the code running (no database yet)
```bash
git clone https://github.com/lamboprogramming/fitness-tracker && cd fitness-tracker
npm install
npx tsc --noEmit --noUnusedLocals     # must be clean
npm test                              # logic tests, all pass
npx next dev -p 3123 & node tests/e2e.cjs   # phone click-through, all pass
```
With no Supabase variables the app runs fully on the device, so this is your baseline. Keep both test files passing
from here on.

### Step 2: find the DJ app's database
In **your** Vercel: open the DJ app project → **Storage** (or Settings → Environment Variables).
- **It's Supabase** (variables such as `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, or a Supabase store
  under Storage): this is the expected case. Carry on with step 3.
- **It's something else** (Neon or Vercel Postgres only, `DATABASE_URL`, Prisma Postgres…): GIDDIT's accounts,
  friends and RLS all depend on Supabase, so don't rewrite them. Add a Supabase store from the Vercel Marketplace in
  your account (free plan) and use it for GIDDIT. Everything in this file still applies, including the `giddit`
  schema, so a later merge stays easy. Note the choice in the Change log (§7).

### Step 3: look at the DJ database before touching it (read-only)
In Supabase → **SQL Editor**, run these and save the output in your notes:
```sql
-- schemas and tables that already exist
select table_schema, table_name from information_schema.tables
where table_schema not in ('pg_catalog','information_schema') order by 1,2;
-- anything already hooked onto sign-ups (DJ app triggers)
select tgname, pg_get_triggerdef(t.oid) from pg_trigger t
join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'auth' and not t.tgisinternal;
-- functions with names GIDDIT used to use
select n.nspname, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where p.proname in ('handle_new_user','is_admin','are_friends','accept_friend_request','remove_friend',
                    'find_profile_by_email','is_sender','is_recipient');
```
If any of those names exist in `public`, **they belong to the DJ app. Leave them alone.** This is exactly why GIDDIT
moves to its own schema.

Then take a **backup** of the whole database before your first write. The free plan has no restore button:
```bash
pg_dump "$POSTGRES_URL_NON_POOLING" --no-owner -Fc -f dj-db-before-giddit.dump   # keep it OFF git
```
(Use the non-pooling URL from the DJ project's env vars. Run it locally and never commit it or paste it anywhere.)

### Step 4: rewrite the migrations for the `giddit` schema
The old files `supabase/migrations/0001–0003` were written for a database GIDDIT had to itself. **Don't run them on
the DJ database.** They:
- create tables and functions in `public` with common names (`profiles`, `activity`, `handle_new_user`, `is_admin`), and
  `create or replace` would **overwrite a DJ function with the same name**;
- add a trigger `on_auth_user_created` on `auth.users`, so every DJ sign-up would make a GIDDIT profile, or would
  replace a DJ trigger with that name;
- copy **every** existing login into `profiles` (`insert into public.profiles … select … from auth.users`).

Do this:
1. Move the old files to `supabase/legacy-public/` (keep them for history; add a one-line README there: "Don't run;
   GIDDIT now lives in the `giddit` schema").
2. Write **`supabase/giddit/0001_giddit.sql`**: the same tables, columns, constraints, RLS policies and functions
   as 0001 + 0002 + 0003 combined, with these changes:
   - `create schema if not exists giddit;` and every object is `giddit.<name>`. Every `security definer` function
     uses `set search_path = giddit, pg_temp`, and inside functions refer to tables as `giddit.<table>`.
   - Grants: `grant usage on schema giddit to anon, authenticated, service_role;`, the same table/function grants as
     today but on `giddit.*`, plus `grant all on all tables in schema giddit to service_role;` and matching
     `alter default privileges in schema giddit …` for tables and functions.
   - `giddit.profiles.id` still `references auth.users (id) on delete cascade`. Every other table references
     `giddit.profiles (id) on delete cascade`. Deleting a GIDDIT profile then deletes all of that person's GIDDIT data,
     and nothing else.
   - **No trigger on `auth.users` and no backfill from `auth.users`.** Instead add
     `giddit.ensure_profile() returns giddit.profiles`, a security-definer RPC that, for `auth.uid()` only:
     inserts the profile if it's missing (name and email from `auth.users`/`raw_user_meta_data`, provider from
     `raw_app_meta_data`, status `active`, or `active` replacing `invited`), links pending `friend_requests.to_id` and
     `assignment_recipients.receiver_id` by email (what `handle_new_user` did), sets `last_active`, and returns the row.
     Grant execute to `authenticated`.
   - Keep `activity_kind_check` with `'plan'` (from 0003).
   - Add the "still needed" columns now so you don't migrate twice: `share_history`, `share_badges`, `share_plans`
     booleans default true on `giddit.profiles` (§5 item 3).
   - Safe to run twice (`if not exists`, `drop policy if exists`, and so on), like the old files.
3. Apply it by hand: SQL Editor → paste → Run (or `psql "$POSTGRES_URL_NON_POOLING" -f supabase/giddit/0001_giddit.sql`).
   **Don't use `supabase db push`, `supabase db reset` or `supabase migration repair`** on this project (§3).
4. In the Supabase dashboard → **Project Settings → Data API → Exposed schemas**: add `giddit` (keep whatever is
   already there). Without this, the app gets "schema must be one of…" errors.
5. Check it: `select table_name from information_schema.tables where table_schema = 'giddit';` shows the 10 tables,
   and step 3's queries show the DJ objects **unchanged**.

### Step 5: point the code at `giddit`
- `src/lib/supabase.ts` and `src/lib/server.ts`: create both clients with `db: { schema: "giddit" }`. Put the name
  in one shared constant (e.g. `export const DB_SCHEMA = "giddit"` in a small `src/lib/dbSchema.ts` that both
  import), so `.from()` and `.rpc()` calls stay as they are.
- `src/lib/account.ts`: right after any sign-in (email, Google, password reset, session restore) and before the
  first pull, call `sb().rpc("ensure_profile")`. A signed-in person with no GIDDIT profile yet then gets one.
- `src/app/api/admin/route.ts` (admins only). It currently works on **all logins in the project**, which would
  include DJ users. Change it to:
  - **List:** start from `giddit.profiles`, not `auth.admin.listUsers`. Get emails, created and last sign-in times
    with `auth.admin.getUserById(id)` for those ids only.
  - **Turn off / on:** set `giddit.profiles.status = 'off' | 'active'`. **Don't ban the login** (that locks them out
    of the DJ app too). Enforce it: `caller()` in `lib/server.ts` returns null for status `off`, and RLS policies that
    let people write require `exists (select 1 from giddit.profiles where id = auth.uid() and status <> 'off')`.
  - **Delete:** delete the `giddit.profiles` row (the cascade removes their GIDDIT data). **Never
    `auth.admin.deleteUser`.**
  - **Invite:** if the email already has a login (a DJ user), don't call `inviteUserByEmail` (it fails). Create
    their `giddit.profiles` row with status `invited` and show "They already have an account. Send them the GIDDIT
    link". Otherwise invite as now, and add the profile row with status `invited`.
  - **Password reset:** keep it, but the admin screen says "This changes their password for every app on this
    account."
- `src/app/api/account/delete/route.ts` (Delete my account): delete the caller's `giddit.profiles` row, plus their
  files in the `giddit-media` bucket once that exists. **Don't delete the login.** Profile → Delete my account says:
  "Deletes everything in GIDDIT. Your login stays because it's also used by another app."
- Storage (when you build media, §5): bucket **`giddit-media`**, private, paths `<user_id>/<media id>`, policies
  scoped to `bucket_id = 'giddit-media'`.
- Search the code for any other `auth.admin.*` call, or a `.from()` that assumes `public`, and handle it the same way.
- Run the three test commands from step 1. Then add a test, or an e2e step behind an env flag, to check that sign-in
  creates exactly one `giddit.profiles` row. (Done: `tests/db/run.sh`, which needs only a local Postgres.)
- Admin invites look up "does this email already have a login?" with `giddit.login_id_for_email(e)`, a read-only
  function only the service role may run, instead of listing every login.

### Step 6: Supabase auth settings (shared with the DJ app; add, never replace)
Supabase dashboard → **Authentication → URL Configuration**:
- **Site URL:** leave it as it is (it's the DJ app's).
- **Redirect URLs:** **add** `https://<your-giddit-domain>/**` and, for previews, `https://*-<your-vercel-team-slug>.vercel.app/**`.
  GIDDIT already sends `redirectTo`/`emailRedirectTo` with its own address (`account.ts`), so links come back to GIDDIT.
- **Email templates** are shared with the DJ app. Don't put "GIDDIT" in them. If they mention the DJ app by name,
  make them neutral or leave them alone.
- **Google sign-in:** if it's already on for the DJ app, nothing to do. If not, it's optional. The button tells
  people when Google isn't on.

### Step 7: Vercel project (your account)
1. **Add New → Project → Import** `lamboprogramming/fitness-tracker` (repo is public; framework Next.js, defaults).
   If it doesn't appear, Lamar has to give your Vercel GitHub app access to the repo. That's the only GitHub
   permission you need from him besides being a collaborator.
2. **Storage → the DJ app's Supabase store → Connect Project → GIDDIT** (Production + Preview). Vercel then adds the
   variables the code already reads (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` /
   `…_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY`, `POSTGRES_*`).
   **Don't create a new store.**
   If the DJ database isn't a Vercel store (it was linked by hand), copy those same variables by hand. The service
   key is **Sensitive**.
3. Add (Production + Preview, Sensitive where noted):
   - `ANTHROPIC_API_KEY` (sensitive): your own key from console.anthropic.com. It powers food recognition; every
     photo or description is one paid request on that key.
   - `CRON_SECRET` (sensitive): any long random text; it guards the daily reminder (`vercel.json`, 13:00 UTC).
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (sensitive), `VAPID_SUBJECT` (`mailto:` + an address you
     read): from `npx web-push generate-vapid-keys`.
   Each is optional, and the app says what's off when a key is missing.
4. Deploy. Sign up in GIDDIT, then make yourself admin:
   `update giddit.profiles set role = 'admin' where lower(email) = lower('<your email>');`
5. Update `CLAUDE.md` with your Vercel project and team name and the production link (§6).

### Step 8: smoke test on a real phone
Sign up → Welcome → build and finish a workout → sign in on a second device and see it there → add a friend (a
second account) → send a workout → they pick it → cheer → Profile → Download my data → Delete my account. Then
confirm in the **DJ app** that the same email can still sign in, and run step 3's queries again: DJ objects unchanged.

---

## 3. Hard rules for the shared database
1. **Only the `giddit` schema** (plus the `giddit-media` storage bucket). Never create, alter, drop, grant or revoke
   anything in `public` or any other schema, and never on `auth.*` tables. Read-only queries on `auth.users` inside
   `giddit` functions for the caller's own row are fine.
2. **No triggers, hooks or webhooks on `auth.users`**, and no Auth Hooks in the dashboard. Sign-ups belong to both
   apps.
3. **Never delete, ban or bulk-edit logins.** GIDDIT "delete" and "turn off" only touch GIDDIT rows.
4. **No schema-sync tools on this database:** no `supabase db push/reset/pull/migration repair`, no `prisma db
   push/migrate`, no `drizzle-kit push`. They compare the whole database with this repo and may try to "fix" the DJ
   tables. Apply GIDDIT SQL files by hand, in order, from `supabase/giddit/` (next one is `0002_…`). Every file is
   safe to run twice.
5. **Back up before any migration** (step 3's `pg_dump`). Test risky SQL in a `begin; … rollback;` first.
6. **Shared free-plan limits** (500 MB database, 1 GB file storage, 50k monthly users, 5 GB bandwidth) cover **both**
   apps. Media uploads are the biggest risk, so compress photos before upload (§5 item 2) and check Supabase → Usage
   now and then.
7. **Secrets** (service key, JWT secret, Postgres URLs, `ANTHROPIC_API_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`) live
   only in Vercel env vars. **This repo is public:** never commit them, never put them in a `NEXT_PUBLIC_` variable,
   never log them. `.env*` is already ignored.
8. Service key only in server routes (`lib/server.ts`, `import "server-only"`). Every route checks the caller first,
   and RLS is on for every `giddit` table.

---

## 4. Lamar's side (already done or on his list; you don't wait on it)
- Add you as a collaborator on `lamboprogramming/fitness-tracker` (Write access), and give your Vercel access to the
  repo if the import doesn't show it.
- Later: remove his own `fitness-tracker` Vercel project and the old Supabase store once your link works.

---

## 5. Backend still to build (after steps 1–8, in this order)
Details for each are in HANDOFF_FULL §9.5. In short, adjusted for the shared database:
1. ~~Owner setup~~ → replaced by steps 4–7 above.
2. **Media storage:** bucket `giddit-media` (private), upload after save (resize photos to ~1600px JPEG first),
   download on other devices via signed URL (`useBlobUrl` fallback), keep "This file isn't on this device" on failure,
   and remove the files on Delete my account.
3. **Sharing switches on the server:** set `giddit.profiles.share_*` from `Data.share` on push, and enforce them in
   the `activity` friends policy.
4. **Friend stats:** `giddit.friend_stats(friend uuid)` for the friend page "This month" (workouts, current/best
   streak, badges, minutes). Only for friends.
5. **Records** as `activity` kind `record`; pushes for cheers.
6. **Retention:** nightly delete of `giddit.activity` older than 90 days. Add it to the existing daily cron route,
   not to `pg_cron` (keep the shared database free of jobs).
7. **Food:** per-user daily cap on `/api/food` (e.g. 50; count in a `giddit.food_calls` table), sign-in required.
8. **Exercise table** (optional): only if exercises move server-side; ids like `0043` must stay stable.
9. **Conflict safety:** merge on push too (reuse `merge` in `account.ts`). If `Data` changes shape, bump `version`
   with a migration step in `store.ts`.
10. **Apple sign-in / custom email sending:** later. Both are project-wide settings shared with the DJ app, so add
    them only in ways that don't change the DJ app's sign-in.

## 6. Frontend work
You can change the frontend too. Follow the design rules in HANDOFF_FULL §3 (tokens, type, "no pill menus", tab bar,
light by default), keep pages phone-first, and keep `npm test` and `tests/e2e.cjs` passing (update them when
behaviour changes on purpose). Product rules: plain words; journal, weight, food and photos are never shared with
friends; no photos of real people.

## 7. Keeping the docs true
- When something changes how the app works or how it's set up, update this file or `HANDOFF_FULL.md` in the same
  PR, and add a line to the Change log in `docs/GYM_APP_HANDOFF.md` §8 (next is v7.71).
- `CLAUDE.md` is what your agent reads on every session. Put your Vercel project, team and production link there.

## 8. Done means
- [ ] GIDDIT is live on your Vercel, on the DJ app's Supabase, all data in `giddit`; DJ app still works (sign-in and
      data), and step 3's queries show DJ objects unchanged.
- [ ] No trigger on `auth.users` from GIDDIT; no `auth.admin.deleteUser`/ban/`listUsers` calls left in the code.
- [ ] Sign in on two devices → data syncs; friends, sending, cheers, Train together, Admin and Delete my account work
      and only touch GIDDIT rows.
- [ ] Type-check clean, `npm test` and `tests/e2e.cjs` pass.
- [ ] `CLAUDE.md` and this file updated; Change log line added.
