# GIDDIT

A workout tracker: build workouts, log every set, follow programs that level up, learn the basics, train with friends.

## Start here
0. **Taking over the project? Read `docs/BACKEND_HANDOFF.md` first.** It covers hosting on your own Vercel and putting
   the backend in the DJ app's Supabase database (own `giddit` schema), plus the hard rules for sharing it.
1. Read `docs/HANDOFF_FULL.md` next: the app as it is now (frontend done, Dec 10), the design system, every
   screen, the data model and the backend (what exists, what's still needed). `docs/GYM_APP_HANDOFF.md` is the
   history and its Change log explains every decision.
2. `docs/starter-exercises.json`: the 125 starter exercises. Seed the exercise table from it.
3. `docs/schema.sql`: a first Postgres schema (tested: loads cleanly, 28 tables).
4. `docs/design/`: the design boards (`.dc.html`), for reference only. Each one's sample data and rules are in the
   `<script>` at the bottom. Clickable versions are on the owner's design canvas (link in the handoff).

## Rules
- Build what the handoff describes. When an idea changes, change the handoff first and add a Change log line.
- Never commit API keys, passwords or database URLs.

## Run it
Needs Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (also type-checks)
```

On a phone: open the site in Safari or Chrome and choose **Add to Home Screen**; it opens full screen like an app.

## Stage 1
Web app (Next.js + TypeScript), data saved on the device (decided Dec 9, see the handoff's change log).

- **Welcome** (3.21, without the email code until sign-in exists): name, birthday, how often → level, goals.
- **Home** (3.1): calendar card (Done / Coming up), tap a day to see its workouts.
- **Build a workout** (3.9): kind of day, blocks by body part or HIIT, exercise picker with equipment filter,
  search and "Make my own", plug in a past block, Reps / Timed, sets / reps / weight / rest, time estimate,
  Start now or plan it for a day. Repeat any past day.
- **Workout in progress** (3.10): start, pause / resume, check off sets, rest timer that starts by itself,
  timed sets, count-down / count-up timer, warm-up and after lists, edit / duplicate / remove / add after,
  supersets, finish & save, mark incomplete, edit a finished workout (with Cancel), delete with confirm,
  "How did it go?" note.
- **Calendar** (3.5): month and year views, streaks. **Past day** (3.6) with Repeat.
- **Exercise library** (3.24) and **how-to** (3.3): our own animated 3D figure for every exercise (main muscle red,
  helpers orange), the front/back muscle map, steps, other ways to work the muscle, your history.

## Stage 2
- **Routines**: Save as routine from the builder (just save it, or put it on a date once or every week); weekly
  routines show as Coming up on the calendar.
- **Plug in a block**: Ready-made, My routines, or A past date.
- **Workout tab**: Saved / Scheduled / Completed / Made by me, bookmarks, sort, Use as base, Start, Do again.

## Stage 3
- **Progress**: estimated 1-rep max, top weight and reps charts per exercise; sets per muscle this month and every
  workout for a muscle back to the first; new personal records.
- **Journal**: sleep, body weight, how you woke up, meals (with Undo), notes, the note from each workout; All entries.
- **My goals**: strength goals with a step ladder (updates from your logged sets), fitness and custom goals.
- **Weight goal**: a plan, your pace, weigh-ins vs plan, and a Days / Weeks / Months table.

Code: `src/app` (one folder per screen), `src/components`, `src/lib` (data types, device storage, workout maths).
The exercise list is read straight from `docs/starter-exercises.json`.

## Stage 4
- **Programs**: 2–4 week plans that level up week by week; 6 ready to go or set your own; edit any day (every week or
  one week); Start puts every day on your calendar from next Monday.
- **Build my week**: five questions, then your week, then Put my week on the calendar.
- **Educate** (formerly Learn): 36 free lessons (incl. 7 on injury & rehab, when to eat, 10 foods for before and 10 for after a workout), a 7-lesson starter path, Lamar's body-type guide, ready-made weeks by body type.
- Lesson text, programs and week plans live in `src/lib/content/`, copied from the design boards.

## Stage 5
- **Achievements** and the **Monthly report**, worked out on the device.
- **Accounts** (optional): the avatar on Home → Account. Email + password; your data syncs between devices.
- **Friends**: add by email or invite link, accept requests, see friends' finished workouts and cheer them.
- **Send a workout**: pick friends (or invite by email), a day, 1–4 workouts, meals and a note. They accept it, or
  with several options **pick or mix** pieces into their own workout, and you see what they chose.

### Switching on the backend (once)
> **Out of date for the shared database:** follow `docs/BACKEND_HANDOFF.md` §2 instead. The steps below are
> for a database GIDDIT has to itself.

The app reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Vercel adds both when Supabase is
connected). Without them it runs on the device only, as before. Then, in the Supabase dashboard:
1. **SQL Editor → New query**: paste all of `supabase/migrations/0001_accounts_friends_sending.sql`, **Run**.
2. **Authentication → URL Configuration**: Site URL = the app's address; add `https://<your-app>/**` to Redirect URLs.
3. Optional: **Authentication → Sign In / Providers → Google** to make "Continue with Google" work.

Never put the service-role key, the JWT secret or the Postgres URLs in the app; only the two public values above.
(The server routes added in stage 6 read `SUPABASE_SERVICE_ROLE_KEY` on the server only; it never reaches the browser.)

## Stage 6
- **Profile + settings** (avatar on Home): name, birthday, "From" name, level, week starts Mon / Sun, rest timer to
  start, muscle map body, theme, notification switches, who sees my workouts, download my data (workouts and journal
  as spreadsheets, or everything as JSON), sign out, delete my account (type DELETE).
- **Theme colour** (rainbow ring on Home): 10 quick picks, strength and brightness; the whole app follows it.
- **Admin** (admins only, a row in Profile): users, active this week, workouts sent; invite by email; search and
  filters; Member / Admin, password reset, resend invite, turn an account off / on, delete.
- **Train together**: in a workout, "+ A friend joined this block" (or Friends → Train together for every block).
  Their weight and reps sit beside yours; when you finish, their copy lands on their calendar. Past day shows both.
- **Notifications**: friend requests, workouts sent to you, cheers, Train together, and a morning reminder for
  workouts planned that day.

### Switching on stage 6 (once)
1. Supabase **SQL Editor**: run `supabase/migrations/0002_admin_together_notifications.sql`.
2. Make yourself admin (same editor): `update public.profiles set role = 'admin' where lower(email) = lower('you@example.com');`
3. Notifications: run `npx web-push generate-vapid-keys` and add to Vercel (Production + Preview):
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (public key), `VAPID_PRIVATE_KEY` (private key, sensitive), and
   `VAPID_SUBJECT` = `mailto:` + an address you read. Add `CRON_SECRET` (any long random text) for the morning
   reminder (`vercel.json` runs it at 13:00 UTC). Without these keys everything else still works; Profile says
   notifications aren't switched on yet.
4. Admin, invites and Delete my account use `SUPABASE_SERVICE_ROLE_KEY`, which the Supabase integration already added.


### Friends see your plans (once)
Supabase **SQL Editor**: run `supabase/migrations/0003_friend_plans.sql`. Until then friends see finished workouts
(with the top sets) but not what you plan; nothing else changes.

### Food recognition (once)
"Count it" and food photos call Claude from the server route `/api/food`. In Vercel → Settings → Environment
Variables, add `ANTHROPIC_API_KEY` (sensitive; from console.anthropic.com → API keys) for Production and Preview, then
redeploy. Never put it in the app or in git. Until it's added, typing the numbers yourself and barcode scanning
(Open Food Facts, no key) still work, and Count it / Photo say recognition isn't switched on yet. Once accounts are
switched on, only signed-in people can use it. Each photo or description is one Claude request, billed to that key.
