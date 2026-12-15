// Curated by Giddit (owner, Dec 15): the workouts the 6 curated categories needed that the library didn't have yet.
// Same format as ./library: [light, moderate, heavy] is picked by level; "30s" = time, a number = reps. Every one is a
// full one-day workout (warm-up, 2–3 parts, stretch) and works in a gym, at home with some gear, or with nothing:
// moves that need gear you don't have are swapped when the person picks where they train.
import type { LibItem, LibWorkout } from "./library";

const SQUEEZE = "Squeeze 2 s at the top";
const SLOW = "Light: 3 s down, then up";
const BUILD: [number, number, number] = [15, 12, 8];
const SMALL: [number, number, number] = [15, 12, 12];
const HEAVY: [number, number, number] = [12, 8, 6];
const BREATHE: LibItem = ["Deep breathing, lying down", "60s", "In through the nose for 4, out for 6"];
const GLUTE_PREP: LibItem[] = [["Glute bridge", 12], ["Mini band side walk", 10, "Each way"], ["Fire hydrant", 8, "Each side"], ["Bodyweight squat", 10, "Slow and deep"]];
const LEG_PREP: LibItem[] = [["Bike or brisk walk", "3min"], ["Leg swings", 10, "Each side"], ["Bodyweight squat", 10, "Slow and deep"], ["Walking lunge", 6, "Each side"]];
const UPPER_PREP: LibItem[] = [["Arm circles", "30s", "Small to big, both ways"], ["Band pull-apart", 15], ["Incline push-up", 8], ["Cat-cow", 6]];
const HIP_COOL: LibItem[] = [["Half pigeon", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Hip flexor stretch", "30s", "Each side"], ["Butterfly stretch", "30s"]];
const LEG_COOL: LibItem[] = [["Quad stretch", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Calf stretch on a wall", "30s", "Each side"], ["Child's pose", "45s"]];
const UPPER_COOL: LibItem[] = [["Chest stretch in a doorway", "30s", "Each side"], ["Cross-body shoulder stretch", "30s", "Each side"], ["Overhead triceps stretch", "30s", "Each side"], ["Child's pose", "45s"]];


// Quick (owner, Dec 15): "get a quick workout in" at the gym or at home, 15 to 20 minutes. Short warm-up, two parts,
// one stretch. A push-up circuit, dip bars + push-ups + dumbbells, quick legs, quick full body.
const QUICK_UP: LibItem[] = [["Arm circles", "30s", "Small to big, both ways"], ["Band pull-apart", 15], ["Incline push-up", 8]];
const QUICK_LEGS: LibItem[] = [["Leg swings", 10, "Each side"], ["Bodyweight squat", 10, "Slow and deep"], ["Glute bridge", 12]];
const QUICK_COOL_UP: LibItem[] = [["Chest stretch in a doorway", "30s", "Each side"], ["Overhead triceps stretch", "30s", "Each side"]];
const QUICK_COOL_LEGS: LibItem[] = [["Quad stretch", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"]];
export const QUICK_WORKOUTS: LibWorkout[] = [
  {
    key: "q-pushup-circuit", cat: "strength", name: "Push-Up Circuit", focus: "Chest, Triceps, Shoulders, Core", equipment: "None", gear: "none", impact: "low",
    format: "Circuit", fig: "0294", parts: ["Chest", "Arms"],
    desc: "Four kinds of push-ups and a plank, back to back. No gear, anywhere, about 15 to 20 minutes.",
    prep: QUICK_UP,
    blocks: [
      { name: "Push-up circuit", rounds: [2, 3, 4], rest: 60, part: "Chest", items: [[["Incline push-up", "Push-up", "Push-up"], [10, 12, 15]], ["Close-grip push-up", [6, 8, 12], "Elbows close: triceps"], ["Pike push-up", [6, 8, 10], "Hips high: shoulders"], ["Plank", ["20s", "30s", "45s"]]] },
    ],
    cool: QUICK_COOL_UP,
  },
  {
    key: "q-dips-dumbbells", cat: "strength", name: "Dips, Push-Ups & Dumbbells", focus: "Chest, Triceps, Biceps", equipment: "Dip bars, Dumbbells", gear: "home", impact: "low",
    format: "Supersets", fig: "0294", parts: ["Chest", "Arms"],
    desc: "A quick upper-body day at home: dips and push-ups for chest and triceps, then dumbbell curls for biceps. About 20 to 25 minutes.",
    prep: QUICK_UP,
    blocks: [
      { name: "Dips + Push-ups", rounds: [2, 3, 3], rest: 75, part: "Chest", items: [[["Bench dip", "Triceps dip", "Triceps dip"], [8, 10, 12]], [["Incline push-up", "Push-up", "Push-up"], [10, 12, 15]]] },
      { name: "Curls", rounds: [2, 3, 3], rest: 60, part: "Arms", items: [[["Dumbbell biceps curl · 10 lb", "Dumbbell biceps curl · 20 lb", "Dumbbell biceps curl · 30 lb"], [12, 10, 8]], [["Dumbbell hammer curl · 10 lb", "Dumbbell hammer curl · 20 lb", "Dumbbell hammer curl · 30 lb"], [12, 10, 8]]] },
    ],
    cool: QUICK_COOL_UP,
  },
  {
    key: "q-gym-upper", cat: "strength", name: "Quick Gym Upper", focus: "Chest, Back, Shoulders", equipment: "Dumbbells, Cable", gear: "gym", impact: "low",
    format: "Supersets", fig: "0294", parts: ["Chest", "Back", "Shoulders"],
    desc: "Push, pull and shoulders in two supersets. In and out in about 20 minutes.",
    prep: QUICK_UP,
    blocks: [
      { name: "Press + Pull", rounds: [2, 3, 3], rest: 75, part: "Chest", items: [[["Dumbbell bench press · 2 × 20 lb", "Dumbbell bench press · 2 × 40 lb", "Dumbbell bench press · 2 × 60 lb"], [12, 10, 8]], ["Lat pulldown (cable)", [12, 10, 8]]] },
      { name: "Shoulders + Row", rounds: [2, 2, 3], rest: 60, part: "Shoulders", items: [[["Dumbbell lateral raise · 5 lb", "Dumbbell lateral raise · 12 lb", "Dumbbell lateral raise · 20 lb"], [15, 12, 12]], ["One-arm dumbbell row", [12, 10, 8], "Each side"]] },
    ],
    cool: QUICK_COOL_UP,
  },
  {
    key: "q-legs-bodyweight", cat: "strength", name: "Quick Legs, No Gear", focus: "Quads, Glutes, Calves", equipment: "None", gear: "none", impact: "low",
    format: "Circuit", fig: "1409", parts: ["Legs", "Glutes"],
    desc: "Squats, lunges, a wall sit and calf raises. Legs done in about 20 minutes, no gear.",
    prep: QUICK_LEGS,
    blocks: [
      { name: "Leg circuit", rounds: [2, 3, 4], rest: 60, part: "Legs", items: [["Bodyweight squat", [12, 15, 20]], ["Reverse lunge", [6, 8, 10], "Each side"], ["Wall sit", ["20s", "30s", "45s"]], ["Calf raise", [12, 15, 20]]] },
    ],
    cool: QUICK_COOL_LEGS,
  },
  {
    key: "q-legs-dumbbells", cat: "strength", name: "Quick Legs & Glutes", focus: "Quads, Glutes, Hamstrings", equipment: "Dumbbells", gear: "home", impact: "low",
    format: "Supersets", fig: "1409", parts: ["Legs", "Glutes"],
    desc: "Goblet squats, split squats and single-leg bridges with one dumbbell. About 20 minutes.",
    prep: QUICK_LEGS,
    blocks: [
      { name: "Squat + Bridge", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [[["Dumbbell goblet squat · 15 lb", "Dumbbell goblet squat · 35 lb", "Dumbbell goblet squat · 50 lb"], [12, 10, 8]], ["Single-leg glute bridge", [8, 10, 12], "Each side"]] },
      { name: "Split squat", rounds: [2, 2, 3], rest: 60, part: "Legs", items: [["Bulgarian split squat", [6, 8, 10], "Each side"]] },
    ],
    cool: QUICK_COOL_LEGS,
  },
  {
    key: "q-gym-legs", cat: "strength", name: "Quick Gym Legs", focus: "Quads, Hamstrings, Glutes", equipment: "Leg machines", gear: "gym", impact: "low",
    format: "Supersets", fig: "1409", parts: ["Legs"],
    desc: "Leg press, then extension and curl back to back. Three machines, about 20 minutes.",
    prep: QUICK_LEGS,
    blocks: [
      { name: "Press", rounds: [2, 3, 3], rest: 75, part: "Legs", items: [["Leg press (machine)", [15, 12, 10]]] },
      { name: "Extend + Curl", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [["Leg extension (machine)", [15, 12, 10]], ["Seated leg curl (machine)", [15, 12, 10]]] },
    ],
    cool: QUICK_COOL_LEGS,
  },
  {
    key: "q-full-dumbbell", cat: "strength", name: "Quick Full Body", focus: "Legs, Chest, Back, Core", equipment: "Dumbbells", gear: "home", impact: "low",
    format: "Circuit", fig: "1160", parts: ["Full body"],
    desc: "One circuit that hits everything: thrusters, push-ups, rows and dead bugs. About 20 minutes.",
    prep: [["Jumping jacks", "30s"], ["Bodyweight squat", 10], ["Arm circles", "30s"]],
    blocks: [
      { name: "Full-body circuit", rounds: [2, 3, 4], rest: 60, part: "Full body", items: [["Dumbbell thruster", [8, 10, 12]], [["Incline push-up", "Push-up", "Push-up"], [8, 10, 12]], ["One-arm dumbbell row", [8, 10, 12], "Each side"], ["Dead bug", [6, 8, 10], "Each side"]] },
    ],
    cool: [["Hamstring stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
];

export const CURATED_WORKOUTS: LibWorkout[] = [
  // ---------- Women's Focus ----------
  {
    key: "w-booty-machines", cat: "strength", pop: ["women"], name: "Glute Builder: Gym Machines", focus: "Glutes, Hamstrings", equipment: "Hip thrust or leg press, cable, hip machines", gear: "gym", impact: "low",
    format: "Straight sets", fig: "1409", parts: ["Glutes", "Legs"],
    desc: "Every glute machine in the gym, in the order a trainer would use them: a heavy thrust, a press with feet high, then kickbacks and abductors to shape. The machines guide you, so it's a safe first glute day too.",
    prep: GLUTE_PREP,
    blocks: [
      { name: "Thrust + Press", rounds: [2, 3, 4], rest: 90, part: "Glutes", items: [[["Glute bridge, feet raised", "Barbell hip thrust", "Barbell hip thrust"], BUILD, SQUEEZE], ["Leg press (machine)", [15, 12, 10], "Feet high and wide on the plate: more glute"]] },
      { name: "Shape", rounds: [2, 3, 3], rest: 45, part: "Glutes", items: [["Cable kickback", SMALL, "Each side"], ["Hip abduction (machine)", [15, 15, 20], "Lean forward a little"]] },
      { name: "Hamstrings", rounds: [1, 2, 3], rest: 45, part: "Legs", items: [["Seated leg curl (machine)", SMALL]] },
    ],
    cool: HIP_COOL,
  },
  {
    key: "w-booty-arms", cat: "strength", pop: ["women"], name: "Glutes & Arms", focus: "Glutes, Arms, Shoulders", equipment: "Dumbbells (5–20 lb), Mini band", gear: "home", impact: "low",
    format: "Supersets", fig: "1409", parts: ["Glutes", "Arms", "Shoulders"],
    desc: "Glutes first while you're fresh, then light-dumbbell arm and shoulder work. Glutes and tone in one session.",
    prep: GLUTE_PREP,
    blocks: [
      { name: "Glutes", rounds: [2, 3, 4], rest: 60, part: "Glutes", items: [[["Glute bridge", "Dumbbell hip thrust · 30 lb", "Dumbbell hip thrust · 50 lb"], BUILD, SQUEEZE], [["Split squat", "Dumbbell lunge · 2 × 10 lb", "Bulgarian split squat · 2 × 20 lb"], [10, 10, 8], "Each side"]] },
      { name: "Arms", rounds: [2, 3, 3], rest: 45, part: "Arms", items: [[["Dumbbell biceps curl · 5 lb", "Dumbbell biceps curl · 10 lb", "Dumbbell hammer curl · 15 lb"], SMALL], [["Bench dip", "Dumbbell seated triceps extension · 10 lb", "Dumbbell seated triceps extension · 20 lb"], SMALL]] },
      { name: "Shoulders", rounds: [2, 2, 3], rest: 45, part: "Shoulders", items: [[["Dumbbell lateral raise · 5 lb", "Dumbbell lateral raise · 8 lb", "Dumbbell lateral raise · 12 lb"], SMALL], ["Mini band side walk", 12, "Each way, stay low"]] },
    ],
    cool: [...HIP_COOL.slice(0, 2), ...UPPER_COOL.slice(1, 3)],
  },
  {
    key: "w-booty-abs", cat: "strength", also: ["pilates"], pop: ["women"], name: "Glutes & Abs", focus: "Glutes, Abs, Obliques", equipment: "Mat, Mini band, Dumbbell (optional)", gear: "home", impact: "low",
    format: "Circuits", fig: "1409", parts: ["Glutes", "Core"],
    desc: "Bridges and kickbacks for the glutes, then planks, sit-ups and dead bugs for a strong middle. A great day after a leg day.",
    prep: GLUTE_PREP,
    blocks: [
      { name: "Glutes", rounds: [2, 3, 3], rest: 45, part: "Glutes", items: [[["Glute bridge", "Single-leg glute bridge", "Dumbbell hip thrust · 40 lb"], [15, 10, 12], SQUEEZE], ["Donkey kick", [12, 15, 20], "Each side"], ["Fire hydrant", [10, 12, 15], "Each side"]] },
      { name: "Abs", rounds: [2, 3, 3], rest: 30, part: "Core", items: [[["Forearm plank", "Plank", "Plank shoulder taps"], ["20s", "40s", 20]], [["Crunch", "Sit-up", "Sit-up"], [12, 15, 20]], ["Dead bug", [8, 10, 12], "Each side"], [["Russian twist", "Russian twist", "Russian twist · 10 lb"], [12, 16, 20]]] },
    ],
    cool: [["Child's pose", "45s"], ["Cobra stretch", "30s"], ["Half pigeon", "30s", "Each side"], BREATHE],
  },
  {
    key: "w-booty-back", cat: "strength", pop: ["women"], name: "Glutes & Back", focus: "Glutes, Back, Posture", equipment: "Assisted pull-up, Lat pulldown, Cable row, Barbell or dumbbell", gear: "gym", impact: "low",
    format: "Supersets", fig: "0150", parts: ["Glutes", "Back"],
    desc: "A strong back makes your waist look smaller and your posture tall. Hip thrusts paired with pull-ups, pulldowns and rows.",
    prep: [["Band pull-apart", 15], ["Glute bridge", 12], ["Dead hang or scap pull", "20s"], ["Bodyweight squat", 10]],
    blocks: [
      { name: "Thrust + Pull", rounds: [2, 3, 4], rest: 75, part: "Glutes", items: [[["Glute bridge, feet raised", "Barbell hip thrust", "Barbell hip thrust"], BUILD, SQUEEZE], [["Band close-grip pulldown", "Assisted pull-up (machine)", "Pull-up"], [12, 10, 6], "Assisted: more weight on the pad = easier"]] },
      { name: "Hinge + Row", rounds: [2, 3, 3], rest: 60, part: "Back", items: [[["Dumbbell romanian deadlift · 2 × 15 lb", "Dumbbell romanian deadlift · 2 × 25 lb", "Barbell romanian deadlift"], [12, 10, 8], "Push hips back, soft knees"], [["Band one arm standing low row", "Cable seated row", "Cable seated row"], SMALL, "Squeeze shoulder blades together"]] },
      { name: "Finish", rounds: [1, 2, 2], rest: 45, part: "Back", items: [["Lat pulldown (cable)", [12, 12, 10]], ["Cable face pull", 15]] },
    ],
    cool: [["Child's pose", "45s"], ["Cross-body shoulder stretch", "30s", "Each side"], ["Half pigeon", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"]],
  },
  {
    key: "w-kb-strength", cat: "strength", also: ["cross"], pop: ["women"], name: "Kettlebell Strength", focus: "Glutes, Legs, Core, Shoulders", equipment: "One kettlebell (or a dumbbell)", gear: "home", impact: "low",
    format: "Circuits", fig: "0549", parts: ["Full body", "Glutes"],
    desc: "One kettlebell, the whole body: deadlifts and swings for the glutes, goblet squats for the quads, halos and planks for the core. Light, moderate or heavy, it's the same exercises.",
    prep: [["Hip hinge with a broomstick", 10], ["Goblet squat hold", "20s"], ["Halo", 5, "Each way, light"]],
    blocks: [
      { name: "Hinge + Squat", rounds: [2, 3, 4], rest: 60, part: "Glutes", items: [[["Kettlebell deadlift", "Kettlebell swing", "Kettlebell swing"], [12, 15, 20], "Snap the hips, arms just guide"], ["Kettlebell goblet squat", BUILD, SLOW]] },
      { name: "Upper + Core", rounds: [2, 3, 3], rest: 45, part: "Shoulders", items: [["Halo", [6, 8, 10], "Each way"], ["Kettlebell one arm row", SMALL, "Each side"], [["Forearm plank", "Plank", "Plank shoulder taps"], ["20s", "40s", 20]]] },
    ],
    cool: [["Half pigeon", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "w-quads-core", cat: "strength", pop: ["women"], name: "Quads & Core", focus: "Quads, Abs", equipment: "Dumbbells, Step or bench", gear: "home", impact: "low",
    format: "Supersets", fig: "1760", parts: ["Legs", "Core"],
    desc: "Squat holds, step-ups and wall sits for strong, toned front legs, with leg raises and planks in between.",
    prep: LEG_PREP,
    blocks: [
      { name: "Squat + Hold", rounds: [2, 3, 4], rest: 60, part: "Legs", items: [[["Bodyweight squat", "Dumbbell goblet squat · 20 lb", "Dumbbell goblet squat · 35 lb"], BUILD, "Pause 2 s at the bottom"], [["Wall sit", "Wall sit", "Wall sit · holding a dumbbell"], ["30s", "45s", "60s"]]] },
      { name: "Step + Core", rounds: [2, 3, 3], rest: 45, part: "Legs", items: [[["Step-up", "Step-up · 2 × 10 lb", "Step-up · 2 × 20 lb"], [10, 10, 12], "Each side, drive through the heel"], [["Lying leg raise, knees bent", "Lying leg raise", "Hanging leg raise"], [10, 12, 12]]] },
      { name: "Finisher", rounds: [1, 2, 2], rest: 30, part: "Core", items: [["Plank", ["20s", "40s", "60s"]], ["Calf raise", 20]] },
    ],
    cool: LEG_COOL,
  },
  {
    key: "w-quad-day", cat: "strength", pop: ["women"], name: "Quad Day", focus: "Quads, Glutes, Calves", equipment: "Leg press, Leg extension, Smith or hack squat, Calf machine", gear: "gym", impact: "low",
    format: "Straight sets", fig: "1463", parts: ["Legs"],
    desc: "The leg machines she loves, front of the legs first: leg press, extensions and a squat, then a goblet squat hold and calves.",
    prep: LEG_PREP,
    blocks: [
      { name: "Press + Squat", rounds: [2, 3, 4], rest: 90, part: "Legs", items: [["Leg press (machine)", BUILD, "Don't lock your knees at the top"], [["Dumbbell goblet squat · 15 lb", "Barbell back squat", "Barbell back squat"], [12, 10, 6], "Smith machine works too"]] },
      { name: "Shape", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [["Leg extension (machine)", SMALL, "Pause 1 s at the top"], [["Goblet squat hold", "Goblet squat hold", "Goblet squat hold"], ["20s", "30s", "45s"]]] },
      { name: "Calves", rounds: [2, 3, 3], rest: 45, part: "Legs", items: [["Seated calf raise (machine)", [15, 15, 20], "Full stretch at the bottom"]] },
    ],
    cool: LEG_COOL,
  },
  {
    key: "w-ham-calves", cat: "strength", pop: ["women"], name: "Hamstrings & Calves", focus: "Hamstrings, Glutes, Calves", equipment: "Leg curl machines, Dumbbells or barbell, Calf machine", gear: "gym", impact: "low",
    format: "Straight sets", fig: "1463", parts: ["Legs", "Glutes"],
    desc: "The back of the legs: seated and lying curls, a romanian deadlift, then standing and seated calf raises.",
    prep: LEG_PREP,
    blocks: [
      { name: "Hinge", rounds: [2, 3, 4], rest: 90, part: "Legs", items: [[["Dumbbell romanian deadlift · 2 × 15 lb", "Dumbbell romanian deadlift · 2 × 30 lb", "Barbell romanian deadlift"], [12, 10, 8], "Push hips back, feel the stretch"]] },
      { name: "Curls", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [["Seated leg curl (machine)", SMALL], ["Lying leg curl (machine)", SMALL, "Slow on the way down"]] },
      { name: "Calves", rounds: [2, 3, 3], rest: 45, part: "Legs", items: [[["Calf raise", "Dumbbell standing calf raise", "Dumbbell standing calf raise"], [15, 15, 20]], ["Seated calf raise (machine)", [15, 15, 20]]] },
    ],
    cool: LEG_COOL,
  },
  {
    key: "w-pullup-starter", cat: "strength", pop: ["women"], name: "Pull-Up Starter", focus: "Back, Arms, Grip", equipment: "Assisted pull-up, Lat pulldown, Cable row", gear: "gym", impact: "low",
    format: "Straight sets", fig: "0150", parts: ["Back", "Arms"],
    desc: "Your first pull-up starts here. The assisted machine, pulldowns and rows build the muscles, and dead hangs build the grip.",
    prep: UPPER_PREP,
    blocks: [
      { name: "Pull", rounds: [2, 3, 4], rest: 75, part: "Back", items: [[["Band close-grip pulldown", "Assisted pull-up (machine)", "Assisted pull-up (machine)"], [12, 10, 8], "More weight on the pad = easier. Take a little off each week"], ["Lat pulldown (cable)", SMALL]] },
      { name: "Row + Hang", rounds: [2, 3, 3], rest: 60, part: "Back", items: [["Cable seated row", SMALL, "Squeeze shoulder blades together"], [["Dead hang", "Dead hang", "Dead hang"], ["15s", "25s", "40s"]]] },
      { name: "Biceps", rounds: [1, 2, 2], rest: 45, part: "Arms", items: [[["Dumbbell biceps curl · 5 lb", "Dumbbell biceps curl · 10 lb", "Dumbbell biceps curl · 15 lb"], SMALL]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "w-upper-situps", cat: "strength", pop: ["women"], name: "Upper Body & Sit-ups", focus: "Chest, Back, Arms, Abs", equipment: "Light dumbbells, Mat", gear: "home", impact: "low",
    format: "Circuits", fig: "0662", parts: ["Chest", "Back", "Core"],
    desc: "Push-ups from the wall up, rows and presses with light dumbbells, then sit-ups and twists. A full upper body in about 30 minutes.",
    prep: UPPER_PREP,
    blocks: [
      { name: "Push + Pull", rounds: [2, 3, 3], rest: 60, part: "Chest", items: [[["Incline push-up", "Knee push-up", "Push-up"], [8, 10, 12]], [["One-arm dumbbell row · 10 lb", "One-arm dumbbell row · 15 lb", "One-arm dumbbell row · 25 lb"], SMALL, "Each side"], [["Dumbbell seated shoulder press · 5 lb", "Dumbbell seated shoulder press · 10 lb", "Dumbbell seated shoulder press · 15 lb"], SMALL]] },
      { name: "Abs", rounds: [2, 3, 3], rest: 30, part: "Core", items: [[["Crunch", "Sit-up", "Sit-up"], [12, 15, 20]], [["Russian twist", "Russian twist", "Russian twist · 10 lb"], [12, 16, 20]], ["Plank", ["20s", "30s", "45s"]]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "w-yoga-sculpt", cat: "yoga", also: ["pilates", "strength"], pop: ["women"], name: "Yoga Sculpt with a Kettlebell", focus: "Legs, Glutes, Core, Flexibility", equipment: "Mat, Light kettlebell or dumbbell", gear: "home", impact: "low",
    format: "Flow", fig: "2368", parts: ["Full body", "Core"],
    desc: "Yoga poses with a light kettlebell: goblet squats into chair pose, swings into a hinge, planks between flows. Strong and stretchy.",
    prep: [["Cat-cow", 8], ["Downward dog", "30s"], ["Low lunge", "30s", "Each side"]],
    blocks: [
      { name: "Sculpt", rounds: [2, 2, 3], rest: 30, part: "Full body", items: [["Kettlebell goblet squat", [10, 12, 15], "Hold chair pose for 3 breaths at the end"], [["Kettlebell deadlift", "Kettlebell deadlift", "Kettlebell swing"], [10, 12, 15]], ["Halo", [5, 6, 8], "Each way, standing tall"]] },
      { name: "Flow + Planks", rounds: [2, 2, 3], rest: 30, part: "Core", items: [["Warrior II", "30s", "Each side"], [["Forearm plank", "Plank", "Plank"], ["20s", "30s", "45s"]], ["Side plank", ["15s", "20s", "30s"], "Each side"]] },
    ],
    cool: [["Half pigeon", "45s", "Each side"], ["Seated forward fold", "45s"], BREATHE],
  },

  // ---------- Men's Focus ----------
  {
    key: "m-chest-wreck", cat: "strength", name: "Chest Wreck", focus: "Chest, Triceps, Shoulders", equipment: "Bench, Dumbbells or barbell, Cable, Dip bars", gear: "gym", impact: "low",
    format: "Straight sets + burnout", fig: "0662", parts: ["Chest", "Arms"],
    desc: "A whole session for the chest: a heavy press, an incline, cable flys, dips, then a push-up burnout. Add a little weight each week.",
    prep: UPPER_PREP,
    blocks: [
      { name: "Heavy Press", rounds: [3, 4, 5], rest: 120, part: "Chest", items: [[["Dumbbell bench press · 2 × 25 lb", "Barbell bench press", "Barbell bench press"], HEAVY, "Leave 1–2 reps in the tank"]] },
      { name: "Incline + Fly", rounds: [2, 3, 4], rest: 75, part: "Chest", items: [[["Dumbbell incline bench press · 2 × 20 lb", "Dumbbell incline bench press · 2 × 35 lb", "Dumbbell incline bench press · 2 × 55 lb"], [12, 10, 8]], ["Cable middle fly", SMALL, "Big hug, squeeze in the middle"]] },
      { name: "Dips + Burnout", rounds: [1, 2, 3], rest: 60, part: "Chest", items: [[["Bench dip", "Chest dip (lean forward)", "Chest dip (lean forward)"], [10, 10, 12]], [["Incline push-up", "Push-up", "Push-up"], ["30s", "40s", "45s"], "As many as you can"]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "m-chest-arms", cat: "strength", name: "Chest & Arms Supersets", focus: "Chest, Biceps, Triceps", equipment: "Bench, Dumbbells, Cable", gear: "gym", impact: "low",
    format: "Supersets", fig: "0662", parts: ["Chest", "Arms"],
    desc: "Press then curl, fly then pushdown: back-to-back pairs that keep the pump on and get you out in under an hour.",
    prep: UPPER_PREP,
    blocks: [
      { name: "Press + Curl", rounds: [3, 3, 4], rest: 90, part: "Chest", items: [[["Dumbbell bench press · 2 × 25 lb", "Dumbbell bench press · 2 × 45 lb", "Dumbbell bench press · 2 × 70 lb"], HEAVY], [["Dumbbell biceps curl · 15 lb", "Dumbbell biceps curl · 25 lb", "Dumbbell biceps curl · 35 lb"], [12, 10, 8]]] },
      { name: "Fly + Pushdown", rounds: [2, 3, 4], rest: 75, part: "Arms", items: [["Cable middle fly", SMALL], ["Triceps pushdown (cable rope)", SMALL, "Elbows pinned to your sides"]] },
      { name: "Incline + Hammer", rounds: [2, 3, 3], rest: 60, part: "Arms", items: [[["Dumbbell incline bench press · 2 × 20 lb", "Dumbbell incline bench press · 2 × 35 lb", "Dumbbell incline bench press · 2 × 50 lb"], [12, 10, 8]], [["Dumbbell hammer curl · 15 lb", "Dumbbell hammer curl · 25 lb", "Dumbbell hammer curl · 35 lb"], [12, 10, 10]]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "m-arm-pump", cat: "strength", name: "Arm Pump", focus: "Biceps, Triceps, Forearms", equipment: "Dumbbells, Barbell or EZ-bar, Cable", gear: "gym", impact: "low",
    format: "Supersets", fig: "0294", parts: ["Arms"],
    desc: "Biceps and triceps supersets with a burnout at the end. Big arms come from steady weight increases, not ego lifts.",
    prep: UPPER_PREP,
    blocks: [
      // Big mover first (owner, Dec 15): dips load the triceps, chest and shoulders before the single-joint pairs.
      { name: "Dips First", rounds: [2, 3, 3], rest: 90, part: "Arms", items: [[["Bench dip", "Triceps dip", "Triceps dip"], [10, 10, 12]]] },
      { name: "Curl + Extend", rounds: [3, 3, 4], rest: 75, part: "Arms", items: [[["Dumbbell biceps curl · 15 lb", "Barbell curl", "Barbell curl"], [12, 10, 8]], [["Dumbbell seated triceps extension · 15 lb", "Dumbbell seated triceps extension · 30 lb", "Dumbbell seated triceps extension · 50 lb"], [12, 10, 8]]] },
      { name: "Hammer + Pushdown", rounds: [2, 3, 3], rest: 60, part: "Arms", items: [[["Dumbbell hammer curl · 15 lb", "Dumbbell hammer curl · 25 lb", "Dumbbell hammer curl · 35 lb"], SMALL], ["Triceps pushdown (cable rope)", SMALL]] },
      { name: "Burnout", rounds: [1, 1, 2], rest: 45, part: "Arms", items: [["Cable curl", ["30s", "40s", "45s"], "Light, nonstop"], [["Incline push-up", "Close-grip push-up", "Close-grip push-up"], [10, 12, 15], "Hands under your shoulders, elbows in"]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "m-boulder-shoulders", cat: "strength", name: "Boulder Shoulders", focus: "Front, Side and Rear Delts, Traps", equipment: "Dumbbells, Cable or bands", gear: "gym", impact: "low",
    format: "Straight sets", fig: "0294", parts: ["Shoulders"],
    desc: "A heavy overhead press, then side and rear raises and face pulls for round, healthy shoulders.",
    prep: [["Arm circles", "30s"], ["Band pull-apart", 15], ["Band face pull", 12], ["Wall slide", 8]],
    blocks: [
      { name: "Press", rounds: [3, 4, 4], rest: 90, part: "Shoulders", items: [[["Dumbbell seated shoulder press · 15 lb", "Dumbbell standing overhead press · 30 lb", "Barbell seated overhead press"], HEAVY]] },
      { name: "Side + Rear", rounds: [2, 3, 4], rest: 60, part: "Shoulders", items: [[["Dumbbell lateral raise · 10 lb", "Dumbbell lateral raise · 15 lb", "Cable lateral raise"], SMALL, "Lead with the elbows"], [["Dumbbell rear delt raise · 10 lb", "Dumbbell rear delt raise · 15 lb", "Dumbbell rear delt raise · 20 lb"], SMALL]] },
      { name: "Health", rounds: [1, 2, 2], rest: 45, part: "Shoulders", items: [["Cable face pull", 15, "Pull to your forehead, thumbs back"], [["Kettlebell arnold press", "Kettlebell arnold press", "Kettlebell arnold press"], [10, 10, 10]]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "m-pullup-builder", cat: "strength", name: "Pull-Up Builder", focus: "Lats, Upper Back, Biceps", equipment: "Pull-up bar, Lat pulldown, Bands", gear: "gym", impact: "low",
    format: "Straight sets", fig: "0150", parts: ["Back", "Arms"],
    desc: "From your first pull-up to weighted ones: slow negatives, assisted reps, then pulldowns and rows for volume.",
    prep: UPPER_PREP,
    blocks: [
      { name: "Pull-ups", rounds: [3, 4, 5], rest: 120, part: "Back", items: [[["Assisted pull-up (machine)", "Pull-up negative", "Pull-up"], [6, 5, 8], "Negative: jump up, lower for 5 s"]] },
      { name: "Volume", rounds: [2, 3, 4], rest: 75, part: "Back", items: [["Lat pulldown (cable)", [12, 10, 8]], [["Inverted row", "Cable seated row", "Barbell bent over row"], [10, 10, 8]]] },
      { name: "Grip", rounds: [1, 2, 2], rest: 45, part: "Arms", items: [[["Dead hang", "Dead hang", "Dead hang"], ["20s", "30s", "45s"]], [["Dumbbell hammer curl · 15 lb", "Dumbbell hammer curl · 25 lb", "Dumbbell hammer curl · 35 lb"], SMALL]] },
    ],
    cool: UPPER_COOL,
  },

  // ---------- Athlete ----------
  {
    key: "a-single-leg", cat: "athletic", pop: ["athlete"], name: "Single-Leg Jumps & Bounds", focus: "Single-Leg Power, Balance, Ankles", equipment: "None (a box is optional)", gear: "none", impact: "high",
    format: "Sets with full rest", fig: "0685", parts: ["Legs", "Glutes"],
    desc: "One-leg hops, bounds and landings for speed and safer knees. Light: learn to land and hold. Heavy: bound for distance.",
    prep: [["Jog in place", "2min"], ["Leg swings", 10, "Each side"], ["Single-leg balance", "20s", "Each side"], ["Pogo hops", "20s", "Stiff ankles"]],
    blocks: [
      { name: "Land + Hold", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [[["Single-leg hop and hold", "Single-leg hop and hold", "Single-leg hop forward, stick it"], [4, 5, 6], "Each leg. Hold the landing 2 s"], [["Lateral hop over a line", "Lateral bounds", "Lateral bounds, stick it"], [6, 8, 8], "Each side"]] },
      { name: "Bounds", rounds: [2, 3, 4], rest: 90, part: "Legs", items: [[["Skater step", "Skater jumps", "Single-leg bound"], [6, 8, 5], "Each side"], [["Split squat", "Split squat jump", "Split squat jump"], [8, 6, 6], "Each side"]] },
      { name: "Strength", rounds: [1, 2, 2], rest: 60, part: "Glutes", items: [[["Step-up", "Bulgarian split squat", "Bulgarian split squat · 2 × 25 lb"], [10, 8, 8], "Each side"]] },
    ],
    cool: [["Calf stretch on a wall", "30s", "Each side"], ["Quad stretch", "30s", "Each side"], ["Half pigeon", "30s", "Each side"]],
  },

  // Sports (owner, Dec 15): "hand-eye coordination and balance and arm strength and leg strength, making sure all
  // the muscles are being worked" — basketball, football, baseball, any sport, for anyone.
  {
    key: "a-game-ready", cat: "athletic", also: ["cross"], pop: ["athlete"], name: "Game Ready Full Body", focus: "Legs, Arms, Core, Every Muscle", equipment: "Medicine ball or a basketball, Dumbbells (optional)", gear: "home", impact: "high",
    format: "Circuits", fig: "0685", parts: ["Full body"],
    desc: "Built like a team's off-season day: jump, slam, throw, push, pull and balance, so every muscle gets work and the body exercises as one.",
    prep: [["Jog in place", "2min"], ["Leg swings", 10, "Each side"], ["World's greatest stretch", 3, "Each side"], ["Pogo hops", "20s"]],
    blocks: [
      { name: "Power", rounds: [2, 3, 4], rest: 75, part: "Full body", items: [[["Squat jump, land soft", "Squat jump", "Box jump, step down"], [5, 6, 6], "Land quiet"], [["Medicine ball chest pass", "Medicine ball slam", "Medicine ball slam"], [8, 10, 10], "Slam it like you mean it"], [["Overhead throw to a wall", "Medicine ball rotational throw", "Medicine ball rotational throw"], [6, 8, 8], "Each side, turn from the hips"]] },
      { name: "Strength", rounds: [2, 3, 3], rest: 60, part: "Full body", items: [[["Reverse lunge", "Dumbbell lunge · 2 × 20 lb", "Dumbbell lunge · 2 × 35 lb"], [8, 8, 8], "Each side"], [["Incline push-up", "Push-up", "Clap push-up"], [8, 10, 8]], [["Band one arm standing low row", "One-arm dumbbell row · 30 lb", "One-arm dumbbell row · 50 lb"], [12, 10, 8], "Each side"]] },
      { name: "Balance", rounds: [1, 2, 2], rest: 45, part: "Core", items: [["Single-leg balance", ["20s", "30s", "40s"], "Each side. Eyes closed for harder"], ["Plank shoulder taps", [12, 16, 20]]] },
    ],
    cool: [["Half pigeon", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Cross-body shoulder stretch", "30s", "Each side"]],
  },
  {
    key: "a-hand-eye", cat: "athletic", pop: ["athlete"], name: "Hand-Eye & Balance", focus: "Coordination, Reaction, Balance, Core", equipment: "A ball (tennis ball works) and a wall", gear: "none", impact: "low",
    format: "Drills", fig: "0685", parts: ["Full body", "Core"],
    desc: "Catch, react and balance. The skills every sport uses: eyes, hands and feet working together, on one leg and on the exercise.",
    prep: [["Jog in place", "2min"], ["Arm circles", "30s"], ["Single-leg balance", "20s", "Each side"]],
    blocks: [
      { name: "Hands", rounds: [2, 3, 3], rest: 30, part: "Full body", items: [[["Wall ball toss and catch", "Wall ball toss and catch, one hand", "Wall ball toss and catch, alternate hands fast"], ["30s", "40s", "45s"]], [["Ball drop and catch", "Ball drop and catch", "Ball drop and catch, from higher"], [8, 10, 12], "A partner drops, you react. Solo: drop from your own hand"]] },
      { name: "Balance", rounds: [2, 3, 3], rest: 30, part: "Core", items: [[["Single-leg balance", "Single-leg balance with a ball toss", "Single-leg balance with a ball toss, eyes on the wall"], ["20s", "30s", "40s"], "Each side"], [["Single-leg romanian deadlift", "Single-leg romanian deadlift", "Single-leg romanian deadlift · 20 lb"], [6, 8, 8], "Each side, slow"]] },
      { name: "Feet", rounds: [2, 2, 3], rest: 45, part: "Legs", items: [["Lateral shuffle", ["20s", "20s", "25s"], "Stay low, like defense"], [["Line hops, side to side", "Line hops, side to side", "Single-leg line hops"], ["15s", "20s", "20s"]]] },
    ],
    cool: [["Calf stretch on a wall", "30s", "Each side"], ["Quad stretch", "30s", "Each side"], BREATHE],
  },
  {
    key: "a-court-field", cat: "athletic", also: ["cardio"], pop: ["athlete"], name: "Court & Field Conditioning", focus: "Speed, Change of Direction, Legs, Lungs", equipment: "Cones or shoes as markers", gear: "none", impact: "high",
    format: "Intervals", fig: "0685", parts: ["Legs", "Full body"],
    desc: "Shuttles, slides and sprints like a basketball court or a football field: short bursts, quick turns, then catch your breath.",
    prep: [["Jog", "3min"], ["A-skips", "30s"], ["Lateral shuffle", "20s", "Each way"], ["Walking lunge", 6, "Each side"]],
    blocks: [
      { name: "Shuttles", rounds: [3, 4, 5], rest: 60, part: "Legs", items: [[["Shuttle run, 5-10-5, easy pace", "Shuttle run, 5-10-5", "Shuttle run, 5-10-5, all out"], [2, 2, 3], "Touch the line each turn"]] },
      { name: "Slides + Sprints", rounds: [2, 3, 4], rest: 75, part: "Legs", items: [["Lateral shuffle", ["20s", "20s", "20s"], "Defensive slide, stay low"], [["Sprint, 70%", "Sprint, 85%", "Sprint, all out"], ["10s", "10s", "10s"]], [["Squat jump, land soft", "Squat jump", "Tuck jump"], [5, 6, 6]]] },
    ],
    cool: [["Easy walk", "3min"], ["Hip flexor stretch", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"]],
  },

  // ---------- Rehab & Recovery: gym rehab ----------
  {
    key: "r-light-legs", cat: "lowimpact", also: ["mobility"], name: "Light Leg Machines", focus: "Knees, Hamstrings, Quads (rehab)", equipment: "Bike, Leg press, Leg extension, Leg curl", gear: "gym", impact: "low",
    format: "Straight sets, light", fig: "1463", parts: ["Legs"],
    desc: "How a physical therapist uses the gym: an easy bike, then light leg machines through a pain-free range, slow on the way down. Great after a hamstring or knee injury once you're cleared.",
    prep: [["Bike, easy", "5min"], ["Leg swings", 10, "Each side, gentle"], ["Glute bridge", 10]],
    blocks: [
      { name: "Light Machines", rounds: [2, 2, 3], rest: 60, part: "Legs", items: [["Seated leg curl (machine)", [15, 12, 12], "Very light. 3 s on the way down"], ["Leg extension (machine)", [15, 12, 12], "Very light, small range if the knee is sore"], ["Leg press (machine)", [15, 12, 12], "Light. Stop before any pain"]] },
      { name: "Control", rounds: [2, 2, 3], rest: 45, part: "Legs", items: [["Single-leg balance", ["20s", "30s", "40s"], "Each side"], ["Calf raise", [12, 15, 15], "Slow"]] },
    ],
    cool: [["Hamstring stretch", "30s", "Each side, gentle"], ["Quad stretch", "30s", "Each side"], ["Calf stretch on a wall", "30s", "Each side"]],
  },
  {
    key: "r-cable-shoulders", cat: "lowimpact", also: ["mobility"], name: "Cable & Band Shoulders", focus: "Rotator Cuff, Upper Back (rehab)", equipment: "Cable or bands", gear: "home", impact: "low",
    format: "Straight sets, light", fig: "0294", parts: ["Shoulders", "Back"],
    desc: "Light cable and band work for the small shoulder muscles that keep the joint steady. Pain-free range only, once you're cleared.",
    prep: [["Arm circles", "30s", "Small"], ["Wall slide", 8], ["Pendulum swings", "30s", "Each side"]],
    blocks: [
      { name: "Rotator Cuff", rounds: [2, 3, 3], rest: 45, part: "Shoulders", items: [["Band external rotation", [12, 15, 15], "Elbow tucked to your side, each side"], ["Band internal rotation", [12, 15, 15], "Each side"]] },
      { name: "Upper Back", rounds: [2, 3, 3], rest: 45, part: "Back", items: [[["Band pull-apart", "Cable face pull", "Cable face pull"], 15], [["Band one arm standing low row", "Cable seated row", "Cable seated row"], 12, "Light, squeeze the shoulder blades"]] },
    ],
    cool: [["Cross-body shoulder stretch", "30s", "Each side"], ["Doorway chest stretch", "30s"], ["Child's pose", "45s"]],
  },
  {
    key: "r-return-jump", cat: "athletic", also: ["mobility"], name: "Return to Jumping", focus: "Ankles, Knees, Landing (rehab)", equipment: "Low step or box", gear: "none", impact: "high",
    format: "Low sets, full rest", fig: "0685", parts: ["Legs"],
    desc: "Low plyometrics to get back to running and jumping after an ankle or knee injury: snap-downs, pogo hops and low box steps, landing soft. Only once walking and squats are pain-free.",
    prep: [["Brisk walk", "3min"], ["Calf raise", 12], ["Single-leg balance", "20s", "Each side"]],
    blocks: [
      { name: "Land Soft", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [["Snap-down to a soft landing", [5, 6, 8], "Quiet feet, knees over toes"], [["Pogo hops", "Pogo hops", "Pogo hops, higher"], ["10s", "15s", "20s"]]] },
      { name: "Step + Hop", rounds: [2, 2, 3], rest: 60, part: "Legs", items: [[["Step-up", "Step-up, fast", "Box jump, step down"], [8, 8, 5], "Low box"], [["Single-leg balance", "Single-leg hop and hold", "Single-leg hop and hold"], ["20s", 4, 5], "Each side"]] },
    ],
    cool: [["Calf stretch on a wall", "30s", "Each side"], ["Quad stretch", "30s", "Each side"], ["Ankle circles", 10, "Each way"]],
  },
];
