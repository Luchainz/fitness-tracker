# GIDDIT: full handoff (frontend done, Dec 10, 2026)

This is the one document a new agent needs to rebuild GIDDIT **identically** and to finish the backend so it works
with this frontend without losing any idea or visual. It describes the app **as it is now** on branch
`claude/real-workouts`. The older `docs/GYM_APP_HANDOFF.md` is the history (sections 0–7 and a long Change log,
v1 → v7.68). Where the two disagree, **this file and the code win**; the Change log explains why things changed.

**Taking over? Read `docs/NEON_SETUP.md` first** (the backend is now its own Neon project). `docs/BACKEND_HANDOFF.md` is the earlier Supabase plan. It moves the backend into the DJ app's Supabase (schema
`giddit`) on the new owner's Vercel and replaces §9.1 setup, §9.5 item 1 and the hosting/merge lines below.

**Repository rules (from README; keep them):**
- Build what the handoff describes. When an idea changes, change the handoff first and add a Change log line
  (append to `docs/GYM_APP_HANDOFF.md` §8, next version v7.69).
- Never commit API keys, passwords or database URLs. The Supabase service-role / secret key, JWT secret and any
  Postgres URL live only in Vercel environment variables, never in the app or git. Same for `ANTHROPIC_API_KEY`.
- After every pushed change, report the newest READY Vercel preview link for the branch, plus the main app link
  https://fitness-tracker-ten-snowy-96.vercel.app (see `CLAUDE.md`). The owner merges pull requests; don't merge.

---

## 1. What GIDDIT is

A mobile-first workout tracker that feels like a gym. You plan a week, build or pick workouts, log every set
live with a rest timer, follow programs that level up, log food / water / steps / weight / mood, see progress,
earn badges, and train with friends (send workouts, train together, cheer).

- **Platform:** a web app (Next.js) saved to the phone's Home Screen. Phone-width column, max 480px, centred on
  bigger screens. Designed and tested at iPhone SE (320×568) and iPhone 13 (390×844).
- **Data today:** local-first. Everything a person has is one JSON object (`Data`, §7) in `localStorage`
  (key in `src/lib/store.ts`). When signed in, it syncs whole to Supabase (`user_data`, §9.2).
- **Light theme by default**, dark in Settings. Accent is neon green.
- **Voice of the app:** plain words, short sentences, no jargon, no "coach" wording. Buttons say what happens
  ("Start 1:30 now", "Add all 2 to my workout"). Every optional thing is optional and says so.

---

## 2. Stack, repo, run, test, deploy

| Thing | Value |
|---|---|
| Framework | Next.js 16 App Router; every page is `"use client"` |
| UI | React 19, TypeScript 5.9, one global stylesheet `src/app/globals.css` (no Tailwind, no CSS modules) |
| Fonts | `@fontsource-variable/bricolage-grotesque` (headings), `@fontsource-variable/figtree` (body) |
| Backend | Neon: Postgres with row-level security, Neon Auth, Data API (`@neon/neon-js/supabase` in the browser, `@neondatabase/serverless` on the server) |
| AI | `@anthropic-ai/sdk`, server route `/api/food` only |
| Other | `@zxing/browser` (barcode scan), `three` (3D exercise figure), `web-push` (notifications), `zod` |
| Hosting | Vercel project `fitness-tracker`, team `lamboprogrammings-projects`; cron in `vercel.json` (`/api/cron/reminders`, `0 13 * * *`) |

```bash
npm install
npm run dev                          # http://localhost:3000
npx tsc --noEmit --noUnusedLocals    # must be clean
npm test                             # logic tests: tests/logic.test.ts (4,267 checks pass)
npx next dev -p 3123 & node tests/e2e.cjs   # Playwright phone click-through (168 checks pass)
npx next build
```

The e2e test (`tests/e2e.cjs`) runs as an iPhone SE through every main flow; it is the best executable
description of how the app must behave. **A rebuild is "identical" when both test files pass unchanged.**

### Folder map
```
src/app/            pages (one folder per route, §5) + api/ (server routes, §9.3) + globals.css + layout.tsx
src/components/     shared UI (Chrome = Screen/TabBar/BackButton/Logo; workout/ = live workout pieces)
src/lib/            logic, one file per feature (§8); content/ = built-in content (§10)
docs/               handoffs, schema.sql (first schema idea), starter-exercises.json (138), design/*.dc.html boards
db/                0001_giddit.sql (the backend schema, §9.1); legacy-supabase/ = old files, don't run
tests/              logic.test.ts, e2e.cjs
public/             icons and sw.js (service worker for push)
```

---

## 3. Look (design system): copy exactly

### 3.1 Tokens (`:root` in globals.css; dark set under `:root[data-mode="dark"]`)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #e2e8f0 | #0a0c0a | page (slate) |
| `--surface` | #ffffff | #151915 | cards |
| `--surface-2` | #f1f5f9 | #212721 | buttons/cards inside cards, chips |
| `--surface-3` | #e2e8f0 | #363e36 | rings, borders of round buttons |
| `--tabbar` | #ffffff | #0f120f | tab bar, bottom bars |
| `--border` / `--divider` | #d5dde7 / #e4e9f0 | #2a312a / #262d26 | lines |
| `--text` / `--text-2` | #0f172a / #334155 | #f1f5ee / #d6d9de | text |
| `--text-muted` / `--text-faint` | #5b6b80 / #75849a | #9aa396 / #8a9099 | secondary text |
| `--accent` | #4d7c0f | #b7f43c | green **ink** for text/icons |
| `--accent-fill` | #b7f43c | #b7f43c | neon green **fill** for primary buttons |
| `--on-accent` | #0c1400 | #0c1400 | text on the fill |
| `--accent-soft-bg` / `--accent-border` | #ecfccb / #bef264 | #26330f / #3a4a1c | soft green boxes (last-time hint, selected) |
| `--friend*` | blue #2563eb family | #5ba8ff family | anything about friends |
| `--warn` #ea580c, `--danger` #dc2626, `--pink` #db2777, `--purple` #7c3aed, `--up` #16a34a, `--future` #94a3b8 | | | meaning colours, never themed |
| `--shadow` | `0 1px 2px rgba(15,23,42,.05), 0 6px 18px -6px rgba(15,23,42,.12)` | none | card lift |
| `--tabs-h` | `54px + --tabs-safe` | | tab bar height; `--tabs-safe = max(env(safe-area-inset-bottom) − 22px, 4px)` |

The **theme colour** (More › Look & colour) re-tints the accent from one hue/strength/brightness (`src/lib/theme.ts`,
`themeVars`, `applyTheme`); a boot script in `layout.tsx` (THEME_BOOT) applies cached `{mode, vars}` before paint so
there is no flash. Meaning colours (body parts, friend-blue, status, danger) never change with the theme.

### 3.2 Type
- Headings: Bricolage Grotesque Variable, 700–800. Page title `.title` 30px. The live clock 40px/800.
- Body: Figtree Variable **16px**, line-height 1.45. Small text 14–14.5px; labels 12–13px uppercase tracking.
- Every input/select/textarea is **≥17px** so iPhone Safari never zooms on focus.
- Numbers use `font-variant-numeric: tabular-nums` (`.num`).

### 3.3 Shape, spacing, layout
- Screen: `.screen` padding `22px + safe-top` / 20px sides; 16px gap between sections.
- Cards: white, radius 18–20px, `--shadow`, padding 14–16px. Buttons radius 12–14px; pills 999px.
- **Card language (owner, Dec 10): "no pill menus".** Every menu of actions is a grid of **equal, centred
  rectangle cards** (`.menu` 2 columns, 48px min height; `.ex-tools.two` for exercise ⋯; `.wk-choices` for
  training choices; Get ready cards). Page-level choice cards: `--surface`, radius 16, gap 10, centred icon + bold
  label (+ small line). Cards nested inside another card use `--surface-2`.
- Icon buttons in a row are **the same size** (e.g. Home week bar: calendar and + are both 38×38 rounded squares).
- Things in one row line up on one line (owner repeatedly: "things should be on the same line, clean layout").
- Nothing scrolls sideways except deliberate rows (`.hscroll`): shelves, category/body-part tiles, block cards.

### 3.4 Body-part colours (`src/lib/parts.ts`; used everywhere: section cards, week tiles, badges, figures)
Chest #FF9F43 · Back #4FE0C2 · Shoulders #A98BFF · Arms #FF4D5E (always red) · Legs #3D7BFF · Glutes #F38BD4 ·
Core #FFD84D · Full body #B7F43C. Each part also has a darker `to` colour for gradients and a line of text.

### 3.5 Icons and art
- Line icons in `src/components/Icons.tsx`. Gym icons (`GymIcons.tsx`): dumbbell, kettlebell, barbell, plate,
  heart, run, yoga, rope, flame, moon, meal, drop, steps, scale, smile, note, clip, book, target, chart, people,
  journal; `IconTile` puts one on a tinted square (`ICON_COLOR`).
- Category tiles: gradient square + big round icon (`CategoryIcons.tsx`) + count badge top-left.
- Body-part tiles: gradient + our own body figure (`BodyFigure.tsx`) with that part lit orange #FF5A1F.
- No photos of real people anywhere (owner rule). Exercise demos are our own 3D figure (`lib/figure3d.ts`) or
  letter tiles (BB / DB / KB / Mach) on the body part's gradient.
- Logo: "GIDDI" + a T drawn as a racked barbell (`Logo` in Chrome.tsx).

### 3.6 Motion (all off under `prefers-reduced-motion`)
`Tick` count-up numbers; set check = **plate drop** (`.check.on.just`, only on the set just ticked); finishing a
workout = `Celebrate` (ring fills, stats count up, falling plates once); streak flame; the Train button pulses while
a workout is live; cards press to 0.96 scale.

### 3.7 Tab bar and bottom bars (owner, Dec 10)
- **The tab bar shows on every screen** except Welcome, Admin and printing (`Screen tabs={false}` only there).
- Tabs: **Home · Workouts · (Train) · Progress · More**. The middle Train button is a 48px neon circle raised
  above the bar. Its target (`trainTarget`): a live workout → `/workout/<id>` showing the **running clock with a red
  dot** and label "Live"; else a workout planned today → it (label "Today"); else `/train`.
- Bar height `--tabs-h`; icons + labels centred; only a sliver of the iPhone home-bar zone under them.
- A page's own action bar (`.bottombar`: workout Finish/rest timer, builder Start, Places Save; `.sticky-cta`)
  sits **directly on top of the tab bar** (`bottom: var(--tabs-h)`). The queue tray floats 8px above it.

---

## 4. Navigation map

```
Home (/) ─┬─ week card: day tile → that day; calendar icon → /progress#calendar; + → Add sheet
          ├─ Quick log tiles (Meal, Water, Steps, Weight, Mood) → sheets; Journal › → /journal
          ├─ Today card, Almost there, Activity, For you today, What's New (featured), Friends today, Learn, Explore
Workouts (/workout) ─ search · Browse by category · Body part · shelves · Your workouts (Saved/Scheduled/Completed/Made by me/Exercises)
          ├─ /workout/browse?c=<cat> | ?part=<Part> | ?shelf=<key>  (list + search + Filter & sort)
          ├─ /workout/browse/<key>  (one ready-made workout)
          ├─ /workout/new  (the one builder)   /exercises, /exercises/<id>, /moves?name=
Train (/train or the live/today workout) ─ /workout/<id> (live, planned, completed, edit)
Progress (/progress) ─ calendar (#calendar), /goals, /goals/weight, /achievements, /report, /day/<id>
More (/more) ─ Saved (/saved) · Journal · Friends (/friends, /friends/<id>) · Educate (/learn)
          └─ Settings: Equipment (/places) · Watch & Health · Profile (/profile) · Look & colour (/theme) · Account (/account)
Elsewhere: /coach (Pick for me), /programs, /plan (Build my week), /send, /sent/<id>, /import (shared link), /welcome, /admin
```

---

## 5. Screens (current behaviour)

### 5.1 Home `/`
1. Header: Logo, activity ring button, avatar (→ /profile). Date label, "Good afternoon, <name>" + streak flame
   chip (orange, `streaks(d).now`, → /achievements).
2. **Week card:** "‹ This week ›" (swipe or arrows by week). Seven **muscle-colour tiles** (`WeekStrip`, `lib/weekLook.ts`):
   the colour of what was trained, a gym icon, done = solid, planned = striped outline, part done = partial fill,
   today = dark ring. Legend of parts underneath. Then one row (`.wk-bar`): title "Coming up" + count badge, a
   **calendar icon button** (→ `/progress#calendar`, scrolls to the calendar) and a **+ button** (neon, same 38×38
   size) that opens the **Add sheet** (`AddToDay`). Tapping a day selects it: the title becomes that date, the
   calendar button becomes ✕ (back to the week), + adds on that day. Coming rows: date block, colour badge with gym
   icon, name + "4 exercises · about 24 min", ›. An empty future day shows the **TrainChoices** cards.
3. **Quick log** (`DayLog`): 5 tiles (Meal, Water, Steps, Weight, Mood) with `IconTile`, green when logged
   ("2 logged", "185.6 lb"). Each opens a sheet. Steps and Weight are **one value per day** (Update/Clear, no time).
   Mood and notes are stamped with the current time. Meals and water take an optional time.
4. Today card (`TodayCard`): live → Continue; planned today → Start; done → Done ✓ + Do this again.
5. Almost there, Activity, For you today (filters by minutes), **What's New** (moved here Dec 10: featured
   ready-made workout of the week, "Train With Us" starts it, "Preview Blocks" opens its blocks sheet, block cards
   row), Friends today, Learn card, Explore grid (6 tiles).

### 5.2 Add sheet (`AddToDay`) and TrainChoices (same four choices everywhere)
Day picker, then four cards with gym icons: **Pick for me** (hot/neon; → `/coach?into=draft&date=`), **Ready-made**
(remembers the day via `planFor`, → `/workout`, a banner "Pick a workout for Sat, Dec 12, then tap Plan for"),
**Build my own** (→ `/workout/new?date=`), **Program** (→ `/programs`). Building for a day returns to Home.

### 5.3 Workouts `/workout`
Title + 🎒 (→ /places) + bookmark (→ /saved). Plan-for banner when picking for a day. Search box
("Search workouts, exercises, dumbbells…"). **While typing:** a two-tab switch **Exercises (n) | Workouts (n)**,
Exercises first; a line "“hamstring” in exercises · tap + to add to your workout"; rows. Empty tab says to try the
other. **Not typing:** live workout card, your plan card, Sent to you, **Browse by category** row (8 categories with
counts), **Body part** row (8 parts with counts), shelves "New to training? Start here", "Jump back in", "Quick hits ·
20 min or less", then **Your workouts** tiles (Saved, Scheduled, Completed, Made by me, Exercises) which open a list
in place. The queue tray floats at the bottom.

### 5.4 Category / body part / shelf list `/workout/browse`
Hero card (category art or body figure), Back, an About card. **Its own search box** ("Search strength workouts")
that narrows only this list; Filter & sort button (sheet with groups; remembered per page in `Data.filters`);
Category/Body-part quick picks on "All workouts"; "Fitted to you: <level>" line. Mobility has a "Hurt something?
Rebuild it" card (rehab workouts). Body-part pages add "Build me a <part> workout ›" (→ /coach) and the part's
exercises with + (`PartExercises`).

### 5.5 Ready-made workout `/workout/browse/<key>`
Title, time · focus · equipment · format, what it's for, every section (Prep, circuits with rounds, Cooldown).
Three chips fit it: Level (+ easy on joints), Time, Place. ⇄ swaps any move (once or "Always", `Data.libSwaps`).
Actions: Start, Plan for <day>, Save (bookmark), Share. `.sticky-cta` above the tab bar.

### 5.6 Builder `/workout/new` (the only builder)
One plain list of section cards by body part (colour bar, number badge, "⟳ 3 SETS" repeat badge). Tick-box exercise
picker, + / − for sets, reps and weight (keyboard stays away). Warm-up (optional, "+ Add a warm-up"), supersets,
"Start from…" (recent workouts and routines), Legs completeness tip, `?from=<id>` repeat, `?routine=`, `?date=`.
Bottom bar: Save… (sheet: today / another day / as a routine) and **Start**. The draft (`Data.draft`) persists
between visits; + anywhere adds to it (`d.picks` → merged).

### 5.7 Live workout `/workout/<id>` (redone Dec 10, owner ran a workout: "too jumbled")
- **Clock bar (sticky, one line):** big clock 40px · "1 of 6 sets" over "~10 min left" · ⋯ (44px circle) · pause
  (44px circle; turns into ▶ and the clock goes yellow when paused). ⋯ opens cards: **Switch workout, Stopwatch,
  Mark incomplete, Delete…** No other row of buttons above the workout while live.
- Warm-up card ("+ Add a warm-up · optional"), section cards (fold with ⌃; "Skip the rest of <part>"), extras after.
- **Exercise card:** 52px picture (→ how-to), name; one meta line: **⏱ 1:30 rest chip** (+ Timed / Superset tags).
  No "Reps" tag and no repeated "3 × 10 · 25 lb · 0/3 done" (the set rows say it).
  - **Tap ⏱** → rest panel: presets 0:30 0:45 1:00 1:30 2:00 3:00, −15 / +15, "Start 1:30 now", and "Starts by
    itself after each set you check off."
  - **Last-time line** (one slim row): "Last 3×12 · 30 lb" · ⓘ (shows the full sentence: "…all sets done. Try 35 lb")
    · **↑ 35 lb** button (fills that weight into sets not yet done). `suggestWeight` in `lib/swap.ts`: all sets done
    → +5 lb (+10 on barbell/machine squat, deadlift, leg press, hip thrust); otherwise stay.
  - **⋯ menu** (2-column cards): Swap, Edit sets, Add after, Duplicate, Photo, Remove (last card spans both columns).
  - **Set rows:** `Set 1 · 10 reps · 25 lb ✎ ☐`. ✎ opens reps/weight steppers + "Skip set N" + "Remove set N".
    A skipped set shows struck through with Undo. Timed sets have ▶ to run the set timer. Check = plate drop.
  - "+ Add set" under the sets.
- **Bottom bar (above the tab bar):** rest timer row when running: time (tap = pause/resume) with "Next: set 2" /
  "Next: <exercise>" underneath, −15, +15, ⏸/▶, Skip; "Time's up" turns the strip neon with Done. Then **Finish
  workout** (neon) + **Music** button (opens Apple Music or Spotify, remembered in `Data.music`). No headphones
  button (removed Dec 10).
- Finish: if sets are unchecked, "Finish and save?" (they're saved as skipped). Then **Celebrate** replaces the
  stats: ring, minutes, sets, reps, volume (or exercises if bodyweight), top lift, streak, Share, Back to Home. A
  finished workout shows no extra banner or Share (no duplicates). Completed actions: Day summary, Edit workout.
- Train together (`Together.tsx`): a friend's sets beside yours in a block (`Block.partner`).

### 5.8 Train `/train`
Title + line, Today card, **Get ready** (Headphones, Watch, Music cards: equal, centred), "Or train something
else" + TrainChoices (2×2: Pick for me, Ready-made, Build my own, Program), "Following <program> ›".

### 5.9 Progress `/progress`
This week (ring vs last week, streak, day bars), the **calendar** (`CalendarView`, anchor `#calendar`), Goals ·
Badges · Report links, Strength snapshot (top lifts, tap for chart), Muscles worked heat map, progress photos (only
when any), new records. `/day/<id>`: what was done, together card, journal pills, Repeat.

### 5.10 More `/more`
2×2 tiles: **Saved** ("1 workout · 2 exercises"), Journal, Friends, Educate. Settings list: Equipment, Watch &
Health, Profile & settings, Look & colour, Account.

### 5.11 Saved `/saved` (Dec 10)
Back, "Saved", line "Tap the bookmark on any workout or exercise to keep it here. It stays saved after you use it."
Tabs **Workouts (n) | Exercises (n)**. Workouts: card rows (name + details full width, bookmark top-right, buttons
underneath full width: routines "Use as base" + "Start"; your workouts "Start/Open/Resume" or "Do again"; ready-made
rows; programs "Open"). Exercises: **"Add all N to my workout"** (neon; only adds ones not already queued), hint,
then rows with + and ⋯. Using a saved item never unsaves it. Bookmarks everywhere use the same icon (exercise ⋯ menu
"Save/Saved", exercise page, exercise library, workout rows, ready-made workout).

### 5.12 Other screens (unchanged in shape; see the old handoff §3 numbers)
Journal `/journal` (3.8; private; cards use one `detail()` structure {summary, rows, chips}; water total with Tick),
Food (`FoodLog`: type it → GIDDIT estimates; photo; barcode via Open Food Facts; every number editable; meals
auto-counted in the background, `Meal.counted`), Goals `/goals` + Weight goal `/goals/weight` (3.11/3.12),
Achievements (3.20), Monthly report (3.25, shares top numbers only), Profile (3.22: name, training, notifications,
privacy switches `Data.share`, export CSV/JSON, delete account), Friends + friend page (3.23; you vs them this month),
Send `/send` and Sent `/sent/<id>` (3.13/3.14), Import a shared link `/import` (data after `#`), Programs (3.19),
Build my week `/plan` (3.18), Pick for me `/coach`, Exercise library + how-to (3.24/3.3, muscle map, 3D figure),
Moves `/moves`, Equipment `/places` (Full gym or Bodyweight, tick what's there), Look & colour `/theme`,
Account `/account` (sign in/up, Google, reset), Welcome `/welcome` (name, birthday, how often → level, goals;
"Just looking?" loads sample data from `lib/sample.ts`), Admin `/admin` (admins only).

---

## 6. Life cycles that must keep working (all covered by e2e)

1. **Build:** + (Home) → Add sheet → Build my own → builder for that day → Save for the day → back to Home, the day's
   tile shows planned. Start → live workout.
2. **Pick for me:** Add → Pick for me (`/coach?into=draft&date=`) → answers → moves land in the builder.
3. **Ready-made for a day:** Add → Ready-made → banner on Workouts → open one → **Plan for** → Home.
4. **Queue:** + on any exercise (search, body part page, library, Saved) → tray "N moves in your workout · Review &
   Go →" → builder → Start.
5. **Live:** check a set → plate drop + rest timer starts by itself with "Next: set 2" → adjust/skip → Finish →
   Celebrate → Back to Home; the Train button returns to "Train".
6. **Saved:** bookmark → More › Saved → Start / Use as base / + / Add all → stays saved.
7. **Friends:** request by email or link → accept → feed + cheers; send a workout (1–4 options, mixing) → receiver
   picks → statuses flow back (accepted → in_progress → completed).

---

## 7. Data model (everything the frontend stores)

All in `src/lib/types.ts` (read it; it's commented). One `Data` object per person:

| Field | Meaning |
|---|---|
| `profile` | first/last name, birthday, tips, workoutsAWeek, level 0–2, goals[], enjoys[] |
| `workouts: Record<id, Workout>` | every planned/live/done workout. `Workout`: name, kind, date `YYYY-MM-DD` (local), status `planned/in_progress/paused/completed/incomplete`, clock (`elapsedMs`, `runningSince`, started/finished), `blocks[]` → `exercises[]` → `sets[]`, `extras[]` (warm-up/after), links: routineId, scheduleId, programId, libraryId, sent {rid, from}, withFriend, together |
| `SetEntry` | `{done, target (reps or seconds), weight (text: "50", "" = body, "heavy band"), skipped?}` |
| `WorkoutExercise` | uid, exerciseId (starter id, `move:<name>` for named moves, custom id), name, equipment, kind reps/timed, rest seconds, superset letter, perSide |
| `draft` | the one workout being built |
| `picks`, `queueRounds` | the queue of exercise ids waiting for the builder; sets per body part |
| `routines`, `schedules` | saved routines; routine on a date once/weekly with skip list |
| `saved` | bookmarks: `w:<workout id>`, `r:<routine id>`, `p:<program id>`, `l:<ready-made key>` |
| `favourites` | **saved exercises** (UI says "Save"; field name kept for sync compatibility) |
| `customExercises` | `mine: true` exercises |
| `journal: Record<date, JournalEntry>` | sleep (bed/woke), weight, mood, meals[] with macros, water (`waterOz`, `waterLog`), steps, notes; `stepsLog/weightLog/moodLog/noteLog` keep every entry with time; `updatedAt` for merge |
| `goals`, `weightGoal`, `ownGoals` | My goals, weight goal, own achievement goals |
| `programs: ProgramRun[]` | saved/active/ended/finished programs with per-day edits `ov` |
| `learn` | lessons read/saved, requests to admin |
| `theme`, `mode` | accent colour; light/dark |
| `settings` | weekStart, default rest, notification switches |
| `share` | what friends see: history, badges, plans (unset = on) |
| `places`, `place`, `gear`, `gearCustom`, `fit` | equipment and fitting ready-made workouts |
| `libSwaps` | ready-made key → move → replacement ("Always") |
| `music` | `spotify` or `apple` |
| `media: Record<id, MediaMeta>` | photo/video/file records; **the files themselves are in IndexedDB on that device only** |
| `filters` | each list page's last Filter & sort |
| `foodGoal`, `mapBody`, `sharedSeen` | daily food goal; muscle-map body; Train-together rows already merged |

Session-only (not synced): planFor day (`lib/planFor.ts`), UI conveniences in `localStorage` with try/catch.

---

## 8. Logic modules (`src/lib`), one line each

store (load/save/update/useData, `uid`) · account (auth, pull/push/merge sync, publish to activity) · supabase
(browser client, public key only) · server (service client + caller check, server-only) · api (call own routes with
token) · social (friends, requests, feed, cheers, send/inbox) · together (train together share/receive) · push
(web push subscribe) · workouts (find/all exercises, estimates, warm-ups, HIIT moves, status text) · queue (picks,
tray summary, keyword search) · routines (routines, schedules, saved bookmarks, ready-made blocks) · library (fit
ready-made workouts to level/joints/time/place) · browse (filters/sorts) · shelves (shelf rules) · coach (Pick for
me) · programs (level-up weeks) · repeat (copy a day forward) · improvise (swap/later/skip mid-workout) · swap
(versions + suggested weight) · moves (text moves → loggable) · progress (records, volume) · insights (this week,
strength snapshot, heat map) · achievements (streaks, badges) · goals · report · journal (logs, setValue, sync of
latest) · food (estimate, barcode, autoCount) · media (IndexedDB files) · export (CSV/JSON) · share (link-encoded
workouts) · places (equipment) · planFor · parts (body-part colours/figures) · muscles / bodymap / figure3d (muscle
map, 3D figure) · weekLook (week tile looks) · theme (accent maths, themeVars) · dates (local dates) · sample (demo data).

---

## 9. Backend

### 9.1 What exists (own Neon project; run `db/0001_giddit.sql`, see NEON_SETUP)
All tables are in `public`. `public.uid()` is the signed-in person (from Neon Auth's token). Writes need
`public.is_active()` (a profile that isn't turned off). Test: `tests/db/run.sh` on a local Postgres.
| Table | Purpose / rules (RLS on everywhere) |
|---|---|
| `profiles` | one per person who opened GIDDIT, made by `ensure_profile()` (the app calls it after sign-in; no trigger on `auth.users`): names, send_as, color, who_sees, streak, last_workout, last_active, role member/admin, status active/off/invited, provider, notify jsonb, share_history/share_badges/share_plans. Everyone signed in can read the public columns; only you update yours. |
| `user_data` | `user_id`, `data jsonb` (the whole `Data`), `updated_at`. Only you. |
| `friend_requests` | email or link; pending/accepted/declined; `accept_friend_request(id)` makes two `friendships` rows. |
| `friendships` | both directions; `are_friends(a,b)`, `remove_friend(other)`, `find_profile_by_email(e)`. |
| `activity` | what friends see: kind workout/badge/program/record/plan, title, detail, day, ref (unique per user+kind+ref). Friends can read if `who_sees` allows. |
| `cheers` | one per person per activity. |
| `assignments`, `assignment_recipients` | sent workouts (1–4 options, mixing, meals, note); recipient status pending → your_pick → accepted → in_progress → completed / declined; picks jsonb. Email recipients are linked by `ensure_profile()` on first sign-in. |
| `shared_blocks` | Train together: a block with the friend's sets, owner ↔ friend. |
| `push_subscriptions` | web push endpoints per user. |

### 9.2 Sync protocol (`src/lib/account.ts`): keep compatible
- **Pull** on sign-in / focus: read `user_data`. New account → push this device's data. Same account as last sync
  (`localStorage giddit:sync {user, at}`) and `updated_at` unchanged → nothing; changed → take the server copy.
  First time this device meets this account → **merge** (workouts newest by finishedAt/createdAt; journal by
  `updatedAt`; schedules/goals/programs/ownGoals/customExercises by id; favourites/saved/learn as set unions).
- **Push** 1.5s after any change: upsert the whole `Data` with a new `updated_at`, then **publish** (writes/deletes
  `activity` rows per `Data.share`: workouts 90 days or this week, badges, programs, plans; never journal or
  weight), **reportSent** (assignment recipient status), **shareTogether**.

### 9.3 Server routes (`src/app/api`)
| Route | What |
|---|---|
| `POST /api/food` | photo or words → items with serving, kcal, protein, carbs, fat. Claude `claude-opus-5-5` via `client.beta.messages.parse`, `betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`, `output_config: {effort: "low", format: zodOutputFormat(Result)}`. Needs `ANTHROPIC_API_KEY`; requires sign-in when Supabase is configured. |
| `POST /api/notify` | push to a friend after the server verifies the event happened between them and their switches allow it. |
| `GET /api/cron/reminders` | daily (13:00 UTC) "you have a workout today" pushes; guarded by `CRON_SECRET`. |
| `POST /api/account/delete` | deletes the caller's profile and with it all their GIDDIT data; the app then asks Neon Auth to remove the login. |
| `GET/POST /api/admin` | admin screen; checks the caller is an active admin, then uses `DATABASE_URL`. Lists profiles (emails and last sign-in read from `neon_auth`); turn off/on sets `status`; delete removes the profile; never changes logins. |
| `/api/auth/*` | Neon Auth proxy (first-party sign-in cookie). |

### 9.4 Environment variables (Vercel only; never in git)
`NEXT_PUBLIC_NEON_DATA_API_URL`: browser. `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `DATABASE_URL`: server only.
`ANTHROPIC_API_KEY`. `CRON_SECRET`. `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. With no
`NEXT_PUBLIC_NEON_DATA_API_URL` the app runs fully local (sign-in screens say accounts are off).

### 9.5 What the backend still needs (in this order)
1. **Owner setup:** `docs/NEON_SETUP.md` §2.
2. **Media storage.** Photos/videos live only in IndexedDB on one phone (`MediaMeta` syncs, files don't). Add a
   private Supabase Storage bucket `media/<user_id>/<media id>`, upload after save, download on other devices
   (`useBlobUrl` falls back to a signed URL). Keep the "This file isn't on this device" message for failures.
3. **Sharing switches on the server:** `profiles.share_history/share_badges/share_plans` (default true), set from
   `Data.share`, enforced in the `activity friends` policy.
4. **Friend stats:** `friend_stats(friend uuid)` function for the friend page "This month": workouts, current/best
   streak, badges, minutes.
5. **Records** as `activity` kind `record` ("Bench 185 × 5, new best"); pushes for cheers / beaten counts.
6. **Retention:** nightly delete of `activity` older than 90 days.
7. **Food:** per-user daily cap on `/api/food` (e.g. 50 calls), sign-in required.
8. **Exercise table** (optional): seed from `docs/starter-exercises.json` (138) if exercises move server-side;
   today they're bundled in the app and ids like `0043` must stay stable (saved data refers to them).
9. **Conflict safety:** today the last device to push wins the whole document after a pull. If two devices edit
   offline at once, consider merging on push too (reuse `merge`). Don't change the `Data` shape without a
   migration step in `store.ts` (bump `version`).
10. **Apple sign-in, email sending** (invites, resets) when moving beyond Google/email.

### 9.6 Security rules (don't break)
`DATABASE_URL` only in server routes (`lib/server.ts`, `import "server-only"`), each route checks the caller first.
RLS on every table. Journal, weight, food and photos are never shared with friends. Shared links keep their data
after `#`, so it never reaches a server.

---

## 10. Built-in content
- **Exercises:** 138 starter exercises (`docs/starter-exercises.json`, bundled), plus named moves with how-tos
  (`content/howto.ts`, `/moves`).
- **Ready-made workouts:** 96 (`content/library*.ts`): HIIT 10, Strength 12, Gym 16, Running 10, Cross-Training 10,
  Yoga 10, Pilates 10, Mobility & Recovery 18 (includes 8 "Rebuild:" rehab workouts in 3 phases). Featured
  workout turns over every Monday (`featured()` in WhatsNew).
- **Shelves:** New to training? Start here · Jump back in · Quick hits · 20 min or less · Pilates, yoga & stretch.
- **Learn:** 38 lessons (`content/learn.ts`). **Programs and Build my week:** `content/programs.ts`, `content/plan.ts`.
- **About cards** for each category and body part (`content/about.ts`).

---

## 11. Acceptance checklist for a rebuild
- [ ] `npx tsc --noEmit --noUnusedLocals` clean; `npm test` 4,267 pass; `node tests/e2e.cjs` 168 pass.
- [ ] Screenshots at iPhone SE and iPhone 13 match the current preview for: Home, Workouts (idle and searching),
      a category page, Train, live workout (idle, rest panel open, ⋯ open, rest timer running), Celebrate, Saved
      (both tabs), More, Progress.
- [ ] No sideways scroll on any route; tab bar on every screen but Welcome/Admin; bottom bars sit on the tab bar.
- [ ] Light by default; dark and theme colour change only the accent family.
- [ ] Sign in on two devices: changes appear on the other after focus; friends see only what sharing allows.

Owner's live links: preview of this branch (newest READY Vercel deployment) and the main app
https://fitness-tracker-ten-snowy-96.vercel.app (updates after merge).
