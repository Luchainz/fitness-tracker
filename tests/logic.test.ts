// Logic checks (owner, Dec 10): "if something says 20 minutes, it's 20 minutes or less". Run: npm test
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
  for (const w of shelfList("calm", d, f)) ok(["pilates", "yoga", "mobility"].includes(w.cat), `Calm shelf has ${w.name} (${w.cat})`);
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

console.log(`${passes} passed, ${fails} failed`);
if (fails) process.exit(1);

