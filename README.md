# GIDDIT

A workout tracker: build workouts, log every set, follow programs that level up, learn the basics, train with friends.

## Start here
1. Read `docs/GYM_APP_HANDOFF.md`, section 0 "Start here". It is the spec: every screen, rule and piece of data.
2. `docs/starter-exercises.json`: the 87 starter exercises. Seed the exercise table from it.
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

## What's built (stage 1)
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
- **Exercise library** (3.24) and **how-to** (3.3: muscles, steps, your history; no animation yet).
- Progress and Journal tabs say what's coming in stage 3.

Code: `src/app` (one folder per screen), `src/components`, `src/lib` (data types, device storage, workout maths).
The exercise list is read straight from `docs/starter-exercises.json`.

## Credits
Exercise photos: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), public domain (Unlicense).
