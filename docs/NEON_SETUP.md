# GIDDIT on Neon: setup (Dec 11, 2026)

**Read this first.** GIDDIT's backend is its **own Neon project** (owner's decision, Dec 11): Neon Postgres for the
data, **Neon Auth** (Managed Better Auth) for sign-in, and Neon's **Data API** so the phone can read and write its own
rows. It does not share a database with the DJ app, and it does not use Supabase. This replaces the Supabase plan in
`docs/BACKEND_HANDOFF.md` (keep that file for its history and the "backend still to build" list).

## 1. How it fits together
| Piece | Where | What |
|---|---|---|
| Browser client | `src/lib/backend.ts` | `@neon/neon-js/supabase`: the same `auth.*` and `.from()/.rpc()` calls the app always used. Data goes to the Data API with the person's Neon Auth token; row-level security decides what they may touch. |
| Sign-in proxy | `src/app/api/auth/[...path]/route.ts` | Neon's Next.js handler. Sign-in goes through the app's own address so its cookie is first-party (needed for Safari and the iPhone home-screen app). |
| Database | `db/0001_giddit.sql` | Tables, policies and functions, all in `public`. `public.uid()` = signed-in person (from the token). `ensure_profile()` makes a profile on first sign-in. |
| Server routes | `src/lib/server.ts` | `sql()` connects with `DATABASE_URL` (bypasses RLS, so each route checks the caller first). `caller()` checks the Neon Auth token against `NEON_AUTH_BASE_URL/.well-known/jwks.json`. |
| Logins | Neon Auth's `neon_auth` schema | GIDDIT reads it (email, sign-in method, last sign-in) and never changes it. Deleting a login deletes that person's GIDDIT data (foreign key cascade). |

## 2. Owner steps (in order)
1. **Vercel project.** Vercel → Add New → Project → import `lamboprogramming/fitness-tracker` (framework Next.js,
   defaults). Without the variables below it runs fully on the phone, as before.
2. **New Neon database for GIDDIT.** In that Vercel project → **Storage → Create → Neon**. Name it `giddit`, pick an
   AWS region near you, connect it to the GIDDIT project (Production + Preview). Vercel adds `DATABASE_URL` and the
   other `POSTGRES_*`/`PG*` variables. **Don't connect the DJ app's database.** (Free plan: up to 100 projects.)
3. **Turn on Auth and the Data API.** Open the database in the Neon Console (Vercel → Storage → giddit → Open in Neon).
   - **Auth** (Better Auth page) → **Enable Auth**. Copy the **Auth URL** (Settings → Better Auth → Project Info).
   - **Data API** → **Enable**, and check Configuration says **Managed Better Auth**. Copy the **Data API URL**.
   - Auth → **Trusted domains**: add your production address (for example `https://giddit.vercel.app`) and any preview
     address you'll sign in on. Localhost is allowed already.
4. **Create GIDDIT's tables.** Neon Console → **SQL Editor** → paste all of `db/0001_giddit.sql` → **Run**. It's safe to
   run again. Check: Tables shows `profiles`, `user_data`, `friend_requests`, `friendships`, `activity`, `cheers`,
   `assignments`, `assignment_recipients`, `shared_blocks`, `push_subscriptions`.
5. **Vercel environment variables** (Settings → Environment Variables, Production + Preview):
   | Name | Value | Sensitive |
   |---|---|---|
   | `NEXT_PUBLIC_NEON_DATA_API_URL` | the Data API URL (ends in `/rest/v1`) | no |
   | `NEON_AUTH_BASE_URL` | the Auth URL (ends in `/auth`) | no |
   | `NEON_AUTH_COOKIE_SECRET` | 32+ random characters (`openssl rand -base64 32`) | **yes** |
   | `DATABASE_URL` | added by step 2 | **yes** |
   | `CRON_SECRET` | any long random text (daily reminder) | yes |
   | `ANTHROPIC_API_KEY` | your key, for food photos and Giddit's smarter answers (optional). Without it Giddit runs on his free brain. If you add one, set a monthly spend limit in the Anthropic Console (Settings → Limits); when it's reached Giddit drops back to free on his own. `GIDDIT_AI=off` forces free mode. | yes |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | from `npx web-push generate-vapid-keys` (optional) | private key yes |
6. **Merge the pull request** and let Vercel deploy. Open the site, sign up, then make yourself admin in the SQL Editor:
   `update public.profiles set role = 'admin' where lower(email) = lower('<your email>');`
7. **Smoke test on a phone:** sign up → Welcome → finish a workout → sign in on a second device and see it → add a
   friend (second account) → send a workout → cheer → password reset email → Download my data → Delete my account.
8. **Before real users:** Neon's shared Google sign-in and shared email sender are for development only. Add your own
   Google OAuth app and your own SMTP in Neon Auth settings (Neon's "production checklist").
9. **Old deployment:** Lamar's Vercel project still deploys `main`. After this merge it has no Neon variables, so it
   runs phone-only (no crash; people keep what's on their phone). Ask him to remove it once yours is live.

## 3. Rules for agents
- Database changes: a new file `db/0002_…` (safe to run twice), applied by hand in the Neon SQL Editor. Run
  `tests/db/run.sh` on a throwaway local Postgres before pushing; it fails if Neon's own schemas change.
- Never create, change or grant anything in `neon_auth` or `auth`. Read `neon_auth."user"`/`account`/`session` only.
- `DATABASE_URL`, `NEON_AUTH_COOKIE_SECRET` and the other secrets live only in Vercel. The repo is public.
- Every table has RLS; every server route checks `caller()` (or `isAdmin`) before using `sql()`.

## 4. What changed from the Supabase version
- Supabase invite emails are gone: Admin → Invite adds someone who already has a login as "invited", otherwise it tells
  you to share the link. Password reset from Admin sends Neon Auth's reset email.
- Password reset links come back to `/account?token=…`; the new password is saved with that token.
- Delete my account removes all GIDDIT data, then asks Neon Auth to remove the sign-in (best effort; if Neon Auth
  refuses, the data is still gone and signing in again starts fresh).
- People who signed up on Lamar's old Supabase backend need new accounts (password hashes can't move). Their phone
  data uploads by itself when they first sign in (HANDOFF_FULL §9.2).

## db/0002_gid_learning.sql (Dec 12)

Run it in the Neon SQL Editor once (safe to run twice). It adds `gid_patterns`, a table of anonymous patterns with no
user id, email, name or exact date, and the `gid_insights` view of totals of 5 or more, which Gid reads. Only the server
can read or write either one. People turn it off in Settings → Help Gid learn. Add a line to the Privacy Policy:
"GIDDIT may use anonymous, aggregated workout patterns (never your name or personal details) to improve Gid's
suggestions. Turn this off any time in Settings."
