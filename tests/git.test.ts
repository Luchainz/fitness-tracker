// The GIDDIT Trainer (Dec 12): long plans land on the calendar on the right weekdays, and mid-workout changes
// never touch finished sets. Run with npm test (added to logic checks).
import { placeFor, applyEdits, buildChatPlan, planWorkout, whereAmI, programWeeks, startProgram, MAX_WEEKS, type AiProgram } from "../src/lib/assistant";
import { getData, update } from "../src/lib/store";
import { COMMON, macroCheck, maintenance } from "../src/lib/nutrition";
import { libWorkout } from "../src/lib/library";
import { longBuild, partnerFor, shortBuild } from "../src/lib/buildOn";
import { comeback, dayFuel, gidToday } from "../src/lib/gid";
import { patternsOf } from "../src/lib/learn";
import { wants } from "../src/lib/helpWith";
import { journey, recapWeek, weekRecap } from "../src/lib/alive";
import { weekStart } from "../src/lib/achievements";
import { addDays, todayKey } from "../src/lib/dates";
import { readBackup } from "../src/lib/export";
import { sampleData } from "../src/lib/sample";
import { WHY } from "../src/lib/content/about";
import { GROUP_INFO, PARTS } from "../src/lib/parts";
import { CATEGORIES } from "../src/lib/library";
import { TOUR_SLIDES } from "../src/lib/content/tour";
import { copyPlan, copyWorkout, deletePlan, editPlan, keepReadyMade, keepWorkout, myRoutines, newPlan, saveWorkoutChanges, savePlanFrom, startPlan, stopPlan } from "../src/lib/mine";
import { myPlanPayload } from "../src/lib/share";
import { occurrences } from "../src/lib/routines";
import { usualFoods, eatPicks, forWorkout, hidden, dismiss, nextUp } from "../src/lib/suggest";

let fails = 0, passes = 0;
const ok = (cond: boolean, msg: string) => { if (cond) passes++; else { fails++; console.log("FAIL", msg); } };

const year: AiProgram = { name: "Year of HIIT & Yoga", expect: "", phases: [{ name: "All year", weeks: 52, goal: "tone", focus: "", days: [
  { weekday: "Mon", name: "HIIT", style: "hiit", parts: [], minutes: 30 }, { weekday: "Tue", name: "Yoga", style: "yoga", parts: [], minutes: 30 },
  { weekday: "Wed", name: "HIIT", style: "hiit", parts: [], minutes: 30 }, { weekday: "Thu", name: "Yoga", style: "yoga", parts: [], minutes: 30 },
  { weekday: "Fri", name: "HIIT", style: "hiit", parts: [], minutes: 30 }] }] };
const run = startProgram(getData(), year, "2027-01-04");
let ws = Object.values(getData().workouts).filter((w) => w.programId === run.id);
ok(ws.length === 52 * 5, `a year of 5 days is 260 workouts (got ${ws.length})`);
const dow = (s: string) => new Date(`${s}T12:00:00`).getDay();
ok(ws.filter((w) => w.kind === "Yoga").every((w) => [2, 4].includes(dow(w.date))), "yoga lands on Tue/Thu");
ok(ws.filter((w) => w.kind === "HIIT").every((w) => [1, 3, 5].includes(dow(w.date))), "HIIT lands on Mon/Wed/Fri");
ok(ws.every((w) => w.blocks.length > 0 && w.status === "planned"), "every day has moves and is a normal planned workout");
ok(new Set(ws.filter((w) => w.kind === "Yoga").map((w) => w.libraryId)).size > 1, "yoga days rotate through sessions");
const bytes = JSON.stringify(getData()).length;
ok(bytes < 1_200_000, `a year plan stays small enough for the phone (${Math.round(bytes / 1024)} KB)`);

const lift: AiProgram = { name: "Muscle", expect: "", phases: [
  { name: "Foundation", weeks: 4, goal: "muscle", focus: "", days: [{ weekday: "Mon", name: "Upper", style: "lift", parts: ["Chest", "Back"], minutes: 45 }, { weekday: "Thu", name: "Lower", style: "lift", parts: ["Legs"], minutes: 45 }] },
  { name: "Too long", weeks: 200, goal: "strength", focus: "", days: [{ weekday: "Mon", name: "Upper", style: "lift", parts: ["Chest"], minutes: 45 }] }] };
ok(programWeeks(lift) === MAX_WEEKS, "plans are capped at two years");
const r2 = startProgram(getData(), lift, "2027-01-04");
ok(getData().programs.filter((p) => p.status === "active").length === 1 && getData().programs.find((p) => p.id === run.id)?.status === "ended", "a new plan replaces the active one");
ok(Object.values(getData().workouts).filter((w) => w.programId === run.id).length === 0, "the old plan's planned days are cleared");
ws = Object.values(getData().workouts).filter((w) => w.programId === r2.id);
ok(ws.length === 4 * 2 + (MAX_WEEKS - 4), `lift plan days (got ${ws.length})`);

// Mid-workout changes.
const w = ws[0];
update((x) => { const y = x.workouts[w.id]; y.status = "in_progress"; y.blocks[0].exercises[0].sets[0].done = true; });
const first = getData().workouts[w.id].blocks[0].exercises[0];
const done = applyEdits(getData(), w.id, [
  { action: "swap", move: first.name, part: "Chest", sets: 0, reps: 0, weight: "" },
  { action: "add", move: "", part: "Core", sets: 2, reps: 30, weight: "" },
]);
const after = getData().workouts[w.id];
ok(done.length === 2, `both changes made (${done.join("; ")})`);
ok(after.blocks[0].exercises[0].name === first.name && after.blocks[0].exercises[0].sets.every((s) => s.done), "the finished set stays with the old move");
ok(after.blocks[0].exercises[1].name !== first.name, "the rest of its sets move to a new move");
ok(after.blocks.some((b) => b.part === "Core" && b.exercises[0].sets.length === 2), "a core move was added with 2 sets");
const second = after.blocks[0].exercises[1];
applyEdits(getData(), w.id, [{ action: "sets", move: second.name, part: "Chest", sets: 5, reps: 6, weight: "135" }]);
const s2 = getData().workouts[w.id].blocks[0].exercises[1];
ok(s2.sets.length === 5 && s2.sets.every((s) => s.target === 6 && (s.weight === "135" || s.weight === "")), "sets, reps and weight changed");
applyEdits(getData(), w.id, [{ action: "remove", move: second.name, part: "Chest", sets: 0, reps: 0, weight: "" }]);
ok(!getData().workouts[w.id].blocks.flatMap((b) => b.exercises).some((e) => e.uid === s2.uid), "remove takes the move out");

// The GIDDIT Trainer can take you places (works offline).
ok(placeFor("take me to my journal") === "journal", "journal");
ok(placeFor("where's my meal plan?") === "mealplan", "meal plan");
ok(placeFor("open settings") === "settings", "settings");
ok(placeFor("where are my lifts") === "you", "lifts → You");
ok(placeFor("build me a chest workout") === null, "a workout request isn't navigation");

// Pick weeks (Dec 12): weeks 1 and 3 of a 3-week plan land back to back.
const three: AiProgram = { name: "Three", expect: "", phases: [{ name: "P", weeks: 3, goal: "tone", focus: "", days: [{ weekday: "Mon", name: "HIIT", style: "hiit", parts: [], minutes: 20 }] }] };
const r3 = startProgram(getData(), three, "2027-03-01", [1, 3]);
const w3 = Object.values(getData().workouts).filter((w) => w.programId === r3.id).sort((a, b) => (a.date < b.date ? -1 : 1));
ok(w3.length === 2 && w3[0].date === "2027-03-01" && w3[1].date === "2027-03-08", `picked weeks run back to back (got ${w3.map((w) => w.date)})`);
ok(w3[1].name.includes("W3"), "the second one is week 3's workout");

// Build on this: a library workout grows into 4 or 8 weeks of ready-made days.
const lw = libWorkout("str-full-body-db")!;
const fit0 = { level: 0 as const, joints: false, mins: null };
ok(partnerFor(lw, fit0).cat !== lw.cat, "the partner workout is a different kind");
const m8 = longBuild(lw, fit0, "2months");
ok(programWeeks(m8) === 8 && programWeeks(longBuild(lw, fit0, "month")) === 4, "4 and 8 week builds");
const r8 = startProgram(getData(), m8, "2027-05-03");
const w8 = Object.values(getData().workouts).filter((w) => w.programId === r8.id);
ok(w8.length === 24 && w8.filter((w) => w.libraryId === lw.key).length >= 12, `8 weeks × 3 days, mostly the same workout (got ${w8.length})`);
const sb = shortBuild(lw, fit0, "week", "2027-06-01");
ok(sb.length === 2 && sb[0].date === "2027-06-03" && sb[1].libraryId === lw.key, "This week: partner in 2 days, this one in 4");

// Accuracy: the 4/4/9 check and the calorie formula.
ok(macroCheck({ kcal: 143, protein: 13, carbs: 1, fat: 10 }) === null, "2 eggs pass the 4/4/9 check");
ok(!!macroCheck({ kcal: 500, protein: 13, carbs: 1, fat: 10 }), "calories that don't match the macros are flagged");
ok(!!macroCheck({ kcal: 300, protein: 20, carbs: 30, fat: 10 }, 20), "20 servings is flagged");
for (const f of COMMON) ok(macroCheck(f) === null, `built-in USDA food passes 4/4/9: ${f.name}`);
const m = maintenance(180, { heightIn: 70, sex: "m", age: 30 });
ok(m.how === "Mifflin-St Jeor" && m.kcal > 2700 && m.kcal < 2850, `Mifflin-St Jeor for 180 lb 5'10" 30 M ≈ 2,780 (got ${m.kcal})`);
ok(maintenance(180).how === "rule of thumb", "falls back to the rule of thumb without height/sex/age");

// Giddit calls the shots (Dec 12): rest days eat a bit less, leg days a bit more; nudges cover water, food and calories.
{
  const base = { kcal: 2400, protein: 180 };
  ok(dayFuel(base, null).kcal === 2160, "rest day is about 10% less");
  ok(dayFuel(base, ["Legs"]).kcal === 2520, "leg day is a bit more");
  ok(dayFuel(base, ["Arms"]).kcal === 2400, "arm day is the target");
  const g = gidToday(getData(), "2031-03-03", 12);
  ok(g.tips.some((t) => t.k === "water") && g.tips.some((t) => t.k === "kcal"), "Giddit nudges water and calories");
  ok(g.week.length === 4 && g.say.length > 10, "Giddit looks 3 days ahead and says something");
}

// Supersets and "where you asked from" (Dec 12).
{
  const p = buildChatPlan(getData(), { name: "Arms", parts: ["Arms"], minutes: 30, goal: "muscle", supersets: true });
  const w = planWorkout(getData(), p, "planned");
  const ex = w.blocks.flatMap((b) => b.exercises);
  ok(ex.length >= 2 && ex[0].superset === "A" && ex[1].superset === "A" && ex[0].rest === 0, "supersets pair moves A, A");
  ok(whereAmI({ pathname: "/workout/browse", search: "?part=Arms" }) === "Arms section", "Giddit knows you're in Arms");
  ok(whereAmI({ pathname: "/food", search: "" }) === "Nutrition", "Giddit knows you're in Nutrition");
}

// Comeback after a break (Dec 12).
{
  const far = "2033-06-01";
  const c = comeback(getData(), far);
  const anyDone = Object.values(getData().workouts).some((w) => w.status === "completed");
  ok(!anyDone || (!!c && c.days >= 14 && /months|weeks/.test(c.gap)), "Giddit notices a long break");
  ok(!anyDone || gidToday(getData(), far, 9).tips.some((t) => t.k === "back"), "offers a comeback plan");
}

// Anonymous learning (Dec 12): coarse patterns only, each sent once.
{
  const d0 = structuredClone(getData());
  d0.programs = [{ id: "p1", name: "My secret plan", kind: "Strength", days: 3, lv: 0, weeks: 12, body: "", ov: {}, status: "active", startDate: "2031-01-06", createdAt: 0 }];
  const ps = patternsOf(d0, [], "2031-03-10");
  ok(ps.some((x) => x.key === "kept:p1:8") && !ps.some((x) => x.key === "kept:p1:12"), "kept-plan patterns at 4 and 8 weeks");
  ok(ps.every((x) => !JSON.stringify(x.p).includes("secret") && Object.keys(x.p).sort().join() === "daysPerWeek,kind,level,planKind,weeks"), "a pattern carries no name or personal detail");
  ok(patternsOf(d0, ps.map((x) => x.key), "2031-03-10").length === 0, "each pattern goes only once");
}

// Giddit's ready suggestions (Dec 12): from your own history, only when they make sense.
{
  const d0 = structuredClone(getData());
  d0.workouts = {}; d0.journal = {}; d0.mealPlan = undefined; d0.hints = {};
  const mk = (id: string, date: string, part: string, extra: Partial<import("../src/lib/types").Workout> = {}) => {
    d0.workouts[id] = { id, name: `${part} day`, kind: part, date, status: "completed", createdAt: 0, elapsedMs: 0, note: "", extras: [{ uid: "e", name: "Bike", details: "", where: "warmup", done: true }],
      blocks: [{ uid: "b" + id, part: part as never, exercises: [{ uid: "x", exerciseId: "x", name: "Squat", equipment: "", kind: "reps", rest: 60, sets: [{ done: true, target: 8, weight: "100" }] }] }], ...extra };
  };
  ok(nextUp(d0, "2031-03-13") === null, "no history, no suggestion");
  // Legs on the last three Thursdays → today (Thu) suggests legs.
  mk("a", "2031-02-20", "Legs"); mk("b", "2031-02-27", "Legs"); mk("c", "2031-03-06", "Legs");
  const s = nextUp(d0, "2031-03-13");
  ok(!!s && s.text.includes("legs on Thursdays") && s.href === "/workout/c", `weekday habit (got ${s?.text})`);
  dismiss(d0, s!.key, "2031-03-13");
  ok(hidden(d0, s!.key, "2031-03-15") && !hidden(d0, s!.key, "2031-03-21"), "Not now hides it for a week");
  // Chest twice this week and no back → suggests back (on a non-habit day).
  mk("d", "2031-03-16", "Chest"); mk("e", "2031-03-17", "Chest");
  const b = nextUp(d0, "2031-03-18");
  ok(!!b && b.text.startsWith("Back"), `balances push with pull (got ${b?.text})`);
  // Four days running → rest.
  mk("f", "2031-03-18", "Back"); mk("g", "2031-03-19", "Core");
  ok(nextUp(d0, "2031-03-19")?.icon === "🧘", "a long streak suggests a stretch day");
  // A planned workout with no warm-up asks for one; easy last time suggests +5 lb.
  mk("p", "2031-03-25", "Legs", { status: "planned", extras: [], name: "Legs day" });
  d0.workouts.p.blocks[0].exercises[0].sets[0].done = false;
  ok(forWorkout(d0, d0.workouts.p)?.op === "warmup", "no warm-up: want one?");
  d0.workouts.p.extras = [{ uid: "w", name: "Bike", details: "", where: "warmup", done: false }];
  d0.workouts.g.name = "Legs day"; d0.workouts.g.effort = "easy";
  ok(forWorkout(d0, d0.workouts.p)?.op === "bump", "felt easy last time: go up 5 lb");
  // What to eat: real logged meals that fit, never an avoided food.
  d0.journal["2031-03-24"] = { date: "2031-03-24", notes: "", updatedAt: 0, meals: [
    { uid: "1", cat: "lunch", time: "12:00", text: "Chicken rice bowl", kcal: 600, protein: 45 },
    { uid: "2", cat: "snack", time: "15:00", text: "Peanut butter toast", kcal: 350, protein: 12 },
    { uid: "3", cat: "snack", time: "16:00", text: "Mystery thing", counted: "none" }] };
  d0.foodAvoid = ["peanut"];
  const e = eatPicks(d0, "2031-03-25");
  ok(e.picks.length === 1 && e.picks[0].text === "Chicken rice bowl", `eat picks use real numbers and skip avoided foods (got ${e.picks.map((x) => x.text)})`);
}

// Everything optional (Dec 12): switched-off help disappears from Giddit's card.
{
  const d0 = structuredClone(getData());
  ok(wants(d0, "food") || d0.helpWith !== undefined, "unset means everything on");
  d0.helpWith = ["tips"];
  const g = gidToday(d0, "2031-03-25", 12);
  ok(!g.tips.some((x) => ["water", "food", "meal", "kcal"].includes(x.k)), `no food or water rows when off (got ${g.tips.map((x) => x.k)})`);
  ok(!/eat|protein|water|refuel/i.test(g.say), `no food or water talk when off (got "${g.say}")`);
  d0.helpWith = undefined;
  ok(gidToday(d0, "2031-03-25", 12).tips.some((x) => x.k === "kcal"), "food rows back when on");
  d0.journal = { "2031-03-24": { date: "2031-03-24", notes: "", updatedAt: 0, meals: [{ uid: "1", cat: "lunch", time: "12:00", text: "Chicken rice bowl", kcal: 600, protein: 45 }] } };
  ok(usualFoods(d0, "2031-03-25")[0] === "Chicken rice bowl (600 cal, 45g protein)", "usual foods carry real numbers");
}

// Round 24: alive (recap, journey), Giddit check-in, backup, picture tour.
{
  const empty = structuredClone(getData()); empty.workouts = {}; empty.runs = [];
  ok(recapWeek("2031-03-23") === weekStart("2031-03-23"), "Sunday recaps this week");
  ok(recapWeek("2031-03-24") === addDays(weekStart("2031-03-24"), -7), "Monday recaps last week");
  ok(recapWeek("2031-03-26") === null, "no recap midweek");
  const r0 = weekRecap(empty, "2031-03-17");
  ok(r0.workouts === 0 && r0.best === null && /One workout/.test(r0.aim.text), "a zero week has no stats and an easy aim");
  ok(journey(empty).length === 0, "no milestones before the first workout");
  const full = sampleData("Alex");
  const j = journey(full);
  ok(j.some((m) => /First workout/i.test(m.title)), "journey has the first workout");
  ok(j.every((m, i) => i === 0 || j[i - 1].date >= m.date), "journey is newest first");
  const c = structuredClone(full); c.giddOn = true; c.giddCheck = 0;
  const n = Object.values(c.workouts).filter((w) => w.status === "completed").length;
  if (n >= 4) {
    ok(gidToday(c, todayKey(), 12).tips.some((t) => t.k === "check"), "check-in shows after 4+ workouts");
    c.giddCheck = n;
    ok(!gidToday(c, todayKey(), 12).tips.some((t) => t.k === "check"), "check-in hides once answered");
  }
  c.giddOn = false; c.giddCheck = 0;
  ok(!gidToday(c, todayKey(), 12).tips.some((t) => t.k === "check"), "no check-in with Giddit off");
  const b = readBackup(JSON.stringify(full));
  ok(!("error" in b), "own backup reads back");
  ok("error" in readBackup("{}") && "error" in readBackup("not json"), "wrong files are refused");
  const fs = require("fs") as typeof import("fs");
  ok(TOUR_SLIDES.every((s) => fs.existsSync(`public/tour/${s.img}.jpg`)), "every tour slide has its picture");
  ok([...PARTS.map((x) => x.part), ...GROUP_INFO.map((x) => x.part), ...CATEGORIES.map((c) => c.key)].every((k) => (WHY[k] ?? "").length > 40), "every body part, group and style says why it matters");
  ok(TOUR_SLIDES.filter((s) => s.gidd).length === 1, "only one tour slide is about Giddit");
}

// Everything you build is reusable (owner, Dec 12): keep, change, copy, plan, send.
{
  const push = keepWorkout({ name: "Push day", kind: "Push", blocks: [{ uid: "b", part: "Chest", exercises: [{ uid: "e", exerciseId: "0662", name: "Push-up", equipment: "Bodyweight", kind: "reps", rest: 60, sets: [{ done: true, target: 10, weight: "" }] }] }] });
  ok(getData().routines[push].blocks[0].exercises[0].sets[0].done === false, "a kept workout starts with nothing checked off");
  const copy = copyWorkout(push)!;
  ok(getData().routines[copy].name === "Push day 2", "a copy gets its own name");
  const yoga = keepReadyMade("tone-stretch-flow")!;
  ok(!!yoga && keepReadyMade("tone-stretch-flow") === yoga, "a ready-made workout is kept once");
  ok((getData().routines[yoga].extras ?? []).length > 0, "a kept ready-made keeps its warm-up and cool-down");
  const plan = newPlan("My 7-day push & pull");
  editPlan(plan, (p) => { p.days[0].push(push); p.days[2].push(push); });
  const variant = copyPlan(plan)!;
  editPlan(variant, (p) => { p.days[0].push(yoga); });
  const pv = getData().myPlans!.find((p) => p.id === variant)!, po = getData().myPlans!.find((p) => p.id === plan)!;
  ok(pv.name === "My 7-day push & pull 2" && pv.days[0].length === 2 && po.days[0].length === 1, "a copied plan changes without touching the first");
  startPlan(variant, 4, "2030-01-07");
  const occ = occurrences(getData(), "2030-01-07", "2030-03-31");
  ok(occ.length === 8 && occ.every((o) => o.date <= "2030-02-03"), "a 4-week plan puts 2 days a week on the calendar and stops after 4 weeks");
  ok(occ[0].routine.blocks.length === 1 + getData().routines[yoga].blocks.length && occ[0].routine.name.includes(" + "), "two workouts on one day run as one session");
  ok(!myRoutines(getData()).some((r) => r.planDay), "plan days stay out of My workouts");
  saveWorkoutChanges(push, { name: "Push day", kind: "Push", blocks: [...getData().routines[push].blocks, ...getData().routines[push].blocks] });
  ok(occurrences(getData(), "2030-01-09", "2030-01-09")[0].routine.blocks.length === 2, "changing a workout updates the running plan");
  const link = myPlanPayload(pv, getData().routines, "Sam");
  const got = savePlanFrom(JSON.parse(JSON.stringify(link)));
  const gp = getData().myPlans!.find((p) => p.id === got)!;
  ok(gp.days[0].length === 2 && gp.days[2].length === 1 && gp.from === "Sam" && !gp.startDate, "a sent plan arrives whole and not started");
  stopPlan(variant);
  ok(occurrences(getData(), "2030-01-07", "2030-03-31").length === 0, "stopping a plan takes its days off");
  deletePlan(plan); deletePlan(variant); deletePlan(got);
  ok(!(getData().myPlans ?? []).length && !!getData().routines[push], "deleting a plan keeps your workouts");
}

console.log(`${passes} passed, ${fails} failed`);
if (fails) process.exit(1);
