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
