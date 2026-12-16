# GIDDIT: design and behavior handoff

This file is the single source of truth for GIDDIT, the new gym app. It describes every screen exactly as it looks
and behaves in the preview canvas, so the app built from it matches. Build what is written here; when an idea
changes, change this file first (see the Change log at the end).

Preview canvas (clickable): https://claude.ai/artifact/D8ZtUuEvJi5HMzfDRDBF5t
Spec version: 7.22 (Dec 9, 2026): every screen is drawn except 3.26–3.28 (new ideas, not on the canvas yet)

---

## 0. Start here (new repository)

Everything in this file is drawn and clickable on the canvas. Put these in the new repository's `docs/` folder:
- `GYM_APP_HANDOFF.md`: this file, the spec.
- `starter-exercises.json`: the 91 starter exercises (87 picked Dec 8, plus 4 hamstring curls Dec 9) (id, name, body part, equipment, main and secondary muscles,
  English steps). Seed the exercise table from it.
- `design/*.dc.html`: the canvas boards. Open them as reference for exact colours, spacing, wording and sample data
  (they are design files, not app code; each one's sample data and rules are in the `<script>` at the bottom).
- `schema.sql`: a first database schema matching section 5 (Postgres).

**Setup** (decided Dec 9 by the owner; see section 7, items 1 and 3):
- **App**: a **web app** (Next.js + TypeScript), laid out for a phone and saved to the home screen. 5 tabs (Home,
  Workout, Calendar, Progress, Journal) as in the canvas. (Was: React Native with Expo. A phone-store app can come
  later.)
- **Data for now**: saved **on the device** (the browser's local storage), so stage 1 needs no account or server.
  Sign-in (3.15) and the email code (Welcome step 1) wait until the backend is added; Welcome asks the rest.
- **Backend (later)**: **Supabase**: Postgres database, sign-in (Google, Apple, email with a 6-digit code), file storage for
  pictures, row-level security so people only read their own rows (plus friends' finished workouts when allowed).
- **Offline**: keep today's workout on the phone and sync when back online (logging in a gym with no signal).
- **Never in the code**: API keys or passwords. They go in the build service's secret settings.

**Build order** (each stage is usable on its own; draw nothing new, build what the canvas shows):
1. Sign in + Welcome (3.15, 3.21), exercise library from `starter-exercises.json` (3.24), build and log a workout
   (3.2, 3.9, 3.10, 3.3), the month calendar (3.5) and Home (3.1).
2. Routines, Saved / Scheduled / Completed (3.4), plug in a past block, repeat a day.
3. Progress (3.7), records, year view, Journal (3.8), Weight goal and plans (3.11, 3.12).
4. Programs and Build my week (3.19, 3.18), Learn (3.17).
5. Friends (3.23), Send a workout and Pick or mix (3.13, 3.14), Achievements (3.20), Monthly report (3.25).
6. Profile + settings (3.22), Theme colour, Admin (3.16), animations.

**Rules that apply everywhere** (owner's decisions):
- Pounds (lb) by default; **no "volume"** anywhere.
- **Delete only from Edit**, with a confirm; small items (a meal, a goal) use × with Undo.
- Colour coding stays the same in every theme (section 2).
- Nobody is asked their gender or body type; body-type plans are for anyone.
- The journal and body weight are private, always.
- Our own art and words: nothing copied from other apps (photos, names, badges).

**Before launch**: a trainer checks the program weights and ladders (3.19); every free link in Learn is tested; Sign
in with Apple is added on iPhone; Terms and Privacy Policy are written; an email service sends sign-up codes,
resets and invites.

---

## 1. What the app is

A workout tracker for men and women that lets you:
- **Build workouts ahead of time** from body parts and the equipment you have, or reuse blocks from past workouts
  ("puzzle pieces").
- **Learn each exercise**: muscles highlighted on a male or female body, written steps, and an animated demo.
- **Log every set** (weight in **lb**, reps, supersets) and see what you did last time.
- **Train with friends**: a friend can join part of a workout, and each person's weight and reps are saved side by side.
- **Look back**: a month calendar, a whole-year view of every day you trained, and any past day in full detail.
- **See progress**: charts of estimated max, top weight and reps; sets per muscle, and every workout for a muscle
  by month and week, back to the first one; personal records.
- **Time a workout**: a rest timer between sets, a count-down / count-up timer on any exercise, and an estimate of
  how long the workout takes (then the real time at the end).
- **Tag the day** (Leg day, Push day, HIIT…) and build **HIIT** blocks (rounds × work / rest).
- **Make plans**: strength goals (DB press 25 → 75 lb), body-weight goals, fitness goals, custom goals.
- **Send a workout** (was Coach mode): anyone builds a workout (or several to choose from) for a day, with optional
  meals, and sends it "From Lamar" / "From Coach Lamar" / any name; the receiver sees it on Home and the calendar as
  Pending → Accepted → In progress → Completed, and can pick or mix the pieces.
- **Learn**: free, plain-words lessons for people new to the gym: why each workout, which muscles, building muscle,
  toning, fat loss, body types, nutrition, recovery, myths, with links to free trusted sources.
- **Accounts**: sign up / sign in with Google or email; an admin manages users and uses the app too.
- **Keep a journal** per day: sleep, body weight, how you felt, meals (named, timed, all optional), notes.

Units: **pounds (lb) everywhere.** Weights display as whole numbers ("225 lb"). **No "volume" (sets × reps × lb)
anywhere** (owner, Dec 8): it isn't something we track. Bodyweight exercises show "body" instead of a weight; bands show the band ("heavy band", "light band").

---

## 2. Look (design tokens)

**Black + neon green** (picked Dec 8 from four options; the options board is artboard 11). Dark theme only, one
green highlight color. In this file "green" means `accent` #B7F43C unless a hex is given.

### Name and logo
**GIDDIT** ("get it"), top-left on the home screen (mobile). Wordmark: "GIDDI" in Space Grotesk 800, 26px,
letter-spacing 0.02em, `text` color, followed by a **T drawn as a racked barbell**: a 28×24 SVG (viewBox 0 0 30 26):
upright post `rect x13 y7 w4 h19` in `text`; J-hook `rect x10 y6 w10 h3` in `text-muted`; bar `rect x1 y3.5 w28 h2.6
rx1.3` in `text`; plates in `accent`: big `x2 y0 w3.4 h9.6` and `x24.6 y0 w3.4 h9.6`, small `x5.6 y1.4 w2 h6.8` and
`x22.4 y1.4 w2 h6.8`. The T sits on the baseline, 4px up, tucked 1px left. role="img", aria-label "GIDDIT".

### Colors
| Token | Hex | Used for |
|---|---|---|
| `bg` | `#0A0C0A` | Page background |
| `surface` | `#151915` | Cards, round icon buttons, unselected chips |
| `surface-2` | `#212721` | Inner fields, secondary buttons, unselected day squares, tags |
| `surface-3` | `#363E36` | Selected segment in a segmented control; dashed border; future/empty progress bars |
| `tabbar` | `#0F120F` | Bottom tab bar, text input background |
| `border` | `#2A312A` | Chip/input borders |
| `divider` | `#262D26` | Lines between exercise rows; tab bar top line `#222822` |
| `text` | `#F1F5EE` | Main text |
| `text-2` | `#D6D9DE` | Chip text, body paragraphs |
| `text-muted` | `#9AA396` | Labels, secondary lines |
| `text-faint` | `#8A9099` | Tab labels, weekday letters, chart axes |
| `accent` | `#B7F43C` | THE highlight: done days, primary buttons, selected chips, chart line, active tab |
| `accent-hover` | `#C9FF66` | Link hover, tip text |
| `on-accent` | `#0C1400` | Text on green |
| `accent-soft-bg` | `#26330F` | Background of green tags ("From Wed, Nov 25") and the tip box |
| `accent-border` | `#3A4A1C` | Border of "featured" cards (today's plan, selected day, linked workout) |
| `accent-dim` | `#7FA82A` | Secondary muscles on the body map |
| `friend` | `#5BA8FF` | The friend / second person, second block stripe |
| `friend-text` | `#8FC3FF` | Text in blue tags ("Superset", "MARCUS") |
| `friend-bg` | `#16243A` | Background of blue tags |
| `friend-border` | `#22344D` | Border of the "together" card |
| `warn` | `#FF9F43` | "Pending" status, "behind plan", HIIT line, third block color |
| `up` | `#4ADE80` | "↑ 18.6% since Sep" growth text |
| `body-neutral` | `#4A4F57` | Body-map parts that are not worked |

Rule: you = green, friend = blue (they differ in lightness too, so they can be told apart without color vision).

### Colour coding (keep: owner, Dec 8)
The owner likes the colour coding and wants it kept everywhere. Things of a different kind get their own colour,
always with a dark tint background and the bright colour for text, edges and stripes:
- **Options / puzzle pieces** (3.14): A green `#B7F43C`, B blue `#5BA8FF`, C orange `#FF9F43`, D pink `#F38BD4`.
  A piece keeps its source colour wherever it goes (My mix, My days).
- **Blocks in a workout**: stripe colour by position, same order as above.
- **Muscles on body maps**: main = red (`#FF8A5C` → `#D42E17`), helpers = orange (`#FFD0B0` → `#F08A5C`).
- **Lesson topics** (3.17): Basics green `#B7F43C`/`#26330F`, Muscles blue `#5BA8FF`/`#16243A`, Goals orange
  `#FF9F43`/`#3A250F`, Body types pink `#F38BD4`/`#2A1527`, Nutrition yellow `#FFD84D`/`#332A0C`, Recovery purple
  `#A98BFF`/`#221A3A`, Myths teal `#4FE0C2`/`#0F2E28`.
- **People**: anything sent by someone else is friend-blue.
New kinds of things should get a colour from this set before inventing a new one.

### Theme colour (owner, Dec 8; try it: artboard 19)
Each person can change the app's main colour (`accent`) to any colour. Green is the default. Everything that uses
`accent`, `accent-text`, `accent-soft` and `on-accent` follows it: buttons, done days on the calendar, checkmarks,
progress bars, the active tab, the "I" in the logo, the avatar.
- All four are made from one **hue** (0–360), **strength** (saturation 0–100; 0 = grey) and **brightness**
  (lightness 45–75):
  accent = hsl(h, s, l); accent-text = hsl(h, min(100, s+5), min(82, l+10)); accent-soft = hsl(h, 0.45·s, 13%);
  on-accent = hsl(h, s, 5%) (near-black) when the accent's relative luminance is above 0.18, else white.
- **Quick picks** (h, s, l): Green 80/89/60 (#B7F43E ≈ the brand green), Pink 322/85/68, Purple 268/85/68,
  Blue 212/95/62, Teal 168/70/55, Orange 28/100/60, Red 2/90/62, Gold 46/95/55, Ice 195/60/72, Grey 0/0/68.
- Screen (opened from the rainbow-ring button on Home, next to Send): a live mini Home preview, the **quick-pick**
  circles, **Colour strength** (Grey → Bold) and **Brightness** (Deeper → Brighter) sliders, **Use this colour**
  (→ "Saved ✓ Pink is your theme") and **Back to GIDDIT green**. Nothing else (the free rainbow slider and hex code
  were removed, owner Dec 8): people pick a quick pick, then fine-tune it with the two sliders.
- Saved on the user (synced across devices). Applied with CSS variables / theme tokens so it changes instantly.
- **Colours that carry meaning do not change with the theme**: options A/B/C/D, muscle highlights (red/orange),
  lesson topics, friend-blue, status chips.

### Delete only from Edit (owner, Dec 8)
Nothing is deleted with a single tap. Blocks, exercises, workouts and plans have an **Edit** (or ⋯) first; delete
lives inside it as "Delete…", and then asks "Keep it / Yes, delete" inline. Small list items (a meal) can be removed
with × only because they come back with **Undo**.

### Type
- **Headings and big numbers:** Space Grotesk, weight 600.
- **Everything else:** Inter (400 / 500 / 600 / 700).
- Sizes: screen title 22–28px; card title 15px bold; body 14px; secondary 12–13px;
  **label** = 11px, weight 600, UPPERCASE, letter-spacing 0.06em, color `text-muted`.
- Stat numbers: 18–22px Space Grotesk; the unit ("lb") smaller (12px) in `text-muted` where it sits beside the number.

### Shape and spacing
- Screen padding: 20px left/right, 20–24px top; 100px bottom on screens with the tab bar.
- Gap between sections: 14–16px. Gap inside cards: 8–12px.
- Card: `surface`, radius **18px**, padding 16px.
- Buttons: primary height 48px, radius 14px; small buttons 34–40px, radius 10–12px.
- Chips/pills: fully rounded (999px), height 34–36px.
- Day squares: radius 10px.
- Minimum tap target 44px for anything you press often.
- No emoji in the interface; icons are simple line icons, 2px stroke (home, dumbbell, calendar, chart line, book).

### Shared pieces
- **Card** as above. A "featured" card adds a 1px `accent-border`.
- **Label**: the uppercase 11px label style.
- **Chip** (toggle): unselected = `surface` bg, `border` border, `text-2` text. Selected = green bg, green border,
  `on-accent` text, 13px weight 600.
- **Segmented control** (Month/Year, Male/Female): pill track `surface-2` (or `surface`), selected option green
  with `on-accent` text, others transparent with `#C9CDD3` text. The Progress tabs are the exception: selected =
  `surface-3` with white text (so the chart's green stays the only green there).
- **Block card**: a card with a **6px colored stripe on the left** (green for the first block, blue for the second,
  then repeat), block name bold 15px, an optional tag on the right, then exercise rows. Each row: exercise name on
  the left, "3 × 10 · 50 lb" in `text-muted` on the right, a divider line above.
- **Tags**: 11px, weight 600, radius 6px, padding 4×8. Green tag = `accent-soft-bg` + `accent`. Blue tag =
  `friend-bg` + `friend-text` (used for "Superset").
- **Round back button**: 44px circle, `surface`, left chevron.
- **Bottom tab bar** (84px tall, `tabbar` bg, top border): Home · Workout · Calendar · Progress · Journal. Icon 22px
  above an 11px label. Active tab green, others `text-faint`. Shown on Home, Builder, Routines, Calendar, Progress,
  Journal. Not shown on Exercise or Past Day (those are detail screens with a back button).

---

## 3. Screens

Screen width is 390px (iPhone). Screens scroll when content is longer than the phone.

### 3.1 Home (tab: Home): this week first (changed Dec 9, v7.14)
Top to bottom (board height 1420):
1. **GIDDIT logo** top-left. Top right: **Send** pill (→ 3.13), rainbow-ring **Theme** button (→ Theme colour), and the
   green avatar with your initial; it opens **Profile + settings** (3.22). For an admin it carries a small **ADMIN** badge, and Admin (3.16) is a row in Profile.
2. **This week card** (owner, Dec 9: 7 days, not the whole month): "This week" and "2 of 7 days done", then one row of
   the 7 days of the current week (Mon-first, or Sun-first if Profile says so). Only two kinds of
   day: **Done** = filled green, **Coming up** = green 2px outline (whether you made it or someone sent it). Today =
   white outline; the selected day = blue ring. Legend: Done · Coming up · "Tap a day".
   **Tapping a day** shows that day under the grid: "Tue, Dec 8 · Today · 2 workouts", one row per workout with its
   name, a **source chip** ("You made it" green-soft, or "From Coach Andre" friend-blue), its state (Done, In
   progress, Coming up, Waiting for you to accept, Pick 1, 2 or 3, or mix them) and an action (View → Past Day,
   Continue/Open → 3.10, Review, Pick → 3.14). An empty day says "Nothing on this day. Plan a workout ›".
   At the bottom of the card, a full-width **Show calendar ›** button → the full Calendar (3.5) for other weeks.
3. **No Build a workout button on Home** (owner, Dec 8): building lives in the Workout tab only.
4. **Sent to you** folds up: a single row (blue left border) "Sent to you [3]" with "2 need you: accept, pick or mix"
   (or "All accepted") and a chevron; closed by default. Opening it shows the cards as before: "From <name>", name,
   when, status chip, optional 🍽 meals line, and Add to my calendar / Pick or mix / Start / Continue.
5. **My goals**: header link "+ New goal · See all" (→ 3.12), then the Weight and Strength cards.
6. **Learn card** (→ 3.17).
7. Tab bar.

### 3.2 Workout builder (tab: Workout)
1. Back button, label "BUILD A WORKOUT · WED, DEC 9" (the day it's planned for), title "Chest + Arms, legs to finish".
2. **Body parts** chips (multi-select toggles): Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Full body.
   Example selected: Chest, Arms, Legs.
3. **Equipment I have today** chips (multi-select): Dumbbells, Kettlebell, Barbell, Bands, Machine, Cable,
   Bodyweight. Example selected: Dumbbells, Bands, Bodyweight. The exercise picker only suggests exercises that use
   selected equipment.
4. "YOUR BLOCKS" label, "Tap an exercise to change it" hint on the right. Each block header has ↑ ↓ (reorder) and × (remove).
5. Block cards (see Shared pieces). Example:
   - **Chest** (green stripe), tag "From Wed, Nov 25" (it was plugged in from that day): Dumbbell chest press
     3 × 10 · 50 lb; Incline dumbbell press 3 × 10 · 40 lb; Push-ups 2 × 20 · body.
   - **Arms** (blue stripe), tag "Superset": Hammer curl 3 × 12 · 30 lb; Band triceps pushdown 3 × 15 · heavy band.
6. **+ Add a block (pick body part)**: 52px button with a 2px dashed border.
7. **Plug in a past block**: three cards in a row, each = block name, date + exercise count (or "with Marcus"),
   "+ Plug in" in green. Examples: Legs · Nov 18 · 4 ex; Back + Shoulders · Nov 17 · 5 ex; Squats · Dec 6 · with Marcus.
8. Two buttons: **Save as routine** (`surface-2`) and **Start now** (green).

Behavior:
- Chips toggle on tap (working in the preview).
- Plugging in a block **copies** it, with the same exercises, weights and reps as last time, and tags it "From
  <date>", with the line "Plugged in. Tap any exercise to change sets, reps, weight or make it timed." The copy is
  fully editable without changing the original day (changed Dec 8, try it on artboard 2):
  - Every exercise row is a button (summary "3 × 10 · 50 lb", a Timed tag when timed, › that turns down). Tapping
    opens an editor under it: **Reps | Timed** switch (Timed starts at 45 s, Reps at 10), **Sets** (− n +, 1–10),
    **Reps** or **Seconds**, **Weight (lb)** (number, or text like "heavy band"; empty = body), **Rest between sets**
    (No rest timer … 5 min), and **Duplicate**, **Remove**, **Done**.
  - Plugging in opens the first exercise's editor straight away. Removing the last exercise removes the block.
  - Under the blocks: "N exercises · N sets · about N min with rests".
- Build from scratch (3.9) rows also have a small **Reps | Timed** switch next to the name (not on HIIT rows).
- Blocks can be dragged to reorder and swiped/removed.
- Two or more exercises can be grouped as a superset; the block shows the blue "Superset" tag.
- Suggestions under "Plug in a past block" are past blocks that match the selected body parts, newest first.

**Changes Dec 8 (v5)** (artboard 2):
- Top card **"Not sure what to do? Build my week"** (→ 3.18).
- **Kind of training** chips: Strength, HIIT, Cardio, Stretch, Pilates, Yoga, Boxing, Kickboxing (multi-select).
- **Equipment**: Dumbbells, Kettlebell, Barbell, Bands, Machine, Cable, Bodyweight, Mat, then "+ 17 more: boxing,
  Pilates, ropes…" which shows Jump rope, Battle ropes, Boxing gloves, Hand wraps, Focus pads, Heavy bag, Kick pads,
  Shin guards, Pilates ring, Reformer, Foam roller, Yoga blocks, Medicine ball, Pull-up bar, Bench, Treadmill, Bike.
  Under it "Something else? e.g. sandbag, sled" + **Add** makes a custom chip (saved for that person).
- **Blocks have no ×**. Each block header has **Edit**; Edit shows "Move this block ↑ ↓" and "Delete this block…",
  which asks "Delete the Chest block and its 3 exercises? You can't undo this. Keep it / Yes, delete". In an
  exercise's editor the button is "Delete…" with the same inline confirm.
- **Plug in a block** has three tabs: **Ready-made** (Beginner push, Beginner pull, Beginner legs, HIIT finisher,
  Boxing basics, Stretch + Pilates: for people who don't know what to build), **My routines** (Push day A, Leg day,
  Kickboxing conditioning…) and **A past date** (a date picker, then that day's blocks). Each row: name, a badge
  (Ready-made green / Routine blue / Past day orange), what's in it, **+ Plug in**. Plugged blocks stay editable.
- **Save as routine** opens a card: name, "Just save it" or "Put it on a date" (date + Just once / Every week),
  Save → "Saved ✓ <name> · Planned for Tue, Dec 15, then every week. It shows as Coming up on your calendar; start,
  pause, finish, mark incomplete or delete it from that day."

### 3.3 Exercise how-to and logging (no tab bar)
1. Back button, label "EXERCISE 3 OF 6 · CHEST", title "Push-ups".
2. **Animated demo** area: 16:10, radius 18px. Plays the full movement from standing: Stand → Kneel → Plank →
   Lower → Push up, looping.
   **3D version (shown Dec 8, owner asked for better-looking animations):** a real-time 3D figure (three.js on the
   web; the same scene in react-three-fiber / expo-gl on the phone). Look: dark floor with a faint grid, a green
   ring and a mat; a smooth grey muscular figure (`#8D948D`, slightly glossy) lit by a white key light and a green
   rim light; the **main muscle glows red** and **helpers glow orange** (same colours as the body map), brighter as
   the move gets harder (bottom of the push-up and the way up), with a soft red light spilling on the floor and a
   gentle bloom. The camera slowly circles and can be dragged to any angle and pinched to zoom. A floating label
   shows "PUSH-UP · REP 3", the current cue in green ("Lower slowly · 2 sec", "Chest near the floor", "Push up · 1
   sec", "Arms straight · breathe") and "● Main: chest ● Helps: shoulders, triceps". Tempo: 2 s down, 0.4 s hold,
   1 s up, 0.6 s top. Hands stay planted (arms solved with 2-bone IK, elbows back at about 45°).
   For the real app the figure should be a proper rigged 3D body (license a rigged anatomy model or commission
   one, glTF), with each exercise as a short animation clip; until then the primitive-shape figure from the demo
   is fine. Fallback with no 3D: the start and end photos from free-exercise-db, flipped.
3. A 5-part progress bar under it (green = phases played so far), with the phase names below in 11px.
4. **Muscles worked card** (changed Dec 8: anatomical, like a muscle chart, not blocky): **Front** and **Back**
   figures side by side on a dark radial grey panel. Each is a grey muscular human (gradient `#9BA19B` → `#5E655E`,
   muscle outlines drawn in darker grey) with every muscle group as its own shape: front = traps, shoulders, chest,
   biceps, triceps, forearms, abs, obliques, quads, adductors, knees, calves; back = traps, shoulders, lats, triceps,
   forearms, lower back, glutes, hamstrings, calves. Muscles are drawn for one side and mirrored. **Main muscle =
   red** gradient with a soft glow, **helpers = orange**, the rest grey. A **Male / Female** switch swaps the shape
   (female: narrower waist and shoulders, wider hips). Under it, legend chips ("● Chest · main", "● Shoulders",
   "● Triceps"); tapping a chip shows only that muscle lit. A "Try it: light up any muscle group" row lets you
   ~~"Try it: light up any muscle group"~~ row removed (owner, Dec 8). Then "Equipment: bodyweight".
   The figures are our own drawing (never copy a reference chart). For a richer look later: renders from an
   open anatomy model (Z-Anatomy / BodyParts3D, CC-BY-SA: credit them) or licensed art.
   The user's choice of Male/Female should be remembered from their profile.
5. **How to do it** card: numbered green circles 1–4 with one sentence each:
   1. Hands on the floor a little wider than your shoulders.
   2. Step back into a plank: straight line from head to heels.
   3. Lower until your chest is just above the floor, elbows at about 45°.
   4. Push the floor away until your arms are straight. Breathe out on the way up.
   Then a tip box (green-soft bg, green text): "Tip: control the way down. Don't let your hips sag."
6. **Log sets** card: label left, "Rest 1:30" right. A table: SET | LAST TIME | LB | REPS | ✓.
   "Last time" shows what was done in the same set number the last time this exercise was logged ("body × 18").
   LB and REPS are input boxes prefilled from last time; the ✓ box turns green when the set is done.
   Button: "+ Add set · mark as superset".

Behavior: ticking a set starts the rest timer. Finishing the last set moves to the next exercise in the workout.
**Log sets, changed Dec 8 (v5)**: the header shows "Rest 1 min 30 · Bodyweight" and an **Edit** button. Each set
row has editable LB and REPS boxes and a ✓. Edit opens: Sets −/+, **Rest between sets**, **Equipment** (list +
"Other…" with a text box), **Superset** (No superset / another exercise in this workout; shows a blue "Superset
with Plank: do one set of each, then rest" line), and "Delete this exercise from today…" with Keep / Delete. Under
the sets: **+ Add set** and **+ Add exercise after**.

### 3.4 Workout tab (changed Dec 9, v7.13: workouts first; Dec 10, v7.37: shelves, body part drop-downs, workout queue — see Change log)
Our own art: a colour wash per category plus our 3D figure doing the category's move (no photos).
The app acts as a personal trainer: every ready-made workout fits every person.
1. Title **Workouts**; search (→ Exercise library 3.24), bookmark (shows Saved), **+** (→ Builder).
2. **Continue** card while a workout is running or paused.
3. **Today's pick for you**: one ready-made workout chosen from what you enjoy and your goals (Welcome), not the
   same category as your last workout, the ones you've done least first; recovery (Mobility / Yoga) after 3 days in a
   row. Same pick all day.
4. **View all** → All workouts: category chips, filters (No equipment / At home / Full gym, ≤ 25 / 30–45 / 45+ min,
   Low impact), rows: thumbnail, category tag, name, then chips (minutes, level, equipment, Low impact), bookmark.
5. **Browse by category**: full-width cards: HIIT, Strength (home: dumbbells, kettlebell, bands, bodyweight),
   Gym (was For the Gym), Running, Cross-Training (boxing, kickboxing, athletic drills, engine work; replaced Boxing Dec 9),
   Yoga, Pilates, Mobility & Recovery. Three workouts each to start (see docs/TRAINING_PRINCIPLES.md §7). Each opens its list (step 4, one
   category, big header card).
6. **Your workouts** (big tiles, Dec 9): a sideways row of big square tiles (164 px, a colour wash with a big white
   icon), the name in bold and the count underneath: **Saved**, **All workouts** (→ View all), **Scheduled**,
   **Completed**, **Made by me**, **Programs** (→ 3.19), **Build your own** (→ 3.9). Tapping Saved / Scheduled /
   Completed / Made by me rings the tile in lime and opens its list below, scrolled into view (as before: 3 then Show
   all, sort chips, Achievements link); tap again to close.
7. **Ready-made workout page** (our own layout, Dec 9): big colour card with the figure, back, bookmark; the category
   as a small coloured tag, then the name (no minutes in the title); a **stat strip** (Time · Level · Equipment); icon
   rows for focus, equipment detail and format; the description; **Fitted to you** (Beginner / Intermediate /
   Advanced, starts at Profile level; **Easy on joints**: jumping and running swapped for low-impact moves, remembered,
   on by default at 65+; **Short on time**: fewer rounds, shorter warm-up and cooldown); **The plan**: numbered
   sections (Warm-up, each circuit with a lime "N ROUNDS" badge, Cooldown), each line = move name, grey note, and the
   amount as a pill on the right (×10, 0:45), then "Rest, then go again"; Coach tips; sticky **Plan** and
   **Start · N min**. Start: circuits become supersets, Warm-up / Cooldown → the Warm-up and After lists. Pages show
"Done 3×, last Dec 2". Content: `src/lib/content/library.ts` (30 workouts).

### 3.5 Calendar (tab: Calendar)
1. Title "History", top right a **Month / Year** switch (working in the preview).
2. **Month view**: "December 2026" + "7 workouts" (green). Weekday headers Mon–Sun. A 7-column grid of 40px
   squares, Monday first, blank cells before the 1st. Trained days = green, bold, dark text. Other past days =
   `surface` with `text-2`. Future days = dimmer text (`#5C626B`). Today has a white 2px outline.
   Tapping a trained day opens that Past Day. Under the grid, a featured card previews the selected day
   ("SUN, DEC 6" / "Back + Shoulders, squats with Marcus" / "1h 12m · 18,940 lb · 214 reps · journal entry").
   Swipe or arrows to go to earlier months, back as far as the first workout.
3. **Year view**: three stat cards: **2026** "N days lifted", **Best run** "7 days in a row", **Now** "4 day streak".
   Then 12 rows, one per month (Jan–Dec): a 3-letter month name, then one small square (14px tall, radius 2px,
   2px gaps, stretched to fill the row) for each day of that month. Trained = green, past untrained = `surface-2`,
   future = `#15171A`. Footer: "Each square is a day. Tap a month to open it."
   A year picker for earlier years (like "Multi-year" in the reference) is planned.

### 3.6 Past day (no tab bar)
1. Back button (→ Calendar), label "SUN, DEC 6 · 6:10 PM" followed by the **kind-of-day tag** ("Pull day", green tag), title "Back + Shoulders", **Repeat** button
   (copies this workout into the Builder).
2. Three stat cards: Duration 1h 12m, Sets 21, Reps 214.
3. Block cards with exactly what was done (sets × reps · weight), supersets tagged "Superset ×2" (blue).
   Example: Back (Dumbbell row 3 × 10 · 55 lb; Lat pulldown (cable) 3 × 12 · 120 lb), Shoulders (Dumbbell shoulder
   press 3 × 10 · 35 lb; Lateral raise 3 × 15 · 15 lb; Band face pull 3 × 15 · light band).
4. **Together card** (blue border): two overlapping avatars (green "You", blue initial), title "Squats together",
   line "Marcus joined for the last block". A comparison table, columns: exercise name | YOU (green) | MARCUS (blue):
   - Sets × reps: 3 × 5 | 2 × 10
   - Weight: 225 lb | 185 lb
5. **Workout notes** card: free text.
6. **Journal that day** card: pills (Sleep 7h 20m, Energy 4 / 5, Woke up sore), "Open" → Journal for that day.

### 3.7 Progress (tab: Progress)
0. (v7) Next to the title: an orange pill "5-day streak · Achievements ›" (→ 3.20). Under it a row "November
   report: your best month yet · Open ›" (→ 3.25), shown once a month has ended.
1. Title "Progress". An exercise picker (48px button with a down chevron): "Barbell back squat".
2. Chart card: segmented tabs **Est. 1RM / Top weight / Reps** (working in the preview). A line chart (green 3px line,
   dots at each workout, dashed grid lines, top and bottom values labelled, months Sep–Dec along the bottom).
   Below: "↑ 18.6% since Sep" in green on the left, "latest 255 lb" on the right.
   Est. 1RM = estimated one-rep max (use the Epley formula: weight × (1 + reps / 30)).
3. **Sets per muscle · December** ("Tap one to see every workout" on the right): one row per muscle: name, a green
   bar scaled to the largest, set count, and a › that turns down when open. Example: Back 22, Chest 18, Legs 16,
   Shoulders 14, Arms 12, Core 6. **Tapping a muscle** (tap again to close; one open at a time, Legs open by default)
   opens its full history under the bars:
   - Title "Every leg workout" (plural muscle names lose the s), line "26 workouts since Sep 5, your first · tap a
     day to open it".
   - An **exercise dropdown**: "All" plus every exercise ever done for that muscle (e.g. Barbell back squat, Romanian
     deadlift, Walking lunge, Barbell hip thrust, Goblet squat). Picking one narrows the list to days with it and
     the title becomes the exercise name.
   - **Months**, newest first, as 38px bars "December 2026 · 2 workouts ▴". The current month starts open; tap to
     open/close others. Inside: **weeks** ("WEEK OF DEC 7", green 11px caps, weeks start Monday), then one row per
     workout: a date box (MON / 7), workout name, and that muscle's exercises from it in one line ("Barbell back
     squat 3×5 · 215 lb · Romanian deadlift 3×8 · 155 lb"), ›. Each row opens that day (Past Day 3.6).
   - The oldest one gets a green tag **"First leg workout"** (or "First time" when one exercise is picked), so the
     history visibly reaches back to day one.
4. **New personal records**: "5 this month" (green), then rows: exercise | record (e.g. "225 lb × 5", "20 reps").

### 3.8 Journal (tab: Journal) (changed Dec 8, v5)
1. Label "JOURNAL", title = the date ("Tue, Dec 8"), **Save** (→ "Saved ✓"). Tabs: **Today's entry | All entries (5)**.
2. **From your workout** card (purple left border): "From your workout · saved when you finished", the feeling emoji,
   "Legs + Core · 52 min · Leg day", the note written at the end of the workout, "Linked to this workout · tap to
   open it". Every entry written at the end of a workout lands here automatically, tied to that date and workout.
3. **Sleep last night** and **Body weight** side by side.
4. **How I felt waking up**: 1–5, "Drained" → "Great".
5. **Meals, simplified** (owner, Dec 8): label "MEALS · All optional". Each meal is one row: a category chip
   (🍳 Breakfast, 🥗 Lunch, 🍽 Dinner, 🥜 Snack, ☕ Beverage; Beverage in friend-blue, the rest green-soft), an
   optional time, × (removing shows "Breakfast removed · Undo"), and "What did you have?" (Beverage: "What did you
   drink? e.g. tea, coffee, shake"; Snack: "e.g. a handful of nuts"). Breakfast is there to start. Under them, **+ Add
   more** with five dashed buttons, one per category. No Ate / Drink only / Skipped and no custom names any more.
   The Send-a-workout meals use the same five categories.
6. **Anything else about today** text box.
7. **All entries**: filters All / With a workout / Notes only; one card per day: date, feeling emoji, a purple
   "🏋 Pull day · 58 min" chip when linked, the note, and "3 meals · slept 6h 45m". Tap → that day's entry.
   "+ New entry for today". An entry can exist with no workout.

### 3.9 Build a workout from scratch (try it on the canvas: artboard 9)
The simple menu for building a workout with no routine to start from. Every control works in the preview.
1. Back button (→ Routines), label "NEW WORKOUT · FROM SCRATCH", and the workout name as a text box you type in
   (placeholder "Name this workout").
2. **What kind of day?** chips (one picked, green when on): Leg day, Push day, Pull day, Upper body, Full body, HIIT,
   Cardio, Core, **+ Custom** (opens a text box: "e.g. Glute day, Deload, Mobility"; the chip then shows what you
   typed). This tag replaces "volume" as the day's headline: it shows on the workout, the past day and the calendar.
   Then the **1 · Add a block** card:
   - A **Body part dropdown** (Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Full body, **HIIT**) + green **+ Add block**.
     Adds an empty block of that body part at the bottom, opens its exercise picker, tag "New".
   - "or plug in a block you've done before": a **past-block dropdown** ("Legs · Tue, Nov 18", "Back + Shoulders ·
     Mon, Nov 17", "Squats with Marcus · Sun, Dec 6", "Arms · Wed, Nov 11") + **Plug in**. Copies that block with its
     exercises, sets, reps and weights; tag "From <date>" in green. Includes "HIIT finisher · Thu, Dec 3".
   - **HIIT blocks**: the three boxes become **Rounds** (− n +), **Work (sec)** and **Rest (sec)**; a new move starts
     at 4 rounds × 40 s work / 20 s rest. Under the block name, in orange: "Each move: work, then rest · about N min".
     HIIT exercises: Burpee, Jump squat, High knees, Mountain climber, Jumping jacks, Skater jumps, Plank jacks, Tuck
     jump, Kettlebell swing, Dumbbell thruster, Battling ropes, Jump rope, Box jump, Sprint (treadmill), Bike sprint,
     Rowing sprint.
3. **2 · Your blocks**: when empty, a dashed box: "Pick a body part above and press Add block. Blocks stack like
   puzzle pieces."
4. **Block = puzzle piece**: a card with a 6px left stripe and 3px top edge in the block's color, plus a rounded tab
   (34×18px) sticking up from its top-left, so stacked blocks look like they lock together. Colors go in order:
   green #B7F43C, blue #5BA8FF, orange #FF9F43, pink #F38BD4, then repeat. Header: body part, tag, × to remove the block.
5. **Exercise row** inside a block: name, equipment underneath, × to remove; then three controls in a row:
   **Sets** (− number +, 1–10), **Reps** (number box), **Weight (lb)** (number box). The weight box is empty with a
   hint "body" for bodyweight or custom exercises, "band" for bands. A new exercise starts at 3 × 10 and a starting
   weight by equipment: dumbbells 25, kettlebell 35, cable 50, machine 90, barbell 95 lb.
6. **+ Add exercise** (one block's picker open at a time) opens:
   - An **Equipment dropdown** ("Any equipment", Dumbbells, Kettlebell, Barbell, Bands, Machine, Cable, Bodyweight,
     Other) and a **search box** "Type an exercise…".
   - With nothing typed: up to 6 exercises for that block's body part (and equipment, if picked).
     Typing searches **all** exercises by name, still filtered by equipment. Each result: name · equipment, green +.
   - If what you typed isn't in the list: **"+ Make my own: “<text>”"** adds it as a custom exercise.
   - "Done adding" closes the picker.
7. **Summary bar** stuck to the bottom: "N exercises · N sets", and "<kind of day> · about N min with rests"
   (or "· add an exercise to start"), plus a green **Start** button. Estimate: per exercise, sets × reps × 4 s
   + (sets − 1) × 90 s rest + 60 s to set up; per HIIT move, rounds × (work + rest) + 30 s.

### 3.10 Workout in progress, completed, edit, delete (try it on the canvas: artboard 10)
One screen for a day's workout through its whole life. Every control works in the preview.

**States** (shown in a colored banner under the title, with a dot, a title, a line, and a clock on the right):
| State | Banner | Bottom button(s) |
|---|---|---|
| Planned | grey, "Planned for today", "N sets · about 39 min with rests", 0:00 | **Start workout** |
| In progress | green-soft bg, green dot, "In progress", "N of M sets · about 14 min left", live running clock | **Finish workout** |
| Completed | green bg #13281C, green dot, "Completed · saved", "Took 41 min · we estimated 39 min", total time | **Edit workout** |
| Editing a completed workout | blue bg #16243A, blue dot, "Editing a completed workout", "Changes save when you press Save changes" | **Cancel** (undoes every change since Edit) + **Save changes** |

Header: back button, today's date as the label ("TUE, DEC 8, 2026") followed by the kind-of-day tag ("Leg day"),
the workout name, and a red trash button on the
right: **Delete plan** (Planned) or **Delete workout** (any other state). Delete always asks first:
- Plan: "Delete this plan?" / "The plan comes off today. Your routines stay as they are." [Cancel] [Delete]
- Workout: "Delete this workout?" / "Every set, note and the calendar day for this workout will be removed. This can't
  be undone." [Cancel] [Delete] (red button #C62828).

**Finish** always asks: "Finish and save?" with "N sets aren't checked off. They'll be saved as skipped." (or "Nice
work. Every set is checked off.") [Keep going] [Finish & save]. Completed shows a summary card: Duration, Reps
(checked-off sets only), Sets done / planned.

**Time (added Dec 8).** Duration isn't something you set up front; the app estimates it and then shows what it
really took.
- **Estimate** = for each exercise: sets × (reps × 4 s, or the timed seconds) + (sets − 1) × its rest + 60 s to
  move to it; plus every warm-up / after item's minutes ("10 min" in its details). Shown in the banner (planned,
  minutes left while in progress, real time vs estimate when completed).
- **Rest between sets**: each exercise has a rest (Edit → "Rest between sets (starts when you check off a set)":
  No rest timer, 30 sec, 45 sec, 1 min, 1 min 30, 2 min, 3 min, 5 min). Defaults in the preview: goblet squat 2 min,
  lunge 1:30, plank 1 min. It shows in the summary ("· rest 2:00").
- **Checking off a set starts the rest countdown by itself** (only while In progress), labelled "Rest · then set 3
  of Dumbbell goblet squat" or "Rest · next: Walking lunge". After the last set of the last exercise there's no rest.
  A timed set that finishes on its own starts the rest too.
- **⏱ button** on every exercise card (next to ⋯, while In progress) and a dashed **"⏱ Timer: count down or up for
  anything"** button under the banner. Both open a small panel: **Count down | Count up** switch; for count down,
  presets 30 s, 45 s, 1:00, 1:30, 2:00, 3:00, 5:00 (starts on that exercise's rest); **Close** and **Start**.
  Note: "The timer runs in GIDDIT and buzzes when time's up. In the phone app it keeps going with the screen locked."
- **Timer strip**: one timer at a time, shown full-width at the top of the bottom bar: label (11px caps), big time
  (24px), then **−15** / **+15** (count down only), **❚❚ / ▶** pause-resume, **Skip** (count down) or **Stop**
  (count up). At 0:00 the strip turns solid green, says "Time's up · <next thing>", and the button becomes **Done**.
  Starting another timer replaces the current one; Finish clears it.
- We don't hand off to the phone's own Clock app: iPhone apps can't start the Clock timer, so GIDDIT keeps its own
  (in the native app: a local notification + vibration at 0:00 so it works when the phone is locked).

**Warm-up** card (above the exercises) and **After the workout** card (below), same layout:
- Title, "N of M done" on the right. Each item: a check box (green when done, name crossed out), name, details line
  (e.g. "10 min · running", "10 min · band, arms + legs"), and ⋯ with **Edit** (name + details text boxes),
  **Move to after** / **Move to warm-up** (e.g. you didn't stretch first, so it moves to after), **Remove**.
- Quick-add chips. Warm-up: Treadmill (10 min · running), Bike (10 min), Stretching (10 min · bodyweight),
  Jump rope (5 min). After: Stretching (10 min · rope), Protein shake, Smoothie, Foam roll (5 min).
- A text box to type anything ("Rowing 5 min", "Sauna 15 min") + **Add**. Full freedom: anything can be added,
  renamed, moved or removed, and checked off whenever it happened.
- Warm-up and after items can be checked off before pressing Start.

**Exercises** grouped by body part (colored uppercase heading per block, same color order as the builder).
Each exercise card:
- Name; a tag **Reps** (grey) or **Timed** (blue); summary "3 × 10 reps · 35 lb · 2/3 done" or "3 × 0:45 · body · 0/3".
  The card gets a green-tinted border when every set is done.
- One row per set: "Set 1", the target ("10 reps · 35 lb" / "0:45 · body"), and a 40px check button. Tap to check
  off (green ✓, text crossed out); tap again to undo.
- Timed sets also get a **▶** button: it counts down ("0:32 left") and checks the set off by itself at 0:00.
  Tapping ✓ while it runs stops it and checks it off early.
- **+ Add set** under the sets.
- ⋯ menu: **Edit**, **Duplicate**, **Remove**.
  - **Edit** opens: a Reps / Timed switch, Sets (− n +, 1–10, keeps sets already checked off), Reps or Seconds,
    Weight (lb, empty = body), **Done**. Switching to Timed starts at 45 seconds; to Reps, 10 reps.
  - **Duplicate** puts a copy straight under the original with no sets checked off and opens its Edit, so the same
    exercise can be done two ways: e.g. Dumbbell goblet squat, reps, 3 × 10 at 35 lb, and Dumbbell goblet squat,
    timed, 3 × 0:45 at 5 lb.
- Everything is editable while Planned, In progress or Editing; nothing changes while Completed until you press Edit.
- Checking off works only after Start (In progress or Editing).

Example in the preview: Warm-up: Treadmill 10 min (done), Stretching 10 min with band. Legs: Dumbbell goblet squat
3 × 10 at 35 lb (2 done), Walking lunge 3 × 12. Core: Plank, timed, 3 × 0:45. After: Protein shake.
"Start this demo over" (after deleting) resets it to the Planned state.

Data this adds: an exercise in a workout has a **kind** (reps or timed), a target (reps or seconds), weight, a
**rest** in seconds, and a done flag per set; a workout has a **state** (planned, in progress, completed), start and finish times; and a list
of **extras** (name, details, warm-up or after, done).

---

**Changes Dec 8 (v5)** (artboard 10):
- The trash icon in the header is gone. Under the status banner, a row of actions: **❚❚ Pause** (banner turns
  "Paused · the clock is stopped", yellow dot; button becomes **▶ Resume**), **Mark incomplete** (asks first; the
  sets done are saved and the day shows as incomplete, orange banner "Marked incomplete · 2 of 15 sets saved",
  button **Pick it back up**), and **Delete…** (asks first). A planned workout shows Start / Delete…; the lifecycle
  is Coming up → In progress ⇄ Paused → Completed, or Incomplete, or Deleted.
- Exercise ⋯ menu: **Edit**, **+ Add after**, **Duplicate**, **Remove…** (inline "Take X out of this workout? Keep
  / Remove"). **+ Add after** opens "Improvise: add an exercise right after X" with idea chips (Push-up,
  Bodyweight squat, Glute bridge, Band row, Mountain climber) or a typed name, then **Add 3 × 10**.
- The exercise editor adds **Equipment** (with Other… + text) and **Superset with** (No superset / any other
  exercise; picking one joins its superset or starts a new one, lettered A, B, C). Superset exercises show a pink
  tag "Superset A · with Dead bug".
- **Journal card at the end of every workout** (purple left border `#A98BFF`): "How did it go?" with five feelings
  (😫 Rough, 😕 Meh, 🙂 Okay, 💪 Strong, 🔥 On fire) and a notes box. While working out it says "Saves to your
  journal when you finish"; finishing saves it automatically if anything was written, and the done screen has
  **Save to my journal** → "Saved to Dec 8 ✓" + "Open today's journal ›". The entry is tied to the date and this
  workout.

### 3.11 Weight goal (try it: artboard 12)
1. Logo, **Edit goal** toggle, a Lifts | Weight segmented tab (Lifts → Progress).
2. Edit panel: start lb, target lb, months (1–12 select), and a plan line: lb per month / week / day and the end date.
3. Summary card: Start (Oct 1) / Now / Target (with end date), a progress bar, "% there", "N lb to go · N weeks
   left", and a pace message ("On track" in green, or "Behind plan by N lb" in orange).
4. Chart: weigh-ins (solid green) against the plan (dashed).
5. **Days / Weeks / Months** table: Plan, Weighed, vs plan (✓ when at or under plan, "+N.N" when over). Months are
   calendar months; each row compares the last weigh-in in it with the plan for that date.
6. **Today** card: weight box + Save ("Saved ✓"), "Diet lately" and "How I feel" text boxes.
Example: start 195 lb Oct 1, now 186.4, target 175 over 6 months (ends Mar 31).

### 3.12 My goals (try it: artboard 13; "+ New goal" on Home; was "My plans", renamed Dec 8)
1. Back, title "My goals".
2. **Set a goal** card (featured border): four type buttons **Strength / Weight / Fitness / Custom** with a hint line.
   - Strength: Exercise dropdown, **Now (lb)**, **Goal (lb)**, **Step (lb)** (default 5), **Over how long** (1–12
     months, each option shows its end date). Preview: "10 steps of 5 lb, one about every 3 weeks:" and a chip per
     step with its target date ("30 lb · Dec 26" … "75 lb · Jun 8").
   - Fitness: "What do you want to do?" (e.g. Push-ups in a row), Now, Goal, Unit (reps / minutes / miles / lb),
     Over how long. Preview: "About N more each week. Checkpoints:" with a chip every 4 weeks and the goal.
   - Weight: a button "Open the weight goal →" (3.11).
   - Custom: one text box "Your goal, in your words"; preview "Check in every week until <date>."
   - **Save goal** adds it to the top of the list below.
3. One card per plan: "STRENGTH · BY JUN 30", %, title ("Dumbbell bench press: 25 → 75 lb"), progress bar, a line
   ("Now 40 lb. Next: 45 lb, aim for Dec 22."), and for strength a **step ladder** of chips: done steps "✓ 25" (soft
   green), the current one solid green, later ones grey. Weight plans link to 3.11.

### 3.13 Send a workout (try it: artboard 14; everyone; was "Coach mode")
Renamed Dec 8: **anyone** can build workouts and send them to someone, who accepts them. Opened from the Send pill
on Home.
1. Back, "SEND A WORKOUT" (blue label), title.
   **Send it as**: chips **Lamar** (your name), **Coach Lamar**, **+ Custom** (a text box: "Trainer L", "Big Bro"…).
   A line under it: "They'll see **From Coach Lamar**". The choice is remembered for next time and can be changed
   per send.
2. Five numbered steps, each a card with a green number circle:
   1. **Who is it for?** chips: Everyone, then each friend (✓ when picked; Everyone toggles all). Under them,
      **Invite by email** (email box + Invite): sends an invite; the person gets the workout once they sign up.
   2. **Which day?** a date picker.
   3. **The workouts** (changed Dec 8): "Pick one, or several to let them choose. They can do one, two or three,
      on one day or spread out." A checkbox row per saved workout (Upper body: push, Legs + Core, Back + Shoulders,
      Full body, 30 min); the box shows the option letter in pick order (A, B, C, D) and the row "4 exercises ·
      option A"; a picked row lists its exercises. Then a **Let them mix pieces** switch (on by default): "They can
      take blocks from any option and build their own" / "They do the workouts as you built them". Then
      "+ Build a new one from scratch" (→ 3.9).
   4. **Meals for the day**: an on/off switch (on by default; off = "the member only gets the workout"). The same
      meal cards as the Journal: name, time, what to eat or drink, ×, and + Breakfast / Brunch / Lunch / Snack /
      Dinner / Other chips. All optional.
   5. **A note (optional)**.
3. **Send it to <names>** / **Send 3 options to <names>** (or "… to everyone"; greyed "Pick who it's for" or
   "Pick at least one workout"). After sending:
   "Sent ✓ It shows as Pending on Jordan's home screen."
4. **Sent workouts**: one card per send (blue left border): workout (or "3 workouts to choose from" with a line
   "A Upper body: push · B Legs + Core · C Full body, 30 min · mixing on"), day, the meals in one line ("🍽 Breakfast 7:30
   am: Oats + 3 eggs · …"), then a row per member with a status chip: Pending → Accepted → In progress → Completed
   (same colors as Home), and under the name what they chose, in green ("Picked: Legs + Core (Sat) · own mix of
   A + C (Fri)"). In the preview, tapping a chip steps to the next status.
**Receiver side**: a single workout appears on Home under "Sent to you" as Pending, "From <name>"; a send with options appears
as "3 workouts to choose from · This weekend · do 1, 2 or 3 · or mix the pieces", status **Your pick** (orange),
button **Pick or mix** (→ 3.14). For a single workout, "Add to my calendar" accepts it and
marks the day; starting it makes it In progress; finishing makes it Completed, and the coach sees each change.

### 3.14 Pick or mix workouts someone sent (try it: artboard 15)
1. Back, blue label "FROM COACH ANDRE · 3 OPTIONS", title "Pick or mix your workout", the coach's note in a blue box,
   and two help lines: **Whole workout**: "Do this one" adds it to your days (add two or three if you want).
   **Mix**: tap "+ Take this piece" on any block to drop it into My mix, then put the pieces in order.
2. **Each option**: a letter square in its color (A green, B blue, C orange), name, "3 pieces · 5 exercises · about
   33 min", and a **Do this one** button (outlined in the option's color; turns solid "✓ Picked"; tap again to
   un-pick). Under it, its blocks as **puzzle pieces** (knob on top, colored left/top edge, exercises listed), each
   with **+ Take this piece** (dashed) → "✓ In my mix" (tap again to take it back out).
3. **My mix** (dashed card): "3 pieces from 2 workouts · about 41 min". A name box ("Push + legs mix"). The pieces in
   order, each keeping its source color and "From A · Upper body: push", with **↑ ↓** to reorder and **×** to remove;
   each exercise inside has its own × (a piece with no exercises left disappears). **Add my mix to my days** moves it
   into My days as one workout and empties the mix. Empty state: "Pieces from different workouts snap together here."
4. **My days**: "3 workouts over 2 days". Grouped by day ("SAT, DEC 12 · 2 workouts · 61 min", green caps), and in
   each day by time of day. Each item: name, "Whole workout B · about 28 min" or "My mix from A + C · about 34 min",
   ×, and two dropdowns: **Day** (Fri Dec 11 … Tue Dec 15) and **Time of day** (Morning / Midday / Evening / Any
   time). Two or three in one day is fine; so is spreading them over days.
5. **Put them on my calendar** (greyed "Pick a workout or a mix first" when empty) → "On your calendar ✓ Coach Andre
   sees what you picked: Fri Push + HIIT mix · Sat Legs + Core + Upper body: push."
Estimate per exercise: "3 × 10" = sets × reps × 4 s + 90 s rests; "3 × 45 s" = sets × secs + 60 s rests;
"4 × 40 s on / 20 off" = rounds × 60 s; plus 60 s per exercise to set up.

### 3.15 Sign in / Create account (try it: artboard 16)
1. GIDDIT logo, "Train, track and share your workouts."
2. Tabs **Sign in | Create account**.
3. **Continue with Google** (white button, Google "G" logo) → "Signed in with Google ✓ Welcome, Lamar".
4. "or with email" divider. Create account: Name, Email, Password (Show / Hide). Sign in: Email, Password,
   "Forgot password?". Checks: email must look like an email; password at least 8 characters; errors in red under
   the box.
5. Forgot password: email box → "Check your email: we sent a link to reset your password."
6. Done states: a new account (email) → **Confirm my email ›** and Google → **Set up in 1 minute ›**, both to
   Welcome (3.21). Sign in → **Go to my calendar** (→ Home).
**App Store note**: an iPhone app that offers Google sign-in must, as far as we know, also offer **Sign in with
Apple** (App Store guideline 4.8). Add the Apple button above Google in the iPhone app; check the current rule
before submitting.

### 3.16 Admin (try it: artboard 17; admins only)
The admin uses GIDDIT like everyone else (link "You use GIDDIT too → My app") and also manages users.
1. Stats: **Users**, **Active this week**, **Workouts sent**.
2. **Invite by email**.
3. Search box and filters: All / Admins / Google / Email / Disabled or invited.
4. One row per user: name, email, tags (You, Admin, Google or Email, Disabled, Invited), last active. Tap to open:
   workouts logged, sent and joined counts; "Sends workouts as From Coach Andre"; **Member / Admin** switch (not for
   yourself); **Send password reset** (email users) or "Signs in with Google"; **Resend invite** (invited);
   **Turn account off / on**; **Delete** (asks to confirm).

### 3.17 Learn (try it: artboard 18; opened from the Learn card on Home)
For people new to the gym: why you do each workout, which muscles it hits, how to build muscle, tone, lose fat,
body types, nutrition, recovery. **All free.**
1. Back, "Learn", "Gym basics in plain words. All free."
2. **New to the gym? Start here** card (green): a 7-lesson starter path (Sets, reps and rest → Why you warm up →
   Form before weight → Progressive overload → How often to train → Why a push-up works your chest → How to build
   muscle), 7 progress bars, "2 of 7 read · about 15 minutes in all", button **Start / Keep going** opens the next
   unread lesson.
3. Search box ("protein, body types, chest…") searching titles, text and muscles.
4. Topic chips, colour coded (see Colour coding): All, Basics, Muscles, Goals, Body types, Nutrition, Recovery,
   Myths, ★ Saved (n).
5. **Lesson cards**: 4px left stripe in the topic colour, emoji tile, "TOPIC · 2 MIN READ · ✓ READ", title, one-line
   summary, + / −. Open: **Why it matters**, **Do this** (bullets), **Works these muscles** chips (red, → the
   exercise's muscle map), **Try these exercises** chips (→ exercise how-to), **Free reading** links (source tile,
   title, "CDC · free", ↗ opens outside the app), an optional pink honesty note, **Mark as read** and **☆ Save**.
5b. **Lamar's body-type guide** (owner's Gemini deck "Body Types, Training & Nutrition Guide", Dec 8), shown as a
   pink featured card under the starter path when the topic is All or Body types and nothing is searched:
   "GUIDE · FROM LAMAR", "Part 1 of 5", "Train smarter for your body type". **Highlight a type to compare** chips
   Ecto / Meso / Endo / All (not saved): the chosen type's row is highlighted pink, the others dimmed. Part chips: The 3 types · Build muscle · Lose fat · Macros · Eating habits, with ← Back / Next →.
   - **The 3 types**: Ectomorph "The hardgainer": narrow shoulders, long limbs, light joints; burns calories fast,
     even at rest; challenge: building muscle and keeping weight on; advantage: stays lean easily. Mesomorph "The
     natural athlete": broad shoulders, narrow waist; gains muscle fast, loses fat easily; watch out: extra
     calories still add fat. Endomorph "The powerhouse": wider hips, thicker joints, strong lower body; slower
     metabolism, more sensitive to carbs; builds muscle and power quickly; goal: steady calorie control and
     daily movement.
   - **Build muscle**: Ecto heavy compound lifts, 6–8 reps, long rests (2–3 min); Meso moderate-heavy, 8–12 reps,
     varied tempo; Endo full-body circuits, 10–15 reps, short rests (30–60 s). Tip: stop 1–3 reps short of failure,
     add a little each week.
   - **Lose fat**: Ecto 1–2 short cardio sessions a week, about 250 cal/day less, keep muscle; Meso 2–3 mixed
     sessions, about 400 less, conditioning plus lifting; Endo 3–4 HIIT sessions plus walks, about 500 less, high
     daily steps.
   - **Macros** (share of daily calories, stacked bar carbs yellow `#FFD84D` / protein `#FF8A5C` / fats
     `#5BA8FF`): Ecto 55/25/20, Meso 40/30/30, Endo 25/35/40. Tip: starting points, protein first.
   - **Eating habits**: Ecto 5–6 filling meals, whole-grain carbs; Meso every plate starts with lean protein, then
     vegetables and fruit; Endo most carbs around workouts, lots of fibre. Everyone: 0.7–1 g protein per lb
     (1.6–2.2 g/kg).
   - Last part ends with "Your body is a starting point. Consistency beats genetics." and **Ask Lamar for a 1-on-1
     goal check** (→ "Asked ✓ Lamar will set up your plan"; goes to the admin as a request).
   - Footer note: body types are a way to talk about shape, not a medical test; most people are a mix.
   - The deck's three photos came from other websites; don't use them in the app unless licensed.
5c. **Changes Dec 8 (v5)**:
   - The guide's chips are now "Highlight a type to compare" (Ecto / Meso / Endo / All). People are **not** asked
     to pick their own body type and nothing is saved about them (owner, Dec 8).
   - **Ready-made weeks by body type** ("For anyone"), pink cards under the guide: Ectomorph week (3 days: Mon Push,
     Wed Pull, Fri Legs; heavy 6–8 reps, long rests, little cardio, eat a bit more), Mesomorph week (4 days: Upper,
     Lower, Upper, Lower; 8–12 reps, 1–2 short cardio), Endomorph week (5 days: Full body, HIIT, Full body, Full
     body, HIIT; 10–15 reps circuits, short rests, daily walks). "Use this plan ›" → 3.18.
   - Cards say **Explore ›** (in the topic colour) instead of +; open cards say Close.
   - Under the topic chips: **Body part** (Any, Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Full body),
     **Goal** (Any, Build muscle, Lose fat, Get stronger, Tone up, Fitness, Recovery) and **Sort** (Beginner first,
     Quickest read, A to Z, Unread first). Each lesson carries body-part and goal tags.
   - "Push, pull, legs" lesson now explains each day: push = chest, shoulders, triceps (bench, push-ups, overhead
     press); pull = back, biceps, rear shoulders (rows, pull-ups, curls); legs = quads, hamstrings, glutes, calves;
     with a pointer to Build my week.
6. **Want a lesson we don't have?** box + Ask → "Thanks! “…” is on our list." (goes to the admin).
7. Footer: "Lessons are written by GIDDIT in our own words and checked against free public sources (CDC, NHS,
   MedlinePlus, MyPlate and others). They're general tips, not medical advice…"
**Lessons in the preview (27)**: Basics: Sets, reps and rest; Why you warm up first; Form before weight; Progressive
overload; How often should I train? · Muscles: Your muscle groups, front and back; Why a push-up works your chest;
Push, pull, legs · Goals: How to build muscle; What "toning" really means; Losing fat without losing muscle;
Stronger vs bigger; HIIT · Body types: The three body types (with the note that they're a way to talk about
shape, not a science test, and most people are a mix); Naturally lean (ectomorph); Naturally muscular (mesomorph);
Gains easily (endomorph) · Nutrition: How much protein (about 0.7–1 g per lb of goal weight); Carbs and fats are
fuel; Calories in plain words; Water; What to eat before and after · Recovery: Sleep is where you grow; Sore or
hurt?; Why rest days matter · Myths: Crunches burn belly fat; Lifting makes women bulky. Full text is in
`Learn.dc.html` on the canvas.
**Where content comes from (free only)**: we do **not** copy articles or auto-pull text from Google. We write our
own short cards from free public sources and link to them: CDC, US Physical Activity Guidelines (HHS), NHS Live
Well, MedlinePlus (NLM), MyPlate (USDA), ExRx.net, ACE Fitness blog, Examine (free pages), Sleep Foundation.
Check every link opens before launch (they couldn't be tested from the design session). Lessons live in the
database so the admin can add and edit them without an app update. Later: a "lesson of the day" on Home, and a
"Learn why" link on each exercise.

### 3.18 Build my week (try it: artboard 20; from the Builder's top card and Learn's plans)
A short consultation for people who can't build their own week. One page; the week builds live below the answers.
1. **What kind of week?** cards: Push / Pull / Legs, Upper / Lower, Full body, HIIT, Cardio, Cross-training
   (boxing, Pilates, stretch), A bit of everything. A grey box explains the pick (push/pull/legs explained in plain
   words).
2. **How many days this week?** 2 3 4 5 6 7, with a hint (7: Sunday is an easy stretch + mobility day) ("Great for starting out: a rest day between each").
3. **Pick a plan made for a body type**: Ectomorph, Mesomorph, Endomorph, General. "These plans are for anyone.
   Pick the one that sounds closest; nothing is saved about you. What are body types? ›".
4. **What do you want to work on?** (multi): Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Cardio fitness; each
   adds one extra exercise on the days that train it (e.g. Glutes → Hip thrust).
5. **Your main goal**: Build muscle, Lose fat, Get stronger, Tone up, Endurance.
**Your week**: "3 days · about 2.8 hours", a scheme line (e.g. "Mesomorph plan · Build muscle: 3–4 sets × 8–12
reps · rest 1–2 min · mix the tempo"; Get stronger = 4–5 × 3–6, rest 2–3 min; Endurance = 2–3 × 15–20, rest
30–45 s; Endomorph = 3 × 10–15 circuits + HIIT finisher), then one coloured card per day (Mon, Dec 14 · Push day ·
5 parts · ~55 min, the exercises, and green "+ Hip thrust · 10-min HIIT finisher" extras). Lose fat, Tone up or the
Endomorph plan add a 10-min HIIT finisher to lifting days. Days: 2 = Mon Thu, 3 = Mon Wed Fri, 4 = Mon Tue Thu Fri,
5 = Mon Tue Wed Fri Sat, 6 = Mon–Sat, 7 = every day (Sunday is stretch + mobility). Workouts per kind: PPL cycles Push, Pull, Leg day; Upper/Lower alternates;
Full body A/B; HIIT: full body, legs + core, strength + HIIT; Cardio: intervals, steady, rope + rower;
Cross-training: Boxing, Pilates + core, Strength full body, Kickboxing, Stretch + mobility; Mix: Push, Leg, HIIT,
Pull, Boxing, Stretch. **Put my week on the calendar** → "On your calendar ✓ Dec 14–19" (each day = Coming up).

### 3.19 Programs (try it: artboard 21; from the Workout tab)
A program is 2, 3 or 4 weeks of workouts that get harder week by week. The app keeps a library of them built from
the choices below, so any combination has a ready plan.
1. If one is running: **Your program · active** card with a bar per week, "Week 1 · 0 of N done", and **End
   program…** → inline confirm (Keep going / Yes, end it). Finished workouts stay in history.
2. **Ready to go** (6 cards): Push/Pull Foundations (3 wks · 3 days · Beginner), Pilates Core Builder (2 · 3 ·
   Beginner), HIIT Burn (2 · 3 · Intermediate, endomorph plan), 7-Day Strong (4 · 7 · Intermediate), Boxing Basics
   (3 · 3 · Beginner), Lean Gainer (4 · 5 · Beginner, ectomorph plan). Tapping one fills in the choices.
3. **Or set your own**: Kind (Push / Pull / Legs, Upper / Lower, Full body, HIIT, Pilates, Yoga + stretch, Boxing),
   Days a week (3 / 5 / 7), Start at (Beginner / Intermediate / Advanced, with a one-line hint), How long (2 / 3 / 4
   weeks), Made for (Any body / Ectomorph / Mesomorph / Endomorph: plans for a body type, anyone can use any).
4. **Levels go up through the program.** It ends 1 level up for 2 weeks, 2 levels up for 3–4 weeks (never past
   Advanced). Weeks in between mix levels: the harder days move up first (Wednesday before Monday), so a week can
   be "Monday beginner, Wednesday intermediate". Starting at Advanced: same moves, +5 lb (or 1–2 reps) each week.
   7 days a week: Sunday is always an easy **Recovery** day (walk or bike + mobility).
5. The program card: name, summary, gear, a coloured **Level each week** bar, **Week 1 / 2 / 3** tabs with their
   level, a note for that week, and each day: weekday · day name · level tag (Beginner teal, Intermediate blue,
   Advanced orange), its moves, and its sets/reps for that level.
6. **How one move levels up**: the first move of day 1, week by week, e.g. Incline push-up → Dumbbell bench press
   2 × 20 lb → Barbell bench press 95 lb. Note: weights are starting points; the app moves you up when you finish
   every set.
7. **Edit any day** (owner, Dec 9): every day card has **Edit**. In edit mode:
   - **Change applies to: Every week / Week N only.** "Every week" edits keep levelling up with the program (a
     swapped-in beginner fly becomes the intermediate fly in week 2); a move you picked at a set level stays there.
   - Each move shows its muscle and level, with **↑** (move up), **Swap** and **×** (inline "Take this out? Keep /
     Remove").
   - **Swap** opens suggestions: filter by muscle (**Same muscles** first by default, any other muscle, or **Any
     muscle**) and by level (All / Beginner / Intermediate / Advanced). The easier and harder versions of the same
     move come first, then other moves for the same muscles, then moves already used elsewhere in the program.
     Each says why ("Harder version of this move", "Same muscles", or the muscle). Or **type your own**.
   - **+ Add a move**: the same picker, "ideas not in it yet", starting at the day's level and any muscle.
   - The day shows an **Edited** tag. Under the days: "Your version · N changes" with **Back to the original…**
     (confirm: Keep / Undo all). The start button becomes **Start my version**; Save for later saves your version.
   - Picking another program or changing the choices starts fresh from that program.
   Suggestions come from the move ladders plus extra ladders that no program uses by default (flys, push-up
   variations, Arnold press, chin-ups, shrugs, hammer curls, overhead extensions, leg press, hip thrust, step-ups,
   leg curls, more core, short cardio, more yoga).
8. **Start this program** (puts it on the calendar from the next Monday) and **Save for later** (→ Saved).

**Move ladders** (beginner / intermediate / advanced) the programs use, e.g.: Goblet squat 15 lb → Dumbbell front
squat 2 × 25 lb → Barbell back squat 95 lb; Glute bridge → Dumbbell RDL → Barbell deadlift 135 lb; Band row →
One-arm dumbbell row 25 lb → Barbell row 85 lb; The hundred knees bent → The hundred → legs low; Jab-cross →
1-2-3 combos → slips + rolls. Sets/reps by level: lifting 3 × 10–12 / 4 × 8–10 / 5 × 5–8; HIIT 30/30 × 3 →
40/20 × 4 → 45/15 × 5; mat 6–8 slow reps → 10 → 12 with a band; boxing 3 × 2 min → 5 × 2 min → 6 × 3 min. The
full table is in the canvas (Programs.dc.html, `L`, `DAYS`, `SCHEME`). Have a trainer check the weights before launch.

### 3.20 Achievements (try it: artboard 22; from Progress and Completed)
Our own badge shapes (circle, hexagon, shield, diamond) and colours, no copied art.
1. **Streak** card: "5 days in a row · your best is 12", this week as 7 circles (done ✓, planned rest R dashed,
   today outlined). Rule: planned rest days don't break a streak; a missed workout day does, unless made up that week.
2. Filters: **All 14 / Earned 6 / Almost there** (at least half way).
3. Badge grid (3 across): earned = filled in its colour with "Earned <date>"; not yet = dark with "4 of 7". Tap one
   to see how to earn it and a progress bar. Badges: First workout, 3 in a row, 7-day and 30-day streak, 10 / 25 /
   50 workouts, Full week (every planned workout in a week), Early bird (before 7 AM), Night owl (after 9 PM), Try 5
   kinds, Program done, Journal week, Birthday (work out on your birthday).
4. **Milestones** with bars: Lost 5 lb, Lost 10 lb, Goal weight, Squat / Bench / Deadlift targets; link **Weight
   goal ›**. Lifts come from saved sets; weight from weigh-ins.
5. **My own goals**: anyone can add their own ("Run a mile without stopping"), tick it when done, × removes it with
   Undo.

### 3.21 Welcome after sign-up (try it: artboard 23)
A step counter "1 of 4" with a bar, ‹ back, one big button at the bottom (grey until the step is filled in).
1. **Check your email**: a 6-digit code sent to their address (Edit → back to sign-up), "Send a new code".
   Google sign-ups skip this step.
2. **A bit about you**: first name, last name (optional), **birthday (optional)**, used only for the Birthday badge;
   "Email me tips and new programs" (optional, off by default); "I agree to the Terms and Privacy Policy" (required).
3. **How often do you work out?** 0–1 a week ("I'm new, or a little rusty") → Beginner; 2–4 ("I'm a regular") →
   Intermediate; 5+ ("I'm ready for anything") → Advanced. Each says which level it starts you at.
4. **What do you want most?** goals (Build muscle, Lose fat, Get stronger, Tone up, Move more, Learn the basics)
   and **What do you enjoy?** (Lifting, HIIT, Pilates, Yoga + stretch, Boxing, Cardio, Not sure yet). Skip allowed.
5. **You're set**: a suggested program from the answers (e.g. Boxing → Boxing Basics, Pilates → Pilates Core
   Builder) → Programs, plus Go to Home and "New to the gym? Start with Learn".
We don't ask for gender or body type.

### 3.22 Profile + settings (try it: artboard 24; the avatar on Home)
1. Avatar, name, email, role. Three tiles: workouts (→ Calendar), day streak and badges (→ 3.20).
2. **People**: Friends (count + requests → 3.23), Send a workout (shows the current From name → 3.13), Monthly
   report (→ 3.25).
3. **Account**: name, email, signed in with (Google / email / Apple), birthday (optional), "From" name when I send
   (my name / Coach + name / custom).
4. **Training**: My level (Beginner / Intermediate / Advanced, set at sign-up, used for suggestions and starting
   weights), Units **lb / kg** (default lb; the app shows lb everywhere unless changed), Week starts Mon / Sun, Rest
   timer to start (45 s – 3 min, default 90 s), Muscle map body (Male / Female).
5. **Look**: Theme colour (→ Theme).
6. **Notifications** (switches): workout reminders (the morning of a planned workout until workouts get a time; was 30 min before), someone sent you a workout, friend requests,
   cheers, tips email (off by default).
7. **Privacy**: Who can see my workouts: **Only me / Friends (default) / Friends + coach**. Journal and body weight
   are always only me. **Download my data** (spreadsheets of workouts and journal, or everything, downloaded right away).
8. **Admin** (admins only) → 3.16.
9. **Sign out**; **Delete my account…** → a red confirm that says what goes (workouts, journal, plans, badges) and
   what stays (workouts you sent stay with the people you sent them to); the button only works after typing DELETE.

### 3.23 Friends (try it: artboard 25; from Profile)
1. Title + **+ Add**. The add panel: search by name or email (results with **Add** → "Sent ✓"); if no one matches an
   email, **Invite <email> to GIDDIT**; or **Share my invite link** ("Link copied ✓"). Anyone with the link can send a
   request; you still accept it.
2. **Requests (N)**: who, how they found you (email, invite link, mutual friends), **Not now** / **Accept**.
3. **Your friends (N)**: avatar (initial in a colour), name (Coach tag if they've sent you workouts), their last
   workout, streak. Tap to open: their recent workouts, **Send a workout** (→ 3.13), **Train together** (→ a shared
   workout, 3.10), **Remove friend…** → inline confirm (shared blocks you already did stay in both histories).
4. **This week**: friends' finished workouts, badges, programs started and records, each with a 👏 cheer button
   and count.
5. Footer: friends see workouts you finish, never your journal or weight (Profile → Privacy).

### 3.24 Exercise library (try it: artboard 26; search button on the Workout tab, and "add exercise" anywhere)
1. Title "Exercises" with "91 in the list" (the starter list, section 6). Search box (matches name, body part,
   equipment and main muscle).
2. Body-part chips (All, Chest, Back, Shoulders, Arms, Legs, Glutes, Core, Full body), an equipment picker and
   **★ Favourites**.
3. Rows: name, "body part · equipment · main muscle", ★ (favourite) and **+** (add to the workout being built, turns
   ✓). Tapping the name opens the how-to (3.3). 10 at a time, **Show more (N left)**.
4. **Make my own exercise**: name (filled in from the search if nothing matched), body part, equipment, optional
   notes; only you see it; marked **MINE** in the list.
5. Once something is picked, a sticky **Add N to my workout ›** button (→ Builder).

### 3.25 Monthly report (try it: artboard 27; from Progress and Profile)
1. ‹ Month › switcher (only months with data).
2. Headline card written from the numbers ("Your best month yet: 15 workouts." + one line on what was new).
3. Four tiles with change vs last month: Workouts, Time, Best streak, Badges.
4. **Days you trained**: the month as a grid (trained days green), "15 of 30 days", busiest weekday.
5. **What you did**: one bar split by kind (Strength, HIIT, Boxing, Pilates, Stretch in their colours) + legend.
6. **Muscles you worked most**: sets per muscle (bars), and which got the least.
7. **Records** set that month. **Body weight** (start → end, → Weight goal) and **Sleep** + mood from the journal.
8. **Badges this month** (→ 3.20) and **For next month**: one tip from the data (e.g. least-trained muscle → a program).
9. **Share my month** (makes a picture of the top numbers only, never weight or journal) and **Save as PDF**.
All numbers are calculated from saved workouts, weigh-ins and journal entries.

### 3.26 Target a muscle (owner idea, Dec 9; in the Builder's exercise picker and on the how-to page)
When adding an exercise to a block, you can pick **which muscle** you want to hit, not just the body part.
1. Under the picker's search box: **Target a muscle** chips for that block's body part (Arms: Biceps, Triceps,
   Forearms; Back: Lats, Upper back, Traps, Lower back; Legs: Quads, Hamstrings, Glutes, Calves; and so on).
2. Picking one shows two lists, both still filtered by the equipment dropdown:
   - **Main: Biceps**: exercises where it is the main muscle (Dumbbell biceps curl, Hammer curl, EZ-bar curl…).
   - **Also works biceps** (up to 3): exercises where it is a *helper*, from any body part, e.g. Chin-up (main:
     lats), Inverted row (main: upper back). These are the "didn't think of that" picks.
3. Each row shows "main muscle · equipment"; + adds it to the block as usual.
4. **How-to page (3.3)** adds **Other ways to work <main muscle>**: up to 5 exercises with the same main muscle,
   different equipment first (so a machine you can't get to has a dumbbell, band or bodyweight swap), then
   "Also hits it" (up to 3, where it is a helper).
Muscle names are tidied from the exercise data (pectorals → Chest, delts / deltoids → Shoulders, quadriceps → Quads…).

### 3.27 Talk to log (owner idea, Dec 9)
A **mic button** next to text boxes: tap, speak, and the words are typed in (tap again to stop).
- **Now**: workout notes ("How did it go?", 3.10), using the browser's own speech-to-text (free, no account; it
  works in Chrome and Safari; the button hides where it isn't supported). People who use a dictation app such as
  Wispr Flow can already dictate into any box with it.
- **Later (needs the AI service, section 7 item 9)**: speak a whole **journal entry** and the fields fill
  themselves: "Slept about seven hours, weighed 182, eggs and toast at 8, felt tired" → Sleep 7h, Body weight
  182 lb, Breakfast 8:00 "eggs and toast", Woke up 2/5. Shown filled in for a check before **Save**; nothing is
  saved without it.

### 3.28 Snap a machine (owner idea, Dec 9; needs the AI service, section 7 item 9)
On the Workout tab and in the Builder: **Take a picture of a machine**.
1. The photo is sent to the AI service, which names the machine and the muscles it works ("Seated row machine ·
   main: upper back, helps: biceps, rear shoulders"), or says it isn't sure and offers its 3 best guesses.
2. Then: **How to use it** (steps, the starting weight for your level), **Build a workout around it** (the machine
   plus 3–4 exercises for the same muscles, as a block you can edit), and **No machine? Do these instead** (the
   3.26 swaps for the same muscles).
3. Photos are not kept unless you save the result; the user is told the photo goes to the AI service.

## 4. Navigation map
- Tab bar: Home ↔ Workout (3.4: Programs, Your workouts, Browse by kind; + New → Builder) ↔ Calendar ↔ Progress ↔ Journal.
- Workout tab: Programs → 3.19 · kind card → explainer → Plan a week (3.18) / Programs · Completed → Achievements (3.20).
- Progress: "5-day streak · Achievements ›" → 3.20 · report row → 3.25. Workout tab search → 3.24 → Add N to my workout → Builder. Create account → Welcome (3.21) → suggested program / Home.
- Home: calendar → Calendar · Build a workout → 3.9 · New goal → 3.12 · sent card Start/Continue → 3.10 · goals → 3.11 / 3.12 · Send → 3.13 · avatar → Profile 3.22 (→ Friends 3.23, Monthly report 3.25, Theme, Admin 3.16 for admins, Sign out) · Learn card → 3.17.
- Not signed in → 3.15. Builder "Build my week" / Learn "Use this plan" → 3.18 → Calendar. Home rainbow ring → Theme. Learn lesson muscles / exercises → Exercise how-to.
- Progress: a muscle → its history → a day → Past Day.
- Home sent card "Pick or mix" → 3.14 → Put them on my calendar → Home / Calendar.
- Builder: Back → Home · Save as routine → Routines · Start now → Exercise.
- Routines: + New / Start an empty workout → Build from scratch (3.9) · Use as base → Builder · Start → Exercise.
- Calendar: a trained day / the day card → Past Day.
- Past Day: Back → Calendar · Repeat → Builder · Journal card → Journal.
- Journal: Linked workout → Past Day.

---

## 5. Data (what the app saves)
- **User**: name, email, **sign-in method** (Google or email + password; Apple on iPhone), body type for diagrams
  (male / female), units (lb), **role** (member or admin), **status** (active, turned off, invited), **send-as
  name** (default "From" name: their name, "Coach <name>" or custom), last active.
- **Assignment** (one send, from anyone to anyone): sender, receiver (or an invited email), **from name** shown on it, suggested day, **options** (1–4 workouts, each a routine copy made of
  blocks), **mixing allowed** (yes/no), meals (list), note, **status** (your pick / pending, accepted, in progress,
  completed).
- **Member's pick**: assignment, a name, where it came from (whole option, or a mix: the list of blocks with the
  option each came from, in order, minus any exercises removed), day, time of day (morning / midday / evening /
  any). An assignment can have several picks (2 or 3 workouts, same day or different days); each becomes a planned
  workout on the calendar, and the coach sees them.
- **Plan / goal**: user, type (strength, weight, fitness, custom), exercise (strength), start, goal, current, unit,
  step (strength), start date, end date, notes. Weight plans also keep weigh-ins (date, lb) plus diet and feeling notes.
- **Friendship**: two users who have added each other.
- **Exercise** (shared library): name, main body part, main muscles, secondary muscles, equipment, steps (list),
  tip, animation file, male and female muscle highlights.
- **Routine**: a saved plan: name, body part tag, ordered blocks; tracks times used and last used date.
- **Workout**: a real session: **status** (coming up, in progress, paused, completed, incomplete, deleted), paused time,
  date, **kind of day** (Leg day, Push day, HIIT, … or custom text), start time,
  duration, notes, the routine it came from (if any), the coach assignment it came from (if any).
- **Block**: belongs to a workout or routine: name, order, color stripe by position, "copied from" (the block and
  date it was plugged in from), and the people in it (you, plus any friends who joined).
- **Set**: belongs to a block + exercise + person: set number, weight (lb, or none for bodyweight, or a band label),
  reps, done, superset group.
- **Lesson**: id, topic, emoji, title, summary, why, do-this list, muscles, exercises, free links (title, site, url),
  optional note, minutes, order in the starter path, published yes/no. **Lesson progress**: user, lesson, read,
  saved. **Lesson request**: user, text, date. User keeps no body type (removed Dec 8);
  **theme** (hue, strength, brightness) and **1-on-1 check requests** (user, date, status).
- **Journal entry**: user + date: sleep, body weight, wake-up feeling 1–5, **meals** (each: category breakfast /
  lunch / dinner / snack / beverage, optional time, text), notes, **workout note** (feeling 1–5 + text, written at
  the end of a workout), linked workout.
- **Routine schedule**: routine, date, repeat (once / weekly).
- **Saved for later**: user, workout / routine / program. **Program** (library): kind, days a week, start level,
  weeks, made-for body type, days with move ladders. **Program edits** (on a program run or a saved
  copy): day name, scope (every week or week N), the list of moves (a ladder slot with an optional fixed level, or own text). **Program run**: user, program, start date, status (active,
  ended, finished). **Badge earned**: user, badge, date. **Own goal**: user, text, done date.
- **Settings** (on User): units (lb / kg), week start, default rest, muscle-map body, notifications (5 switches),
  who can see my workouts (only me / friends / friends + coach). **Friend request**: from, to, how (email, link),
  status. **Cheer**: user, the friend's workout or badge. **Favourite exercise**: user, exercise. **Custom exercise**:
  user, name, body part, equipment, notes. Monthly reports are calculated, not saved.
- **User** also keeps: first / last name, birthday (optional, only for the badge), tips email yes/no, agreed to
  terms (date), workouts a week answer, starting level, goals, kinds they enjoy. A sign-up code: email, code,
  expires.
- **Custom equipment**: user, name. **Set** also keeps the equipment used and a **superset letter**.

Everything on Calendar, Progress, streaks and records is calculated from saved sets; nothing is typed in twice.
A friend's sets in a shared block are saved under the friend, so their history shows them too.

---

## 6. Keep it small: grow as we go (decided Dec 8)
- **Start with a starter list of about 60–80 exercises**: the ones actually used, covering every Builder body part
  and equipment chip (push-ups, chest press, rows, squats, curls, band moves, kettlebell swings…). Not 1,324.
- **Starter list (picked Dec 8): 87 exercises**, from the owner's exercises.json (same ids, renamed to plain
  English, e.g. "lever chest press" → "Chest press (machine)"). Items marked * aren't in that file (plank, face pulls,
  band pushdown, hip thrust, jumping jacks): we write their steps ourselves. The full records (id, name, body part,
  equipment, main and secondary muscles, English steps) are in `starter-exercises.json`.
- **Chest** (9): Push-up (Bodyweight); Incline push-up (Bodyweight); Dumbbell bench press (Dumbbells); Dumbbell incline bench press (Dumbbells); Dumbbell fly (Dumbbells); Barbell bench press (Barbell); Chest press (machine) (Machine); Cable middle fly (Cable); Band bench press (Bands)
- **Back** (10): Pull-up (Bodyweight); Chin-up (Bodyweight); One-arm dumbbell row (Dumbbells); Barbell bent over row (Barbell); Cable seated row (Cable); Lat pulldown (cable) (Cable); Inverted row (Bodyweight); Kettlebell one arm row (Kettlebell); Band one arm standing low row (Bands); Band close-grip pulldown (Bands)
- **Shoulders** (13): Dumbbell seated shoulder press (Dumbbells); Dumbbell standing overhead press (Dumbbells); Dumbbell lateral raise (Dumbbells); Dumbbell front raise (Dumbbells); Dumbbell rear delt raise (Dumbbells); Barbell seated overhead press (Barbell); Shoulder press (machine) (Machine); Kettlebell arnold press (Kettlebell); Band shoulder press (Bands); Band reverse fly (Bands); Dumbbell shrug (Dumbbells); Cable face pull * (Cable); Band face pull * (Bands)
- **Arms** (13): Dumbbell biceps curl (Dumbbells); Dumbbell hammer curl (Dumbbells); Barbell curl (Barbell); EZ-bar curl (Barbell); Cable curl (Cable); Band alternating biceps curl (Bands); Triceps pushdown (cable rope) (Cable); Dumbbell seated triceps extension (Dumbbells); Triceps dip (Bodyweight); Bench dip on floor (Bodyweight); Band side triceps extension (Bands); Close-grip push-up (Bodyweight); Band triceps pushdown * (Bands)
- **Legs** (15): Barbell back squat (Barbell); Dumbbell goblet squat (Dumbbells); Kettlebell goblet squat (Kettlebell); Leg press (machine) (Machine); Leg extension (machine) (Machine); Lying leg curl (machine) (Machine); Dumbbell lunge (Dumbbells); Walking lunge (Bodyweight); Split squat (Bodyweight); Barbell romanian deadlift (Barbell); Dumbbell romanian deadlift (Dumbbells); Barbell deadlift (Barbell); Band squat (Bands); Seated calf raise (machine) (Machine); Dumbbell standing calf raise (Dumbbells)
- **Glutes** (8): Barbell glute bridge (Barbell); Low glute bridge on floor (Bodyweight); Cable kickback (Cable); Kettlebell swing (Kettlebell); Hip abduction (machine) (Machine); Band hip thrust (kneeling) (Bands); Cable pull through (Cable); Barbell hip thrust * (Barbell)
- **Core** (11): Crunch (Bodyweight); Dead bug (Bodyweight); Hanging leg raise (Bodyweight); Russian twist (Bodyweight); Band bicycle crunch (Bands); Cable kneeling crunch (Cable); Mountain climber (Bodyweight); Side plank (Bodyweight); Ab wheel rollout (Other); Band horizontal pallof press (Bands); Plank * (Bodyweight)
- **Full body** (8): Burpee (Bodyweight); Jump rope (Other); Kettlebell thruster (Kettlebell); Barbell thruster (Barbell); Run (treadmill) (Machine); Stationary bike (Machine); Battling ropes (Other); Jumping jacks * (Bodyweight)
- **"Add exercise" in the app**: search the starter list; if it isn't there, either
  (a) make a custom one (name, body part, equipment, own notes and steps; no picture needed), or
  (b) later, pick it from the big list and it is added then.
- **The big list stays outside the app** as a plain text file of names, muscles, equipment and steps (no pictures,
  about 1–2 MB in English only). Exercises move into the database one at a time, when someone first uses them.
- **Pictures load only when needed**: an exercise's picture or animation downloads the first time it is opened and
  is then kept on the phone. Nothing is downloaded for exercises nobody uses.
- **Workout data is tiny**: one set is a handful of numbers, so a person's whole year fits in well under 1 MB.
  Storage limits come from pictures, not workouts.
- **Build in stages**, each one usable on its own:
  1. Log a workout (blocks, sets, lb, notes), the starter list, the month calendar.
  2. Routines, "plug in a past block", repeat a day.
  3. Progress charts, records, year view, journal.
  4. Friends and shared blocks.
  5. Animations, monthly report, export.

---

## 7. Still to decide
1. ~~Phone app (React Native / Expo, both stores) or a web app saved to the home screen.~~ Decided Dec 9: **web app**
   saved to the home screen (Next.js).
2. Animations. No free, open-licensed library of real exercise *animations* was found (Dec 8). Free options:
   - **free-exercise-db** (github.com/yuhonas/free-exercise-db): public domain (Unlicense), 800+ exercises in JSON
     with photos showing each move's start and end positions. Flipping between the two makes a simple "animation".
     **Tried Dec 9 (v7.5), removed the same day (v7.6)**: the owner doesn't want photos of real people in the app.
     LICENSE was checked (Unlicense). All 87 starter exercises have a photo pair, 71 the
     same move and 16 a close cousin (e.g. a band move shown with a cable), which the app labels "Photo shows a
     similar move". Resized to 560 px WebP (2.7 MB for all) in `public/exercises/`; the mapping is
     `src/lib/exercise-photos.json`. The Gym visual 3D figures some other apps use are paid art: not used.
   - **wger** (wger.de): open source; exercise images are CC-BY-SA (credit the authors and share changes alike);
     some images come from Wikipedia with their own licenses. Check each image's license field in its API.
   - **exercemus/exercises**: code MIT, but each exercise carries its own license.
   - Not free for an app: GIFs in exercises-dataset (owned by Gym visual), RepDB animations (paid tiers; the free
     tier is still images with credit).
   - A full stand-to-floor push-up animation would have to be made for us.
   - Owner's file `exercises.json` (Dec 8): 1,324 exercises from the exercises-dataset, each with name, body part,
     target muscle, secondary muscles, equipment, numbered steps in 7 languages, and links to a picture and a GIF.
     Media is NOT in the file (only paths like `videos/0662-I4hDWkc.gif`), and every entry says
     "© Gym visual". Use its fields as the template for our Exercise records; the GIFs need a license from Gym
     visual before they go in the app. Its body parts and equipment map onto the Builder chips (e.g. "upper arms" →
     Arms, "leverage machine" → Machine, "body weight" → Bodyweight).
3. Storage: start with data **on the device** (decided Dec 9), then a **database**, not a spreadsheet (recommended Dec 8). Postgres, e.g. Neon (already used for the DJ
   site) or Supabase (adds sign-in, picture storage and live updates for friends). The phone also keeps a copy of
   today's workout so logging works with no signal in the gym, and syncs when back online. Spreadsheets only for
   export ("download my history") and for editing the exercise list before importing it.
4. How a friend joins: invite to a live workout, or tag them on a block afterwards (simpler to build first).
5. "Film yourself once, and that same character does every exercise": not doable well from one 2-minute video
   today (Dec 8). Plan: start with free-exercise-db photos; later commission or license animations, or film each
   move you use.
6. Sign in with Apple on iPhone (see 3.15); email sending for invites and password resets.
7. 3D animations: license or commission a rigged 3D body and one clip per exercise (see 3.3).
8. ~~Screens not drawn yet~~: all drawn as of v7 (Profile 3.22, Friends 3.23, Exercise library 3.24, Monthly
   report 3.25; workout in progress is 3.10).
9. **AI service** (for 3.27 journal autofill and 3.28 Snap a machine): a server route that calls an AI model with
   vision (e.g. Claude) using a key kept in the host's secret settings, never in the app. Decide: which provider,
   a monthly cost cap, and a short privacy note (photos and spoken journal text are sent to it).
10. **Friends: what the server still needs** (owner, Dec 10; for the backend agent). The friend page works today on the
   existing tables (`profiles`, `friendships`, `activity`, `cheers`): it reads one friend's `activity` rows for the last
   90 days. Sharing choices (past workouts / badges / plans) are kept on the device (`Data.share`) and enforced when the
   app publishes: what is off is not written, and rows already written are deleted. To finish it on the server:
   - Store the three sharing switches on `profiles` (`share_history`, `share_badges`, `share_plans`, default true) and
     check them in the `activity friends` select policy, so a second device or an old client can't over-share.
   - A `friend_stats` view or function per friend for "This month": workouts this month, current and best streak,
     badges earned, minutes trained, so the page doesn't count rows on the phone.
   - Personal records as their own `activity` kind (`record`, already in the type): "Bench 185 × 5, new best".
   - Optional leaderboards for a group of friends (weekly workouts, streaks), opt-in per person.
   - Push a notification when a friend cheers, beats your monthly count, or starts a program (the push routes exist).
   - Retention: delete `activity` rows older than 90 days nightly (the app only reads 90 days).
   - **Food recognition** (`/api/food`): set `ANTHROPIC_API_KEY`; consider a per-user daily cap and require sign-in.
   - **Everything the frontend stores** lives in one `Data` object (`src/lib/types.ts`), synced whole to `user_data`;
     a full field-by-field handoff will be written when the owner says the frontend is done.

---

## 8. Change log
Add a line every time the design changes, newest first. Update the screen's section above in the same edit.

- Dec 10, 2026 (v7.46, owner): **Home is the hub.** Top to bottom: greeting; **your week** (7-day strip; what's coming up shows open when there is something; a big **+ Add** puts a workout on the week, on the tapped day if one is picked); the Today card; **Almost there** (only near a goal); **Activity** rings (steps you type in, active minutes from GIDDIT workouts today, workouts this week against your usual week) with two big stacked buttons, **+ Add steps** and **⌚ Connect watch** (soft-cornered, not pills; the watch sheet says Apple Watch / Apple Health sync comes with the iPhone app, since Apple only lets an iPhone app read Health); **For you today** (Any time / 20 / 45 / 60 min, then swipe cards that each say why: After <your last workout>, Short on time, Go for strength, Stretch it out, Get your heart up, Try something new; one ready-made workout each, new picks every day, no repeats); **Friends today** (what each friend did today or yesterday with their top sets, what they plan today, streak, 👏 cheer; or a card to add friends / sign in); a compact **Learn something** card; **Explore** tiles to Workouts, Educate, Journal, Goals, Progress and Friends with a live line each. **Sent to you** (pending) and **What's New** moved to the Workouts tab. Friends now see the top set of up to 3 lifts in each finished workout ("Squat 225×5"), and what you plan this week once `supabase/migrations/0003_friend_plans.sql` is run. Steps are saved on the day's journal entry. Cards say what's inside: "Gym · Chest · Shoulders", "Pilates · Deep Core · Posture" (the category "For the Gym" is now **Gym**; Mobility & Recovery and Cross-Training show short as Mobility and Cross on cards).
- Dec 10, 2026 (v7.45, owner): **Home, Progress and Workouts made simpler and livelier.** **Home:** the plain My goals list is gone (goals live on Progress → Goals); instead an **Almost there** card shows up only when a goal is 70–99% done (gold ring with the %, the goal and target, "7 lb to go", opens the goal). A **Learn something** card shows one short lesson (your next unread basics lesson, else a daily pick): topic, title, one line, **Read it · 2 min** (opens that lesson on Educate, `/learn?open=<id>`) and **More in Educate ›**; it replaces the old "New here? Start with the basics" card. **Progress:** the exercise dropdown chart and the Sets per muscle bars are replaced by **This week** at the top (a ring of workouts against your usual week from Welcome, "1 fewer than last week so far", streak, and Mon–Sun bars of sets), **Strength** (your 4 most-trained lifts as cards: best weight × reps, a small trend line, change this month, gold **PR** badge for a record in the last 14 days; tap one and its full chart opens with Est. 1RM / Top weight / Reps), and **Muscles worked** (front and back figures glowing by sets this week or month, main muscle a full set and helpers half; tap a muscle for its sets and workouts; lists muscles not trained yet; starts on Month when the week is empty). Calendar, Goals · Badges · Report, photos and New personal records stay. **Workouts:** the search bar sits at the top (the header has My equipment and Saved); one **Browse** row with **Category | Body part** and small square cards (category emblems; body figures with the part lit) replaces the Categories row, the Pilates, yoga & stretch shelf and the long Browse by list (Programs live on Train). Tapping a body part opens its page, which now lists its exercises with keyword search, equipment chips and +. Quick hits mixes categories instead of a run of the same one.
- Dec 10, 2026 (v7.44, owner): **One builder.** There were three ways to build a workout (Help me build it, Build your own, the + queue with its own sheet); now there is one screen, **Build a workout** (`/workout/new`), and three ways to fill it: **✦ Pick for me** (the questions, now titled Pick for me; "Use these moves →" puts them in the builder instead of starting or planning on its own; A whole week still puts a week on the calendar), **+ I'll pick** (tick by body part, or + on any exercise anywhere in the app), and **↺ Start from…** (My routines, Recent workouts; ready-made ones via ⋯ → Add its moves). The workout being built is kept (`d.draft`: name, kind, day, sections, warm-up), so you can leave, add with + elsewhere and come back; the tray reads "N moves in your workout · ~X min" and Review & Go opens the builder (the queue sheet is gone). In the builder each body part is a numbered section card (⟳ N sets: tap to change every move's sets; folds; + Add exercises at the bottom); Day and Kind of day sit under the exercises; one set of actions at the bottom (Save for today / Start, or Plan for a day; Just today or more days; Save as routine); Clear and start over. Repeat / Use as base / Train together still open it with that workout as a fresh start. **Fewer doors:** Build is on Home and Train (and + everywhere); the Workouts tab's Build card and View all card are gone; Home's Repeat last workout moved into Start from… and the Today card; Train no longer repeats the Today card, and when a workout is planned today the middle button opens it directly; Browse by is Body part · Programs (categories are the Categories row, whose › opens All workouts); the Programs tile left Your workouts (Programs is on Train and Browse by); the header search jumps to the one Browse by search.
- Dec 10, 2026 (v7.43, owner): **The live workout looks like the plan; Skip; a timer on every card; category emblems.** While a workout runs: a big clock bar stays on top with a round Pause / Resume button (Pause left the action row); the warm-up, each body part section and After are the same numbered section cards as a ready-made workout's plan (number, name, "x of y sets", ⟳ N sets / once, fold chevron), the warm-up rows read "amount | move" with a check on the right, and the exercises sit inside their section as flat rows (sets, Change, check, + Add set). **No "One at a time / Whole list"**: one list; Collapse all / Expand all sits in the action row. A section (or the warm-up) **folds by itself** when its last set is checked or skipped. **⏱ on every exercise card** (next to Edit and Swap) starts a rest countdown: that exercise's rest, or 1:00 for supersets and HIIT; the rest timer still starts by itself after a set; the free count-down / count-up moved to ⋯ → Stopwatch. **Skip**: Skip on any set, Skip in a warm-up / After item's ⋯, and "Skip the rest of <section>" / "Skip the warm-up" at the bottom of each card, all with Undo. Skipped items stay in the workout, count apart ("3 of 16 sets · 2 skipped"), fold the card, and a finished workout and its day show "Skipped · Warm-up · Legs: 3 sets". An empty warm-up is one "+ Add a warm-up · optional" row. **Category emblems**: a white line drawing in a soft circle on each category square and card: HIIT stopwatch + lightning, Strength kettlebell, For the Gym barbell, Running shoe + speed lines, Cross-Training boxing glove, Yoga a figure sitting cross-legged, Pilates ring, Mobility & Recovery foam roller. Body part cards keep the muscle-map figure (front / back) with the part's muscles lit red-orange (#FF5A1F) so it reads on every card colour.
- Dec 10, 2026 (v7.42, owner): **Fold any block; times are honest; Categories shelf; tests.** Every block card folds: tap its header to close it to one line (name, ⟳ Nx, "4 moves · tap to open", or on the workout screen "3 ex · 4/9 sets" / ✓ done) and tap again to open and edit it; **Collapse all / Expand all** at the top. Works in Preview Blocks, the queue sheet, a ready-made workout's plan, and the workout screen (warm-up and every section; remembered for the visit). **If it says N minutes, it is N minutes or less:** "20-Minute AMRAP" is now **AMRAP Engine** and "Daily 10 Mobility" is **Daily Mobility** (their real time with warm-up and cooldown is on the card); the Time sheet on a ready-made workout only offers "About N min" choices it can really hit (runs and long holds keep their time, and it says so). **Keyword search** matches whole words ("arm" no longer finds farmer carry) and body part words mean that part ("arms dumbbell" = dumbbell arm moves). The first shelf on the Workout tab is **Categories** (one square per category with its workout count) instead of New this week. **Tests:** `npm test` checks every shelf, name and time choice at every level (4,200+ checks); `tests/e2e.cjs` clicks through every screen on a phone (no crashes, no sideways scroll, centred minute squares, queue, folding, ⋯ menu).
- Dec 10, 2026 (v7.41, owner): **Shelves open exactly their list; no figures on preview cards; no "coach" wording.** Each shelf has one rule (`lib/shelves.ts`) used by the row and by its "›" page (`/workout/browse?shelf=new|quick|calm|start|again`), which has the shelf's title and line and starts with no filters (filters picked there are not remembered), so Quick hits · 20 min or less lists only workouts of 20 min or less at your level, and Start here shows beginner versions. Jump back in now opens its own list. The 3D figures are gone from every preview card (shelf squares, the featured card, workout and exercise rows, category and body part cards, a ready-made workout's top card): colour washes with text instead (shelf squares: the category in big capitals; workout rows: the minutes, big; exercise rows: the equipment, DB / KB / BB / Cable / Band / BW). Figures stay where they teach the move (how-to, Watch the moves, the workout in progress). What's New's line is "Ready-made · just press start".
- Dec 10, 2026 (v7.40, owner): **What's New on Home** (owner's featured-series screenshots), for people who don't know what to do yet. Under Build workout / Repeat last: "What's New · Ready-made · just press start", See all. A big **featured card** (this week's ready-made workout with 2+ blocks, turns over every Monday): Featured tag, "N Blocks · X min", category · focus, the name in big capitals, **Train With Us** (starts it now) and **Preview Blocks**. Under it its blocks as small swipe cards (⟳ 1x green / 3x gold, Mobility / Circuit / Recovery, the first moves). Preview Blocks opens every block in the circuit-card layout (name and ⟳ Nx, "10 reps | Move" with a grey note, Rest, ▶ View drills) with a Start Workout pill. Then a shelf **New to training? Start here**: ready-made workouts of 25 min or less at beginner level, low impact first.
- Dec 10, 2026 (v7.39, owner): **Music-list rows and the ⋯ menu** (owner's music-app screenshot). Exercise and ready-made workout rows: a square picture on the left (our 3D figure on the part / category colour), the name, a grey line (exercises: part · equipment · 3 × 10 · Last; workouts: category · minutes · level · equipment), then ⋯ (exercises keep their + for one-tap queueing). **⋯** opens a card beside the row: three icon actions across the top, then groups of rows. Exercise: **Add / Favorite / Share**; Do it next (first in your queue), Build a workout with this; How to do it, Your history (Last: …), More like this. Ready-made workout: **Start / Save / Share**; Add its moves to my queue, Plan it for a day; See the plan, More like this. A one-line confirmation replaces the card for a moment (e.g. "2 moves added to your queue ✓"). The bookmark on a workout row moved into the menu (a small bookmark after the name shows it's saved).
- Dec 10, 2026 (v7.38, owner): **Queue sheet looks like a circuit card** (owner's screenshot of a ready-made workout's circuit; same layout, the app's own colours). Top bar: ‹ · Your Workout Queue · Clear. One card per body part: its name and **⟳ 3x** (tap to change the sets for that part: 3 → 4 → 5 → 1 → 2), then rows with the amount on the left ("10 reps", "30 seconds") and the move on the right with a grey line under it (weight · Last: …), × to take it out, and a "90 seconds · Rest between sets" row (your rest setting). Below: Add more, Schedule, Save as routine, Fine-tune in builder; a pinned **Start Workout** pill (accent) with the Music button beside it.
- Dec 10, 2026 (v7.37, owner): **Shelves, body part drop-downs, keyword search and the workout queue** (from the owner's music-app and phone screenshots). Workout tab: under Build a workout, music-app style **shelves** (bold title + ›, big square cards you swipe sideways, name and a grey line): New this week (turns over every Monday), Jump back in (ready-made workouts you've done), Quick hits · 20 min or less, and Pilates, yoga & stretch above Browse by. **Browse by** gets a 🎒 My equipment pill (→ equipment) and a search field ("Search exercises, Pilates, dumbbells…") that finds ready-made workouts and exercises. **Body part** cards open in place (count pill → ↓): a search inside the part, equipment keyword chips, and exercise rows (part tag, equipment, name, "3 × 10 · Last: 50 lb × 12", big + / ✓). **Keywords**: every word must match; equipment words (dumbbell/db, kettlebell/kb, barbell/bb, cable, band, machine, bodyweight/bw) match only that equipment, so "dumbbell curl" = dumbbell curls. **Workout queue** (`d.picks`, `lib/queue.ts`): every + (Workout tab, a body part's page, Exercise library) adds to one queue; a floating tray shows "N moves queued / ~X min · 1 Arms · 1 Legs" with **Review & Go →**. The queue sheet: Reusable routines (one tap adds a routine's moves), the numbered list with ×, Add more, Save current mix as routine, Schedule (pick a day → planned workout), **Start Session** (one section per body part, running now), and Fine-tune in builder.
- Dec 10, 2026 (v7.36, owner): **Builder is tap-only, no dragging** (it's a phone). "1 · What do you want to work on?" is a 2-column grid of big tiles (Chest … Full body, HIIT, Run; colour edge, +); tapping one adds that section and opens its exercises to pick. Sections are plain cards with the colour down the left edge (no puzzle tabs, also on the day summary and received workouts); reorder with ↑ ↓ under Edit; Delete this section shows Undo. The drag tray, grips and drop lines are gone.
- Dec 10, 2026 (v7.35, owner): **More kinds of day** in the Builder (`KINDS_OF_DAY`): Leg day, Push day, Pull day, Upper body, Full body, Arms, Glutes, Core, then HIIT, Cardio, Running, Boxing, Yoga, Pilates, then Stretch & mobility, Rest & recovery, Rehab; Type your own for anything else. Picking a non-lifting kind shows a link to matching ready-made workouts (`KIND_TO_CATEGORY`; Rest & recovery → "Easy stretch and recovery sessions", Rehab → the Rebuild section of Mobility & Recovery).
- Dec 9, 2026 (v7.34, owner): **Picker rows instead of chip rows** (`PickField` in `components/FilterSheet.tsx`, same look as Filter): a full-width row shows the choice ("What kind of day? · Push day ▾") and opens a sheet of big boxes; pick-one closes on tap, pick-several has Select all / Clear / Done, and some take "Type your own". Used for the Builder's What kind of day? (own: Glute day, Deload…), Help me build it's Body parts and Warm-up (None when empty), Programs' Or set your own (Kind full width; Days a week, How long, Start at, Made for in a 2-column grid), Profile's Rest timer to start, and the Made by me sort on the Workouts tab. Short one-tap rows that fit on screen (journal check-in tags, welcome answers, 3-option toggles) stay as chips.
- Dec 9, 2026 (v7.33, owner): **Rebuild after an injury** (physical-therapy style) in Mobility & Recovery (line: "Loosen up, recover, and rebuild after an injury."). 8 workouts in `content/library-rehab.ts`: Hamstring, Knee & Quads, Ankle, Lower Back, Shoulder, Hip & Groin, Neck & Upper Back, Wrist & Elbow. Each is a 3-phase plan picked with the Level button: Beginner = calm & protect (gentle range, isometric holds), Intermediate = rebuild strength (slow lowering), Advanced = back to full speed (single-leg, heavier, hops and strides). Every one states the pain rules (0–3/10 that settles by morning is okay; sharp pain, swelling or giving way = stop and step back a phase) and to check with a doctor or physio. The hamstring plan builds strength at long lengths (heel digs, bridge holds, glider, extender, diver, sliding curls, Nordics, RDLs, strides) for old strains that keep coming back. The Mobility & Recovery page opens with "Hurt something? Rebuild it" (one button per area + the lessons). 27 new how-tos for the rehab moves, mapped to the closest 3D figure. **Educate: Injury & rehab** topic, 7 lessons (the 3 phases, pain rules, old injuries that keep coming back, hamstring strains, knee and ankle, back and shoulder, when to see a professional) with NHS, MedlinePlus and OrthoInfo links (36 lessons in all).
- Dec 9, 2026 (v7.32, owner): **Where I train** (`/places`, `lib/places.ts`; More → Where I train): the places are **Home, Gym, Outdoors** (Travel is gone; saved Travel becomes Outdoors). Each has its own list, ticked in big checkboxes by group: free weights (dumbbells, kettlebells, barbell & plates, weight bench, medicine ball), bands, ropes & small gear (resistance and mini bands, jump rope, battle ropes, pull-up bar, mat, foam roller, stability ball, ab wheel, box), machines **by what they train** (leg, chest & shoulder, back, arm, cable), cardio (treadmill, bike, rower, StairMaster, sled, punching bag) and outdoors (path or track to run, open space, stairs or bleachers, a hill). Typing adds things too: words that match the list tick it ("weight bench" → Weight bench) so workouts use it; anything else is kept on the list. Defaults: Home = dumbbells, bands, mat; Gym = everything indoors; Outdoors = path and open space (running, jogging, walking and sprints fit here). `placeFits` decides if a move works at a place (machines need one for that body part, a treadmill run needs a treadmill or a path); used by Fits my place (workouts and exercises) and Help me build it (place chips show what's there + Change what's there ›). A ready-made workout's place sheet shows what's there and links to Where I train.
- Dec 9, 2026 (v7.31, owner): **One Filter & sort everywhere** (`FilterBar` + checkbox sheet in `components/FilterSheet.tsx`, workout rules in `lib/browse.ts`): ready-made workouts, the exercise library and Educate all use the same big button, sheet, removable chips, count and Clear all (Educate's topic chips and three dropdowns and the library's body-part chips, equipment dropdown and Favourites toggle are gone). **Remembered**: each page keeps its last filter and sort on the device (`Data.filters`, per page: All workouts, each category, each body part, Exercises, Educate). **Sort**: workouts = Best for you, Shortest first, Longest first, Not done yet, Most done by me, A to Z; exercises = By body part, A to Z, Most used by me; lessons = Beginner first, Quickest read, A to Z, Unread first. **Fits my place**: one tick per saved place (Fits Home / Gym / Travel); a workout fits when every move as written needs only that place's equipment (no swaps), an exercise when its equipment is there or it's bodyweight. Educate's More group has Saved only and Not read yet.
- Dec 9, 2026 (v7.30, owner): **Filter button instead of chip rows** on All workouts, category pages and body part pages (`FilterSheet`). One big "☰ Filter" button opens a sheet of large checkboxes in groups: Category, Body part, Goal, Time, Equipment, plus Low impact only; each group has Select all / Clear, the sheet has Clear all, and the main button says "Show N workouts" live (or "No workouts match"). Ticks in one group mean any of them; different groups must all match. What's ticked shows under the button as chips you tap to remove, with the count and Clear all. A category page hides the Category group; a body part page hides Body part.
- Dec 9, 2026 (v7.29, owner): **Programs: sets × reps per move.** Editing a day shows "This move: [sets] × [reps]" under every move (the day's scheme as the placeholder; `ProgramItem.sets/reps`), for every week or one week like any edit; the day summary shows "(4×12)" and the calendar workouts and shared plan links use it. **Builder supersets**: "⛓ Superset with next" on each exercise links it to the next one (Superset A, B… across the workout, pink edge; tap again to split); the live screen already rests only after the last move of a superset. Rest, Superset and Remove sit on one row under Sets / Reps / Weight. **Workout screen**: while sets are left, After the workout, Photos & videos and How did it go? fold into one "After the workout" row (Show opens it); it opens by itself once every set is done.
- Dec 9, 2026 (v7.28, owner, from a beginner and a trainer walkthrough): **Beginner**: the welcome finish leads with "Help me build my first workout" (Help me build it), then "Start with 7 short lessons" if they chose Learn the basics, then Home; from scratch is last. A first-ever Today's pick is a real first workout that fits their goals (`FIRSTS`). Help me build it's Full body = one main move per area (legs, chest, back, hips, shoulders, core), easier versions first for beginners. The workout banner's time left counts the sets that are left ("All 12 sets done · tap Finish workout" when done), and Finish saves straight away when every set is done. The workout's "How did it go?" also fills that day's journal mood. Home shows "New here? Start with the basics" until the starter lessons are read (if they chose Learn the basics). The exercise picker shows 6, then "Show all N". **Trainer**: **Share by link** (`lib/share.ts`, `/import`): ↗ Share on any planned or finished workout and "Share this plan with someone" on a program; the whole workout or program is in the link (after #, never sent to a server), and opening it shows a preview with Start now / Put on this day / Save to my workouts, or Start this program. Works with no accounts. Programs: your own plan starts at your level; Start can't be tapped twice ("Started ✓"); advanced week 1 says "find your working weights; leave 1–2 reps in the tank". The Workouts tab drops the Build my week tile (Help me build it → This week does it).
- Dec 9, 2026 (v7.27, owner): **Every move can be learned.** 130+ named moves that aren't in the exercise library (yoga, Pilates, stretches, drills, cardio) get a how-to page (`/moves?name=…`, `content/howto.ts`): numbered steps, where you should feel it, one mistake to avoid; versions ("Tree pose, hand on chair") share their base move. Every move name in a ready-made workout, the workout screen, focus mode and Watch the moves opens its how-to (`howtoHref`). **▶ Watch a video on YouTube** on every how-to and exercise page (a search for that move). **3D figure**: real joint limits for every pose (elbows only fold forward, knees only fold back, enforced in the solver, so no move can bend a joint the wrong way); plank and push-ups redrawn as a straight body line; 20 new holds (child's pose, down dog, cobra/sphinx/locust, all-fours for bird dog and donkey kick, cat-cow, fire hydrant, standing and seated forward folds, corpse, knee hug, legs up the wall, lying hamstring stretch, boat, tree, quad stretch, calf stretch, wall sit, deep squat, chair pose). Drills that need real motion (boxing combos, carioca, sled) show steps + video instead.
- Dec 9, 2026 (v7.26, owner): **10+ ready-made workouts in every category** (87 in all; 38 new in `content/library-cats.ts`). Running: Tempo Run, Long Run, Hill Repeats, Treadmill Pyramid, Fartlek Play, 5K Race Pace, Runner's Strength. Yoga: Hip Opener Flow, Core Yoga, Yoga for a Happy Back, Power Yoga, Yoga for Runners, Yin Deep Stretch, Chair Yoga. Pilates: Abs Series, Full Body, Arms & Posture, Legs & Inner Thighs, Standing, Back Care, Cardio. Cross-Training: Heavy Bag Boxing, Kettlebell Conditioning (EMOM), Jump Rope Skills, Battle Ropes & Sled, Agility & Speed Drills, Boot Camp, 20-Minute AMRAP. Mobility: Shoulder Mobility, Desk Worker Reset, Knees & Ankles, Foam Roll Recovery, Dynamic Warm-Up, Full Body Stretch. HIIT: Tabata Four, EMOM 20, Stairs HIIT (StairMaster or real stairs), Dumbbell Complex. Counts: HIIT 10, Strength 11, Gym 16, Running 10, Cross 10, Yoga 10, Pilates 10, Mobility 10; by body part every page has 12 or more.
- Dec 9, 2026 (v7.25, owner): **10+ ready-made workouts per body part**, and a workout can count for more than one (`LibWorkout.parts`; an arms + chest day shows on both pages). Body part pages now score Shoulders and Arms separately (`partScore`), tagged workouts first. 25 new workouts in `content/library-more.ts` (49 in all): For the Gym +13 from the **Bodycraft Exercise Guide** cable station (Cable Chest Builder, Chest & Shoulders Press Day, Cable Shoulders 360, Cable Arms, Cable Back & Biceps, Back & Rear Shoulders, Leg Machine Circuit, Cable Glutes & Hamstrings, Cable Core, Functional Cable Circuit, Home Gym Total Body, Push Day, Pull Day); Strength +8 at home (Dumbbell Arms, Dumbbell Shoulders, Chest & Back Supersets, Glute Builder, Bridge & Band Glutes, Standing Core Strength, Dumbbell Total Body Circuit, Arms & Abs Express); HIIT +3 (Upper Body, Legs & Glutes, Abs); Mobility +1 (Hip & Glute Activation). Counts: Chest 14, Back 12, Shoulders 13, Arms 11, Legs 12, Glutes 10, Core 12, Full body 11. **31 new exercises** from the guide (`bc-…`, steps in our own words, on existing 3D figures): cable / converging / incline / decline / standing chest presses, cable incline and low-to-high flys, cable and converging shoulder presses, cable lateral and front raises, upright row, shrug, external and internal rotation, cable mid row, one-arm row, standing row, straight-arm pulldown, overhead cable curl, overhead cable triceps extension, cable kickback, woodchop, oblique twist, side bend, seated knee raise, standing and seated leg curls, hip adduction (125 starter exercises).
- Dec 9, 2026 (v7.24, owner): **Coach's notes inform, they don't correct.** A one-sided part is said plainly ("These 3 arms moves all work biceps. That's fine if it's the plan.") and every other area is offered as an optional + add, not a swap: for arms that's triceps, forearms and shoulders (nearby parts: Arms/Chest/Back → Shoulders, Legs ↔ Glutes; + Add a move lists them too). **Forearms** are part of Arms: 3 new moves (Dumbbell / Barbell / Cable reverse curl, 94 starter exercises, on the curl figure); arm days pick biceps, triceps, biceps, triceps, then forearms. **Warm-up:** quick adds are Dynamic stretches, Stairs (StairMaster or walking stairs), Treadmill, Bike, Jump rope (`WARMUPS`; slow stretching stays in After the workout), plus **No warm-up today**, which folds the card to one line (`Workout.noWarmup`, Add one to undo). Nothing is picked unless you pick it. Help me build it asks **7. Warm-up?** (None by default, or any of those), and they land on the workout's warm-up list.
- Dec 9, 2026 (v7.23, owner): **Help me build it** (`/coach`, `lib/coach.ts`) for people who don't want to pick from every option. Six taps on one page: what to work on (body parts, one or more), Today or This week (2–6 days, starting today or next Monday), how long (20–60 min; the number of exercises fills in from the time and can be changed), where (your places and their gear), the heaviest weight you'd use (never suggested above it), and what it's for (Tone & endurance 12–15 slow / Build muscle 8–12 / Get stronger 5–6, from the NASM phases) plus level. The workout builds live below: moves rotate through each part's pieces (Arms = biceps, triceps; Legs = quads, hamstrings, calves; Chest = press, upper chest, fly…), first-timers skip the hardest moves, weights start by level and gear. **Coach's notes** say what to change ("3 of your arms moves are biceps and none are triceps" with a one-tap swap; a core move to finish; the same part two days running in a week). Every move: ⇄ swap (same job), ✕ remove, tap to change sets / reps / weight or order, + Add a move grouped by job with "(none yet)". Start now, Save for later, or Put my week on the calendar. Entry points: Home "Help me pick", the Workouts tab tile, and each body part page ("Not sure what to pick? Build me a … workout"); picking exercises on a body part page now says "2 biceps, no triceps yet".
- Dec 9, 2026 (v7.22, owner): **Body part cards show a standing body** (`BodyFigure`, from the muscle-map drawing): arms at the sides, Man or Woman (a switch under Browse by; same setting as the muscle map, `mapBody`), the part's muscles glowing white. Back and Glutes are seen from behind (glutes with hamstrings); Legs and Full body show front and back. **Leg days cover the whole leg**: quads, hamstrings, glutes and calves; the Builder's Legs section shows "Round out leg day" with one-tap + Romanian deadlift / + Glute bridge / + Calf raise for whatever is missing; Build my week's Lower body day swaps its plank for a calf raise.
- Dec 9, 2026 (v7.21, owner): **Browse by Category | Body part, the same way.** `lib/parts.ts` gives each body part one colour, figure and line (Chest orange, Back teal, Shoulders violet, Arms red, Legs blue, Glutes pink, Core yellow, Full body lime; HIIT white, Run cyan), used by the Builder pieces, workout sections, the day summary and the browse cards (`partColor`, `blockTint`; replaces colour-by-position). The Workouts tab's "Browse by" switch (remembered) shows the same big cards for categories or the 8 body parts (replaces "Target an area" and its Rested labels). A body part page (`/workout/browse?part=Arms`, old `?area=` links still work) looks like a category page: hero card, ready-made workouts for that part, then its exercises with + (✓ when picked) and "Build with these →", which opens Build your own with a section in that part's colour.
- Dec 9, 2026 (v7.20, owner): **Photos, videos and files, always optional.** `lib/media.ts` keeps files in IndexedDB on the device (photos shrunk to 1600 px JPEG; 250 MB cap per file) and a small `MediaMeta` record in the data. `MediaStrip` (thumbnails, + Add, full-screen viewer with Save to phone / Delete). Places: each exercise (small "📷 Photo" in the card and in Focus; next time the same exercise comes up it shows "Your photos of this from before"), the workout (folded "📷 Photos & videos" row; shown on the day summary), and the Journal (fourth tile "Photos & files", any file type). **Progress** now owns Goals, Badges and the Monthly report (three tiles at the top) and shows Photos & videos only once any exist; **More** is Journal, Friends, Educate and Settings. Today's pick reason no longer says "X is rested and ready"; it says what you did recently ("You last did legs 2 days ago", or "You did back yesterday, so this one gives it a rest").
- Dec 9, 2026 (v7.19, owner): **One job per tab.** Tabs are Home · Workouts · Calendar · Progress · **+ More** (Journal, Friends, Educate, Goals, Badges, Monthly report, then Settings: Profile & settings, App colour, Account). **Home** drops the week strip (the Calendar tab owns that) and leads with one focal card: in progress → Continue; planned today → Start / View & edit; done today → Summary / Do this again; nothing → Today's pick with Start, plus Build your own, Repeat <last workout>, All workouts and Plan another day. Then Coming up (next 3 planned days), Sent to you, My goals. **Build my week** asks "Build it around… My goal | My body type" (goal cards show what the week looks like: Build muscle, Tone up, Lose weight, Get stronger, Endurance) and **Your level** (Beginner = NASM stabilization 2–3 × 12–15 slow tempo; Advanced = +1 set). **Educate** is articles only (body-type guide and ready-made weeks removed; body types are lessons). **Journal** starts with a two-tap check-in (How was today? 5 moods + tags like Slept well, Sore, Ate well), then three tiles that each open one thing: Food, Notes, Sleep & weight (`JournalEntry.mood`, `tags`).
- Dec 9, 2026 (v7.18, owner): **Build today, then extend it.** "Do this again" (`RepeatSheet`, `lib/repeat.ts`) on a finished or planned workout and on a past day's Repeat: tap the days you'll train on a 7-day strip (nothing is assumed: the day you pick is your next training day; "Every other day" is the one shortcut). Tap a picked day to put something lighter on it instead (Short stretch = Daily 10 Mobility, Longer stretch = Wind-Down Stretch, Easy cardio = Run-Walk Starter fitted to 20 min, with live minutes) or make it a rest day; days that already have a plan say so. Then, for this workout's days, "Exactly the same" or "A little more weight" (+5 lb, +10 on barbell/machine squats, deadlifts, leg presses and hip thrusts; after a workout only lifts with every set done go up). Each day is its own planned copy, editable alone; "Or change it first" opens the Builder. A warning shows for back-to-back hard days (about 48 h rest). The Builder's "Not sure what to do?" box is replaced by "Just today, or more days?"; Build my week moves to a Your workouts tile. Planned days are edited in place: every exercise card has a visible "✎ Edit" (sets, reps, weight, rest, timed) next to ⇄ Swap, and each section has "+ Add exercise". **Learn is renamed Educate**; food lessons now list 10 foods for before and 10 for after a workout (29 lessons).
- Dec 9, 2026 (v7.17, owner): **Real workouts built from NASM principles.** New `docs/TRAINING_PRINCIPLES.md` (the
  coaching memory: OPT phases → our levels, FITTE, heart rate zones, workout shape, special populations, body-type
  evidence, sources). The library is now **8 categories × 3 workouts** (24), each written beginner-first: Beginner =
  Stabilization (12–20 reps, slow 4/2/1 tempo, steadier versions), Intermediate = Strength Endurance / Muscular
  Development (8–12, supersets), Advanced = Strength / Power (heavy 5–6 or fast power moves). **Boxing became
  Cross-Training** (Boxing & Kickboxing Rounds, Athletic Conditioning, Row, Bike & Carry). Body type stays education
  in Learn; workouts are fitted by goal, level, time, place and joints. Section **repeat emblem**: our own circular
  arrow with the count inside (like a music app's repeat-one) and "times" under it, greyed "once" for single passes.
  Learn: "When to eat before and after" rewritten (snack 30–60 min before / meal 2–3 h; 20–40 g protein within ~2 h
  after) and new **"Foods that fuel your workouts"** (real-food ideas, before and after; general guidance, not a meal
  plan). Builder: "block" is now **section** ("1 · Add a section", "2 · Your sections"), and "plug in a block" is
  **"or copy exercises you've done before"** with tabs Starter sets · My routines · Past workouts and **+ Add these**.
  **Puzzle pieces you can drag** (owner): "1 · Add a section" is a tray of pieces (Chest, Back, Shoulders, Arms, Legs,
  Glutes, Core, Full body, HIIT, **Run** = a 10-min run already in it). Tap a piece to add it at the end, or drag it
  down into place (a glowing line shows where). Each section has a ⠿ grip: hold and drag to reorder; drag it onto
  "Drop here to remove" at the bottom to take it out (Undo for 6 s). Holding near the top or bottom scrolls the page.
  Works with a finger (pointer events). Your sections sit right under the tray; "Copy exercises you've done before"
  folds into one row below them.
- Dec 9, 2026 (v7.16, owner): **Watch the moves, big clear plan, ⟲ Nx, Music.** Each section of a workout page
  ends with **▶ Watch the moves · N**: a full screen with one card per move (number, our 3D figure as a still; tap ▶
  to play it live and drag to turn; name, amount, note, How-to steps). Named moves without their own figure use the
  nearest movement pattern ("Close match shown"); moves with no honest match (child's pose, breathing, punches) say
  "3D demo coming soon · follow the note below" instead of a wrong picture. The plan's text is bigger with roomier
  rows (names 18.5 px, notes 15 px, section titles 25 px). Section badges are **⟲ 3x** (repeat 3 times; ⟲ 1x greyed
  for once through) instead of "3 ROUNDS". **Music** button (round, next to Start and Finish workout): Open Spotify /
  Open Apple Music (opens the app, or the web player if it isn't installed), remembers your app; music keeps playing
  when you come back, controlled from the lock screen / Control Center (a web app can't control it directly).
  Also: page tops leave room for the status bar when opened from the Home Screen.
- Dec 9, 2026 (v7.15): **Improvise, fit and follow (phases 1–6, owner).** Rule: at any moment at most 3 buttons plus a
  short list of up to 5. (1) **Swap sheet** on every exercise (⇄): optional why (Machine taken / Don't have it / Hurts
  or too hard / Just change it) re-sorts the **best 5 swaps**, each saying why it fits (Same muscles, Easier, Harder +
  equipment); **Do it later** (moves it to the end), **Skip it today**, search; then **This time only** or **Always in
  this workout** (changes the routine, or is remembered for that ready-made workout). Undo for 6 s. Weights convert
  between equipment. **Suggested weight** from last time: all sets done → +5 lb (+10 barbell/machine leg moves), else
  stay; one-tap Use. (2) **Places**: Home / Gym / Travel, each with its equipment (Free weights, Machines & cables,
  Bands & other); ready-made workouts swap any move needing equipment you don't have ("instead of …"). The workout
  page's Fitted card becomes chips: **Level ▾** (+ Easy on joints) · **Time ▾** (As written / 20 / 30 / 45 / 60) ·
  **📍 Place ▾** · **⇄ Switch**; ⇄ on any move to swap before starting. (3) **One at a time** (default while a workout
  runs; "Whole list" still there): lifting = big Reps / Weight boxes (per hand for dumbbells; barbell plate math),
  History, Swap, **Log set**, moves through a circuit; timed = **Follow along**: big countdown, back / ✓ / skip, a
  segment per exercise, starts the next move by itself when there's no rest. The screen stays awake during a workout.
  (4) Programs show **week by week as day tiles** (number, day, minutes, ✓); **Your plan** card on the Workouts tab
  (this week's tiles + Start / Open the next day) replaces Today's pick while a program runs. (5) **Target an area**
  row (Abs & Core, Chest, Arms & Shoulders, Back, Legs, Glutes) → workouts that work it most; **goal chips** in View
  all (Lose fat, Build muscle, Get stronger, Tone up, Move better); 2 **Wall Pilates** workouts. (6) **Switch**
  (workout page and in a workout): Shorter version / Same muscles, different equipment (no machines or cables) /
  Something else (3 picks; sets already done are saved). **Muscle freshness**: area tiles say Rested or Worked
  today/yesterday, "N days since your last workout", and Today's pick favours rested areas and says why.
  Follow-ups before merging: 4 hamstring curls added to the starter list (Dumbbell lying leg curl, Stability ball
  leg curl, Sliding leg curl, Nordic curl) so "Machine taken" on a leg curl offers real curls; hard bodyweight moves
  (Nordic curl, pull-up, chin-up, hanging leg raise, ab wheel, triceps dip) count as Harder in swaps. In a workout,
  one action row: Pause · Switch · ⏱ Timer · ⋯ (Mark incomplete, Delete), and in One at a time the warm-up folds
  into one row ("Warm-up · 2 of 4 done · Show") so the current exercise shows on the first screen.
- Dec 9, 2026 (v7.14): **Home shows this week (7 days)** instead of the month, with a **Show calendar ›** button to the
  full Calendar (owner).
- Dec 9, 2026 (v7.13): **Workout tab rebuilt around workouts** (owner): Today's pick, View all, Browse by category
  (8 big cards incl. Running, Boxing & Kickboxing, Mobility & Recovery), 30 ready-made workouts that fit every level,
  with Easy on joints and Short on time. Removed duplicates from the tab: the separate Programs card and Exercise
  library card (now a tile and the search button). "Browse by kind" explainers replaced by the category pages.
  Layout and wording are our own (no other app's titles, text or workouts); rewrote two workouts that were too close.
- Dec 9, 2026 (v7.12): **Stage 6 built: Profile + settings (3.22), Theme colour, Admin (3.16), Train together,
  notifications.** Decided while building: the avatar opens **Profile** (Account stays for sign-in and sync status);
  Home's top right is Send (signed in) · rainbow ring · avatar with an ADMIN badge for admins. Units stay **lb**
  (kg shown, switched off, for later). **Download my data** downloads right away (workouts and journal as CSV, or
  everything as JSON) instead of email, as there's no email service yet. Delete my account and Admin's delete keep
  workouts already sent (the send loses its sender). Theme is saved with your data (synced) and painted before the
  page loads; tinted backgrounds that used the green now follow the theme. **Train together** = tag a friend on a
  block (section 7 item 4, the simpler way first): their sets sit beside yours in friend-blue; when the workout is
  saved finished, their copy (their sets as theirs, yours as the partner) is put on their calendar as "<workout>
  with <name>" (blocks from one workout join up), counting toward their history and records. Friends → Train
  together opens the Builder with that friend in every block. Past day shows the Together card; Plug in shows
  "with <name>". A live shared workout (both phones at once) is later. **Notifications** are web push (Chrome,
  Edge, Firefox; iPhone once added to the Home Screen): friend requests, sent workouts, cheers, Train together, and
  a morning reminder for workouts planned that day (planned workouts have no clock time yet, so not "30 min
  before"). The server checks each event really happened and the person's switches before sending. Admins are set
  in the database (README). Database: `supabase/migrations/0002_admin_together_notifications.sql`.
- Dec 9, 2026 (v7.11): **Stage 5, part 2: accounts, sync, Friends (3.23), Send a workout (3.13), Pick or mix
  (3.14)** built on Supabase (free plan, via the Vercel Marketplace). Decided while building: sign-in is email +
  password (Google button wired, needs the Google provider switched on in Supabase; Apple later, before the iPhone
  app). The app works signed out exactly as before; signing in is optional and lives behind the avatar on Home
  (→ new **Account** screen: sync status, Privacy "who sees my workouts" Only me / Friends / Friends + coaches,
  Friends, Send a workout, Sign out). Your own data syncs as one document per person, newest save wins; the first
  time a device meets an account, the two copies are merged (workouts, routines, journal days and goals by id).
  Friends see only finished workouts, badges and programs started from the last 30 days (never journal or weight).
  Invite link = `/friends?add=<id>`. Inviting an email that isn't on GIDDIT yet saves the request (and any sent
  workouts) and hands them over when that email signs up. Home gets **Sent to you** (with Send a workout ·
  Friends links) for people signed in. A send's status moves on its own: Your pick / Pending → Accepted (when they
  put it on their calendar) → In progress → Completed (from their workout), or Declined ("Not this time").
  Accepting puts the workouts on their calendar marked **From <name>** and the meals into that day's journal.
  Not built yet: Train together (button shown, disabled), Admin (3.16), push notifications. Database:
  `supabase/migrations/0001_accounts_friends_sending.sql` (row-level security on every table).
- Dec 9, 2026 (v7.10): **Stage 5, part 1: Achievements (3.20) and Monthly report (3.25)** built, calculated on the
  device. Rules decided where the spec was open: a streak counts workout days; gaps of up to 2 days with nothing on
  them are rest and don't break it; a missed planned workout breaks it unless made up later that week. Full week =
  a past Monday–Sunday with at least 2 workouts on the calendar, all finished. Kinds for "Try 5 kinds": Strength,
  HIIT, Cardio, Boxing, Pilates, Stretch (from the kind of day). Milestones: Lost 5 / 10 lb, goal weight, Squat 135,
  Bench 135, Deadlift 225 lb. Report: months with a finished workout; headline and tip written from the numbers;
  Share my month makes a 1080 px picture of the top numbers only; Save as PDF uses the print dialog. Progress shows
  "N-day streak · Achievements ›" and last month's report row; Completed links Achievements. Hosting: Vercel project
  `fitness-tracker` with the Supabase integration (keys as sensitive env vars, Production + Preview).
- Dec 9, 2026 (v7.9): **Stage 4 built** (no design change): Programs (3.19: active program card with End program…,
  the 6 ready-to-go programs, set your own, levels rising week by week with harder days first, week tabs and notes,
  how one move levels up, Edit any day for every week or one week with swap / add / move up / remove, Your version
  and Back to the original, Start puts every day on the calendar from next Monday, Save for later), Build my week
  (3.18: the five questions, the live week, Put my week on the calendar), Learn (3.17: starter path, search, topic
  chips, body part / goal / sort, Lamar's body-type guide with Highlight a type to compare and the 1-on-1 ask,
  ready-made weeks by body type → Build my week, the 27 lessons with free links, Mark as read, Save, Ask for a
  lesson). Content and rules are copied from Programs / Plan / Learn.dc.html into `src/lib/content/`. Program and
  planned-week moves match the starter exercises by name, so most have the 3D how-to; the rest are named moves.
  Lesson and 1-on-1 requests stay on the device until accounts exist. Every free link still needs checking.
- Dec 9, 2026 (v7.8): **Stage 3 built** (no design change): Progress (3.7: exercise picker, Est. 1RM / Top weight
  / Reps chart with hover, change since the first month, sets per muscle this month, every workout for a muscle by
  month and week back to the first, new personal records), Journal (3.8: workout notes, sleep, body weight, wake-up
  feeling, meals with Undo, notes with the mic, All entries with filters), My goals (3.12: strength with step
  ladder, fitness with checkpoints, custom; strength goals update from logged sets), Weight goal (3.11: plan, pace,
  weigh-ins vs plan chart, Days / Weeks / Months table, Today). The journal's body weight is the weigh-in, so it
  is typed once. Home shows My goals; Past day shows Journal that day.
- Dec 9, 2026 (v7.7): **Stage 2 built** (no design change): Save as routine (name; Just save it, or Put it on a
  date, Just once / Every week; weekly days show as Coming up and become a planned workout when opened, and a
  deleted one comes off only that day), Plug in a block with Ready-made / My routines / A past date tabs (ready-made:
  Beginner push, Beginner pull, Beginner legs, Core basics, HIIT finisher, Boxing basics, Stretch + Pilates), Workout
  tab Your workouts: Saved / Scheduled / Completed / Made by me with bookmarks, sort chips, Use as base, Start, Do
  again; routines count times used and last used when a workout from them is finished.
- Dec 9, 2026 (v7.6): **Our own 3D figure replaces the photos** (owner: "an animated thingy, not an actual person";
  style to aim for: the light anatomical figures in other apps, drawn our own way). A light-grey anatomical body
  (pecs, six-pack, obliques, lats, traps, delts, biceps, triceps, forearms, quads, hamstrings, calves, glutes),
  dark shorts, short hair, on a white studio backdrop with a soft floor shadow; main muscle matte red, helpers
  orange; simple drawn equipment (dumbbells, barbell with plates, kettlebell, cable + column, band, bench, seat,
  bar, dip bars, treadmill, bike). 40-odd movement patterns cover all 87 starter exercises (arms and legs reach
  their bar, floor or handle by IK); own exercises get a stand-in by body part. How-to (3.3): the move loops, drag
  to turn, pause; still for reduced motion. List rows: a still of the figure, drawn on the phone when the row
  scrolls into view. three.js loads only when a figure is first needed; no images are downloaded. Code:
  `src/lib/figure3d.ts`, `src/components/ExerciseFigure.tsx`. The **muscle map** (3.3 Muscles worked card, from the
  canvas board) is now in the app too, under the figure, with Male / Female remembered. A sculpted, licensed or
  commissioned 3D body (section 7 item 7) would still look better; the figure code is ready to swap in a glTF.
- Dec 9, 2026 (v7.5): **Exercise photos** (owner: "show me what it looks like"): start and end photos from
  free-exercise-db for all 87 (section 7 item 2). A small start photo on every exercise row (library, the "+ Add
  exercise" picker, workout cards); tap it in the picker to see the move bigger without adding it. The how-to page
  (3.3) shows the photos flipping start ⇄ end every 1.2 s, with pause, Start and End. Photos download only when
  on screen (the end photo only when the demo flips to it) and are then kept on the phone.
- Dec 9, 2026 (v7.4): Owner ideas: **Target a muscle** in the exercise picker, with "Also works" picks from other
  body parts, and **Other ways to work** it on the how-to page (3.26); **Talk to log** with a mic button, journal
  autofill later (3.27); **Snap a machine** photo → machine, how-to, workout and swaps (3.28). New section 7 item 9:
  the AI service these need.
- Dec 9, 2026 (v7.3): Owner decided: **web app** (Next.js, saved to the home screen) instead of Expo, and data
  **saved on the device** first; Supabase sign-in and sync come later (sections 0 and 7).

- Dec 9, 2026 (v7.2): Programs: **edit any day** of a ready-made or custom program: swap a move (suggestions by
  muscle and level, or type your own), add a move, move up, delete with confirm; for every week or one week;
  "Your version" with Back to the original (3.19).

- Dec 8, 2026 (v7.1): "My plans" renamed **My goals** (Home section, screen 3.12: Set a goal, Save goal). "Plans" now
  only means a week or program of workouts (Build my week, Programs).

- Dec 8, 2026 (v7): The last screens are drawn: **Profile + settings** (3.22), **Friends** (3.23), **Exercise
  library** with own exercises and favourites (3.24), **Monthly report** (3.25). Home's avatar opens Profile;
  Workout tab has a search button; Progress links the report. New section 0 "Start here" for the new repository.

- Dec 8, 2026 (v6): Ideas from the owner's screenshots of another training app, done in GIDDIT's own look (no
  copied photos, names or badges). Workout tab rebuilt (3.4): Programs card, Your workouts (Saved / Scheduled /
  Completed / Made by me), Browse by kind with explainers. New **Programs** (3.19): levels go up week by week, moves
  change or get heavier, mixed weeks, 3 / 5 / 7 days. New **Achievements** (3.20): streak, badges, milestones, own
  goals. New **Welcome after sign-up** (3.21): email code, name and optional birthday, opt-in, how often → level,
  goals. Learn: "Read more" is now **Explore**. Build my week: 2–7 days (7 adds a recovery Sunday).

- Dec 8, 2026 (v5): Home calendar shows only Done and Coming up; tap a day to see its workouts and who they're
  from; Build a workout removed from Home; Sent to you folds up with a count. Builder: kinds of training,
  cross-training equipment + "something else", delete only from Edit (with confirm), plug in from Ready-made / My
  routines / A past date, save a routine to a date (once or weekly). New **Build my week** (3.18). Exercise: "Try it"
  row removed, Edit for sets, reps, rest, equipment, superset. Workout in progress: Pause / Resume, Mark incomplete /
  Pick it back up, Delete… in a row, add an exercise after any exercise, superset with any exercise, journal card
  at the end that saves to the Journal. Journal: today + all entries linked to workouts; meals simplified to five
  categories with + Add more. Learn: Read more, Body part / Goal / Sort, ready-made weeks by body type, push/pull
  explained, no "pick your body type". Theme: quick picks + strength + brightness only.
- Dec 8, 2026 (v4.1): **Theme colour**: anyone can switch the main colour to any hue (quick picks + rainbow,
  strength and brightness sliders), from a rainbow button on Home; meaningful colours stay fixed. **Lamar's
  body-type guide** (from the owner's Gemini deck) added to Learn: the 3 types, build muscle, lose fat, macros,
  eating habits, "which one are you" highlighting, and a 1-on-1 goal-check request.
- Dec 8, 2026 (v4): Anatomical **muscle map** (front + back, main red / helpers orange, Male/Female, tap any group)
  and a **3D push-up demo** spec (3.3). **Coach mode → Send a workout**: anyone can send, with a "Send it as" name
  (Lamar / Coach Lamar / custom) and invite by email; Home says "Sent to you" with "From <name>" and has a Send pill
  and an admin avatar. New **Sign in / Create account** (Google or email; Apple on iPhone) 3.15, **Admin** 3.16 and
  **Learn** 3.17 (27 free lessons: basics, muscles, goals, body types, nutrition, recovery, myths) with a Learn card
  on Home. Colour-coding rule written down (keep it).
- Dec 8, 2026 (v3.1): Plugged-in blocks are editable in the Builder (sets, reps or seconds, timed, weight, rest,
  duplicate, remove, reorder blocks); Reps/Timed switch on Build-from-scratch rows.
- Dec 8, 2026 (v3): Coach mode can send **several workouts as options** (A, B, C…) with a "Let them mix pieces"
  switch. New member screen **3.14 Pick or mix**: do one, two or three whole workouts, or take blocks (puzzle
  pieces) from different options into My mix and reorder them, then spread picks over days and times of day. Home
  shows such a send as "3 workouts to choose from · Your pick" with a Pick or mix button. The coach sees each
  member's picks.
- Dec 8, 2026 (v2): Renamed the app **GIDDIT** with a racked-barbell T logo; palette is now **black + neon green**
  (all tokens in section 2). **Volume removed everywhere** (Home stats, Past Day, Progress tab → "Top weight",
  Build summary → time estimate, completed summary → Reps). New Home: calendar first, Build a workout / Make a plan,
  coach cards, my plans (3.1). Added Weight goal (3.11), My plans (3.12), Coach mode (3.13). Journal "What I ate" →
  customizable, timed, optional **Meals**. Progress: tap a muscle to see every workout for it by month and week,
  back to the first. Workout in progress: rest timer per exercise, ⏱ count-down / count-up timers, estimated and
  real duration. Build from scratch: **kind of day** chips and **HIIT** blocks (rounds × work / rest).

- Dec 8, 2026: Added screen 3.10, Workout in progress: planned / in progress / completed / editing states, check off
  each set, timed sets with a countdown, edit / duplicate / remove an exercise, finish & save, edit and save a
  completed workout, delete a plan or workout (with a confirm), and a fully editable Warm-up and After the workout list.
- Dec 8, 2026: Picked the 87-exercise starter list (section 6). Added screen 3.9, Build from scratch: body part and
  equipment dropdowns, type-to-search, make your own, plug in a past block, sets / reps / lb per exercise.
- Dec 8, 2026: Added section 6, keep it small (starter list, add exercises as needed, build in stages).
- Dec 8, 2026: Version 1. Eight screens: Home, Builder, Exercise, Routines, Calendar, Past Day, Progress, Journal.
- Dec 10, 2026 (v7.47, owner): **Get ready + Quick log.** Train opens with a small **Get ready** row: 🎧 Headphones (a 2-step guide: Control Center → AirPlay, since a web app can't switch Bluetooth), ⌚ Watch (Apple Watch / Apple Health sync comes with the iPhone app) and 🎵 Music; 🎧 also sits next to 🎵 in a live workout. More → **Watch & Health** opens the watch sheet. No Wi-Fi control. Home gets **Quick log** under the week: Meal, Water (cups), Steps, Weight, Mood, saved to that day's journal (Journal shows water and steps). Activity rings only show once there is something to show.
- Dec 10, 2026 (v7.48, owner): **Swipe the week, filters like a sorter, take one part, body types to Learn.** Home's week swipes (left = next week, right = last week, as far as you like; ‹ › and **Today** do the same); another week lists everything on it. Tapping a day shows it with **+ Add a workout on <day>**; **+ Add** opens **Add a workout**: pick the day, then *Build it myself*, *Pick the moves for me*, *A ready-made workout* (Workouts shows "Pick a workout for <day>", and the workout's button becomes **Plan for <day>**) or *Follow a program*. Filter chips are square-cornered and multi-select: tap several, tap one again to take it off, All / Any clears (For you today's time chips 15 / 20 / 30 / 45+ min, each "this long or less"; Workouts' Category / Body part chips). Each main section of a ready-made workout has **+ Add just this part to my workout**: that circuit, with its rounds and reps, goes into the workout being built, labelled "<workout> · <section>", so parts of different workouts build one. **What's what:** *Build it myself* = you pick every move; *ready-made workouts* = one finished session you can start, fit (level, time, equipment, swaps) or take parts from; *programs* = 2–4 weeks of planned sessions that get harder each week. Programs and Build my week no longer offer plans by body type (built around goal and level instead); body types live in Educate, where a **Start here** card leads with *Start slow: your first month*, *How to lift safely* (new), *Form before weight* and *The three body types* (with why GIDDIT doesn't program by them). These come first in the beginner path, so Home's Learn card suggests them first.
- Dec 10, 2026 (v7.49, owner): **Dip bars, left/right, clear descriptions, clean-up.** *Dip bars* is in the equipment list (What I have); dips and dip-bar moves need dip bars, and pull-ups and hanging moves need a pull-up bar, so a home day without them swaps them out. New moves: chest dip, dip bar support hold, knee raise, leg raise, L-sit hold, inverted row and incline push-up, band-assisted dip, band push-up, decline, wide, pike and archer push-ups. New ready-made workout **Dip Bars + Push-ups** (Strength). Searching "dip bar" finds the dip-bar moves. Holds (planks, L-sits, wall sits) are added as timed sets. **Left / right:** one-sided moves show an **L R** badge and say *Each side: all reps on your left (L), then your right (R)*; alternating moves (lunges, skaters, bounds, mountain climbers) say *Alternate sides: L, R, L, R…*; each set shows L R too. A note meant for one version ("Archer: each side") only marks that version. **Descriptions:** opening a category or body part shows *What is …?* (what it is, a session, good for). **EMOM 20** was 16 minutes, so it's now **Every Minute on the Minute**, and EMOM is spelled out wherever it appears. **Wording:** "queue" is gone from what people read; it's always *your workout*. **Clean-up:** removed 4 unused components (old program tiles, coming-soon, drag pieces, old focus mode), ~35 unused functions and 112 unused style rules.
- Dec 10, 2026 (v7.50, owner): **Learn something swipes.** Home shows three lessons side by side to swipe: the next one on the beginner path, then two from other topics (unread first, new picks each day), with **All lessons ›**.
- Dec 10, 2026 (v7.51, owner): **Journal = Quick log.** Home and the Journal use the same tiles (Meal, Water, Steps, Weight, Mood); the Journal adds Sleep, Notes and Photos, and under the tiles a card for each item shows what is logged (each meal with its time, each drink, mood and tags, sleep, notes) — tap one to keep going. Every log can have a **time (optional)**; from Home, each sheet has **Open in Journal ›** (`/journal?open=water`). The day tags (Slept well, Sore…) live in the Mood sheet. **Water** is in ounces: + Cup (8 oz), + Bottle (16 oz), + Big bottle (32 oz) or type any amount, each listed with its time and removable (older entries in cups are read as 8 oz each).
- Dec 10, 2026 (v7.52, owner): **Sleep by bedtime, food with calories.** *Sleep* asks **Went to sleep** and **Woke up**, typed any way ("10:30pm", "1030", "510" → 5:10 AM; a bedtime from 6 to 11 without am/pm is evening, 12 is midnight; a wake-up is morning) and works out the hours across midnight ("6h 40m of sleep"); the Journal's sleep card shows "10:30p to 5:10a". **Food:** the Meal sheet shows today's calories, protein, carbs and fat, and with an optional daily goal "Goal − Food = Left". Add food three ways: **Type** it and tap **✦ Count it** (Claude estimates each item: serving, calories, protein, carbs, fat), **Photo** (a plate, a drink or a nutrition label) or **Scan** a barcode (camera, or type the number; Open Food Facts). Every number and the servings (½ steps) can be changed before saving; or type the numbers yourself. Count it and Photo need `ANTHROPIC_API_KEY` on the server (README → Food recognition).
- Dec 10, 2026 (v7.53, owner): **× on a set, Save… choices.** Every set row in the builder has an **×** to take that set out (with **Undo**; not a finished set, never the last one); a live workout has the same × on sets not done yet. The builder's **Save…** button (was "Save for today") opens **For today**, **Another day** (pick a date → Plan it) or **As a routine**.
- Dec 10, 2026 (v7.54, owner): **Light look and motion.** The app is light by default: slate-200 background, white cards with a soft shadow, dark text; the neon green stays as the fill for buttons and done days (`--accent-fill`), with a deeper green (`--accent`) for green text and lines so it reads on white. **Dark** is one tap away in More → Look & colour (Appearance: Light / Dark); every theme colour works in both. Builder: the three tools are tiles (**Pick for me** in green with a sparkle, **Add moves**, **Start from…**) that tilt back a little in 3D when pressed; each section has a wash and side bar in its body part's colour, a glowing number, and the sets ring spins when the count changes; sections rise in, open with a soft unfold, and set rows slide in. The Start button has a slow light sweep, the week turns like a page when you swipe it, logged Quick log icons pop, and buttons press in. All motion is off for people who ask their phone for reduced motion. Exercise cards: sets as one table (numbered rows, + Add set, × per row), quick "+5 lb/set" chips, and a picture next to the name.
- Dec 10, 2026 (v7.55, owner): **Bigger text, new fonts, one less Switch option.** Body text 16px and every size up about 1px; headings and numbers in **Bricolage Grotesque**, text in **Figtree**. Filter & sort is one clear button with a sliders icon and the count beside it. **Switch** (during a workout) now has two choices, Shorter version or Something else: "Same muscles, different equipment" is gone, since equipment is chosen when you build a workout and any one move can still be swapped with ⇄.
- Dec 10, 2026 (v7.56, owner): **Friends: one page each, no duplicate card.** Home no longer shows a "Train with friends" sign-in card (Friends is in Explore); "Friends today" appears only once you have friends. Tap any friend (Home or Friends) to open **their page**: avatar, last active, streak, this week as 7 days, **This month: you vs them** (workouts, streak, badges, with bars), what they plan next, their workouts with top lifts and 👏 cheers, badges and programs, and Send a workout / Train together / Remove. **Profile → Privacy → What friends can see**: Past workouts (90 days; off = this week only), Badges, Plans; switching one off also removes what was shared. Equipment → Bodyweight only now lists **Dip bars**. Server work left for friends is in section 7, item 10.
- Dec 10, 2026 (v7.57, owner): **Every log keeps its time.** Steps, weight, mood and notes are now logs like meals and water: each save adds an entry with its time (optional; blank = now), and the sheet lists "Logged today" with × to remove one. The day's value is the latest by time (steps total, weight, mood; notes are all of them). The Journal cards list every entry, earliest first, as "time · what" (meals, each drink, steps readings, weigh-ins, each mood, each note, each photo with when it was added); over 6 lines shows "+N more". Tapping a mood no longer turns it off; tap again later to log how you feel then. Older one-value entries show as one entry. The Activity card and the Weight goal page save through the same log, so every screen agrees. Data: `stepsLog`, `weightLog`, `moodLog`, `noteLog` on the journal entry.
- Dec 10, 2026 (v7.58, owner): **One card shape in the Journal; calories by themselves.** Every Journal card is the same: icon, title and a one-line summary on top, a round **+** on the right (green when something is logged), then one row per entry with the time in a fixed column and the text wrapping under itself (meals show "Lunch · ≈ 520 cal · 38g protein"); mood tags sit as chips; more than 5 entries shows "+N more". The sheets' "Logged today" lists use the same time | entry | × rows. **Automatic numbers:** a meal typed without numbers is counted once in the background through `/api/food` (needs `ANTHROPIC_API_KEY`) and filled in, marked ≈; numbers you type are never changed; if recognition is off it waits and tries again next visit. Meal field `counted`: "auto" (estimated) or "none" (no food found).
- Dec 10, 2026 (v7.59, owner): **Times only where they matter; Coming up in the card shape.** Meals and drinks keep an optional time. **Weight and steps** are one number for the day: type it and Save (or Update / Clear), no time and no list. **Mood and notes** don't ask for a time; each is stamped with when you logged it. Home's week: under the 7 days, **Coming up** uses the Journal card shape: title + summary ("1 in the next 7 days"), a round **+** to add a workout, then rows with the date in its own column (12 / SAT), name and line, chevron; tapping a day turns it into that day ("Tue, Dec 8 · Nothing logged", **Whole week** to go back, + adds on that day); more than 4 shows "+N more · Full calendar". The old "1 coming up ▾" toggle and "+ Add" pill are gone.
- Dec 10, 2026 (v7.60, owner): **Muscle colour tiles and gym feel.** Home's week is seven tiles in the colour of what you trained (chest orange, legs blue, core yellow, back mint, shoulders lilac, arms red, glutes pink, full body lime, HIIT red-orange, cardio blue, yoga/mobility teal) with a drawn gym icon (dumbbell, kettlebell, barbell, plate, heart line, runner, yoga): done = filled, planned = striped with a colour edge, part done = the edge fills round as far as you got, two in a day = split. Only the colours used that week show in a key under the tiles; tiles slide in like plates. Coming up rows carry the workout's colour and icon. An empty future day offers **Pick for me / Ready-made / Build my own**, each opening on that day; a past empty day says Rest day. Planning a workout from the builder now returns to Home (the week shows it). **Gym icons** (`components/GymIcons.tsx`, drawn for GIDDIT) replace the emoji in Quick log, the Journal and Explore, each on a soft tile in its colour. **Motion:** ticking a set pops the box and drops a small weight plate; finishing shows a celebration (ring fills, minutes / reps / lb lifted roll up, plates fall, streak flame, Share / Back to Home); numbers roll up like a scoreboard (food totals, water, Progress this week); a flickering **streak flame** sits by the greeting on Home and grows at 7, 14 and 30 days; the dumbbell on Train's Build a workout lifts now and then. All motion is off with reduced motion.
- Dec 10, 2026 (v7.61, owner): **One tidy row under the calendar.** Under the tiles: the title and a count badge on one line ("Coming up 1"; a tapped day shows "Dec 8 · Rest day" / "Nothing planned"), then a calendar icon button (full calendar) and **+ Add**, both 36 px tall; when a day is tapped the calendar button becomes **Week**. The workout rows follow on the same left edge; the "Tap a day…" hint line is gone.
- v7.62 (Dec 10): Home week bar: calendar and + are equal 38×38 icon squares; + opens the Add sheet, calendar opens /progress#calendar (scrolls to the calendar). One set of training choices (Pick for me · Ready-made · Build my own · Program, `TrainChoices`) on Train, an empty Home day and the Add sheet. Train = Today card, Get ready, then the choices. Live workout de-duplicated: no Edit chip (⋯ → Edit sets & rest), set ✕ moved into the set's edit panel, finished workouts show only the celebration (no extra banner or Share). No pill menus: an exercise's Swap · Timer · Photo are one row of equal centered cards (`.ex-tools`/`.ex-tool`), the ⋯ menu and every `.menu` are 2-column rectangle cards; page-level choice cards share one look (surface, 16px corners, 10px gaps, centered). The rest timer's label has its own line so it never cuts off.
- v7.63 (Dec 10): Live exercise card slimmed (owner: "taking up way too much space"). The last-time box is one slim line, "Last 3×12 · 30 lb", with ⓘ (shows the full sentence, e.g. "…all sets done. Try 35 lb") and a "↑ 35 lb" button that fills the new weight into the sets not yet done (`Suggestion.short` added in `src/lib/swap.ts`). Swap · ⏱ 1:30 · Photo are one 40px row of equal cards, icon and word side by side, never wrapping.
- v7.64 (Dec 10): Live workout layout pass (owner ran a workout: "too jumbled"). Clock bar is one line: clock · "1 of 6 sets / ~10 min left" · ⋯ · pause (44px circles). The bar's ⋯ opens Switch workout · Stopwatch · Mark incomplete · Delete… as cards; the old Switch/⋯ row above the workout is gone while live. Exercise card: 52px picture, name, then one meta line: a ⏱ rest chip (+ Timed / Superset tags). No Reps tag and no repeated "3 × 10 · 25 lb · 0/3 done" line (the set rows say it). Tapping ⏱ opens one rest panel: presets 0:30–3:00, −15/+15, "Start 1:30 now", and a note that rest starts itself after each checked set. Swap, Edit sets, Add after, Duplicate, Photo, Remove live in the card's ⋯ as 2-column cards. Set rows are Set N · reps · weight ✎ · check; Skip set and Remove set are inside ✎ (a skipped set shows Undo).
- v7.65 (Dec 10): Tab bar on every screen (only Welcome, Admin and printing hide it); shorter bar (58px + safe area, `--tabs-h`). Page action bars (workout Finish/rest timer, builder Start, Places, a workout's sticky Start) sit right on top of it. Workout bottom bar: rest timer is one row (time with "Next: set 2" under it, tap the time or ⏸/▶ to pause and resume, −15, +15, Skip); Finish workout + Music only (headphones button removed; Music opens Apple Music / Spotify). Rest label says "Next: set 2" / "Next: <exercise>".
- v7.66 (Dec 10): Workouts page = search, "Browse by category" row, "Body part" row (both always shown, no toggle), New to training, Done before, Quick hits, Your workouts. What's New (featured workout + Preview Blocks) moved to Home under For you today (this reverses the earlier "What's New off Home"). Search on Workouts shows two tabs, Exercises (default, with + to add) and Workouts, each with a count. Category, body part and shelf pages have their own search box ("Search strength workouts") that narrows only that list.
- v7.67 (Dec 10): Saved (More › Saved, `/saved`; also the bookmark at the top of Workouts). Two tabs: Workouts (ready-made `l:`, your workouts `w:`, routines `r:`, programs `p:` from `Data.saved`) and Exercises (`Data.favourites`; the UI word is now "Save" with a bookmark everywhere instead of "Favorite ★": an exercise's ⋯ menu, its page, the exercise library, whose filter now says "Saved"). Saved exercises have + (adds to the workout being built, `d.picks`) and "Add all N to my workout". Using a saved item never unsaves it; only the bookmark does. Saved rows: name and details across the card, bookmark top-right, buttons underneath full width.
- v7.68 (Dec 10): Tab bar icons and labels centred; under them only a sliver of the iPhone home-bar zone (`--tabs-safe: max(env(safe-area-inset-bottom) − 22px, 4px)`, bar = 54px + that). Owner: "too much space down here in the white".
- v7.69 (Dec 10): Owner: "done with the frontend". Full handoff written: `docs/HANDOFF_FULL.md` (current screens, design tokens, data model, sync protocol, backend tables/routes/env, what the backend still needs, acceptance checklist). README points to it first.
- v7.70 (Dec 10): Handed over to a new owner (own Vercel). Backend goes into the DJ app's existing Supabase project in its own `giddit` schema: no trigger on `auth.users`, profiles made on first GIDDIT sign-in (`giddit.ensure_profile()`), Admin/Delete only touch GIDDIT rows (logins are shared), old `public` migrations retired. Plan and hard rules: `docs/BACKEND_HANDOFF.md`.
- v7.71 (Dec 11): Backend moved to the `giddit` schema in code (BACKEND_HANDOFF steps 1, 4, 5). New `supabase/giddit/0001_giddit.sql` (0001–0003 combined; every object in `giddit`; no `create extension`, no trigger or backfill on `auth.users`; `ensure_profile()`; `is_active()` on every write policy so "turned off" works without banning the login; `share_*` columns; functions not runnable by anon; `login_id_for_email()` for admin invites, service role only). Old files in `supabase/legacy-public/`. Both clients use `db.schema = "giddit"` (`src/lib/dbSchema.ts`); the app calls `ensure_profile` before the first sync; `caller()` refuses turned-off people. Admin lists GIDDIT profiles only (`getUserById` per profile, no `listUsers`), turn off/on sets `status` only, delete removes the GIDDIT profile, invites of an existing login add an invited profile instead of an invite email; Delete my account deletes the GIDDIT profile, not the login. New `tests/db/run.sh` (36 checks plus "nothing outside giddit changed"). Playwright added as a dev dependency for `tests/e2e.cjs`; two unused imports removed so `tsc --noUnusedLocals` is clean.
- v7.72 (Dec 11): **Backend moves to its own Neon project** (owner: no Supabase; the DJ app is on Neon). Neon Auth (Managed Better Auth) for sign-in through a first-party proxy `/api/auth/[...path]`; Neon's Data API for the browser via `@neon/neon-js/supabase`, so `auth.*`/`.from()`/`.rpc()` calls stay; server routes use `DATABASE_URL` with `@neondatabase/serverless` and check Neon Auth's JWT (`jose`, JWKS). `db/0001_giddit.sql` replaces the giddit-schema Supabase file: tables in `public`, `public.uid()` from `auth.user_id()`, `profiles.id` references `neon_auth."user"`, `ensure_profile()` reads `neon_auth`, `anonymous`/`authenticated` roles. Admin invites no longer send email (share the link); password reset links return to `/account?token=…`; Delete my account also asks Neon Auth to remove the login. New `docs/NEON_SETUP.md`; BACKEND_HANDOFF marked superseded for setup. `tests/db/run.sh` now uses a Neon stand-in (32 checks; fails if `neon_auth`/`auth` change). PR 19 (Supabase version) closed.
- v7.73 (Dec 12): **Master UI redesign** (owner's GIDDIT Master UI, UX & Architecture handoff). Lime accent (#B8F227), Light / Gym Dark toggle, 4 tabs (Home, Workouts, Train, Progress; More moved into the avatar's Profile & Account sheet). Owner's real logo artwork in the header and as the app icons (`public/giddit-logo.png`, icon-192/512, apple-touch-icon, favicon). Home: Today's Workout hero (Start, 25-Min Express, Today's pick), Today's Fuel & Hydration card (+8 oz water, Log Next Meal), weigh-in strip, past-day receipt. Active workout: one exercise at a time cockpit with weight/rep steppers pre-filled from last time, plate calculator, rest strip, Co-Train live spotter; mini-player when you leave a running workout. Workouts tab: filter strip, quick grid, Upper/Lower/body-part focus row, routines with Send to Friend and Co-Train, Sent & Shared. AI assistant button and drawer (`/api/assistant`, Claude with structured output; needs ANTHROPIC_API_KEY and sign-in, offline keyword fallback): builds workouts with Swap/Change/Remove, meal plans with shopping lists, logs meals/water/weight, plans for a friend. `/guided` Guided Answers page (exact weights, sets, reps and portions; Accept puts it on the calendar). Journal: date bar, daily summary, Tap to Speak logging, editable timeline, food bank. Progress: 12-week program timeline (Foundation → Overload → Peak) and weight / nutrition / lifts metrics. New Data fields: `sentPlans`, `waterGoal`, `foodBank`, `programStart`. No database changes.
- v7.74 (Dec 12): **Owner feedback round.** Workouts: the old shelves are back with the same cards (Categories with workout counts, Quick hits, Track & athletes, Pilates/yoga/stretch, Start here, Jump back in, Browse by body part with the standing-body cards), 4 cards a row then a Show all card; Categories show a different 4 each day and the middle shelves take turns. New `/workout/categories` (every category and body part as a grid). New Track & athletes shelf and 4 track workouts (Sprint Starts & Acceleration, 400 m Repeats, Plyometrics for Speed, Sprinter's Strength). Home simplified: week, Today's workout, Fuel & Hydration, and the meal plan if you have one (`Data.mealPlan`, saved from the assistant's Use as My Meal Plan; Log each meal, shopping list, Remove); weigh-in moved to Progress; What's New, Almost there, Friends today and Learn are off Home. Train: Ask GIDDIT (assistant) replaces Pick for me. Journal food diary: meals grouped Breakfast/Lunch/Dinner/Snacks with totals, Goal − Food = Left, each food a row with its photo (new `MediaMeta.mealUid`) or a food picture; tap for Edit, Add photo, Remove; + Add food per meal. Layout: the app column widens on tablets (720px) and computers (880px) through `--app-w`; all-categories grid shows 4 across there.
- v7.75 (Dec 12): **Food tab, simpler Pick for me, no 3D figures.** New Food tab (5th tab, between Train and Progress): Calories remaining (Goal − Food = Left with carbs/fat/protein bars), Scan / Search / Tell AI, diary cards per meal with Log, water, and the meal plan. `/food/add`: Search (recent + ~45 common foods, then packaged foods from Open Food Facts), barcode Scan (Open Food Facts), Photo (Claude), Quick add; picking a food opens a detail page (serving size, number of servings, meal, add to multiple days, macro ring, percent of daily goals). `/food/goals`: lose / maintain / gain with a rate; targets suggested from weight (`lib/nutrition.ts`), or set your own (`Data.foodGoal`). `/food/plan`: build a meal plan from scratch or edit one GIDDIT made (name, days, per-meal foods and macros vs target, add foods, log today, shopping list); `MealPlan.by`, `Data.recentFoods`. Journal food sections moved to Food (Journal shows a Food link card). Pick for me: two questions visible (body part chips, how long), the rest under More options; day buttons are Go to this workout / Change the moves first. 3D mannequin removed everywhere (owner: it did not work well): Watch the moves cards lead with Watch on YouTube + How-to steps; exercise rows show a body-part tile; `three` and `lib/figure3d.ts` removed.
- v7.76 (Dec 12): **Running + one standard page.** Runs: `/run` hub (Outdoor / Treadmill, your runs, weekly miles; Train links to it), `/run/live` (always-dark screen: stopwatch, miles, avg and lap pace, Lap / Start-Pause / Finish pinned above the home bar; outside: phone GPS draws the route; treadmill: speed and incline set the miles, distance can be corrected at Finish; kept in `giddit:run-live` so leaving or refreshing keeps it; screen kept awake), `/run/<id>` summary (miles, pace, time, calories, elevation, best mile, laps; route map coloured by pace with mile markers; splits). `Data.runs`, `lib/run.ts`, `components/run/RouteMap.tsx` (no map library, keyless tiles: Esri World Imagery satellite with road and place labels by default, CARTO street map toggle; Esri's keyless tiles are not for commercial use, so a keyed provider is needed before launch). One standard page (owner approved the proposal doc): Workouts tab header with For you · Browse · Saved · Programs tabs (`WorkoutsTabs`); exercise and named-move pages share `ExerciseDetail` (hero, three facts, options row, Watch on YouTube + How-to steps, steps, one bottom button); workout page gains Ask GIDDIT to change it. Pick for me (`/coach`) and Build my week (`/plan`) fold into Ask GIDDIT: quick chips (body part + time, plus common asks) and `?ask=` opens it; `/calendar` goes to Progress. Assistant plans gain Edit first (puts it on today as an editable planned workout). Train: Get Ready boxes removed; choices are Ask GIDDIT, Browse, Build my own; Home's "Something else" is "Choose another" to Workouts. Music is a small lime circle top right in live workouts and runs.
- v7.77 (Dec 12): **Git, Nutrition, simpler Train.** The AI coach is named Git: floating "Ask Git" pill with a mic half that starts talking at once (`openAssistant(text, listen)`); all "Ask GIDDIT" text renamed; the server prompt says Git. Train: the four-choice grid is gone (TrainChoices removed); Today, Go for a run, an Ask Git card, then Browse / Build my own / Programs chips. Tab renamed Food → Nutrition. Nutrition page: one Log food button (say it or type it), Scan and Search; Calories & macros, Today's food, Water and Meal plan fold to one-line summaries (state in `giddit:nutrition-open`), water fills with +8 oz without opening. Food numbers come only from databases (`lib/foodLookup.ts`: built-in USDA foods, then USDA FoodData Central via `/api/food-lookup` using `FDC_API_KEY` or USDA's DEMO_KEY, then Open Food Facts); anything not found is marked "not found" with Search / Enter numbers, never guessed (`QuickLog`). Food Git logs in chat open the same sheet instead of saving Git's own numbers. Meal plan page: day strip, and "Check all numbers against the food database" recalculates every meal and lists foods it could not find.
- v7.78 (Dec 12): **Maps removed.** At the owner's request all map features are gone: `components/run/RouteMap.tsx` deleted, no map on the live run or the run summary, map CSS removed (the Esri/CARTO notes in v7.76 are history). Outdoor runs still use GPS for miles, pace, laps and splits; the live screen shows a "Mile N" card with a bar filling through the current mile. Treadmill mode is unchanged. Do not re-add maps unless the owner asks.
- v7.79 (Dec 12): **Git, the GIDDIT Trainer, and accurate numbers.** Git is "the GIDDIT Trainer" in the UI (button stays "Ask Git"). New people get a one-time hint over the pill (`giddit:git-intro`) and a "New here? Ask Git" line on Home until they finish a workout or start a plan. Mid-workout, the drawer opens with "Change this workout" chips and Git can return `edits` (swap / remove / add / sets-reps-weight on the live workout; `applyEdits` in lib/assistant never touches finished sets). Git can return a `program` of 2 weeks to 2 years (MAX_WEEKS 104) in phases with set weekdays and styles (lift days built from GIDDIT's exercise list, HIIT / yoga / pilates / mobility / running / cross days rotate through ready-made sessions); `startProgram` puts every day on the calendar as a normal planned workout under an active program (kind "git"), replacing the current one. The prompt coaches consistency, gives honest timelines, adapts meal plans to limits (eggs all week) and is frank about diets that won't support the goal; it says to check with a professional on injuries or medical issues, and the drawer notes it isn't medical advice. Accuracy: food numbers only come from USDA / Open Food Facts or the person. `autoCount` and `saveLog` now look meals up in the food databases (no AI numbers; not found = not counted); photo recognition only names the foods, then the databases give the numbers. Every food shows where its numbers came from (`Meal.src`, `SavedFood.src`), and a 4/4/9 check (`macroCheck`) must be ticked before logging numbers that don't add up or a hard-to-believe serving. Targets use Mifflin-St Jeor × 1.55 when height, sex and birthday are known (rule of thumb otherwise), labelled as an estimate. Meal plans from Git say their numbers are estimates until checked; saving one opens the plan and checks it. Tests: tests/git.test.ts (in npm test).
- v7.80 (Dec 12): **One app header.** Home, Workouts (For you / Browse / Programs), Train, Nutrition, Progress and Saved share `AppHeader`: avatar (profile, settings, Light/Gym Dark) on the left, the GIDDIT badge in the middle, Saved (bookmark, /saved) and a "✦ Git" button on the right. Saved left the Workouts tab row and the For you filter chips (one path: the bookmark). The floating Ask Git pill hides on screens with the header and stays where there's none (mid-workout, workout and exercise pages; the live run has its own Git button). The first-visit hint now points at the header Git button. The header's activity ring and dark-mode button moved out (ring: Home week and Progress; mode: profile menu).
- **v7.81 (Dec 12, final cleanup)**: Progress tab is now **You** (your program, this week, then folding Lifts / Body / History / Goals, and a **More** list: Journal, Friends, Learn, Equipment, Settings, Account, Admin). The avatar opens You; /more redirects there. Profile is renamed **Settings** and holds Light/Dark and app colour. "Educate" is now **Learn**. Train lost its Browse/Build/Programs chips. **Mini player** collapses to a small pill (rest countdown + pause) and remembers it; the **rest timer** is shared (localStorage `giddit:timer:<id>`) and sits in the sticky top block mid-workout. **Edit Home** (`Data.homeCards`) turns cards on and off (week, today, fuel, meals on; program, weight, runs, journal off). **Git** lists what it can do, and can take you anywhere ("take me to my journal" gives an Open button; `go` in the API). **Workout pages** show the moves first in plain words ("Do these 3 times · rest 1:00 between", "10 reps", "30 sec"), Start right under them, and fold the description, level/time/equipment and coach tips into "More info & customize"; "Show details" brings back the swap/section view.
- **v7.84 (Dec 12, rounds 17–23)**: **Coach is GIDD / "GIDD Trainer"**, a plain on/off setting (`Data.giddOn`, default on; Settings + Meet GIDD page /gidd); off hides his spots and the app works the same by hand. Sign-up = 3 steps (hello + first name + Man/Woman, level, goal + likes + optional injuries & limits); the first workout pick shows on newcomers' Home. **Home**: week on top, one-line GIDD with his top pick. **Live workout**: slim top bar (−, name/clock, GIDD, End), rest folded under the last done set, New best as a fading pill; the middle tab turns into a "Live" play button (rest countdown when away); MiniPlayer removed. One bottom bar for picked moves. "Do this again" up to 6 months. 8th-grade wording pass and a text-overlap sweep. **Injuries & limits** (lib/limits.ts, `Data.limits`): picks only fit, lists sort fits first with a heads-up. **Master Workout Taxonomy**: 10 categories (strength, hiit, cardio, cross, athletic, yoga, pilates, mobility, lowimpact, adaptive) with their own colour and icon, shown as dark cards with a coloured ring (look B); old keys map via normCat. Workouts are written once (cat + also[]) and tagged with where / who / body focus / goal (lib/tags.ts), filterable in Filter & sort. 20 foundational moves (content/foundations.ts) get a "Make it fit you" card; 3 templates (tmpl-*). GIDD uses the tags quietly, never as a menu. No database changes.
- **v7.87d (Dec 15, one look)**: **One ⋯ menu** (components/ActionMenu + RowMenus): a move = Add · Save · Share, Superset it (Giddit's partner) / Build a workout, How-to steps / Watch on YouTube, Your history; a workout = Start · Save · Share, Edit / Add to calendar / Extend (`?extend=1` opens ExtendSheet), Add its moves / See the moves. Solid, spaced dots. **Body figures coloured by group** (BodyFigure `TONES`, `toneOf`): upper red-orange, abs & core gold, lower blue, full body lime; card names and move tiles use the same colour. **Builder**: bookmark (keep as my workout) replaces Save…; bag sheet has Start at the top and bookmark + "Extend / Add to calendar" (`/workout/new?extend=1`) at the bottom; picks → blocks in lib/queue `bagBlocks`. Every area in Build my own (Chest, Back, Shoulders, Core, All …) opens the same moves page, main moves first. Curated audit: big moves first in Tone Arms & Shoulders and Arm Pump. No database changes.
- **v7.87e (Dec 15, warm-up on the workout + walkthrough cleanups)**: Live workout has no separate warm-up screen: Warm-up folds above the move (machine chips, checkboxes, optional ⏱ on timed lines, Skip), Cool-down folds below (opens when all sets are done). A fresh start holds the clock (`Workout.waiting`); "Start clock" in the header (or the first checked set) starts it (`clockOn`); the Live button says Ready. Builder: one day picker (week strip with the start day ticked, first ticked = start, "A later date…"); step 1 hides when moves came from the bag (Reps/Heavy/Timed stays as a small row). Curated rows: icon art + one line (min · gear · body · low impact). Where you train shows Gym by default. Workout banner 92 px. Bag bar opens the bag (Review & Go removed; Start lives in the bag). "All upper/lower body/arms" = 6 best per area under its name + "All N ›". partColor = group colours (upper red-orange, core gold, lower blue, full lime). No database changes.
- **v7.87f (Dec 15, one journal + quick icons)**: Workout notes and the "how it felt" card are gone (workout page and day page); the day page shows the day's Journal only when something was written. Home has Control Center-style quick icons under the week (components/HomeToday QuickRow, `Data.quick`): 3–6 round icons, default Journal (today's entry), Water (+8 oz a tap, hidden when water is off) and Build (the builder, which opens with "What do you want to work on today?"); Edit picks from Workouts, My plans, Rest timer (a small sheet: 30 s–3 min, −15/+15, buzz), Ask Giddit (when on), Progress, Achievements, Meal plan (when food is on), Run, Weight, Calendar, Saved, Photos, Learn. The big Find a workout / Build my own buttons left Home (both live on the Workouts tab). No database changes.
- **v7.87g (Dec 15, new tour + Friends icon)**: Picture tour rewritten for the current app (15 slides in content/tour.ts: Home, quick icons, Curated by Giddit, a workout, Build your own, moves + superset, the bag, Which days, the ⋯ menu, warm-up + Start clock, live sets, journal, Activity, Settings, Giddit). Pictures re-shot by docs/tour-shots.cjs. Sign-up's last step offers the tour as a card. Friends added to the quick icons. No database changes.
- **v7.87h (Dec 15, one ⋯ for parts, one Edit Home, Giddit recommends, Train waiting screen)**: Every workout part has the same ⋯ (RowMenus SectionMenu: Add a move / Watch / Swap; Add this part to my workout; Edit moves, Rounds, Superset; Move up/down, Remove) on curated workouts, the workout page and the builder; each move has its own ⋯ (MoveMenu: Swap / How-to / YouTube; Edit sets & weight; Remove). Curated workouts change through your own copy. Quick icons moved into Edit Home (pick 3–6 on top, then cards); the week is always on, coloured planned days, and an "Add something to your calendar" prompt when a week is empty. "Giddit recommends" 2 picks with a one-line why on every swap (SwapSheet) and add (ExercisePicker, builder checklist), from lib/pairs recsFor: superset partners, what the part hasn't hit yet, the gear the workout already uses. Train tab while nothing runs: next workout with its moves and one Start, one plan line ("Week 2 of 6 · …"), or "No workout to preview yet" with Find a workout / Build my own. No database changes.
- **v7.87i (Dec 15, small glass menus, cleanup sweep, one layout)**: Every ⋯ is a small frosted-glass popover: 3 actions on top, at most 3 rows (ExerciseMenu: Superset it / How-to / Your history; WorkoutMenu: Edit / Add to calendar / Extend; part ⋯: Rounds / Superset / Remove, or on ready-made workouts Add this part / Change it in my own copy). Removed doubled-up rows: "Watch the moves" and "+ Add a move" under parts, the builder's Superset button (part ⋯ starts it), the ready-made workout's "Show details" second view (one list, a ⋯ on each move), the past-day Repeat / Keep / Open and edit buttons (one ⋯), the empty "With Giddit" card on You. New BodyPair (components/BodyPair.tsx): front and back on a pale panel, group colours, strong vs light. Rows use a mini BodyPair (owner picked B) everywhere ExerciseThumb is used; moves pages and Muscles worked use BodyPair. New blocks (components/Blocks.tsx): StatCard, MoveRow, WeekCompare. Activity rebuilt: Last 7 days body, Muscle groups (Upper / Abs & core / Lower StatCards, 7 weeks of sets), Main exercises; tap a group for /progress/muscle with each move's last sessions side by side. Exercise history shows WeekCompare. Spacing scale: page sides 16, 12 between cards, card radius 16, titles 24. No database changes.
- **v7.87j (Dec 15, one body drawing, edit sets, remove, copy pass)**: Every body figure is now BodyPair (same front + back drawing as rows and Muscles worked), incl. Build my own area cards (plain cards, pale panel, group-colour dot) and the part page hero; helper muscles are visibly lighter than the main one. Old BodyFigure cards and dead PartShelf/BodyPartRow/MuscleGroupRow/FoundationCard removed. The edit row follows the move (RowMenus editLabel): "Edit sets & weight", "& time" (timed) or "& reps" (bodyweight); sets, reps or seconds, weight and rest change only inside it (no per-set editors in the list view; tapping a set opens it). Exercise ⋯ in the workout list is the same small menu (Swap / Photo / YouTube; Edit sets, Add a move after, Remove move with Undo); Duplicate dropped. One Remove per item: "Remove part", "Remove move", sets inside Edit, "Delete workout" in a past day's ⋯. ⋯ menus render in a portal so bottom bars never cover them. Giddit's header button is a plain circle (no word); Giddit suggests what to eat for the goal and workout when food is on. Copy pass: one App colour setting (duplicate Theme colour removed), "moves" not "ex", "Add moves", Meet Giddit text matches today's app. No database changes.
- **v7.87k (Dec 15, whole bodies, End workout)**: Every BodyPair shows both bodies whole and centred (owner: "both bodies fitting, centred in every card, we like space"): no side crops anywhere (crop is vertical-only and no longer used), each figure fits its half of the panel, area cards show the whole person with padding, rows show both small bodies whole, part page hero panel sits clear of the Giddit button. Checked by /tmp/shots/fitcheck.cjs style test (viewBox, inside panel, no ancestor clip, centred). "Finish workout" is now "End workout" (also End & save / End and save?). No database changes.
- **v7.87l (Dec 15, calmer workout pages, calendar vs extend)**: Edit sets panel = sets, reps or time, weight, rest only (no Equipment / Superset with fields, no notes); no ✎ on set rows (tap a set opens the panel). "Easy on joints" removed (chip, switch, stat label; defaultFit joints false; Injuries & limits covers it). Train tab is navigation only (always /train; never a second Start). Curated workout parts and builder parts start folded (one line: moves · rounds; tap to open). Workout page: "Want to extend?" moved after the cool-down; drag handle on parts (lib/sections placeSection; Workout.recOrder keeps Giddit's order) with "Reset to recommended order" in the page ⋯ (now the small glass ActionMenu: Open every part / Reset / Delete); same-muscle parts merge (mergeSameParts in bagBlocks, addSection and on planned workouts). Calendar is ONE day (components/ScheduleSheet: 14-day strip + any date) and separate from Extend and Save: WorkoutMenu top row Calendar / Extend / Save, rows Start now / Edit / Share; curated page has a calendar button by Start; the bag has bookmark + calendar + "Want to extend?". No database changes.
- **v7.87m (Dec 15, Saved and Made by me, one live list, calm rest)**: Every saved item has the small ⋯ (components/SavedMenu: Start / Calendar / Extend on top; Edit, Share as a link to that exact workout, Remove with Undo). Saving a built workout asks for a name and where it goes (NameSheet, keepNamed). Saved tabs: Workouts / Made by me / Exercises. Made by me = your collections as Curated-style gradient cards (lib/collections.ts, Data.collections: id, name, tint, routineIds, author, visibility "private" | "link" | "members" for a future Made by members shelf, not built) plus workouts on their own; /saved/collection?id= page (⋯: Add, Share, Rename, Change colour, Remove collection with Undo). Collections share by link (share t:"c", /import saves them). "Add to my workout" on every curated move ⋯ (planMove + toggleNamedMove). Warm-ups and cool-downs match the body parts (lib/sections warmupsFor / cooldownsFor; Swap cycles matched options). Live workout: the one-exercise-at-a-time screen is gone (Cockpit deleted); one numbered list where only the part you're on is open and the next opens by itself; numbered part chips in the top bar (tap to jump); set steppers and Remove Set / Add Set live in ExerciseCard (live prop; Plates moved to workout/Plates.tsx); one bottom bar holds the rest timer and End. Rest never pushes: "Rest ~1:15 ⏱" chip starts it on a tap; it starts on its own only in HIIT / circuits / intervals or with Auto-start rest (Data.autoRest: live ⋯, Settings, and a one-time tip the first time you tap ⏱). No "Next: …" lines while resting. No database changes.
- **v7.87n (Dec 15, minimal text)**: Owner: "minimal text possible", shared icons, details behind taps. Cut helper lines: Workouts intro line and the Build-your-own card line (card lines clamp to 2), curated sub-page "3 workouts, one day each…", builder "How do you want to count it?" / "Build muscle: moves start at…" / "Add a move to start" / "with rests", "tap to open" on parts, "· kept in your history" on Skip, "· tap End workout", per-part "N exercises ·", About/Extend sub-lines, menu sub-lines (Add to my workout, Superset, Edit, Steps and a video, Tap for N), You / profile sheet row subs, Activity per-card "Sets per week, last 7 weeks" (said once in the heading), Saved helper lines. No database changes.
- **v7.87o (Dec 15, When? + exercise wording + small fixes)**: After building: WhenRow (▶ Now / Pick a day / Later bookmark); a picked day opens the workout with "Repeat it?" (3 days / 7 days / More…); finished workouts offer "Liked it? Make it a plan."; Extend icon = repeat arrows, still in ⋯. Curated groups and workouts can be bookmarked (Saved › Workouts with Curated / Plan tags, key c:<curated>/<sub>); Made by me = only what you built, plans folded in. Build my own: "All …" card first; "Show all N" opens in place so every exercise is reachable and searchable. App-wide "move(s)" → "exercise(s)" in user-facing text. Short "+ Add" with the dumbbell icon (AddEx, MI.addEx) in the builder, bag, plan days and section ⋯. Add to calendar: One day / Several days (tap any days, repeat weekly Once / 2 wks / 1 mo / 3 mo; copyToDays), "More dates" link. Fixes: curated part +/− now closes (icon was outside the button); no muscle under exercise names on workout pages; no "once through"; center tab label always "Train" (state on the button); every sheet has the ✕ top right and swipes down to close (SheetSwipe). No database changes.
- **v7.87p (Dec 15)**: "Add exercise" in plain words (no icon) everywhere. "Repeat it?" = Once / 3 / 5 / 7 days / More…; every repeat preselects "Step it up · Giddit recommends" (+5–10 lb weighted, +1 rep bodyweight, +5 s timed; heavierPlan StepUp), "Exactly the same" one tap away. Part cards share one grid (number, left title, +/−, rounds or empty spot, ⋯) on builder, planned/live and curated, ~25% smaller. Builder warm-up/cool-down are cards with the shared ⋯ (Swap / Remove); "Set it" helper line gone; live warm-up ⋯ uses ActionMenu. No database changes.
- **v7.87q (Dec 15, one way + uniform)**: Repeat = "Repeat it?" Once / More often…, both open the ONE calendar sheet (RepeatIt → ScheduleSheet with repeat/startMany/stepUp; RepeatSheet no longer opened anywhere). "Extend" cut from ⋯ menus (calendar's Several days does it). Curated page: no time/Switch chips (Time stat opens the time sheet, Switch icon by Start). Builder: one "Add exercise" row; with moves already in, it asks what kind (Reps/Heavy/Timed + area) then opens the list. Planned workout: Share/Switch/Repeat live in the page ⋯. Saved row removed from the profile sheet (header bookmark is the way in). Warm-up/cool-down items use the shared ActionMenu; their Add sits in the section ⋯. Live: progress bar + a few words (Let's get started → Halfway there → Last set!), pause shows only once the clock runs, Add a part moved into the live ⋯. Home: empty week shows "Set a goal" (2/3/4 a week, 12 a month; Data.weekGoal) then progress. No database changes.
- **v7.87r (Dec 15)**: Curated workouts wear their card's colour (lib/curated curatedOf): list tiles (.li-art.cu-look) and Home's today/in-progress card (.hero-cu). Home: a workout left running 3h+ asks "Still going?" with Continue / End it (ends it, clock capped at 1.5× its planned length). Center tab "Go" shows only for a minute after rest ends. Water quick icon: tap = +8 oz with Undo; hold or tap the oz = CountSheet (− / + in 8 oz). No database changes.
- **v7.87s** (Dec 15, Luchainz): Journal is a notebook page (components/Notebook.tsx): date on top, workout and water rows fill in on their own, Breakfast / Lunch / Dinner / Snack / Other one-liners with times and suggestions (food rows only when food is on), Notes, 1–2 light prompts that rotate daily and close with ×; rows can be turned off (Data.journalRows) from the Journal's one ⋯ (Edit page, All entries, Trends, More logs). Finished workout page = THE summary: the Workout done card (Share only, no Back to Home), one fold-open "N exercises · N sets" list with part and curated tags, Liked it? Make it a plan, How hard; no part cards, no bottom buttons, no leftover rest bar. Home: finished workouts this week listed with ✓ in their colour; tap opens the summary; one ⋯ (DoneMenu: Do again, Repeat, Summary) on them and on Done today.
- **v7.87t** (Dec 15, Luchainz): every exercise ⋯ has the same top: [Swap or Add] + Save (bookmark to Saved › Exercises) + Share (RowMenus saveShareTops), on browse lists, curated workouts and the live/builder card. The name itself opens How-to + YouTube, so those left the menu. Live card rows: Edit sets…, Add a photo (or Add exercise after), Remove.
- **v7.87u** (Dec 15, Luchainz): one Share on anything. Exercises share as a link too (share.ts t:"x", one or several); opening it shows the list with "Build a workout with these" and "Save all". Saved › Exercises has one ⋯ (Pick some, Build with all, Share all); picking shows a bar with Share N / Build with N. The old "Add all to my workout" button is gone.
- **v7.89** (Dec 15, Luchainz: meals you can share): **Named meals** (`Data.meals`, lib/meals.ts, /food/meal): name it ("Taco bowl", "Protein loaded fries"), type what's in it for the whole batch (or tap foods from 6 food groups), set how many servings it makes; ingredients each show their amount, calories, protein and source; per-serving totals and More nutrients. One ⋯: Share, Meal plan, Log / Rename / Remove (Undo). **Saved › Meals** tab (hidden when food is off): the plan in use, kept plans (Use), and your meals; one ⋯ (Meal, Meal plan). **Meal prep**: the plan's + Add a meal picks a saved meal (one serving of a batch, `PlanMeal.makes`), makes a new one, or just types it; a plan meal's ⋯ has Save as a meal; the plan's ⋯ has Share. **Sharing**: link kind `t:"f"` (share.ts `mealsPayload`): names and plain words only, so the app that opens it looks up real numbers again; /import shows each meal's ingredients and numbers and one ⋯ to Save meal(s) or Save meal plan (`Data.mealPlans` keeps plans; it becomes the one in use if you have none). Nutrition's fold is now "Meals & meal plan" with a My meals link. No database changes.
- **v7.90** (Dec 15, Luchainz: log today or plan ahead, foods → meals → meal plans): Home's "Today's meals" card is now **Today's food** (components/food/TodayFood.tsx; same Edit Home switch, hidden when food is off): calories left, protein / carbs / fat, More nutrients, then each meal on one line, ✓ eaten or ○ planned (tap ○ when you eat it); your meal plan's meals sit under it until logged. Tapping a future day on the week shows that day's food to plan ahead. `Meal.planned` (future days, or planned) doesn't count in `totals()` until ticked; `Meal.said` keeps the words it was logged from. **One log sheet** (QuickLog): When (Today / Tomorrow / Other day), which meal, **Again · one tap** (saved and recent meals), **Giddit recommends** 2 picks with a reason (lib/mealPicks.ts: your own meals that fit what's left or fill protein, then plain-word starters looked up in USDA / Open Food Facts; foods you avoid left out; workout days favour carbs + protein), then type, say or Scan. A meal's ⋯: Calendar (Once / More often via ScheduleSheet `often`), Meal plan, Send (meal link), Save as a meal, Remove (Undo). The meal plan's ⋯ has Calendar too (puts its meals on the days you pick as planned); a saved meal's ⋯ has Put on calendar. Logging a saved or plan meal now keeps its looked-up numbers (lib/dayMeals.ts `logWhole`). No database changes.
- **v7.90b** (Dec 15, end-to-end check as a user over 3 days): "1/2 cup oats" was read as "1" and dropped (fractions now parse first); a meal you logged and then added to the plan no longer shows twice on Home; a past day on the week shows the same Today's food card (✓ / ○, ⋯, Eat it today too). Walkthrough script: log 4 meals, come back, next day re-log in one tap, plan 2 days ahead, tick, every ⋯ option: 28 checks pass.
- **v7.93** (Dec 16, Luchainz's own mockups, "make sure it looks identical"): **Stone look** replaces teal: warm off-white canvas (#F5F4F0), ink black buttons and hero cards (#141518), green only for status (#10B981 / text #0A7C56), matte pastel tiles; dark mode near-black (#0B0C0E) with warm-white buttons. His named tokens (--bg-canvas, --bg-hero, --accent-action, --accent-status, --border-hairline, --dock-h…) and primitives (.giddit-card, .giddit-hero-card, .giddit-btn-primary, .giddit-chip) sit at the end of globals.css, light and dark. Floating 5-tab capsule with the Giddit voice-wave orb in the middle; every bottom bar docks above it. Thin monochrome line icons (components/LineIcons.tsx: equipment icons look like the item; curated tiles; Em() swaps old emoji badges). One fold icon app-wide: a quiet chevron. **Screens**: Home "Today" + week rings + dark Coming Up card + 3 shortcut pills + Today's Food + Water card; Workouts search box, Gym | Home, dashed Build my own, pastel category tiles; Live = status line + rest card + "Sets 1-N completed" + one set card (Last + plates, two big numbers, Log set, Next); Learn start card + search; Equipment 2-column chips; Quick Workouts = tagline box, black active chip, cards with ⏱ / area / count chips (LibraryCards StoneRow); workout detail = dark hero (eyebrow, Why, chips, Light/Moderate/Heavy) + plain rows + Start bar docked above the tabs; Nutrition = date row, calories left with a green bar, Protein/Carbs/Fat bars, Log food / Find a meal / Plan, Water card; Activity = Consistency, Weekly Muscle Heat-Map, folds, More links. **Your own exercises** (Luchainz: "if it isn't in the library I should be able to add it"): type any variation (Diamond / Wide / Mike Tyson push-ups, muscle-ups) in the Workouts search, the Add exercise picker or Exercises → "Add … as my own" → the muscles it works are guessed and ticked (first = main, tap to change), Reps or Timed → Add (lib/myExercise.ts guessMine/saveMine, components/AddMine.tsx, Exercise.kind). Each variation is its own exercise. **Make it a circuit** (workout ⋯): every exercise in one part, one after another, rest after the round, same number of rounds; "Undo circuit" gives the body parts back (lib/sections makeCircuit/undoCircuit). tests/clean-ui.test.ts.
- **v7.92** (Dec 16, Luchainz "clean UI & CSS handoff"): **Clean teal look**: brand colour teal (#0F8A7B light / #14B8A6 dark with dark ink on teal buttons, lib/theme.ts GREEN = "Teal"; old lime is the "Lime" pick in Theme), Inter (@fontsource-variable/inter) for everything, one card style (20 px radius, soft shadow), pills for chips and switches, frosted floating tab bar with Giddit as a teal circle + mic. Tokens at the top of globals.css; the "Clean look" layer at the end of globals.css wins over older rules. **Home above the fold**: Shortcuts = a slim pill strip under the week (QuickRow); Water = one line at the bottom of Today's food ("Water: 48 / 64 oz" tap = fix it, "+ 8 oz" with Undo), and its pill drops out of Shortcuts when docked; Today's food on Home shows calories left only (macros + micros stay on Nutrition); today's workout = a white card with a Start pill on the right; **Find a meal** next to + Log food opens Giddit with what's left today, foods you avoid and the time of day (lib/mealPicks mealAsk; Giddit off → What to eat & why). **Busy week? Swap** (lib/whisper.ts): 2+ missed planned days in the last week → one line offering a short Quick Workout for the same area on the next planned day (Swap with Undo, × hides it for the week, off with Giddit's suggestions). **Workouts**: "+ Build my own" dashed banner, then the 7 Curated categories as a 2-column grid of icon + name tiles. **Live set**: "Last: 135 lb × 8", "Up +5 lb from last time" when the last two sessions felt easy and every set got done (lib/swap autoStep; +10 for big leg lifts), Weight / Reps rows with − / +, tap the number = number pad with −5 / +5 / +10 and live plate math (components/workout/NumPad.tsx), plate chip under barbell weights ("45 + 25 per side"), "Next: Cable flyes · 3 sets" under Log set. **Rest alerts**: two-note chime + buzz, a notification when GIDDIT is in the background (asked once at the first rest), countdown in the tab title ("01:15 · Rest"). **Activity = Journey**: Consistency card (workouts this month, streak, the month as a grid) → Weekly muscle heat-map (3 teal strengths) → plan → Giddit's read; Strength PRs (with muscle groups and main exercises), Food & water and Body folded. **Giddit starters** on Home / Nutrition lead with "Find a meal for my goal" (food on only) and "Adjust today's workout". tests/clean-ui.test.ts.
- **v7.91** (Dec 16, owner: "1 thing that matters… still giving options to Type, talk, Scan, select… not repeating steps"): **Nutrition is one card**, the same Today's food card as Home, with ‹ › days (up to 2 weeks ahead to plan), a 💧 water line (+8 oz, follows the water switch) and two buttons: **+ Log food** and **⚒ Plan**. Its ⋯ holds Meal plan, My meals, Goals & targets, Water goal on/off and What to eat & why. Removed from the page: the log hero, Scan/Search buttons, the Calories, Food and Water folds, the meals rows and the goal link. **Log food** is one sheet: when + meal, ONE box (type it, 🎤 say it, 📷 scan it; a scanned container offers 1 serving / ¼ / ½ / ¾ / All from the label's weights, `packOf`), **Pick** chips (⭐ Saved and 🕘 Eaten log in one tap; Fruit bowl, Protein, Carbs, Veggies add a food to the box), Giddit recommends 2, then "Also save as a meal · name it" (the one way to make a meal now). **⚒ Plan** = start from My meals (saved + eaten), A plan I have, Giddit's ready-made pick (+5 more, `lib/content/mealPlans.ts`, words only, numbers looked up), or From scratch, then the plan page; the plan page top switches plans. Links: `/food?plan=1` opens ⚒ Plan, `/food?scan=1` opens Log food with the scanner. Walkthrough: 33 checks pass.
- **v7.88** (Dec 15, Luchainz: free food numbers): **Type a meal in plain words** ("a chicken breast and a half with some rice, yogurt with almonds", "half a cup of oats", "1½ cups milk", "chicken x2", "mac and cheese") and each food gets real numbers from free databases only: built-in USDA foods, USDA FoodData Central (free key `FDC_API_KEY`, 1,000 lookups an hour; DEMO_KEY otherwise) and Open Food Facts. **More nutrients** behind one tap (lib/micros.ts, components/food/Micros.tsx): fiber, sugar, saturated fat, sodium, cholesterol, potassium, calcium, iron, vitamins C and D with % daily value, on a food, a typed meal, the day's totals and the meal plan (`SavedFood.micros`, `Meal.micros`, `PlanMeal.micros`). **Scan**: phone's own barcode reader when there is one, else ZXing limited to food barcodes with try-harder, HD + continuous focus, check digit (or two matching reads), flashlight, Scan again; UPC-A also tried as EAN-13; USDA Branded Foods by UPC when Open Food Facts doesn't have it (`/api/food-lookup?upc=`). **Meal plan page cleaned up**: plan name is the title with one ⋯ (Rename, Ask Giddit, Remove plan + Undo); one total card (cal bar, macros, days stepper, More nutrients); meals fold to one line with their own ⋯ (Log today, Rename, Edit numbers, Remove + Undo); numbers fill in by themselves as you type (no Check button, no Add-a-food search, no per-meal number grid); shopping list folded. No database changes.
- **v7.87v** (Dec 15, Luchainz approved): finished page drops "You showed up" and "Liked it? Make it a plan" (repeat lives in Home's ⋯); one small How hard? emoji row. Bag = building now: Save as workout names it, files it in Made by me and empties the bag. "Keep" is now "Save". One ⋯ per section: Home week card (Calendar, Add workout, Goal; Edit Home), Activity (Calendar, Goals, Badges; Journey, Monthly report; History and Goals folds removed), Made by me (Collection, Plan, Workout). /calendar is its own page again. Settings = profile on top, then folded groups: Training, What shows up, Look, Account & people, Notifications, Privacy & data.
- **v7.87w** (Dec 15, Luchainz approved): Made by members + Sent to me. db/0003_members.sql (member_items, member_reports, assignments.item; opt-in, first name only, starts pending, admin approves, a report hides it at once; tests in tests/db). lib/members.ts; Workouts shows a "Made by members" shelf (signed in, approved only; ⋯ Open / Report); Made by me ⋯ has "Members" to share one; /import?m= counts saves and has Report this; Admin has a Made by members review card (Approve / Hide / Delete). Saved shows "Sent to me" on top; the bottom link is now "Sent by me".
- **v7.87x** (Dec 15, Luchainz): "How hard?" is now "How did that feel?" with 7 one-tap feelings (Workout.felt); Felt easy / Tired but good / Pretty wiped still set effort for next time's progression. Every fold card's +/− sits top-right, level with the first line (finished list, Settings groups, part cards). Settings: dropped the label repeating its group title (Training, Notifications, Privacy). db/0003 applied to live Neon (main) after his OK.
- **v7.87y** (Dec 15, Luchainz): Home quick icons are now their own "Shortcuts" card, 3 at most. Press and hold the card (or tap "Hold to edit") for edit mode like iOS Control Center: icons jiggle with a − to take out, every other option shows below with a + to add, Done to finish. Edit Home no longer has the icon picker (one way). Water: tap = +8 oz with Undo, tap its oz to fix the total (hold now edits the card).
- **v7.87z** (Dec 15, Luchainz): **Giddit is the middle button** when he is on (tap = talk; the header button is gone). With Giddit off the middle button stays Train / Live as before. A workout in progress shows as the **Live pill** at the top of every screen (name, clock, pause/play; tap = open the workout). **Free brain** (lib/brain.ts): rules plus search, no AI bill. Quick things are done on the phone at once with only a "✓ … · Undo" toast: meals in the Journal as words (numbers still come from the food databases), notes, your name, level and water goal, swapping/removing one exercise mid-workout, sections, taking you to a page. Questions are answered from the Learn articles with a card to read more; nothing fits = 2 closest. The AI (/api/assistant) is an optional boost: only with ANTHROPIC_API_KEY; set a monthly spend limit in the Anthropic Console, and any error, limit or no key falls back to the free brain quietly. GIDDIT_AI=off forces free mode. New intro: "Hey, I'm Giddit, here to help…". Chat panel is smaller, 2 picks. No DB changes.
- **v7.90** (Dec 15 night, Luchainz): **One way to each thing.** New-user Home = the week, Shortcuts, one "Add a workout to your week" card (gone once something is on it) and one optional "Make a meal plan" (/food?plan=1, × hides it); no Start here list, Giddit card, goals or week-goal for newcomers. **Workouts**: one find box (components/FindBox.tsx: type or 🎤 "chest & triceps, 30 min" → ready-made that fit + "Put them in my bag"), chips Upper body / Abs & core / Lower body / Full body / 📅 A plan / ★ Mine, one Gym/Home switch, Curated cards (no Build your own card, no Made by me row). **One builder**: Home Build, Train and the chips open Build my own (pick exercises → bag → Start now / Pick a day / Save it); bare /workout/new and bare /workout/browse redirect (the 3-step page and the old Filter & sort library are gone); area lists moved to lib/areas.ts. **Plan in 2 steps** (components/PlanStart.tsx): Start from (My workouts, What I've done, A plan I have, Giddit recommends, Scratch) → the plan page as "Make it yours". Curated pages lost their repeated Gym/Home switch. **Giddit's chat box** (his screenshot): rounded box, words on top, + left, thin outline mic + send right, keyboard only when tapped; + = a short list (Workouts, Plans, Nutrition, Scan food → /food?scan=1), each with 3 asks, replacing the chat while open.
- **v7.91** (Dec 16, Luchainz from the live app): **One bar at the top** while training (components/workout/LiveDock.tsx, `.live-top`): clock + "N of M sets · ~X min left" (tap = pause / resume, "Start clock" while warming up), ‹ › squares = previous / next part, one ⋯ = Save, Timer, Add a part, Finish later, Can't finish, End workout. Nothing at the bottom but the tabs (Giddit middle); the Live pill hides on the workout page; the current part folds too. **Cool-down recommended** like the warm-up: "+ Cool-down · recommended" right after the last part (no longer behind "After the workout"), one tap adds the stretch for that day's parts (autoCooldown) with Undo; + Warm-up does the same. **Focus list** (he picked A of 2 mockups): only the exercise you're on is open, showing only the set you're on (big weight / reps, one Log set; timed = Start set); finished exercises are one line ("✓ 3 sets · 145 lb × 8"), the next one says Up next, tap a line to switch; All sets opens the old rows; Add a set / Remove a set moved into the exercise ⋯. Not for supersets or parts with a friend. Giddit's chat: no intro / Got it, mic turns on as it opens. No database changes.
- **v7.89** (Dec 15, Luchainz): **Live dock** (components/workout/LiveDock.tsx, from the Google Maps driving bar): in a workout one dark bar replaces the tabs: Giddit left (hidden when he's off), the clock in the middle with sets and time left (tap = pause / resume; "Start clock" while warming up), one ⋯ right (lime when every set is done): Save · Timer · Add a part, then Finish later / Can't finish ("Stop here?" + Delete it instead) / End workout. Same-size 44 px circles; dark mode bar a shade lighter. The top keeps only part circles + progress. **One thing at a time**: Giddit's chat or any sheet hides the dock; ⋯ menus stop above it; Undo / toasts sit above it and the rest chip; the Timer panel (now with Auto-start rest) opens above it. **No dragging parts**: Move up / Move down in the part and exercise ⋯, each saying where it lands. **Everything starts folded**, any part can fold; the part you're on has a lime outline + NOW. Warm-up / cool-down have Skip on the header; a part's live ⋯ = Add exercise · Switch · Skip / Move up · Move down · Remove part. Exercise ⋯ adds **Watch on YouTube**. **Giddit's chat**: no intro (it lives in the tour), just "How can I help?" + up to 4 starter asks. **Shortcuts**: 6 on Home (was 3), only things not already one tap away: Workouts, Ask Giddit, Progress, Calendar and Saved are gone (bottom bar, top bookmark, week card). A fixed set, no editing or extras: Journal, Water, Build, Nutrition (/food; hidden when food is off), Achievements, sixth spot to be picked by the owner. Rest timer, My plans, Friends, Run, Weight, Photos and Learn are out. **Optional**: Edit Home (week ⋯) › Shortcuts 6 / 3 / Off (Data.quickShow). **About you** (height, weight, age; change one or all, one Save) now sits at the top of Settings under the profile. **Tour** trimmed to 12 slides with new pictures (docs/tour-shots.cjs rewritten): outdated Extend / quick-icon edit / Auto-start text gone, a Shortcuts slide shows the 6 / 3 / Off choice, and During a workout shows the dock.
- **v7.88** (Dec 15, Luchainz): **Sign-up step 2 "A little about you"**: height, weight, age, all optional (Skip); also Settings › Training › About you (lib/body.ts, components/BodyFields.tsx; Profile.heightIn/age; food goals share the height). **Giddit understands plain words**: filler dropped, everyday words mapped (plain()); "workout" on its own asks "Which one?" (Start / Find / Build) and the pick is learned for that person (Data.gidPhrases, last 50); several asks in one go ("eggs for breakfast, then water goal 100"); "Did you mean" with the 2 closest; otherwise an honest "I'm sorry, I'm not sure" with 3 taps. **Ready-made answers in the pocket** (lib/content/pocket.ts) for 12 cases: supplements/medical (honest edge), injuries (work around knees/back/shoulders), diets (leave out meat etc. → Foods I avoid), lose and gain weight (kind, estimates from height/weight/age), how much to eat or lift, motivation, little equipment, sports, sleep/stress, where to start. **One chat bar**: + · Type · mic, keyboard down until Type; replies show from the top with up to 3 taps. **Suggestions learn**: picks vs Not now per kind; after 3 Not nows Giddit asks once "Want something different?" and stops that kind (Data.sugTally, prefer). **People like you**: kept ready-made workouts go anonymously as height/weight/age bands only; /api/similar returns what 5+ similar people kept, shown as "Works well for people starting where you are". Needs **db/0004_gid_similar.sql** run by hand (until then nothing changes).
- **v7.87c (Dec 15, smarter builder)**: **Giddit recommends a partner** (lib/pairs.ts): when you add a move in Build my own, 1–2 moves that superset with it (opposite sides: biceps/triceps, chest/back, quads/hamstrings, front/rear delts, glutes/core), a partner already in your bag first, then same gear that fits where you train; "+ Pair" puts both in one slot as a superset (`Data.pickPairs`, used by the builder). **Warm-up and cool-down added for you** in the builder (lib/sections `autoWarmup`/`autoCooldown`, `Extra.auto`, `Draft.noWarmup/noCooldown`): leg days bike, upper days dynamic stretches, mixed treadmill; cool-down stretches what you trained; Swap or Remove. Finished workouts say **"Want to extend?"** (same word as curated pages). Extend why-lines and Giddit's prompt carry the owner's splits by days, ~10+ hard sets per muscle a week, ~48 h recovery and double progression. No database changes.
- **v7.87b (Dec 15, 12 areas)**: **Build my own** (/workout/categories) follows the owner's 12 areas: groups Upper body, Abs & core, Lower body, Full body; Upper = Chest, Back, Shoulders, Arms (Arms = Biceps, Triceps, Forearms, `?g=Arms`); Lower = Quads, Hamstrings, Glutes, Calves. Muscle areas (`MUSCLES` in lib/parts.ts, by main muscle plus the next one for squats/lunges/hinges) open `?m=<name>` with their moves. Tall cards, 2 per row (owner picked look B). "Review my workout" removed: the bag bar does it, and its sheet now shows the same cards as Watch the moves. **Same move, other gear**: hand-picked kettlebell / band pairs (lib/swap.ts `PAIRS`) lead the Swap list and show one line "Also works with …" on the move page. 3 calf moves and 3 kettlebell moves added to docs/starter-exercises.json. Giddit knows the 12 areas, compound-first and split-by-days. No database changes.
- **v7.87 (Dec 15, Curated by Giddit)**: **Workouts is 6 cards** (lib/curated.ts): Women's Focus, Men's Focus, Athlete (incl. Sports Conditioning), Rehab & Recovery, Stretch, Yoga & Pilates (for everybody), Cardio & Conditioning. A card opens /workout/curated/<key>: its groups as chips, **exactly 3 one-day workouts per group**, no Exercises tab. "Where are you starting?", the level row, Complete plans and the body part / muscle group / style rows are gone from the page; body parts and muscle groups live in **Build my own** (/workout/categories) and search. **Where are you training today?** (`Data.trainAt` gym / home / none, `Data.homeGear` ticked once): every workout swaps what you can't do there (trainer swaps in lib/library `SMART`, bars via `barFor`). Workout pages: **Light / Moderate / Heavy** switch (the level), **Extend** (lib/extend.ts, components/ExtendSheet.tsx) replaces Build on this: 1, 2, 3, 5 or 7 days on the days you pick (7 = 5 training + recovery + rest, recommended, changeable) or 2 weeks to 3 months as a plan written week by week (What / Why, level steps up; `AiPhase.why`), "Giddit recommends" on the suggestions, results-not-guaranteed line. **Giddit recommends** one superset partner on strength workouts (lib/recommend.ts, `Fit.adds`). 23 new workouts (content/library-curated.ts). **Paused**: adaptive / seated / chair workouts (`PAUSED` in content/library.ts): hidden from browse, search and Giddit, still written and still open from old links (`LIBRARY_ALL`). tests/curated.test.ts added. No database changes.
- **v7.86 (Dec 12, hub)**: **Workouts is the hub**: "Browse by body part" (7 parts), "Browse by muscle group" (upper, lower, full), "Browse by workout style" (8 incl. Women's focus, Low-Impact & rehab, Adaptive + View all). **Every category is a book**: ready-made workouts plus an Exercises tab with every move in them (library moves and /moves how-to moves; lib/book.ts), for styles and Women's focus (`/workout/browse?who=women`) too. Ready-made row menu: Keep as my workout, Put it in a plan. **What to eat & why** (/food/find, content/eat.ts): books by moment and goal from the Learn articles, no numbers (foods open /food/add?q= for real numbers), Foods I avoid left out. "Why it matters" links to Learn articles (about.ts `READ`). Giddit knows the hub, build chain and Learn articles (assistant route `GUIDE`), `go: "eat"`, food questions land on the right book (findHits/learnHits, offline too). iPhone Safari body-card fix (PR 27). No database changes.
- **v7.85 (Dec 12, round 24)**: **The trainer is named Giddit** (same as the app), "your personal trainer and guide to this app"; code ids (`giddOn`, /gidd) unchanged. **Alive**: last-time weights and "Next:" in the cockpit, swipe to swap, week recap (a week with no workouts gets a no-guilt "Fresh week" card instead), /journey, photo compare, Giddit memory, check-in tip. **Beginners**: optional "Start here" card and a 17-slide picture tour (/tour, also in Settings; images in public/tour from the demo account). **Workouts**: "By body & muscle groups" (Upper, Lower, Full body, Arms, Legs, Shoulders + View all), "Complete plans" (5 + View all → /programs/all), 5 new presets appended (indices 6–10, old links keep working), "Why it matters" on every part and style (content/about.ts). **Women's focus** (`pop: "women"`, content/library-glutes.ts, Glute & Legs / Booty & Tone plans). **Body cards**: zoomed glow on cards, whole body front and back on the open page, heads always shown. **Reusable everything** (lib/mine.ts): keep any workout (builder, finished day, ready-made), edit, copy, send; **My plans** (/programs/mine, `Data.myPlans`): name a week, several workouts per day, run 2 weeks–1 year (weekly schedules with `until`), copy, send (share `t: "m"`). **Cards** show what sets them apart (body parts · Cardio · Reps/Timed · rest, lib/tags `detailsOf`) and are colour-coded by style or body part. Glass floating tab bar that slims while scrolling; sheets keep a solid top while scrolling. Offline page cache (public/sw.js, production only) and Save/Restore a backup in Settings. No database changes.
- **v7.83 (Dec 12, rounds 12–16)**: **3 steps max**: Workouts shows 3 named plans at your level, /programs?p=i is one plan in 3 steps; Build my own is 3 steps (what you're working on + Reps/Heavy/Timed, pick moves, set it) with ⛓ supersets. **Header**: avatar left; search (/search: workouts, exercises, plans, saved, past workouts), bookmark and Gid right; no logo. **Gid's talk lands somewhere**: replies carry tappable cards (lib/search findHits); Home "Show me" goes straight to picks. **Planned workout**: Switch, Share (private link, workout + first name only), ⋯ menu. No mood check: a water nudge before, "You showed up. Be proud of that." + How hard was that? (Workout.effort, progression only) after. **Sections** (lib/sections.ts): warm-up, each body part, cardio and cool-down can be swapped, moved, removed or added by hand (⋯ / + Add a section) or by telling Gid, with Undo. **Photos**: optional 📷 on workouts and mid-workout, You → More → Photos (on this phone only). **Gid's ready suggestions** (lib/suggest.ts): one per screen at most from your own history (usual weekday, week balance, rest after a streak, +5 lb after Easy, stretch after leg day), × hides 7 days. **Food**: What to eat? picks from meals you've logged that fit what's left, Foods I avoid, Gid plans auto-checked against USDA/Open Food Facts, swaps from what you usually eat (no invented numbers). **Everything optional** (lib/helpWith.ts, `Data.helpWith`): sign-up and Settings ask what you want help with (food, water, photos, Gid's suggestions); anything off disappears from the app and from Gid. No database changes.
- **v7.82 (Dec 12, round 10–11: Gid)**: The coach is **Gid** ("Hey, I'm Gid, your trainer"), reached only from the header button (pinned top right on detail pages, in the cockpit bar mid-workout). Voice: loose, encouraging, family-friendly. **Home**'s first card is Gid's (lib/gid.ts, components/GidCoach.tsx): today's workout, water, next meal, calories for today and the next 3 days (labelled estimates), comeback greeting after 14+ days; it folds to one line (−/+, remembered) and holds the first-visit hello. **Tabs**: Home / Workouts / Train / **Activity** (/progress: Gid's read, week, plan, folds incl. Food & water) / **You** (/you: With Gid stats, More with Nutrition first). **Workouts**: level switch (Beginner / Intermediate / Advanced, from "I'm brand new / I've got some experience / I know what I'm doing", `Data.track`), then Workouts for you, Plans you can change (/programs), Body parts & styles (Workouts | Exercises tabs), "Want something else? Tell Gid"; no counts, minutes or search on browse. Running is a style with Run a Mile, 2 Miles, Walk-Jog-Stride and Track Drills; "Track your run" opens /run. **Train**: today's workout, else Gid's hello with starters plus Pick a workout / Build my own / Go again. **Gid can change anything** you could by hand (per-set weight/rest, timer, replace moves, warm-up, level/water/food goals) with Undo, offers supersets, balances the day, uses the screen you asked from, and has tap suggestions per screen. **Tours**: ? by each title, full tour in Settings. **Anonymous learning**: db/0002_gid_learning.sql (`gid_patterns`, `gid_insights` view, n ≥ 5), /api/learn, Settings "Help Gid learn"; never shares one person's details. Sign-up asks the same 3 starting points. Today's pick and the floating pill are gone.
