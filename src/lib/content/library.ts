// Ready-made workouts (Workout tab 3.4, changed Dec 9). Built from docs/TRAINING_PRINCIPLES.md (NASM OPT model):
// Beginner = Stabilization (12–20 reps, slow 4/2/1 tempo, steadier versions), Intermediate = Strength Endurance /
// Muscular Development (8–12 reps, supersets), Advanced = Strength / Power (heavy 5–6 reps or fast power moves).
// Every workout: warm-up → 1–3 sections repeated N times → cooldown with 20–30 s stretches. At least 10 per category
// and per body part (owner, Dec 9; more in ./library-more and ./library-cats). Every workout fits every level: anything written as
// [beginner, intermediate, advanced] is picked by the person's level, so one workout works for a first-timer and
// for someone who has trained for years. "@slot" uses the move ladders in ./programs (L).
// Amounts: a number = reps, "30s" / "2min" = time. Notes show under the move (grey).

export type Three<T> = T | [T, T, T];
export type Amount = number | string;
export type LibItem = [move: Three<string>, amount: Three<Amount>, note?: string];
export type LibBlock = { name: string; rounds: Three<number>; rest: number; items: LibItem[]; part?: "Chest" | "Back" | "Shoulders" | "Arms" | "Legs" | "Glutes" | "Core" | "Full body" | "HIIT" };

// The 10 master categories (owner, Dec 12: Master Workout Taxonomy). Every workout has one home (cat) and shows in
// every other category it fits (also). Old keys from before (gym, running, plyo, seated, rehab) still open the right
// place through normCat, so saved links and plans keep working.
export type CategoryKey = "strength" | "hiit" | "cardio" | "cross" | "athletic" | "yoga" | "pilates" | "mobility" | "lowimpact" | "adaptive";
export type LegacyCat = "gym" | "running" | "plyo" | "seated" | "rehab";
export const LEGACY_CAT: Record<LegacyCat, CategoryKey> = { gym: "strength", running: "cardio", plyo: "athletic", seated: "adaptive", rehab: "lowimpact" };
/** Any category word, old or new, to one of the 10 (undefined when it isn't one). */
export function normCat(k: string | undefined | null): CategoryKey | undefined {
  if (!k) return undefined;
  if (k in LEGACY_CAT) return LEGACY_CAT[k as LegacyCat];
  return CATEGORIES.some((c) => c.key === k) ? (k as CategoryKey) : undefined;
}
export type Gear = "none" | "home" | "gym";

export type LibWorkout = {
  key: string;
  cat: CategoryKey;
  name: string;
  focus: string; // what it trains
  equipment: string;
  gear: Gear; // none = nothing at all, home = dumbbells / kettlebell / bands / mat, gym = full gym
  impact: "low" | "high"; // high = jumping or running
  format: string; // Circuits, Intervals, Flow…
  desc: string;
  fig: string; // exercise id for the 3D figure on its card
  prep: LibItem[];
  blocks: LibBlock[];
  cool: LibItem[];
  /** Other categories it also fits (owner, Dec 12): one home, shown everywhere it makes sense. */
  also?: CategoryKey[];
  /** Done fully sitting, chair or wheelchair (Seated & Adaptive). */
  seated?: boolean;
  /** Who it suits on top of what we work out from it (lib/tags.ts), e.g. "natal" for pre/postnatal-safe. */
  pop?: ("youth" | "aging" | "adaptive" | "natal" | "athlete" | "women")[];
  /** Body parts it counts for on the body part pages, on top of what its moves work (owner, Dec 9: 10 per part). */
  parts?: ("Chest" | "Back" | "Shoulders" | "Arms" | "Legs" | "Glutes" | "Core" | "Full body")[];
};

export type Category = { key: CategoryKey; name: string; full: string; line: string; fig: string; color: string; from: string; to: string };

/** Order on the Workout tab. One colour each (owner, Dec 12: unique but not over the top), all at the same
 *  brightness so they sit together with GIDDIT lime; `from`→`to` is the wash for the card, `color` the accent. */
export const CATEGORIES: Category[] = [
  { key: "strength", name: "Strength", full: "Strength & Muscle", line: "Weights, machines or just you. Build muscle and get stronger.", fig: "1760", color: "#A8E030", from: "#8fc21f", to: "#1a2806" },
  { key: "hiit", name: "HIIT", full: "HIIT & Conditioning", line: "Tabata, AMRAP, EMOM and circuits. Big sweat, little time.", fig: "1160", color: "#FF7A3D", from: "#f0703a", to: "#4a1606" },
  { key: "cardio", name: "Cardio", full: "Cardio & Endurance", line: "Running, walking, rowing, rope and steady miles.", fig: "0685", color: "#3DB2FF", from: "#2f9ae6", to: "#06264a" },
  { key: "cross", name: "Cross-Training", full: "Cross-Training & Functional", line: "Kettlebells, ropes, sleds, carries and boxing.", fig: "2612", color: "#F2545B", from: "#e04a52", to: "#4a0a10" },
  { key: "athletic", name: "Athletic", full: "Athletic & Power", line: "Jumps, sprints, agility and fast feet.", fig: "0685", color: "#B07CFF", from: "#9a68ee", to: "#260d4f" },
  { key: "yoga", name: "Yoga", full: "Yoga & Mind-Body", line: "Flows for balance, breath and calm.", fig: "2368", color: "#2CC9B0", from: "#22b39c", to: "#03362f" },
  { key: "pilates", name: "Pilates & Core", full: "Pilates & Core", line: "Core control, posture and steady exercises on the mat.", fig: "3544", color: "#F472B6", from: "#e062a4", to: "#481036" },
  { key: "mobility", name: "Mobility", full: "Mobility & Recovery", line: "Warm-ups, stretching, foam rolling and rest days.", fig: "3013", color: "#F5B83D", from: "#e3a52e", to: "#4a3002" },
  { key: "lowimpact", name: "Low-Impact", full: "Low-Impact & Joint-Friendly", line: "No jumping. Kind to joints, with rehab comeback plans.", fig: "3013", color: "#D9BC8C", from: "#c4a677", to: "#3a2c18" },
  { key: "adaptive", name: "Adaptive", full: "Adaptive & Seated", line: "Seated, wheelchair and one-side training.", fig: "1760", color: "#7B93FF", from: "#6a80f0", to: "#141f5c" },
];

// Home versions of the ladders: dumbbells all the way up (the program ladders end on barbells and machines).
type T3 = [string, string, string];
const D: Record<string, T3> = {
  squat: ["Dumbbell goblet squat · 20 lb", "Dumbbell goblet squat · 35 lb", "Dumbbell front squat · 2 × 35 lb"],
  hinge: ["Glute bridge", "Dumbbell romanian deadlift · 2 × 25 lb", "Dumbbell romanian deadlift · 2 × 45 lb"],
  press: ["Incline push-up", "Dumbbell bench press · 2 × 20 lb", "Dumbbell bench press · 2 × 40 lb"],
  row: ["Band row", "One-arm dumbbell row · 25 lb", "One-arm dumbbell row · 50 lb"],
  ohp: ["Seated dumbbell press · 2 × 10 lb", "Standing dumbbell press · 2 × 20 lb", "Standing dumbbell press · 2 × 35 lb"],
  raise: ["Lateral raise · 5 lb", "Lateral raise · 12 lb", "Lateral raise · 20 lb"],
  rear: ["Band pull-apart", "Rear-delt fly · 10 lb", "Rear-delt fly · 20 lb"],
  curl: ["Dumbbell curl · 10 lb", "Dumbbell curl · 20 lb", "Hammer curl · 35 lb"],
  tri: ["Bench dip", "Overhead dumbbell extension · 20 lb", "Overhead dumbbell extension · 40 lb"],
  hipthrust: ["Glute bridge, feet raised", "Dumbbell hip thrust · 40 lb", "Dumbbell hip thrust · 70 lb"],
  lunge: ["Split squat", "Walking lunge · 2 × 15 lb", "Bulgarian split squat · 2 × 30 lb"],
  calf: ["Calf raise", "Single-leg calf raise", "Single-leg calf raise · 25 lb"],
};
const CORE: T3 = ["Dead bug", "Plank", "Plank shoulder taps"];
const SIDE_PLANK: T3 = ["Side plank · 20 s", "Side plank · 30 s", "Side plank with hip dip"];

const BREATHE: LibItem = ["Deep breathing, lying down", "60s", "In through the nose for 4, out for 6"];
const DYNAMIC: LibItem[] = [["Arm circles", "30s", "Small to big, both ways"], ["Leg swings", 10, "Each side, front to back"], ["Bodyweight squat", 10, "Slow and deep"], ["World's greatest stretch", 4, "Each side"]];
const STRETCH_LOWER: LibItem[] = [["Half pigeon", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Quad stretch", "30s", "Each side"], ["Child's pose", "45s"]];
const STRETCH_UPPER: LibItem[] = [["Chest stretch in a doorway", "30s", "Each side"], ["Cross-body shoulder stretch", "30s", "Each side"], ["Child's pose", "45s"]];
const RUN_PREP: LibItem[] = [["Brisk walk", "3min"], ["Leg swings", 10, "Each side, front to back and side to side"], ["Walking lunge", 8, "Each side"], ["A-skips", "30s", "Light and springy"]];
const RUN_COOL: LibItem[] = [["Easy walk", "3min"], ["Calf stretch on a wall", "30s", "Each side"], ["Standing quad stretch", "30s", "Each side"], ["Hip flexor stretch", "30s", "Each side"]];

const SLOW = "Beginner: 4 s down, 2 s hold, 1 s up";

import { CATS } from "./library-cats";
import { REHAB } from "./library-rehab";
import { MORE } from "./library-more";
import { GLUTES } from "./library-glutes";
import { ADAPTIVE } from "./library-adaptive";
import { TEMPLATES } from "./library-templates";
import { CURATED_WORKOUTS, QUICK_WORKOUTS } from "./library-curated";

/** Every ready-made workout, paused ones included (saved links and plans still open them). */
export const LIBRARY_ALL: LibWorkout[] = [
  // ---------- HIIT: big effort, short time (zone 3) ----------
  {
    key: "hiit-20-sweat", cat: "hiit", name: "Bodyweight HIIT", focus: "Conditioning, Full Body", equipment: "None", gear: "none", impact: "high",
    format: "Work / rest intervals", fig: "1160",
    desc: "Five exercises back to back, then repeat. Beginners work 30 s and rest 30 s; advanced go 45 on, 15 off. No equipment, a little floor space.",
    prep: [["March in place", "60s"], ["Arm circles", "30s"], ["Bodyweight squat", 10, "Slow and deep"], ["Inchworm", 4]],
    blocks: [{ name: "The Circuit", rounds: [2, 3, 4], rest: 60, part: "HIIT", items: [
      [["Bodyweight squat", "Jump squat", "Jump squat"], ["30s", "40s", "45s"], "Beginner: squat and stand tall, no jump"],
      [["Incline push-up", "Push-up", "Push-up"], ["30s", "40s", "45s"]],
      [["Step-back mountain climber", "Mountain climbers", "Mountain climbers"], ["30s", "40s", "45s"]],
      [["Reverse lunge", "Reverse lunge", "Jump lunge"], ["30s", "40s", "45s"], "Alternate legs"],
      [["Step jacks (no jump)", "Jumping jacks", "Burpees"], ["30s", "40s", "45s"]],
    ] }],
    cool: [["Standing forward fold", "30s"], ["Quad stretch", "30s", "Each side"], ["Calf stretch on a wall", "30s", "Each side"], BREATHE],
  },
  {
    key: "hiit-low-impact", cat: "hiit", also: ["lowimpact"], name: "Low-Impact HIIT", focus: "Conditioning, Full Body", equipment: "None", gear: "none", impact: "low",
    format: "Work / rest intervals", fig: "custom-jumping-jacks",
    desc: "All the heart rate, none of the jumping. Kind to knees, backs and neighbours downstairs, and a safe start for bigger bodies and older joints.",
    prep: [["March in place", "60s"], ["Arm circles", "30s"], ["Hip circles", "30s"]],
    blocks: [{ name: "No-Jump Circuit", rounds: [2, 3, 4], rest: 60, part: "HIIT", items: [
      ["Step jacks (no jump)", ["30s", "40s", "45s"]],
      ["Squat to calf raise", ["30s", "40s", "45s"]],
      ["Step-back mountain climber", ["30s", "40s", "45s"], "Hands on a bench or couch to make it easier"],
      ["Standing cross-body knee drive", ["30s", "40s", "45s"], "Alternate sides"],
      ["Skater step-touch", ["30s", "40s", "45s"]],
    ] }],
    cool: [["Standing forward fold", "30s"], ["Standing hip flexor stretch", "30s", "Each side"], BREATHE],
  },
  {
    key: "hiit-kettlebell", cat: "hiit", also: ["cross"], name: "Kettlebell or Dumbbell HIIT", focus: "Power, Posterior Chain, Conditioning", equipment: "One kettlebell or dumbbell", gear: "home", impact: "low",
    format: "Work / rest intervals", fig: "0549",
    desc: "One weight, five exercises, no jumping. Hinge, squat, press and row in hard intervals. Advanced adds swings for power.",
    prep: [["Hip hinge with a broomstick", 10], ["Goblet squat hold", "20s"], ["Halo", 5, "Each way"]],
    blocks: [{ name: "Weight Circuit", rounds: [2, 3, 4], rest: 60, part: "HIIT", items: [
      [["Kettlebell deadlift", "Kettlebell deadlift", "Kettlebell swing"], ["30s", "40s", "40s"], "Snap the hips, arms just guide"],
      ["Kettlebell goblet squat", ["30s", "40s", "40s"]],
      [["Kettlebell one arm row", "Kettlebell one arm row", "Kettlebell one arm row"], ["30s", "40s", "40s"], "Switch sides halfway"],
      [["Seated dumbbell press · 2 × 10 lb", "Kettlebell arnold press", "Kettlebell thruster"], ["30s", "40s", "40s"]],
      [CORE[0] === "Dead bug" ? "Dead bug" : "Dead bug", ["30s", "30s", "30s"]],
    ] }],
    cool: [["Half pigeon", "30s", "Each side"], ["Cat-cow", 8], BREATHE],
  },

  // ---------- STRENGTH (home: dumbbells, bands, bodyweight) ----------
  {
    key: "str-full-body-db", cat: "strength", name: "Full Body Foundations", focus: "Total Body Strength", equipment: "Dumbbells", gear: "home", impact: "low",
    format: "Supersets", fig: "1760",
    desc: "The first workout a trainer gives a new client: squat, hinge, push, pull and core. Beginners go slow and light; intermediate pairs exercises; advanced goes heavier.",
    prep: DYNAMIC,
    blocks: [
      { name: "Legs + Push", rounds: [2, 3, 4], rest: 60, part: "Legs", items: [[D.squat, [15, 10, 6], SLOW], [D.press, [12, 10, 8]]] },
      { name: "Hinge + Pull", rounds: [2, 3, 4], rest: 60, part: "Back", items: [[D.hinge, [15, 10, 6]], [D.row, [12, 10, 8], "Each side"]] },
      { name: "Core", rounds: [1, 2, 3], rest: 30, part: "Core", items: [[CORE, [12, "40s", 20]], [SIDE_PLANK, [1, 1, 10], "Each side"]] },
    ],
    cool: STRETCH_LOWER,
  },
  {
    key: "str-upper-builder", cat: "strength", name: "Upper Body Strength", focus: "Chest, Back, Shoulders, Arms", equipment: "Dumbbells, Bench (optional)", gear: "home", impact: "low",
    format: "Supersets", fig: "0289",
    desc: "Push and pull in pairs for a balanced, stronger upper body and better posture, then an arm finisher.",
    prep: [["Arm circles", "30s"], ["Band pull-apart", 15], ["Push-up plus", 8, "Push the floor away at the top"]],
    blocks: [
      { name: "Push + Pull", rounds: [2, 3, 4], rest: 75, part: "Chest", items: [[D.press, [15, 10, 6], SLOW], [D.row, [12, 10, 8], "Each side"]] },
      { name: "Shoulders", rounds: [2, 3, 3], rest: 60, part: "Shoulders", items: [[D.ohp, [12, 10, 8]], [D.rear, 15]] },
      { name: "Arms", rounds: [1, 2, 3], rest: 45, part: "Arms", items: [[D.curl, [12, 12, 10]], [D.tri, [12, 12, 10]]] },
    ],
    cool: STRETCH_UPPER,
  },
  {
    key: "str-lower-glutes", cat: "strength", name: "Lower Body Strength", focus: "Quads, Hamstrings, Glutes", equipment: "Dumbbells, Mini band (optional)", gear: "home", impact: "low",
    format: "Supersets", fig: "3013",
    desc: "Squat, hinge and single-leg work, then a glute finisher. Strong legs make every other part of life easier.",
    prep: [["Glute bridge", 12], ["Mini band side walk", 10, "Each way"], ["Bodyweight squat", 10]],
    blocks: [
      { name: "Squat + Hinge", rounds: [2, 3, 4], rest: 75, part: "Legs", items: [[D.squat, [15, 10, 6], SLOW], [D.hinge, [15, 10, 6]]] },
      { name: "Single Leg", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [[D.lunge, [10, 10, 8], "Each side"], [D.calf, 15, "Slow down, 3 s"]] },
      { name: "Glutes", rounds: [1, 2, 2], rest: 45, part: "Glutes", items: [[D.hipthrust, [15, 12, 10], "Squeeze 2 s at the top"], ["Mini band side-lying clamshell", 15, "Each side"]] },
    ],
    cool: STRETCH_LOWER,
  },

  // ---------- FOR THE GYM: lift heavy with full equipment ----------
  {
    key: "gym-total-volume", cat: "strength", name: "Total Body Gym", focus: "Total Body Strength, Muscle", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Supersets", fig: "0025",
    desc: "Machines for beginners, dumbbells in the middle, barbells for advanced. A squat, a press, a pull and a hinge, every big muscle in one session.",
    prep: [["Rower or bike, easy", "5min"], ["World's greatest stretch", 3, "Each side"], ["Band pull-apart", 15], ["Goblet squat hold", "30s"]],
    blocks: [
      { name: "Squat + Press", rounds: [2, 3, 4], rest: 90, part: "Legs", items: [[["Leg press (machine)", "Dumbbell goblet squat · 50 lb", "Barbell back squat"], [15, 10, 5], "Leave 2 reps in the tank"], [["Chest press (machine)", "Dumbbell bench press", "Barbell bench press"], [15, 10, 5]]] },
      { name: "Pull + Hinge", rounds: [2, 3, 4], rest: 90, part: "Back", items: [[["Lat pulldown (cable)", "Lat pulldown (cable)", "Pull-up"], [15, 10, 6]], [["Cable pull through", "Dumbbell romanian deadlift", "Barbell romanian deadlift"], [15, 10, 6]]] },
      { name: "Core", rounds: [1, 2, 2], rest: 30, part: "Core", items: [[["Band horizontal pallof press", "Band horizontal pallof press", "Ab wheel rollout"], [12, 12, 10], "Each side for the press"]] },
    ],
    cool: [["Couch stretch", "30s", "Each side"], ["Lat stretch on a bench", "30s"], ["Chest stretch in a doorway", "30s", "Each side"]],
  },
  {
    key: "gym-upper", cat: "strength", name: "Push & Pull Upper", focus: "Chest, Back, Shoulders, Arms", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Supersets", fig: "0150",
    desc: "Press and pull in pairs so one side rests while the other works. Machines first if you're new; barbells and pull-ups when you're ready.",
    prep: [["Bike, easy", "4min"], ["Band pull-apart", 15], ["Push-up plus", 8]],
    blocks: [
      { name: "Horizontal Push + Pull", rounds: [2, 3, 4], rest: 90, part: "Chest", items: [[["Chest press (machine)", "Dumbbell bench press", "Barbell bench press"], [15, 10, 5], SLOW], [["Cable seated row", "Cable seated row", "Barbell bent over row"], [15, 10, 6]]] },
      { name: "Vertical Push + Pull", rounds: [2, 3, 4], rest: 75, part: "Shoulders", items: [[["Shoulder press (machine)", "Dumbbell seated shoulder press", "Barbell seated overhead press"], [15, 10, 6]], [["Lat pulldown (cable)", "Lat pulldown (cable)", "Pull-up"], [15, 10, 6]]] },
      { name: "Arms", rounds: [1, 2, 3], rest: 45, part: "Arms", items: [[["Cable curl", "EZ-bar curl", "Barbell curl"], 12], [["Triceps pushdown (cable rope)", "Triceps pushdown (cable rope)", "Triceps dip"], 12]] },
    ],
    cool: STRETCH_UPPER,
  },
  {
    key: "gym-legs", cat: "strength", name: "Squat & Hinge Lower", focus: "Quads, Hamstrings, Glutes", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Straight sets + superset", fig: "1463",
    desc: "The big two for legs, squat and hinge, then machines to finish. Advanced lifts heavy with full rest; beginners learn the pattern on machines.",
    prep: [["Bike, easy", "5min"], ["Bodyweight squat", 10], ["Glute bridge", 12], ["Leg swings", 10, "Each side"]],
    blocks: [
      { name: "Squat", rounds: [2, 3, 5], rest: 120, part: "Legs", items: [[["Leg press (machine)", "Dumbbell goblet squat · 50 lb", "Barbell back squat"], [15, 10, 5], "Advanced: rest 2–3 min, heavy"]] },
      { name: "Hinge", rounds: [2, 3, 4], rest: 120, part: "Glutes", items: [[["Cable pull through", "Barbell romanian deadlift", "Barbell deadlift"], [15, 10, 5]]] },
      { name: "Machine Finisher", rounds: [1, 2, 3], rest: 60, part: "Legs", items: [["Leg extension (machine)", [15, 12, 12]], ["Lying leg curl (machine)", [15, 12, 12]], [D.calf, 15]] },
    ],
    cool: STRETCH_LOWER,
  },

  // ---------- RUNNING: first run to faster miles ----------
  {
    key: "run-walk-starter", cat: "cardio", name: "Run-Walk Starter", focus: "Aerobic Base", equipment: "Running shoes", gear: "none", impact: "high",
    format: "Intervals", fig: "1460",
    desc: "Like week 1 of Couch to 5K: short runs with walk breaks, three times a week. Each level runs longer and walks less.",
    prep: [["Brisk walk", "5min"], ["Leg swings", 10, "Each side"]],
    blocks: [{ name: "Run-Walk", rounds: [8, 8, 6], rest: 0, part: "Full body", items: [["Run, easy", ["60s", "2min", "5min"], "Easy enough to talk in sentences"], ["Walk", ["90s", "90s", "60s"]]] }],
    cool: RUN_COOL,
  },
  {
    key: "run-easy", cat: "cardio", name: "Easy Run", focus: "Aerobic Base, Recovery", equipment: "Running shoes", gear: "none", impact: "high",
    format: "Steady, zone 1", fig: "0685",
    desc: "Most of your running should feel like this: relaxed and conversational (zone 1). Add a few minutes each week.",
    prep: RUN_PREP,
    blocks: [{ name: "Easy Miles", rounds: 1, rest: 0, part: "Full body", items: [["Run, easy", ["15min", "25min", "40min"], "If you can't talk, slow down"]] }],
    cool: RUN_COOL,
  },
  {
    key: "run-speed", cat: "cardio", name: "Run Intervals", focus: "Speed, Fitness", equipment: "Running shoes, Track or treadmill", gear: "none", impact: "high",
    format: "Intervals, zone 2–3", fig: "0630",
    desc: "Faster running with easy recoveries. Makes your easy pace feel easier. Beginners go 'comfortably hard', advanced go fast.",
    prep: RUN_PREP,
    blocks: [
      { name: "Warm-Up Jog", rounds: 1, rest: 0, part: "Full body", items: [["Run, easy", ["5min", "8min", "10min"]]] },
      { name: "Repeats", rounds: [4, 6, 8], rest: 0, part: "Full body", items: [[["Run, tempo", "Run, fast", "Run, fast"], ["60s", "60s", "90s"], "About 7–8 out of 10, smooth not sprinting"], ["Walk or jog easy", ["2min", "90s", "90s"]]] },
    ],
    cool: RUN_COOL,
  },

  // ---------- CROSS-TRAINING: boxing, athletic drills, engine work ----------
  {
    key: "cross-boxing", cat: "cross", also: ["cardio"], name: "Boxing & Kickboxing Rounds", focus: "Conditioning, Coordination, Core", equipment: "None (bag optional)", gear: "none", impact: "low",
    format: "Rounds", fig: "2612",
    desc: "Real boxing-class rounds: stance and combos, then kicks and knees, then core. Shadowbox if you don't have a bag.",
    prep: [["Jump rope or boxer shuffle", "2min"], ["Arm circles", "30s"], ["Torso twists", "30s"]],
    blocks: [
      { name: "Boxing Rounds", rounds: [3, 3, 4], rest: 60, part: "Full body", items: [[["Shadowbox: jab-cross", "Shadowbox: 1-2-3 combos", "Shadowbox: slips + rolls"], ["1min", "2min", "3min"], "Hands up, chin down, exhale on every punch"]] },
      { name: "Kickboxing Rounds", rounds: [2, 3, 3], rest: 45, part: "HIIT", items: [[["Kicks on pads: round kick", "Punch-kick combos", "Switch kicks + knees"], ["45s", "60s", "60s"]], [["Speed punches", "Speed punches", "Sprawl"], ["20s", "30s", "30s"], "As fast as you can, stay tight"]] },
      { name: "Core", rounds: 1, rest: 0, part: "Core", items: [["Russian twist", ["30s", "45s", "45s"]], [CORE, ["30s", "45s", 20]], ["Bicycle crunch", ["30s", "45s", "45s"]]] },
    ],
    cool: [["Cross-body shoulder stretch", "30s", "Each side"], ["Hip flexor stretch", "30s", "Each side"], BREATHE],
  },
  {
    key: "cross-athletic", cat: "cross", also: ["athletic"], name: "Athletic Conditioning", focus: "Power, Agility, Balance", equipment: "Box or step, Medicine ball (optional)", gear: "home", impact: "high",
    format: "Strength + power pairs", fig: "1160",
    desc: "Train like an athlete: balance and landing control first (beginner), repeated jumps next, then strength paired with fast power exercises (advanced).",
    prep: [["Jumping jacks", "45s"], ["Walking lunge", 8, "Each side"], ["A-skips", "30s"], ["Inchworm", 4]],
    blocks: [
      { name: "Lower Power", rounds: [2, 3, 4], rest: 75, part: "Legs", items: [[D.squat, [12, 10, 5]], [["Squat jump, stick the landing", "Jump squat", "Box jump"], [5, 8, 6], "Beginner: land soft and hold 3 s"]] },
      { name: "Upper Power", rounds: [2, 3, 4], rest: 75, part: "Chest", items: [[D.press, [12, 10, 6]], [["Medicine ball chest pass", "Medicine ball chest pass", "Clap push-up"], [8, 10, 6], "No ball? Fast push-ups"]] },
      { name: "Agility + Balance", rounds: [1, 2, 3], rest: 45, part: "Full body", items: [[["Single-leg balance", "Single-leg squat to toe touch", "Single-leg hop and stick"], [6, 8, 8], "Each side"], [["Skater step-touch", "Skater jumps", "Skater jumps"], "30s"]] },
    ],
    cool: STRETCH_LOWER,
  },
  {
    key: "cross-engine", cat: "cross", also: ["cardio"], name: "Row, Bike & Carry", focus: "Engine, Grip, Full Body", equipment: "Rower or bike, Dumbbells or kettlebells", gear: "gym", impact: "low",
    format: "Station circuit", fig: "0798",
    desc: "The gym-floor cross-training classic: a cardio machine, a carry and a full-body move, round after round. Low impact, high work.",
    prep: [["Rower or bike, easy", "4min"], ["Hip hinge with a broomstick", 10], ["Arm circles", "30s"]],
    blocks: [{ name: "Stations", rounds: [3, 4, 5], rest: 60, part: "Full body", items: [
      [["Bike, easy", "Rowing sprint", "Rowing sprint"], ["2min", "60s", "60s"], "Intermediate+: hard effort"],
      [["Farmer carry · 25 lb", "Farmer carry · 45 lb", "Farmer carry · 70 lb"], "40s", "Tall, shoulders down"],
      [["Kettlebell goblet squat", "Kettlebell thruster", "Kettlebell thruster"], [12, 12, 10]],
      [["Plank", "Plank shoulder taps", "Mountain climbers"], ["30s", "30s", "30s"]],
    ] }],
    cool: [["Easy walk", "2min"], ["Lat stretch on a bench", "30s"], ["Half pigeon", "30s", "Each side"]],
  },

  // ---------- YOGA ----------
  {
    key: "yoga-morning", cat: "yoga", name: "Morning Flow", focus: "Mobility, Energy", equipment: "Mat", gear: "none", impact: "low",
    format: "Flow", fig: "2368",
    desc: "Wake the whole body: spine, hips and shoulders, then sun salutations. Beginners hold the easier shapes; advanced flows faster.",
    prep: [["Seated breathing", "60s"], ["Neck rolls", "30s"]],
    blocks: [
      { name: "Wake-Up", rounds: 1, rest: 0, part: "Full body", items: [["@y1", ["60s", "60s", "90s"]], ["@y3", "45s"], ["@y2", "30s", "Each side"]] },
      { name: "Sun Flow", rounds: [2, 3, 5], rest: 0, part: "Full body", items: [[["Sun salutation, half", "Sun salutation A", "Sun salutation B"], "60s", "One breath per exercise"]] },
    ],
    cool: [["@y4", "45s", "Each side"], ["Corpse pose", "2min"]],
  },
  {
    key: "yoga-strength", cat: "yoga", name: "Strength & Balance Flow", focus: "Balance, Legs, Core", equipment: "Mat", gear: "none", impact: "low",
    format: "Long holds", fig: "3544",
    desc: "Held poses become strength work. Balance follows the trainer's ladder: stand still on one leg, then bend it, then add the harder pose.",
    prep: [["@y1", "60s"], ["Down dog", "45s"]],
    blocks: [
      { name: "Standing Strength", rounds: 2, rest: 0, part: "Legs", items: [["@y2", ["30s", "45s", "60s"], "Each side"], [["Chair pose, hands on thighs", "Chair pose", "Chair pose with twist"], ["30s", "45s", "60s"]], [["Tree pose, toe down", "Tree pose", "Warrior III"], "30s", "Each side"]] },
      { name: "Core + Arms", rounds: 2, rest: 0, part: "Core", items: [[["Forearm plank", "High plank", "Chaturanga hold"], ["20s", "40s", "30s"]], ["Side plank", ["20s", "30s", "45s"], "Each side"], ["Boat pose", ["20s", "30s", "45s"]]] },
    ],
    cool: [["@y5", "45s"], ["Child's pose", "60s"], ["Corpse pose", "2min"]],
  },
  {
    key: "yoga-wind-down", cat: "yoga", also: ["mobility", "lowimpact"], name: "Wind-Down Stretch", focus: "Flexibility, Sleep, Stress", equipment: "Mat", gear: "none", impact: "low",
    format: "Long holds", fig: "3013",
    desc: "Slow floor stretches held 30 s or more to let go of the day. Great before bed or after a hard training day.",
    prep: [BREATHE],
    blocks: [{ name: "Long Holds", rounds: 1, rest: 0, part: "Full body", items: [["Child's pose", "90s"], ["Cat-cow", "60s"], ["@y4", "60s", "Each side"], ["Seated forward fold", "90s"], ["Supported bridge", "60s"], ["Legs up the wall", ["2min", "3min", "5min"]]] }],
    cool: [["Corpse pose", "3min"]],
  },

  // ---------- PILATES ----------
  {
    key: "pil-core-foundations", cat: "pilates", name: "Mat Foundations", focus: "Deep Core, Posture", equipment: "Mat", gear: "none", impact: "low",
    format: "Mat sequence", fig: "0276",
    desc: "The classic mat exercises, slow and controlled. Builds the deep core that protects your back in everything else.",
    prep: [["Pelvic tilts", 10], ["Cat-cow", 8], ["Dead bug", 8, "Slow, back flat on the mat"]],
    blocks: [{ name: "Classical Series", rounds: [1, 2, 2], rest: 30, part: "Core", items: [["@p1", ["60s", "100s", "100s"], "Pump the arms, breathe in for 5, out for 5"], ["@p2", [6, 8, 6]], ["@p3", [8, 10, 12], "Each side"], ["@p5", ["30s", "45s", "45s"]]] }],
    cool: [["Spine stretch forward", 5], ["Child's pose", "45s"], BREATHE],
  },
  {
    key: "pil-glutes-core", cat: "pilates", name: "Glutes & Core Pilates", focus: "Glutes, Hips, Core", equipment: "Mat, Mini band (optional)", gear: "none", impact: "low",
    format: "Mat sequence", fig: "3544",
    desc: "A Pilates mat session for the sides of your hips and your deep core: side-lying leg lifts, clamshells and leg circles (all reps on one side, then the other), then bridges and planks. Slow and precise; you should feel your glutes, not your lower back.",
    prep: [["Pelvic tilts", 10], ["Glute bridge", 10]],
    blocks: [
      { name: "Side-Lying Series", rounds: 2, rest: 20, part: "Glutes", items: [["@p4", [10, 12, 15], "Each side"], ["Clamshell", 15, "Each side"], [["Side-lying leg circles", "Side-lying leg circles", "Side plank leg lift"], 10, "Each side"]] },
      { name: "Bridge + Plank", rounds: 2, rest: 30, part: "Core", items: [[["Glute bridge", "Single-leg glute bridge", "Single-leg bridge, leg extended"], 10, "Each side for single-leg"], [["Forearm plank", "Plank", "Plank leg lift"], ["20s", "40s", "45s"]], ["@p5", "30s"]] },
    ],
    cool: [["Figure-4 stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "pil-wall-starter", cat: "pilates", also: ["lowimpact"], pop: ["natal"], name: "Wall Pilates", focus: "Core, Glutes, Posture", equipment: "A clear wall, Mat", gear: "none", impact: "low",
    format: "Wall sequence", fig: "3013",
    desc: "The wall holds you steady so you can feel every muscle work. A great first Pilates, kind to knees and backs; advanced adds single-leg work.",
    prep: [["Wall roll-down", 5, "Back flat on the wall, peel down slowly"], ["Pelvic tilts", 10]],
    blocks: [
      { name: "Wall Core", rounds: [1, 2, 2], rest: 20, part: "Core", items: [["Wall dead bug", [8, 10, 12], "Feet on the wall, low back pressed down"], [["Wall bridge, feet high", "Wall bridge march", "Single-leg wall bridge"], [10, 10, 8], "Each side for one leg"], [["Wall plank, hands on wall", "Wall plank", "Wall plank, one leg up"], ["20s", "30s", "45s"]]] },
      { name: "Wall Legs + Glutes", rounds: 2, rest: 20, part: "Glutes", items: [["Wall sit", ["20s", "30s", "45s"]], ["Standing wall leg lift", 12, "Each side, hand on the wall"], ["Wall calf raise", 15]] },
    ],
    cool: [["Legs up the wall", "90s"], ["Wall chest opener", "30s", "Each side"]],
  },

  // ---------- MOBILITY & RECOVERY ----------
  {
    key: "mob-daily-10", cat: "mobility", name: "Daily Mobility", focus: "Hips, Spine, Shoulders", equipment: "None", gear: "none", impact: "low",
    format: "Follow along", fig: "2368",
    desc: "A short daily flow to undo the sitting: tight hip flexors, rounded upper back, stiff shoulders. The easiest habit with the biggest payoff, at any age.",
    prep: [],
    blocks: [{ name: "Mobility Flow", rounds: [1, 1, 2], rest: 0, part: "Full body", items: [["Cat-cow", "60s"], ["World's greatest stretch", "60s", "Alternate sides"], ["90/90 hip switch", "60s"], ["Thread the needle", "30s", "Each side"], ["Deep squat hold", "45s", "Hold on to something if you need to"], ["Wall angels", 10]] }],
    cool: [BREATHE],
  },
  {
    key: "mob-hips-back", cat: "mobility", name: "Hips & Back Reset", focus: "Low Back, Hips", equipment: "Mat", gear: "none", impact: "low",
    format: "Follow along", fig: "3013",
    desc: "Gentle exercises for a stiff or achy lower back: stretch the tight hip flexors, wake up the glutes and deep core, move the spine. Stop if anything hurts.",
    prep: [BREATHE],
    blocks: [{ name: "Reset", rounds: [1, 2, 2], rest: 0, part: "Glutes", items: [["Pelvic tilts", 10], ["Knee to chest", "30s", "Each side"], ["Glute bridge", 10], ["Supine twist", "45s", "Each side"], ["Bird dog", 8, "Each side"], ["Hip flexor stretch", "30s", "Each side"]] }],
    cool: [["Child's pose", "60s"]],
  },
  {
    key: "mob-recovery", cat: "mobility", also: ["lowimpact"], name: "Recovery Day", focus: "Blood Flow, Recovery", equipment: "None", gear: "none", impact: "low",
    format: "Easy movement", fig: "0798",
    desc: "Easy zone 1 cardio and long stretches. Muscles grow while you rest; this helps them do it.",
    prep: [],
    blocks: [
      { name: "Easy Cardio", rounds: 1, rest: 0, part: "Full body", items: [["@rec", ["20min", "20min", "25min"], "Easy enough to breathe through your nose"]] },
      { name: "Long Stretches", rounds: 1, rest: 0, part: "Full body", items: [["Half pigeon", "30s", "Each side"], ["Hamstring stretch", "30s", "Each side"], ["Chest stretch in a doorway", "30s", "Each side"], ["Child's pose", "60s"]] },
    ],
    cool: [BREATHE],
  },
  ...MORE,
  ...GLUTES,
  ...CATS,
  ...REHAB,
  ...ADAPTIVE,
  ...TEMPLATES,
  ...CURATED_WORKOUTS,
  ...QUICK_WORKOUTS,
];

// Paused for now (owner, Dec 15): wheelchair, seated and chair workouts are off the app (no browse, no search, Giddit
// doesn't pick them) until the owner adds them back. They stay written here; flip PAUSED to bring them back.
export const PAUSED = (w: LibWorkout) => w.cat === "adaptive" || !!w.seated || w.key === "yoga-chair";
/** What people can find: every workout that isn't paused. */
export const LIBRARY: LibWorkout[] = LIBRARY_ALL.filter((w) => !PAUSED(w));
/** The categories people see (Adaptive & Seated is paused, but its key still opens for old links). */
export const SHOWN_CATEGORIES = () => CATEGORIES.filter((c) => c.key !== "adaptive");
