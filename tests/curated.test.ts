// Curated by Giddit (owner, Dec 15): 7 categories (Quick added later on Dec 15), exactly 3 one-day workouts per group, Extend works for every one.
import { CURATED, subWorkouts } from "../src/lib/curated";
import { LIBRARY, PAUSED } from "../src/lib/content/library";
import { plan, withTrainAt, type Fit } from "../src/lib/library";
import { longPlan, shortSlots } from "../src/lib/extend";
import { recommendFor } from "../src/lib/recommend";
import { barFor } from "../src/lib/places";
let pass = 0, fail = 0;
const ok = (c: boolean, m: string) => { if (c) pass++; else { fail++; console.log("FAIL", m); } };
const base: Fit = { level: 1, joints: false, mins: null };
ok(CURATED.length === 7, "7 curated categories");
for (const c of CURATED) for (const s of c.subs) {
  const ws = subWorkouts(s);
  ok(ws.length === 3 && new Set(ws.map((w) => w.key)).size === 3, `${c.key}/${s.key} has exactly 3 workouts`);
  for (const w of ws) {
    ok(!PAUSED(w), `${w.key} isn't paused`);
    for (const n of [1, 2, 3, 5, 7] as const) ok(shortSlots(w, base, n).length === n, `${w.key} extends to ${n} days`);
    ok(longPlan(w, base, 12, 3).phases.length === 12, `${w.key} has a 12-week plan`);
    // No equipment means nothing that needs a bar or gear sneaks back in.
    const none = withTrainAt({ trainAt: "none" } as never, base);
    for (const l of plan(w, none).blocks.flatMap((b) => b.lines)) ok(!barFor(l.name) && !/dumbbell|barbell|kettlebell|cable|machine/i.test(l.name), `${w.key} with no equipment: ${l.name}`);
  }
}
ok(!LIBRARY.some((w) => w.seated || w.cat === "adaptive"), "seated and adaptive workouts are paused");
const curl = LIBRARY.find((w) => w.key === "w-pullup-starter")!;
ok(recommendFor(curl, base)?.what === "a triceps extension", "biceps get a triceps superset");
ok(!recommendFor(LIBRARY.find((w) => w.key === "w-ham-calves")!, base) || recommendFor(LIBRARY.find((w) => w.key === "w-ham-calves")!, base)!.what !== "a triceps extension", "leg curls aren't biceps");
console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
