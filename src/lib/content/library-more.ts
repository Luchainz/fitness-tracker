// More ready-made workouts (owner, Dec 9): at least 10 per body part, and a workout may count for two parts
// (an arms + chest day shows on both pages; see `parts`). The cable and machine moves come from the Bodycraft
// Exercise Guide (a home cable gym: chest presses, converging presses, cable flys, rotator cuff work, woodchops…);
// sets and reps follow docs/TRAINING_PRINCIPLES.md: Beginner 12–15 slow, Intermediate 8–12, Advanced 5–8 heavier.
// Same format as ./library: [beginner, intermediate, advanced] is picked by level; "30s" = time, a number = reps.
import type { LibItem, LibWorkout } from "./library";

const SLOW = "Beginner: 4 s down, 2 s hold, 1 s up";
const BREATHE: LibItem = ["Deep breathing, lying down", "60s", "In through the nose for 4, out for 6"];
const CABLE_PREP: LibItem[] = [["Rower or bike, easy", "4min"], ["Arm circles", "30s", "Small to big, both ways"], ["Band pull-apart", 15]];
const UPPER_COOL: LibItem[] = [["Chest stretch in a doorway", "30s", "Each side"], ["Cross-body shoulder stretch", "30s", "Each side"], ["Overhead triceps stretch", "30s", "Each side"]];
const LOWER_PREP: LibItem[] = [["Bike, easy", "5min"], ["Bodyweight squat", 10, "Slow and deep"], ["Glute bridge", 12], ["Leg swings", 10, "Each side"]];
const LOWER_COOL: LibItem[] = [["Half pigeon", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Quad stretch", "30s", "Each side"], ["Butterfly stretch", "30s"]];
const HOME_PREP: LibItem[] = [["Arm circles", "30s"], ["Bodyweight squat", 10], ["World's greatest stretch", 3, "Each side"]];

const REPS: [number, number, number] = [15, 10, 6];
const SMALL: [number, number, number] = [15, 12, 10];

export const MORE: LibWorkout[] = [
  // ---------- FOR THE GYM: cable station and machines (Bodycraft guide) ----------
  {
    key: "gym-cable-chest", cat: "strength", name: "Cable Chest Builder", focus: "Chest, Triceps", equipment: "Cable station or cable machine", gear: "gym", impact: "low",
    format: "Straight sets + superset", fig: "bc-converging-chest-press", parts: ["Chest", "Arms"],
    desc: "Every angle of the chest on cables: flat, converging, incline, then low-to-high flys, and a triceps finisher. Cables keep tension on the muscle the whole way.",
    prep: CABLE_PREP,
    blocks: [
      { name: "Press", rounds: [2, 3, 4], rest: 90, part: "Chest", items: [[["Cable chest press", "Converging chest press", "Converging chest press"], REPS, SLOW], ["Cable incline press", [12, 10, 8]]] },
      { name: "Fly", rounds: [2, 3, 3], rest: 60, part: "Chest", items: [["Cable middle fly", SMALL, "Soft elbows, hug a big tree"], ["Cable low-to-high fly", SMALL]] },
      { name: "Triceps", rounds: [1, 2, 3], rest: 45, part: "Arms", items: [["Triceps pushdown (cable rope)", SMALL]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "gym-chest-shoulders", cat: "strength", name: "Chest & Shoulders Press Day", focus: "Chest, Shoulders", equipment: "Chest press and shoulder press (machine or cable)", gear: "gym", impact: "low",
    format: "Supersets", fig: "0576", parts: ["Chest", "Shoulders"],
    desc: "Flat, incline and decline presses for the whole chest, paired with overhead presses and raises for round shoulders.",
    prep: CABLE_PREP,
    blocks: [
      { name: "Flat + Overhead", rounds: [2, 3, 4], rest: 90, part: "Chest", items: [[["Chest press (machine)", "Chest press (machine)", "Barbell bench press"], REPS, SLOW], [["Shoulder press (machine)", "Converging shoulder press (machine)", "Converging shoulder press (machine)"], [12, 10, 8]]] },
      { name: "Incline + Decline", rounds: [2, 3, 3], rest: 75, part: "Chest", items: [["Incline chest press (machine)", [12, 10, 8]], ["Decline chest press (machine)", [12, 10, 8]]] },
      { name: "Raises", rounds: [1, 2, 3], rest: 45, part: "Shoulders", items: [["Cable lateral raise", SMALL, "Each side"], ["Cable front raise", SMALL]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "gym-cable-shoulders", cat: "strength", name: "Cable Shoulders 360", focus: "Front, Side and Rear Delts, Rotator Cuff", equipment: "Cable station or cable machine", gear: "gym", impact: "low",
    format: "Straight sets", fig: "bc-cable-shoulder-press", parts: ["Shoulders"],
    desc: "All three heads of the shoulder plus the small rotator cuff muscles that keep it healthy. Light and strict beats heavy and swinging here.",
    prep: [["Arm circles", "30s"], ["Band pull-apart", 15], ["Cable external rotation", 12, "Very light, each side"]],
    blocks: [
      { name: "Press", rounds: [2, 3, 4], rest: 75, part: "Shoulders", items: [["Cable shoulder press", [15, 10, 8]]] },
      { name: "Raises", rounds: [2, 3, 3], rest: 45, part: "Shoulders", items: [["Cable lateral raise", SMALL, "Each side"], ["Cable front raise", SMALL], ["Cable face pull", 15, "Pull to your eyes, elbows high"]] },
      { name: "Traps + Cuff", rounds: [1, 2, 2], rest: 45, part: "Shoulders", items: [["Cable shrug", 15, "Hold 1 s at the top"], ["Cable external rotation", 12, "Each side, light"], ["Cable internal rotation", 12, "Each side, light"]] },
    ],
    cool: [["Cross-body shoulder stretch", "30s", "Each side"], ["Sleeper stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "gym-cable-arms", cat: "strength", name: "Cable Arms", focus: "Biceps, Triceps, Forearms", equipment: "Cable station or cable machine", gear: "gym", impact: "low",
    format: "Supersets", fig: "0868", parts: ["Arms"],
    desc: "Biceps and triceps in pairs so one rests while the other works, then forearms. Cables keep the muscle working at the top and the bottom.",
    prep: [["Arm circles", "30s"], ["Cable curl", 15, "Light, to warm the elbows"], ["Triceps pushdown (cable rope)", 15, "Light"]],
    blocks: [
      { name: "Curl + Pushdown", rounds: [2, 3, 4], rest: 60, part: "Arms", items: [["Cable curl", [15, 10, 8], SLOW], ["Triceps pushdown (cable rope)", [15, 10, 8]]] },
      { name: "Overhead Pair", rounds: [2, 3, 3], rest: 60, part: "Arms", items: [["Overhead cable curl", SMALL], ["Overhead cable triceps extension", SMALL]] },
      { name: "Finish", rounds: [1, 2, 3], rest: 45, part: "Arms", items: [["Cable triceps kickback", 12, "Each side"], ["Cable reverse curl", SMALL, "Forearms: palms down"]] },
    ],
    cool: [["Biceps stretch on a wall", "30s", "Each side"], ["Overhead triceps stretch", "30s", "Each side"], ["Wrist flexor stretch", "30s", "Each side"]],
  },
  {
    key: "gym-cable-back", cat: "strength", name: "Cable Back & Biceps", focus: "Lats, Upper Back, Biceps", equipment: "Cable station or cable machine", gear: "gym", impact: "low",
    format: "Straight sets + superset", fig: "0150", parts: ["Back", "Arms"],
    desc: "A pull from above, two rows and a straight-arm pulldown for a wide, strong back, then biceps to finish what the rows started.",
    prep: CABLE_PREP,
    blocks: [
      { name: "Vertical Pull", rounds: [2, 3, 4], rest: 90, part: "Back", items: [[["Lat pulldown (cable)", "Lat pulldown (cable)", "Pull-up"], REPS, "Pull to your upper chest, chest up"]] },
      { name: "Rows", rounds: [2, 3, 3], rest: 75, part: "Back", items: [["Cable mid row", [12, 10, 8], "Squeeze the shoulder blades"], ["Cable one-arm row", [12, 10, 8], "Each side"]] },
      { name: "Lats + Biceps", rounds: [1, 2, 3], rest: 45, part: "Arms", items: [["Straight-arm pulldown", SMALL], ["Cable curl", SMALL]] },
    ],
    cool: [["Lat stretch on a bench", "30s"], ["Child's pose", "45s"], ["Biceps stretch on a wall", "30s", "Each side"]],
  },
  {
    key: "gym-back-rear", cat: "strength", name: "Back & Rear Shoulders", focus: "Upper Back, Rear Delts, Posture", equipment: "Cable station or cable machine", gear: "gym", impact: "low",
    format: "Supersets", fig: "bc-cable-mid-row", parts: ["Back", "Shoulders"],
    desc: "The posture workout: rows, face pulls and rotator cuff work for the muscles that pull your shoulders back after a day at a desk.",
    prep: [["Rower, easy", "4min"], ["Band pull-apart", 15], ["Wall angels", 10]],
    blocks: [
      { name: "Row + Face Pull", rounds: [2, 3, 4], rest: 75, part: "Back", items: [["Cable seated row", REPS, SLOW], ["Cable face pull", 15]] },
      { name: "Standing Pair", rounds: [2, 3, 3], rest: 60, part: "Back", items: [["Standing cable row", 12, "Brace so you don't lean back"], ["Straight-arm pulldown", 12]] },
      { name: "Cuff", rounds: [1, 2, 2], rest: 30, part: "Shoulders", items: [["Cable external rotation", 12, "Each side, light"], ["Band reverse fly", 15]] },
    ],
    cool: [["Doorway chest stretch", "30s", "Each side"], ["Thread the needle", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "gym-leg-machines", cat: "strength", name: "Leg Machine Circuit", focus: "Quads, Hamstrings, Inner and Outer Thighs, Calves", equipment: "Leg press, leg extension, leg curl, hip machines", gear: "gym", impact: "low",
    format: "Circuit", fig: "1463", parts: ["Legs", "Glutes"],
    desc: "Every leg machine, one after another. A safe first leg day (the machines guide you) and a real burn for experienced lifters.",
    prep: LOWER_PREP,
    blocks: [
      { name: "Big Machines", rounds: [2, 3, 4], rest: 90, part: "Legs", items: [["Leg press (machine)", REPS, "Don't lock your knees at the top"], ["Seated leg curl (machine)", [15, 12, 10]]] },
      { name: "Isolation", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [["Leg extension (machine)", SMALL, "Pause 1 s at the top"], ["Standing cable leg curl", 12, "Each side"]] },
      { name: "Hips + Calves", rounds: [1, 2, 3], rest: 45, part: "Glutes", items: [["Hip adduction (machine)", 15], ["Hip abduction (machine)", 15], ["Seated calf raise (machine)", 15, "Full stretch at the bottom"]] },
    ],
    cool: LOWER_COOL,
  },
  {
    key: "gym-cable-glutes", cat: "strength", name: "Cable Glutes & Hamstrings", focus: "Glutes, Hamstrings", equipment: "Cable station, Barbell or dumbbell for thrusts", gear: "gym", impact: "low",
    format: "Supersets", fig: "0196", parts: ["Glutes", "Legs"],
    desc: "Hinge, thrust and kick for strong, round glutes, with hamstring curls to balance the legs.",
    prep: [["Bike, easy", "4min"], ["Glute bridge", 15], ["Mini band side walk", 10, "Each way"]],
    blocks: [
      { name: "Hinge + Thrust", rounds: [2, 3, 4], rest: 90, part: "Glutes", items: [["Cable pull through", REPS, "Hips back, then snap them forward"], [["Low glute bridge on floor", "Barbell hip thrust", "Barbell hip thrust"], [15, 10, 8], "Squeeze 2 s at the top"]] },
      { name: "Kick + Curl", rounds: [2, 3, 3], rest: 60, part: "Glutes", items: [["Cable kickback", 12, "Each side, don't arch your back"], ["Standing cable leg curl", 12, "Each side"]] },
      { name: "Side Glutes", rounds: [1, 2, 3], rest: 45, part: "Glutes", items: [["Hip abduction (machine)", [15, 15, 20]]] },
    ],
    cool: [["Figure-4 stretch", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Hip flexor stretch", "30s", "Each side"]],
  },
  {
    key: "gym-cable-core", cat: "strength", name: "Cable Core", focus: "Abs, Obliques, Rotation", equipment: "Cable station or cable machine, Bench", gear: "gym", impact: "low",
    format: "Circuit", fig: "bc-cable-woodchop", parts: ["Core"],
    desc: "Crunch, chop, twist and resist: the cable lets you load your core in every direction, the way sport and life do.",
    prep: [["Cat-cow", 8], ["Dead bug", 8, "Slow"], ["Torso twists", "30s"]],
    blocks: [{ name: "Core Circuit", rounds: [2, 3, 3], rest: 45, part: "Core", items: [
      ["Cable kneeling crunch", [12, 15, 15], "Curl your ribs to your hips; don't sit back"],
      ["Cable woodchop", [10, 12, 12], "Each side, turn from the middle"],
      ["Band horizontal pallof press", [10, 12, 12], "Each side; a cable works too"],
      ["Cable side bend", [12, 15, 15], "Each side"],
      [["Seated knee raise", "Seated knee raise", "Hanging leg raise"], [12, 15, 10]],
    ] }],
    cool: [["Cobra stretch", "30s"], ["Supine twist", "30s", "Each side"], BREATHE],
  },
  {
    key: "gym-functional", cat: "strength", name: "Functional Cable Circuit", focus: "Rotation, Balance, Total Body", equipment: "Cable station or cable machine", gear: "gym", impact: "low",
    format: "Circuit", fig: "bc-standing-cable-press", parts: ["Full body", "Core"],
    desc: "Standing, one side at a time, the way you push, pull and twist in real life and sport: a golf-swing chop, a one-arm press and row, and a lunge.",
    prep: [["Rower or bike, easy", "4min"], ["World's greatest stretch", 3, "Each side"], ["Torso twists", "30s"]],
    blocks: [{ name: "Standing Circuit", rounds: [2, 3, 4], rest: 60, part: "Full body", items: [
      ["Cable woodchop", [10, 10, 12], "Each side: the golf-swing pattern"],
      ["Standing cable chest press", [12, 10, 10], "One arm at a time for more core; each side"],
      ["Standing cable row", [12, 10, 10]],
      [["Split squat", "Dumbbell lunge", "Dumbbell lunge"], [10, 10, 10], "Each side"],
      ["Cable oblique twist", [10, 12, 12], "Each side"],
    ] }],
    cool: [["Hip flexor stretch", "30s", "Each side"], ["Thread the needle", "30s", "Each side"], BREATHE],
  },
  {
    key: "gym-home-total", cat: "strength", name: "Home Gym Total Body", focus: "Total Body, Every Station", equipment: "Multi-station home gym or machines", gear: "gym", impact: "low",
    format: "Circuit", fig: "0603", parts: ["Full body", "Chest", "Back"],
    desc: "One trip around a multi-station home gym: press, pull, legs, shoulders, row and abs. Six exercises, every major muscle, about 40 minutes.",
    prep: [["Brisk walk or bike", "5min"], ["Arm circles", "30s"], ["Bodyweight squat", 10]],
    blocks: [{ name: "Station Circuit", rounds: [2, 3, 3], rest: 60, part: "Full body", items: [
      ["Chest press (machine)", REPS, SLOW],
      ["Lat pulldown (cable)", REPS],
      ["Leg press (machine)", REPS],
      ["Shoulder press (machine)", [15, 10, 8]],
      ["Cable seated row", [15, 10, 8]],
      ["Cable kneeling crunch", 15],
    ] }],
    cool: [["Chest stretch in a doorway", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "gym-push-day", cat: "strength", name: "Push Day", focus: "Chest, Shoulders, Triceps", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Straight sets", fig: "0025", parts: ["Chest", "Shoulders", "Arms"],
    desc: "Everything that pushes: a big chest press, an overhead press, then flys, raises and triceps. Pair it with Pull Day and a leg day.",
    prep: [["Bike, easy", "4min"], ["Band pull-apart", 15], ["Push-up plus", 8]],
    blocks: [
      { name: "Main Presses", rounds: [3, 3, 4], rest: 120, part: "Chest", items: [[["Chest press (machine)", "Dumbbell bench press", "Barbell bench press"], [12, 8, 5], "Advanced: heavy, full rest"], [["Shoulder press (machine)", "Dumbbell seated shoulder press", "Barbell seated overhead press"], [12, 8, 6]]] },
      { name: "Chest + Delts", rounds: [2, 3, 3], rest: 60, part: "Chest", items: [["Cable incline fly", SMALL], ["Cable lateral raise", SMALL, "Each side"]] },
      { name: "Triceps", rounds: [2, 3, 3], rest: 45, part: "Arms", items: [["Triceps pushdown (cable rope)", SMALL], ["Overhead cable triceps extension", SMALL]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "gym-pull-day", cat: "strength", name: "Pull Day", focus: "Back, Biceps, Rear Delts", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Straight sets", fig: "0652", parts: ["Back", "Arms", "Shoulders"],
    desc: "Everything that pulls: from above, from the front and one arm at a time, then rear delts and biceps. The other half of Push Day.",
    prep: [["Rower, easy", "4min"], ["Band pull-apart", 15], ["Scapular pull-up or hang", 6]],
    blocks: [
      { name: "Main Pulls", rounds: [3, 3, 4], rest: 120, part: "Back", items: [[["Lat pulldown (cable)", "Lat pulldown (cable)", "Pull-up"], [12, 10, 6]], [["Cable seated row", "Barbell bent over row", "Barbell bent over row"], [12, 8, 6]]] },
      { name: "Back + Rear Delts", rounds: [2, 3, 3], rest: 60, part: "Back", items: [["Cable one-arm row", 12, "Each side"], ["Cable face pull", 15]] },
      { name: "Biceps", rounds: [2, 3, 3], rest: 45, part: "Arms", items: [[["Cable curl", "EZ-bar curl", "Barbell curl"], SMALL], ["Dumbbell hammer curl", 12]] },
    ],
    cool: [["Lat stretch on a bench", "30s"], ["Biceps stretch on a wall", "30s", "Each side"], ["Child's pose", "45s"]],
  },

  // ---------- STRENGTH at home: dumbbells, bands, bodyweight ----------
  {
    key: "str-dip-bars", cat: "strength", name: "Dip Bars + Push-ups", focus: "Chest, Triceps, Shoulders, Abs", equipment: "Dip bars, Band (optional)", gear: "home", impact: "low",
    format: "Circuits", fig: "0814", parts: ["Chest", "Arms", "Core"],
    desc: "A home upper-body and abs session on a pair of dip bars: push-ups (on the bars, on the floor, with a band), dips, rows under the bars, then knee raises and L-sit holds for your abs. Beginners use the bars to make push-ups easier and a band to help on dips.",
    prep: [["Arm circles", "30s", "Small to big, both ways"], ["Dip bar incline push-up", 8, "Easy pace"], ["Dip bar support hold", "15s", "Shoulders down"]],
    blocks: [
      { name: "Push-ups + Dips", rounds: [2, 3, 4], rest: 75, part: "Chest", items: [[["Dip bar incline push-up", "Push-up", "Decline push-up"], [10, 12, 12]], [["Band-assisted dip", "Triceps dip", "Chest dip (lean forward)"], [6, 8, 10], "Stop when your form slips"]] },
      { name: "Band + Bars", rounds: [2, 3, 3], rest: 60, part: "Chest", items: [[["Push-up", "Band push-up", "Archer push-up"], [8, 10, 6], "Archer: each side, L then R"], [["Dip bar inverted row", "Dip bar inverted row", "Dip bar inverted row"], [8, 10, 12], "Only if your bars are sturdy"], [["Pike push-up", "Pike push-up", "Pike push-up"], [6, 8, 10]]] },
      { name: "Abs on the Bars", rounds: [2, 3, 3], rest: 45, part: "Core", items: [[["Dip bar knee raise", "Dip bar knee raise", "Dip bar leg raise"], [8, 12, 10]], [["Dip bar support hold", "Dip bar L-sit hold", "Dip bar L-sit hold"], ["20s", "15s", "25s"], "Too hard? Tuck your knees, or one leg out at a time (L, then R)"]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "str-db-arms", cat: "strength", name: "Dumbbell Arms", focus: "Biceps, Triceps, Forearms, Shoulders", equipment: "Dumbbells, Chair or bench", gear: "home", impact: "low",
    format: "Supersets", fig: "0294", parts: ["Arms", "Shoulders"],
    desc: "A full arm day with just dumbbells: biceps and triceps in pairs, forearms, and a shoulder raise to round it off.",
    prep: [["Arm circles", "30s"], ["Push-up plus", 8], ["Dumbbell biceps curl", 12, "Light"]],
    blocks: [
      { name: "Curl + Extension", rounds: [2, 3, 4], rest: 60, part: "Arms", items: [["Dumbbell biceps curl", [15, 10, 8], SLOW], ["Dumbbell seated triceps extension", [15, 10, 8]]] },
      { name: "Hammer + Dip", rounds: [2, 3, 3], rest: 60, part: "Arms", items: [["Dumbbell hammer curl", 12], [["Bench dip on floor", "Bench dip on floor", "Triceps dip"], [12, 15, 10]]] },
      { name: "Forearms + Shoulders", rounds: [1, 2, 3], rest: 45, part: "Arms", items: [["Dumbbell reverse curl", SMALL], ["Dumbbell lateral raise", SMALL], [["Close-grip push-up", "Close-grip push-up", "Close-grip push-up"], [8, 12, 15], "Beginner: knees down"]] },
    ],
    cool: [["Biceps stretch on a wall", "30s", "Each side"], ["Overhead triceps stretch", "30s", "Each side"], ["Wrist flexor stretch", "30s", "Each side"]],
  },
  {
    key: "str-db-shoulders", cat: "strength", name: "Dumbbell Shoulders", focus: "Front, Side and Rear Delts, Traps", equipment: "Dumbbells, Band (optional)", gear: "home", impact: "low",
    format: "Straight sets", fig: "0405", parts: ["Shoulders", "Arms"],
    desc: "Press, then raise from the front, side and back, then shrug. Round, strong shoulders with a pair of dumbbells.",
    prep: [["Arm circles", "30s"], ["Band pull-apart", 15], ["Band face pull", 12]],
    blocks: [
      { name: "Press", rounds: [2, 3, 4], rest: 75, part: "Shoulders", items: [[["Dumbbell seated shoulder press", "Dumbbell seated shoulder press", "Dumbbell standing overhead press"], REPS, SLOW], ["Kettlebell arnold press", [12, 10, 8], "A dumbbell works too"]] },
      { name: "Three Raises", rounds: [2, 3, 3], rest: 45, part: "Shoulders", items: [["Dumbbell lateral raise", SMALL], ["Dumbbell front raise", SMALL], ["Dumbbell rear delt raise", SMALL]] },
      { name: "Traps + Triceps", rounds: [1, 2, 3], rest: 45, part: "Shoulders", items: [["Dumbbell shrug", 15, "Hold 1 s at the top"], ["Dumbbell seated triceps extension", 12]] },
    ],
    cool: [["Cross-body shoulder stretch", "30s", "Each side"], ["Overhead triceps stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "str-chest-back", cat: "strength", name: "Chest & Back Supersets", focus: "Chest, Upper Back, Lats", equipment: "Dumbbells, Bench (optional), Band", gear: "home", impact: "low",
    format: "Supersets", fig: "0289", parts: ["Chest", "Back"],
    desc: "Push, then pull, back to back. Balanced chest and back work keeps your shoulders healthy and your posture tall.",
    prep: [["Arm circles", "30s"], ["Band pull-apart", 15], ["Incline push-up", 8]],
    blocks: [
      { name: "Flat Press + Row", rounds: [2, 3, 4], rest: 75, part: "Chest", items: [[["Incline push-up", "Dumbbell bench press", "Dumbbell bench press"], REPS, SLOW], ["One-arm dumbbell row", [12, 10, 8], "Each side"]] },
      { name: "Incline + Pulldown", rounds: [2, 3, 3], rest: 60, part: "Chest", items: [["Dumbbell incline bench press", [12, 10, 8]], [["Band close-grip pulldown", "Band close-grip pulldown", "Chin-up"], [12, 12, 6]]] },
      { name: "Fly + Rear Fly", rounds: [1, 2, 3], rest: 45, part: "Back", items: [["Dumbbell fly", SMALL], ["Band reverse fly", 15]] },
    ],
    cool: [["Chest stretch in a doorway", "30s", "Each side"], ["Lat stretch on a bench", "30s"], ["Child's pose", "45s"]],
  },
  {
    key: "str-glute-builder", cat: "strength", name: "Glute Builder", focus: "Glutes, Hamstrings, Hips", equipment: "Dumbbell or kettlebell, Mini band", gear: "home", impact: "low",
    format: "Supersets", fig: "1409", parts: ["Glutes", "Legs"],
    desc: "Thrust, hinge, lunge and band work: the four ways to grow and strengthen the glutes, at home.",
    prep: [["Glute bridge", 12], ["Mini band side walk", 10, "Each way"], ["Hip hinge with a broomstick", 10]],
    blocks: [
      { name: "Thrust + Hinge", rounds: [2, 3, 4], rest: 75, part: "Glutes", items: [[["Low glute bridge on floor", "Band hip thrust (kneeling)", "Barbell hip thrust"], [15, 12, 8], "Squeeze 2 s at the top"], ["Dumbbell romanian deadlift", REPS]] },
      { name: "Single Leg", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [[["Split squat", "Dumbbell lunge", "Dumbbell lunge"], [10, 10, 10], "Each side; lean forward a little for more glute"], ["Kettlebell swing", [10, 15, 20], "Beginner: deadlift it instead"]] },
      { name: "Band Burn", rounds: [1, 2, 3], rest: 30, part: "Glutes", items: [["Mini band side-lying clamshell", 15, "Each side"], ["Mini band side walk", 12, "Each way"]] },
    ],
    cool: [["Figure-4 stretch", "30s", "Each side"], ["Hip flexor stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "str-glute-bridge-ladder", cat: "strength", also: ["lowimpact", "pilates"], pop: ["natal"], name: "Bridge & Band Glutes", focus: "Glutes, Core", equipment: "Mini band, Mat", gear: "none", impact: "low",
    format: "Circuit", fig: "3013", parts: ["Glutes", "Core"],
    desc: "No weights needed: bridges, band work and core on the mat. Kind to knees and backs, and a real burn by the last round.",
    prep: [["Pelvic tilts", 10], ["Cat-cow", 8], ["Glute bridge", 10, "Slow"]],
    blocks: [{ name: "Mat Circuit", rounds: [2, 3, 4], rest: 45, part: "Glutes", items: [
      [["Low glute bridge on floor", "Single-leg glute bridge", "Single-leg bridge, leg extended"], [15, 10, 12], "Each side for single-leg"],
      ["Mini band side-lying clamshell", 15, "Each side"],
      ["Donkey kick", [12, 15, 15], "Each side"],
      ["Dead bug", [8, 10, 12], "Each side, back flat"],
      ["Side plank", ["20s", "30s", "40s"], "Each side"],
    ] }],
    cool: [["Figure-4 stretch", "30s", "Each side"], ["Child's pose", "45s"], BREATHE],
  },
  {
    key: "str-standing-core", cat: "strength", also: ["pilates"], name: "Standing Core Strength", focus: "Core, Grip, Total Body", equipment: "Dumbbells or kettlebell, Band", gear: "home", impact: "low",
    format: "Circuit", fig: "0979", parts: ["Core", "Full body"],
    desc: "Core work on your feet: carry, resist twisting, chop and squat. Builds the trunk strength you use for lifting groceries and kids.",
    prep: HOME_PREP,
    blocks: [{ name: "Standing Circuit", rounds: [2, 3, 4], rest: 60, part: "Core", items: [
      [["Farmer carry · 20 lb", "Farmer carry · 35 lb", "Suitcase carry · 50 lb"], "40s", "Tall, don't lean; advanced: one side, switch halfway"],
      ["Band horizontal pallof press", [10, 12, 12], "Each side"],
      ["Dumbbell woodchop", [10, 12, 12], "Each side"],
      ["Dumbbell goblet squat", REPS],
      [["Dead bug", "Plank", "Plank shoulder taps"], [10, "40s", 20]],
    ] }],
    cool: [["Supine twist", "30s", "Each side"], ["Cobra stretch", "30s"], BREATHE],
  },
  {
    key: "str-db-total", cat: "strength", name: "Dumbbell Total Body Circuit", focus: "Total Body, Legs", equipment: "Dumbbells", gear: "home", impact: "low",
    format: "Circuit", fig: "0550", parts: ["Full body", "Legs"],
    desc: "Six dumbbell exercises, one after another: squat, press, row, lunge, thruster and core. The whole body in about 35 minutes.",
    prep: HOME_PREP,
    blocks: [{ name: "Dumbbell Circuit", rounds: [2, 3, 4], rest: 75, part: "Full body", items: [
      ["Dumbbell goblet squat", REPS, SLOW],
      ["Dumbbell bench press", [12, 10, 8], "No bench? Floor press"],
      ["One-arm dumbbell row", [12, 10, 8], "Each side"],
      [["Split squat", "Dumbbell lunge", "Dumbbell lunge"], 10, "Each side"],
      [["Seated dumbbell press · 2 × 10 lb", "Kettlebell thruster", "Kettlebell thruster"], [12, 10, 10], "A dumbbell works for thrusters"],
      ["Russian twist", [16, 20, 24]],
    ] }],
    cool: [["Quad stretch", "30s", "Each side"], ["Chest stretch in a doorway", "30s", "Each side"], ["Child's pose", "45s"]],
  },

  {
    key: "str-arms-abs", cat: "strength", name: "Arms & Abs Express", focus: "Biceps, Triceps, Abs", equipment: "Dumbbells, Mat", gear: "home", impact: "low",
    format: "Giant set", fig: "0313", parts: ["Arms", "Core"],
    desc: "Twenty minutes: a curl, a triceps move and an ab move back to back, three or four times through. Good on a busy day.",
    prep: [["Arm circles", "30s"], ["Cat-cow", 8]],
    blocks: [{ name: "Giant Set", rounds: [2, 3, 4], rest: 60, part: "Arms", items: [
      ["Dumbbell hammer curl", [12, 12, 10]],
      [["Bench dip on floor", "Dumbbell seated triceps extension", "Dumbbell seated triceps extension"], [12, 12, 10]],
      [["Crunch", "Band bicycle crunch", "Hanging leg raise"], [15, 20, 10], "No band? Bicycle crunch"],
      ["Dumbbell reverse curl", SMALL],
      [["Dead bug", "Plank", "Plank shoulder taps"], [10, "40s", 20]],
    ] }],
    cool: [["Biceps stretch on a wall", "30s", "Each side"], ["Cobra stretch", "30s"]],
  },

  // ---------- MOBILITY ----------
  {
    key: "mob-glute-activation", cat: "mobility", name: "Hip & Glute Activation", focus: "Glutes, Hips, Low Back", equipment: "Mini band, Mat", gear: "none", impact: "low",
    format: "Follow along", fig: "0597", parts: ["Glutes"],
    desc: "Wake up sleepy glutes and open tight hips. Fifteen minutes on its own, or the perfect warm-up before leg day.",
    prep: [BREATHE],
    blocks: [{ name: "Activation", rounds: [1, 2, 2], rest: 0, part: "Glutes", items: [
      ["90/90 hip switch", "60s"],
      ["Glute bridge", 12, "Squeeze 2 s at the top"],
      ["Mini band side-lying clamshell", 15, "Each side"],
      ["Fire hydrant", 10, "Each side"],
      ["Mini band side walk", 10, "Each way"],
      ["Hip flexor stretch", "30s", "Each side"],
    ] }],
    cool: [["Figure-4 stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },

  // ---------- HIIT by body part ----------
  {
    key: "hiit-upper", cat: "hiit", name: "Upper Body HIIT", focus: "Chest, Shoulders, Arms, Conditioning", equipment: "Light dumbbells (optional)", gear: "home", impact: "low",
    format: "Work / rest intervals", fig: "0662", parts: ["Chest", "Shoulders", "Arms"],
    desc: "Push-ups, punches, presses and planks in hard intervals. Heart rate up, legs mostly resting: a good day after leg day.",
    prep: [["Arm circles", "30s"], ["Jumping jacks", "45s"], ["Push-up plus", 8]],
    blocks: [{ name: "Upper Circuit", rounds: [2, 3, 4], rest: 60, part: "HIIT", items: [
      [["Incline push-up", "Push-up", "Push-up"], ["30s", "40s", "45s"]],
      ["Dumbbell punches", ["30s", "40s", "45s"], "Light weights or none, fast and controlled"],
      [["Plank shoulder taps", "Plank shoulder taps", "Plank up-downs"], ["30s", "40s", "45s"]],
      [["Seated dumbbell press · 2 × 5 lb", "Dumbbell standing overhead press", "Dumbbell standing overhead press"], ["30s", "40s", "45s"]],
      [["Bench dip on floor", "Bench dip on floor", "Triceps dip"], ["30s", "40s", "45s"]],
    ] }],
    cool: UPPER_COOL,
  },
  {
    key: "hiit-legs-glutes", cat: "hiit", name: "Legs & Glutes HIIT", focus: "Legs, Glutes, Conditioning", equipment: "None", gear: "none", impact: "high",
    format: "Work / rest intervals", fig: "1460", parts: ["Legs", "Glutes"],
    desc: "Squats, lunges and bridges in hard intervals, with jumps for intermediate and advanced. Beginners keep every exercise on the ground.",
    prep: [["March in place", "60s"], ["Leg swings", 10, "Each side"], ["Bodyweight squat", 10]],
    blocks: [{ name: "Lower Circuit", rounds: [2, 3, 4], rest: 60, part: "HIIT", items: [
      [["Bodyweight squat", "Jump squat", "Jump squat"], ["30s", "40s", "45s"], "Beginner: no jump"],
      [["Reverse lunge", "Reverse lunge", "Jump lunge"], ["30s", "40s", "45s"], "Alternate legs"],
      [["Low glute bridge on floor", "Single-leg glute bridge", "Single-leg glute bridge"], ["30s", "40s", "45s"], "Switch legs halfway"],
      [["Skater step-touch", "Skater jumps", "Skater jumps"], ["30s", "40s", "45s"]],
      ["Wall sit", ["30s", "40s", "45s"]],
    ] }],
    cool: LOWER_COOL,
  },
  {
    key: "hiit-abs", cat: "hiit", name: "Abs HIIT", focus: "Abs, Obliques, Conditioning", equipment: "Mat", gear: "none", impact: "low",
    format: "Work / rest intervals", fig: "0630", parts: ["Core"],
    desc: "Fast core intervals: climbers, crunches, twists and planks. Short and hard, and nothing that jumps.",
    prep: [["Cat-cow", 8], ["Torso twists", "30s"], ["Dead bug", 8]],
    blocks: [{ name: "Core Circuit", rounds: [2, 3, 4], rest: 45, part: "Core", items: [
      [["Step-back mountain climber", "Mountain climbers", "Mountain climbers"], ["30s", "40s", "45s"]],
      [["Crunch", "Band bicycle crunch", "Band bicycle crunch"], ["30s", "40s", "45s"], "No band? Bicycle crunch"],
      ["Russian twist", ["30s", "40s", "45s"], "Feet down to make it easier"],
      [["Dead bug", "Plank", "Plank jacks"], ["30s", "40s", "45s"]],
      [["Crunch", "Hanging leg raise", "Hanging leg raise"], ["30s", "30s", "40s"], "No bar? Lying leg raise"],
    ] }],
    cool: [["Cobra stretch", "30s"], ["Child's pose", "45s"], BREATHE],
  },
];
