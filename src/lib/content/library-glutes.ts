// Glutes, legs and toning (owner, Dec 12, round 24): "many women want to focus on glutes and build their booty …
// build the legs, still working on arms, toning, flexibility." Added like the adaptive branch: new workouts inside the
// existing categories, tagged "Women's focus" (who) so they're easy to find, and open to anyone. Nothing else moves.
// Same format as ./library: [beginner, intermediate, advanced] is picked by level; "30s" = time, a number = reps.
import type { LibItem, LibWorkout } from "./library";

const SLOW = "Beginner: 4 s down, 2 s hold, 1 s up";
const SQUEEZE = "Squeeze 2 s at the top";
const BREATHE: LibItem = ["Deep breathing, lying down", "60s", "In through the nose for 4, out for 6"];
const GLUTE_PREP: LibItem[] = [["Glute bridge", 12], ["Mini band side walk", 10, "Each way"], ["Fire hydrant", 8, "Each side"], ["Bodyweight squat", 10, "Slow and deep"]];
const HIP_COOL: LibItem[] = [["Half pigeon", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Hip flexor stretch", "30s", "Each side"], ["Butterfly stretch", "30s"]];
const UPPER_COOL: LibItem[] = [["Cross-body shoulder stretch", "30s", "Each side"], ["Overhead triceps stretch", "30s", "Each side"], ["Child's pose", "45s"]];
const BUILD: [number, number, number] = [15, 12, 8];
const SMALL: [number, number, number] = [15, 12, 12];

export const GLUTES: LibWorkout[] = [
  {
    key: "glute-home-builder", cat: "strength", pop: ["women"], name: "Glute Builder at Home", focus: "Glutes, Hamstrings", equipment: "Dumbbells, Mini band (optional)", gear: "home", impact: "low",
    format: "Straight sets", fig: "1409", parts: ["Glutes", "Legs"],
    desc: "Grow and shape your glutes at home: hip thrusts, Romanian deadlifts and split squats, then a band burnout. Squeeze at the top of every rep and add a little weight each week.",
    prep: GLUTE_PREP,
    blocks: [
      { name: "Thrust", rounds: [2, 3, 4], rest: 75, part: "Glutes", items: [[["Glute bridge, feet raised", "Dumbbell hip thrust · 40 lb", "Dumbbell hip thrust · 70 lb"], BUILD, SQUEEZE]] },
      { name: "Hinge + Split", rounds: [2, 3, 4], rest: 75, part: "Glutes", items: [[["Glute bridge", "Dumbbell romanian deadlift · 2 × 25 lb", "Dumbbell romanian deadlift · 2 × 45 lb"], [15, 10, 8], SLOW], [["Split squat", "Split squat", "Bulgarian split squat · 2 × 20 lb"], [10, 10, 8], "Each side. Lean forward a little for more glute"]] },
      { name: "Band Burnout", rounds: [1, 2, 2], rest: 30, part: "Glutes", items: [["Clamshell", 15, "Each side"], ["Donkey kick", 15, "Each side"], ["Single-leg glute bridge", 10, "Each side"]] },
    ],
    cool: HIP_COOL,
  },
  {
    key: "glute-gym-builder", cat: "strength", pop: ["women"], name: "Glute Builder (Gym)", focus: "Glutes, Hamstrings, Quads", equipment: "Barbell, Cable, Machines", gear: "gym", impact: "low",
    format: "Straight sets + superset", fig: "1409", parts: ["Glutes", "Legs"],
    desc: "The classic gym glute day: barbell hip thrusts, Romanian deadlifts, cable kickbacks and the hip abduction machine. Heavy first, then shape and burn.",
    prep: [["Bike, easy", "5min"], ["Glute bridge", 12], ["Mini band side walk", 10, "Each way"], ["Bodyweight squat", 10]],
    blocks: [
      { name: "Heavy", rounds: [2, 3, 4], rest: 120, part: "Glutes", items: [[["Barbell glute bridge", "Barbell hip thrust", "Barbell hip thrust"], [12, 10, 6], SQUEEZE]] },
      { name: "Hinge", rounds: [2, 3, 4], rest: 90, part: "Legs", items: [[["Cable pull through", "Barbell romanian deadlift", "Barbell romanian deadlift"], [15, 10, 8], SLOW]] },
      { name: "Shape", rounds: [2, 3, 3], rest: 45, part: "Glutes", items: [["Cable kickback", SMALL, "Each side"], ["Hip abduction (machine)", [15, 15, 20], "Lean forward slightly"]] },
    ],
    cool: HIP_COOL,
  },
  {
    key: "glute-band-burn", cat: "pilates", also: ["lowimpact"], pop: ["women"], name: "Glute Band Burn", focus: "Glutes, Hips", equipment: "Mini band, Mat", gear: "none", impact: "low",
    format: "Circuit", fig: "1409", parts: ["Glutes"],
    desc: "20 minutes with just a mini band: bridges, clamshells, kickbacks and side walks. No jumping, easy on the knees, and you'll feel every rep.",
    prep: [["Pelvic tilts", 10], ["Glute bridge", 10], ["Cat-cow", 8]],
    blocks: [
      { name: "On Your Back", rounds: [2, 2, 3], rest: 20, part: "Glutes", items: [["Glute bridge", [15, 20, 20], SQUEEZE], ["Single-leg glute bridge", [8, 10, 12], "Each side"]] },
      { name: "On Your Side", rounds: [2, 2, 3], rest: 20, part: "Glutes", items: [["Clamshell", [12, 15, 20], "Each side"], ["@p4", [10, 12, 15], "Each side"]] },
      { name: "On All Fours", rounds: [2, 2, 3], rest: 20, part: "Glutes", items: [["Donkey kick", [12, 15, 20], "Each side"], ["Fire hydrant", [10, 12, 15], "Each side"]] },
      { name: "Standing", rounds: [1, 2, 2], rest: 20, part: "Glutes", items: [["Mini band side walk", [10, 12, 15], "Each way, stay low"]] },
    ],
    cool: HIP_COOL,
  },
  {
    key: "lower-sculpt", cat: "strength", pop: ["women"], name: "Legs & Glutes Sculpt", focus: "Quads, Hamstrings, Glutes", equipment: "Dumbbells", gear: "home", impact: "low",
    format: "Supersets", fig: "1760", parts: ["Legs", "Glutes"],
    desc: "Strong, toned legs: squats, step-ups and lunges paired with glute work. Moderate weight, steady tempo, short rests.",
    prep: GLUTE_PREP,
    blocks: [
      { name: "Squat + Bridge", rounds: [2, 3, 4], rest: 60, part: "Legs", items: [[["Dumbbell goblet squat · 15 lb", "Dumbbell goblet squat · 30 lb", "Dumbbell goblet squat · 45 lb"], BUILD, SLOW], ["Glute bridge", 15, SQUEEZE]] },
      { name: "Step + Lunge", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [["Step-up", [10, 10, 12], "Each side, drive through the heel"], [["Split squat", "Walking lunge · 2 × 10 lb", "Walking lunge · 2 × 20 lb"], [10, 10, 12], "Each side"]] },
      { name: "Finisher", rounds: [1, 2, 2], rest: 30, part: "Glutes", items: [["Fire hydrant", 12, "Each side"], ["Calf raise", 20]] },
    ],
    cool: HIP_COOL,
  },
  {
    key: "tone-arms-shoulders", cat: "strength", pop: ["women"], name: "Tone Arms & Shoulders", focus: "Arms, Shoulders, Upper Back", equipment: "Light dumbbells or Bands", gear: "home", impact: "low",
    format: "Supersets", fig: "0294", parts: ["Arms", "Shoulders"],
    desc: "Lighter weights, more reps, steady tempo: biceps, triceps and shoulders in pairs so you keep moving. Great with a glute day for a full week.",
    prep: [["Arm circles", "30s", "Small to big, both ways"], ["Band pull-apart", 15], ["Wall push-up", 10]],
    blocks: [
      // Big mover first (owner, Dec 15: compound, multi-joint moves while you have the most energy).
      { name: "Push-ups First", rounds: [1, 2, 2], rest: 45, part: "Chest", items: [[["Incline push-up", "Knee push-up", "Push-up"], [8, 10, 12]]] },
      { name: "Biceps + Triceps", rounds: [2, 3, 3], rest: 45, part: "Arms", items: [[["Dumbbell curl · 5 lb", "Dumbbell curl · 12 lb", "Hammer curl · 20 lb"], SMALL], [["Bench dip", "Overhead dumbbell extension · 12 lb", "Overhead dumbbell extension · 25 lb"], SMALL]] },
      { name: "Shoulders", rounds: [2, 3, 3], rest: 45, part: "Shoulders", items: [[["Lateral raise · 5 lb", "Lateral raise · 8 lb", "Lateral raise · 12 lb"], SMALL], [["Band pull-apart", "Rear-delt fly · 8 lb", "Rear-delt fly · 12 lb"], SMALL]] },
    ],
    cool: UPPER_COOL,
  },
  {
    key: "tone-stretch-flow", cat: "yoga", also: ["mobility", "lowimpact"], pop: ["women"], name: "Tone & Stretch Flow", focus: "Hips, Glutes, Core, Flexibility", equipment: "Mat", gear: "none", impact: "low",
    format: "Flow", fig: "3013", parts: ["Glutes", "Core"],
    desc: "A slower day that still works: glute bridges and planks for tone, then long hip and hamstring stretches for flexibility. Good the day after a glute workout.",
    prep: [["Cat-cow", 8], ["Pelvic tilts", 10]],
    blocks: [
      { name: "Tone", rounds: [1, 2, 2], rest: 20, part: "Glutes", items: [["Glute bridge", [12, 15, 20], SQUEEZE], [["Forearm plank", "Plank", "Plank leg lift"], ["20s", "30s", "45s"]], ["Fire hydrant", 10, "Each side"]] },
      { name: "Stretch", rounds: 1, rest: 0, part: "Full body", items: [["Half pigeon", "45s", "Each side"], ["Hamstring stretch", "45s", "Each side"], ["Butterfly stretch", "45s"]] },
    ],
    cool: [["Child's pose", "60s"], BREATHE],
  },
];
