// Clean look round (Luchainz, Dec 16): auto step-up, plate math, Busy week swap, meal ask, brand colour.
import { guessMine } from "../src/lib/myExercise";
import { makeCircuit, isCircuit } from "../src/lib/sections";
import { autoStep } from "../src/lib/swap";
import { platesPerSide } from "../src/components/workout/Plates";
import { busyWeek } from "../src/lib/whisper";
import { mealAsk } from "../src/lib/mealPicks";
import { GREEN, themeVars } from "../src/lib/theme";
import type { Data, Workout, WorkoutExercise } from "../src/lib/types";
let pass = 0, fail = 0;
const ok = (c: boolean, m: string) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };

const ex = (weight: string, done: boolean): WorkoutExercise => ({ uid: "e", exerciseId: "bench", name: "Bench press", equipment: "Dumbbell", kind: "reps", rest: 90, sets: [1, 2, 3].map(() => ({ done, target: 8, weight })) } as unknown as WorkoutExercise);
const wk = (id: string, date: string, status: Workout["status"], effort?: Workout["effort"], e = ex("50", true), part = "Chest"): Workout =>
  ({ id, name: id, kind: "Strength", date, status, effort, createdAt: Date.parse(date), elapsedMs: 0, blocks: [{ uid: "b", part, exercises: [e] }], extras: [] } as unknown as Workout);
const data = (ws: Workout[], extra: Partial<Data> = {}) => ({ workouts: Object.fromEntries(ws.map((w) => [w.id, w])), journal: {}, ...extra } as unknown as Data);

// Auto step-up: easy twice in a row with every set done → +5 lb.
const now = wk("now", "2026-12-16", "in_progress", undefined, ex("", false));
ok(autoStep(data([wk("a", "2026-12-10", "completed", "easy"), wk("b", "2026-12-13", "completed", "easy"), now]), now, now.blocks[0].exercises[0]) === "55", "easy twice → 55 lb");
ok(autoStep(data([wk("a", "2026-12-10", "completed", "right"), wk("b", "2026-12-13", "completed", "easy"), now]), now, now.blocks[0].exercises[0]) === null, "easy only once → nothing");
ok(autoStep(data([wk("b", "2026-12-13", "completed", "easy"), now]), now, now.blocks[0].exercises[0]) === null, "one session → nothing");

// Plate math on a 45 lb bar.
ok(platesPerSide(185).join("+") === "45+25", "185 = 45 + 25 per side");
ok(platesPerSide(45).length === 0, "45 = empty bar");
ok(platesPerSide(140).join("+") === "45+2.5", "140 = 45 + 2.5 per side");

// Busy week: two missed planned days → swap the next one for a Quick Workout of the same area.
const missed = [wk("m1", "2026-12-14", "planned"), wk("m2", "2026-12-15", "planned"), wk("t", "2026-12-16", "planned")];
const w1 = busyWeek(data(missed), "2026-12-16");
ok(!!w1 && w1.target.id === "t" && w1.swapTo === "q-gym-upper", "busy week offers Quick Gym Upper for a chest day");
ok(busyWeek(data(missed.slice(1)), "2026-12-16") === null, "one missed day → no card");
ok(busyWeek(data(missed, { helpWith: ["food"] } as Partial<Data>), "2026-12-16") === null, "suggestions off → no card");
ok(busyWeek(data(missed, { hints: { [w1!.key]: "2026-12-16" } } as Partial<Data>), "2026-12-16") === null, "× hides it for the week");

// Find a meal carries what's left and what you avoid.
const ask = mealAsk(data([], { foodAvoid: ["peanuts"] } as Partial<Data>), 540, 42);
ok(/under 500 cal|under 550 cal/.test(ask) && /42 g of protein/.test(ask) && /Leave out peanuts/.test(ask), `meal ask: ${ask}`);

// Stone look (Dec 16): ink buttons in light, warm white in dark; green for status.
ok(themeVars(GREEN, "light")["--accent-fill"] === "#141518", "light buttons are ink");
ok(themeVars(GREEN, "dark")["--accent-fill"] === "#f2efe9", "dark buttons are warm white");

// Your own exercises (Dec 16): variations are guessed and kept apart.
ok(guessMine("Diamond push-ups").muscles[0] === "Triceps", "diamond push-ups → triceps first");
ok(guessMine("wide pushups").muscles[0] === "Chest", "wide push-ups → chest");
ok(guessMine("Mike Tyson push-ups").muscles.includes("Shoulders"), "Mike Tyson push-ups → shoulders too");
ok(guessMine("muscle ups").muscles[0] === "Back", "muscle-ups → back");
ok(guessMine("plank hold").kind === "timed" && guessMine("diamond push-ups").kind === "reps", "timed vs reps guessed");

// Make it a circuit: every exercise in one part, same rounds; undo gives the parts back.
{
  const ex = (id: string, n: number) => ({ uid: id, exerciseId: id, name: id, equipment: "Bodyweight", kind: "reps" as const, rest: 60, sets: Array.from({ length: n }, () => ({ done: false, target: 10, weight: "" })) });
  const w = { blocks: [{ uid: "b1", part: "Chest", exercises: [ex("a", 3), ex("b", 2)] }, { uid: "b2", part: "Back", exercises: [ex("c", 3)] }] } as unknown as Workout;
  makeCircuit(w);
  ok(w.blocks.length === 1 && w.blocks[0].from === "Circuit" && w.blocks[0].exercises.every((e) => e.superset === "A" && e.sets.length === 3), "circuit: one part, 3 rounds each");
  ok(isCircuit(w), "isCircuit");
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
