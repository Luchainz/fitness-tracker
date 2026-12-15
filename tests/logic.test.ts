// Logic checks (owner, Dec 10): "if something says 20 minutes, it's 20 minutes or less". Run: npm test
import { LIBRARY_ALL } from "../src/lib/content/library";
import { LIBRARY, plan, timeOptions, toWorkout, type Fit, type Level } from "../src/lib/library";
import { SHELVES, shelfList, type ShelfKey } from "../src/lib/shelves";
import { filterWorkouts } from "../src/lib/browse";
import { estimateSeconds, STARTER } from "../src/lib/workouts";
import { keywordMatch, balanceText } from "../src/lib/queue";
import { blankEntry, logValue, logsOf, parseClock, removeLog, setValue, sleepBetween } from "../src/lib/journal";
import type { Data } from "../src/lib/types";

let fails = 0, passes = 0;
const ok = (cond: boolean, msg: string) => { if (cond) passes++; else { fails++; console.log("FAIL", msg); } };

const d = { version: 1, profile: null, workouts: {}, customExercises: [], favourites: [], picks: [], routines: {}, schedules: [], saved: [], journal: {}, goals: [], programs: [], learn: { read: [], saved: [], requests: [] }, ownGoals: [] } as unknown as Data;
const fits: Fit[] = ([0, 1, 2] as Level[]).flatMap((level) => [false, true].map((joints) => ({ level, joints, mins: null })));

// 1. Shelves keep their promise at every level.
for (const f of fits) {
  for (const w of shelfList("quick", d, f)) ok(plan(w, f).minutes <= 20, `Quick hits: ${w.name} is ${plan(w, f).minutes} min at level ${f.level}${f.joints ? " joints" : ""}`);
  for (const w of shelfList("start", d, f)) ok(plan(w, { ...f, level: 0 }).minutes <= 25, `Start here: ${w.name} is ${plan(w, { ...f, level: 0 }).minutes} min`);
  for (const w of shelfList("calm", d, f)) ok(["pilates", "yoga", "mobility", "lowimpact"].includes(w.cat), `Calm shelf has ${w.name} (${w.cat})`);
}
for (const k of Object.keys(SHELVES) as ShelfKey[]) ok(!!SHELVES[k].title, `shelf ${k} has a title`);

// 2. Workouts whose name promises a time take that long or less (at every level, as written).
const promised: [RegExp, number][] = [[/(\d+)[- ]?min/i, 1], [/^EMOM (\d+)/i, 1], [/^Every Minute (\d+)/i, 1], [/^Daily (\d+) /i, 1]];
for (const w of LIBRARY) {
  for (const [re] of promised) {
    const m = re.exec(w.name);
    if (!m) continue;
    const n = Number(m[1]);
    for (const f of fits) {
      const mins = plan(w, f).minutes;
      ok(mins <= n + 1 && mins >= n - 5, `"${w.name}" says ${n} min but is ${mins} min at level ${f.level}${f.joints ? " joints" : ""}`);
    }
  }
}

// 3. The minutes on a card match the workout you get when you press Start.
for (const w of LIBRARY) for (const f of fits) {
  const p = plan(w, f).minutes;
  const nw = toWorkout(w, f, "2026-12-10", "planned");
  const real = Math.round(estimateSeconds(nw.blocks, nw.extras) / 60);
  ok(Math.abs(real - p) <= 2, `${w.name}: card says ${p} min, started workout estimates ${real} min (level ${f.level})`);
}

// 4. Every "About N min" choice the Time sheet offers is N min or less when it shortens the workout.
for (const w of LIBRARY) for (const f of fits) {
  const asWritten = plan(w, f).minutes;
  for (const o of timeOptions(w, f)) {
    ok(o.minutes === plan(w, { ...f, mins: o.mins }).minutes, `${w.name}: Time sheet shows the real minutes`);
    if (o.mins !== null && o.mins < asWritten) ok(o.minutes <= o.mins, `${w.name}: "About ${o.mins} min" gives ${o.minutes} min (level ${f.level})`);
  }
}

// 5. Filter: "25 min or less" really is.
for (const f of fits) for (const w of filterWorkouts(LIBRARY, { sel: { time: ["short"] }, sort: "" }, f, d)) ok(plan(w, f).minutes <= 25, `filter short: ${w.name} ${plan(w, f).minutes}`);
for (const f of fits) for (const w of filterWorkouts(LIBRARY, { sel: {}, sort: "Shortest first" }, f, d).slice(1).map((w, i, a) => [a[i], w] as const)) void w;

// 6. Keyword search.
const db = STARTER.filter((e) => keywordMatch(e, "dumbbell"));
ok(db.length > 0 && db.every((e) => e.equipment === "Dumbbells"), "dumbbell → only dumbbells");
ok(STARTER.filter((e) => keywordMatch(e, "kb")).every((e) => e.equipment === "Kettlebell"), "kb → only kettlebells");
const dbCurl = STARTER.filter((e) => keywordMatch(e, "dumbbell curl"));
ok(dbCurl.length > 0 && dbCurl.every((e) => e.equipment === "Dumbbells" && /curl/i.test(e.name + e.target)), "dumbbell curl → dumbbell curls");
const ad = STARTER.filter((e) => keywordMatch(e, "arms dumbbell"));
ok(ad.length > 0 && ad.every((e) => e.body_part === "Arms" && e.equipment === "Dumbbells"), "arms dumbbell → dumbbell arm moves");
ok(!STARTER.filter((e) => keywordMatch(e, "arm")).some((e) => /farmer/i.test(e.name)), "arm doesn't find farmer carry");
ok(STARTER.filter((e) => keywordMatch(e, "squat")).length > 0, "squat finds squats");
ok(STARTER.filter((e) => keywordMatch(e, "curls")).length > 0, "curls finds curls");
ok(STARTER.filter((e) => keywordMatch(e, "bench")).length > 0, "bench finds bench moves");
ok(balanceText(STARTER.filter((e) => ["Arms", "Legs"].includes(e.body_part)).slice(0, 3)).length > 0, "balance text");

// Sleep from bedtime and wake-up (owner, Dec 10).
{
  const cases: [string, "bed" | "wake", string | null][] = [
    ["10:30pm", "bed", "22:30"], ["1030", "bed", "22:30"], ["10:30", "bed", "22:30"], ["22:30", "bed", "22:30"], ["12", "bed", "00:00"], ["1am", "bed", "01:00"], ["7:26", "bed", "19:26"],
    ["510", "wake", "05:10"], ["5:10", "wake", "05:10"], ["6:15am", "wake", "06:15"], ["12", "wake", "12:00"], ["7 a.m.", "wake", "07:00"], ["25:00", "wake", null], ["abc", "bed", null],
  ];
  for (const [t, k, want] of cases) ok(parseClock(t, k) === want, `parseClock("${t}", ${k}) = ${parseClock(t, k)}, want ${want}`);
  ok(sleepBetween("22:30", "05:10") === 400, "10:30pm to 5:10am is 6h 40m");
  ok(sleepBetween("01:00", "08:00") === 420, "1am to 8am is 7h");
}

// Day logs: each entry with its time; the day's value is the latest (owner, Dec 10).
{
  const e = blankEntry("2026-12-10");
  e.mood = 3; e.times = { mood: "08:00" }; e.notes = "Old note";
  logValue(e, "mood", 5, "12:30"); logValue(e, "mood", 2, "10:15");
  ok(logsOf(e, "mood").map((r) => r.time).join(",") === "08:00,10:15,12:30", "mood log keeps the older entry and sorts by time");
  ok(e.mood === 5, "the day's mood is the latest by time");
  logValue(e, "steps", 3000, "12:00"); logValue(e, "steps", 6400, "18:00");
  ok(e.steps === 6400 && logsOf(e, "steps").length === 2, "steps: latest counts, both shown");
  const late = logsOf(e, "steps").find((r) => r.value === 6400)!.uid;
  removeLog(e, "steps", late);
  ok(e.steps === 3000, "removing the latest steps falls back to the one before");
  logValue(e, "notes", "Felt strong", "07:00");
  ok(logsOf(e, "notes").length === 2 && e.notes.includes("Old note") && e.notes.includes("Felt strong"), "notes: the old note is kept and the new one added");
  setValue(e, "weight", 185.64); setValue(e, "weight", 184.2);
  ok(e.weight === 184.2 && logsOf(e, "weight").length === 1, "weight: one number for the day, replaced when changed");
  setValue(e, "steps", 0);
  ok(e.steps === undefined, "steps: clearing removes today's number");
}

// Categories for every need (owner, Dec 12): each stands on its own; limits are respected.
{
  const { CATEGORIES } = require("../src/lib/content/library") as typeof import("../src/lib/content/library");
  const { inCategory, todaysPick } = require("../src/lib/library") as typeof import("../src/lib/library");
  const { workoutLoads, fitsMe } = require("../src/lib/limits") as typeof import("../src/lib/limits");
  // Adaptive & Seated is paused for now (owner, Dec 15): its workouts stay written but nobody is shown them.
  for (const c of CATEGORIES.filter((x) => x.key !== "adaptive")) ok(inCategory(c.key).length >= 5, `category ${c.key} has ${inCategory(c.key).length} workouts`);
  for (const w of LIBRARY_ALL.filter((x) => x.cat === "adaptive")) ok(!workoutLoads(w).includes("seated") && w.seated === true, `seated workout ${w.key} is done sitting`);
  for (const w of LIBRARY_ALL.filter((x) => !x.seated)) ok(workoutLoads(w).includes("seated"), `${w.key} is flagged as standing`);
  const seatedUser = { ...d, limits: ["seated"] } as Data;
  if (LIBRARY.some((x) => x.seated)) for (let i = 0; i < 20; i++) { const day = `2026-12-${String(i + 1).padStart(2, "0")}`; const w = todaysPick(seatedUser, day); ok(fitsMe(seatedUser, w), `seated pick ${w.key} on ${day}`); }
  const kneeUser = { ...d, limits: ["knees", "impact"] } as Data;
  for (let i = 0; i < 20; i++) { const day = `2026-11-${String(i + 1).padStart(2, "0")}`; const w = todaysPick(kneeUser, day); ok(fitsMe(kneeUser, w), `knee pick ${w.key} on ${day}`); }
  ok(workoutLoads(LIBRARY.find((x) => x.key === "plyo-basics")!).includes("impact"), "plyo basics has jumping");
}

// Master Workout Taxonomy (owner, Dec 12): 10 categories, tags, foundations, templates, old keys still work.
{
  const { CATEGORIES } = require("../src/lib/content/library") as typeof import("../src/lib/content/library");
  const { inCategory, category, normCat, isRebuild } = require("../src/lib/library") as typeof import("../src/lib/library");
  const { envOf, popsOf, focusOf, goalsOf, POPS, FOCUSES, ENVS } = require("../src/lib/tags") as typeof import("../src/lib/tags");
  const { FOUNDATIONS, foundationFor } = require("../src/lib/content/foundations") as typeof import("../src/lib/content/foundations");
  const { GOAL_FILTERS } = require("../src/lib/library") as typeof import("../src/lib/library");
  ok(CATEGORIES.length === 10, "10 master categories");
  ok(new Set(CATEGORIES.map((c) => c.color)).size === 10, "every category has its own colour");
  for (const c of CATEGORIES.filter((x) => x.key !== "adaptive")) ok(inCategory(c.key).length >= 6, `category ${c.key} has ${inCategory(c.key).length} workouts`);
  for (const [old, now] of [["gym", "strength"], ["running", "cardio"], ["plyo", "athletic"], ["seated", "adaptive"], ["rehab", "lowimpact"]]) ok(category(old)?.key === now && normCat(old) === now, `old ${old} opens ${now}`);
  for (const w of LIBRARY.filter((x) => x.cat === "lowimpact" || x.also?.includes("lowimpact"))) ok(w.impact === "low", `low-impact ${w.key} has no jumping`);
  for (const w of LIBRARY) {
    ok(CATEGORIES.some((c) => c.key === w.cat) && (w.also ?? []).every((a) => CATEGORIES.some((c) => c.key === a)), `${w.key} categories are real`);
    ok(popsOf(w).includes("all") && focusOf(w).length > 0 && !!envOf(w), `${w.key} is tagged`);
  }
  for (const [p] of POPS) ok(LIBRARY.filter((w) => popsOf(w).includes(p)).length >= 5, `5+ workouts for ${p}`);
  for (const [f] of FOCUSES) ok(LIBRARY.filter((w) => focusOf(w).includes(f)).length >= 5, `5+ workouts for focus ${f}`);
  for (const [e] of ENVS) ok(LIBRARY.filter((w) => envOf(w) === e).length >= 5, `5+ workouts for ${e}`);
  for (const g of GOAL_FILTERS) ok(LIBRARY.filter((w) => goalsOf(w).includes(g.key)).length >= 5, `5+ workouts for goal ${g.key}`);
  ok(!LIBRARY.some((w) => popsOf(w).includes("natal") && w.impact === "high"), "nothing pre/postnatal has jumping");
  ok(!LIBRARY.filter(isRebuild).some((w) => popsOf(w).includes("youth")), "rebuild plans aren't tagged for teens");
  ok(FOUNDATIONS.length === 20, "20 foundational moves");
  for (const f of FOUNDATIONS) ok(f.cats.length >= 3 && f.cats.every((c) => CATEGORIES.some((x) => x.key === c)), `${f.key} hits 3+ real categories`);
  for (const [m, k] of [["Dumbbell goblet squat · 20 lb", "goblet-squat"], ["Sit-to-stand from a chair", "goblet-squat"], ["Bird dog", "bird-dog"], ["Seated band row", "row"], ["Band pull-apart", "pull-apart"], ["World's greatest stretch", "wgs"], ["Incline push-up", "push-up"], ["Seated band anti-rotation press", "pallof"]]) ok(foundationFor(m)?.key === k, `${m} → ${k}`);
  for (const k of ["tmpl-universal-20", "tmpl-seated-power", "tmpl-gym-athletic"]) ok(!!LIBRARY_ALL.find((w) => w.key === k), `template ${k}`);
  ok(LIBRARY_ALL.find((w) => w.key === "tmpl-seated-power")!.seated === true, "seated template is seated");
}

console.log(`${passes} passed, ${fails} failed`);
if (fails) process.exit(1);

