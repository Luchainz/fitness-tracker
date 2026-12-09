// Ready-made workouts (Workout tab 3.4, changed Dec 9). Every workout fits every level: anything written as
// [beginner, intermediate, advanced] is picked by the person's level, so one workout works for a first-timer and
// for someone who has trained for years. "@slot" uses the move ladders in ./programs (L).
// Amounts: a number = reps, "30s" / "2min" = time. Notes show under the move (grey).

export type Three<T> = T | [T, T, T];
export type Amount = number | string;
export type LibItem = [move: Three<string>, amount: Three<Amount>, note?: string];
export type LibBlock = { name: string; rounds: Three<number>; rest: number; items: LibItem[]; part?: "Chest" | "Back" | "Shoulders" | "Arms" | "Legs" | "Glutes" | "Core" | "Full body" | "HIIT" };

export type CategoryKey = "hiit" | "strength" | "gym" | "running" | "boxing" | "yoga" | "pilates" | "mobility";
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
};

export type Category = { key: CategoryKey; name: string; line: string; fig: string; from: string; to: string };

/** Order on the Workout tab. Colours are a wash from `from` to `to`; the figure is our own 3D drawing. */
export const CATEGORIES: Category[] = [
  { key: "hiit", name: "HIIT", line: "Short, hard intervals. Big sweat, little time.", fig: "1160", from: "#ff6a3d", to: "#5a1606" },
  { key: "strength", name: "Strength", line: "Dumbbells, kettlebells, bands or just you.", fig: "1760", from: "#7fae1f", to: "#1b2a05" },
  { key: "gym", name: "For the Gym", line: "Barbells, racks, cables and machines.", fig: "0043", from: "#8a4fd8", to: "#220b44" },
  { key: "running", name: "Running", line: "First run to faster miles, plus runner's strength.", fig: "0685", from: "#2f8cff", to: "#06204a" },
  { key: "boxing", name: "Boxing & Kickboxing", line: "Rounds, combos and footwork. Cross-training that hits back.", fig: "2612", from: "#e8364a", to: "#4a0710" },
  { key: "yoga", name: "Yoga", line: "Flows for strength, balance and calm.", fig: "2368", from: "#18b6a4", to: "#03332e" },
  { key: "pilates", name: "Pilates", line: "Core control, glutes and posture on the mat.", fig: "3544", from: "#e267b8", to: "#43103a" },
  { key: "mobility", name: "Mobility & Recovery", line: "Loosen up, move better, recover faster.", fig: "3013", from: "#f0a830", to: "#4a2c02" },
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

export const LIBRARY: LibWorkout[] = [
  // ---------- HIIT ----------
  {
    key: "hiit-20-sweat", cat: "hiit", name: "20-Min Total Sweat", focus: "Conditioning, Full Body", equipment: "None", gear: "none", impact: "high",
    format: "40 s on, 20 s off", fig: "1160",
    desc: "Five moves, back to back, then repeat. Go hard for 40 seconds, breathe for 20. No equipment, just a little floor space.",
    prep: [["Jumping jacks", "45s", "Easy pace"], ["Inchworm", 5], ["Bodyweight squat", 10]],
    blocks: [{ name: "The Circuit", rounds: [2, 3, 4], rest: 60, part: "HIIT", items: [["@h1", "40s"], [["Bodyweight squat", "Jump squat", "Jump squat"], "40s"], ["@h3", "40s"], ["@h4", "40s"], ["@h5", "40s"]] }],
    cool: [["Standing forward fold", "30s"], ["Quad stretch", "30s", "Each side"], BREATHE],
  },
  {
    key: "hiit-tabata", cat: "hiit", name: "Tabata Burn", focus: "Conditioning, Legs, Core", equipment: "None", gear: "none", impact: "high",
    format: "20 s on, 10 s off × 8", fig: "0630",
    desc: "Classic Tabata: 8 rounds of 20 seconds all-out and 10 seconds rest per move. Four minutes per move that feel like ten.",
    prep: [["March in place", "60s"], ["Arm circles", "30s"], ["Bodyweight squat", 10]],
    blocks: [
      { name: "Tabata 1: Legs", rounds: 8, rest: 10, part: "HIIT", items: [[["Bodyweight squat", "Jump squat", "Jump squat"], "20s"]] },
      { name: "Tabata 2: Core", rounds: 8, rest: 10, part: "HIIT", items: [["@h3", "20s"]] },
      { name: "Tabata 3: Total", rounds: [6, 8, 8], rest: 10, part: "HIIT", items: [["@h1", "20s"]] },
    ],
    cool: [["Child's pose", "45s"], ["Hamstring stretch", "30s", "Each side"], BREATHE],
  },
  {
    key: "hiit-kettlebell", cat: "hiit", name: "Kettlebell Conditioning", focus: "Power, Posterior Chain, Conditioning", equipment: "Kettlebell", gear: "home", impact: "low",
    format: "EMOM-style circuits", fig: "0549",
    desc: "Swings, goblet squats and presses to build power and grit without jumping. One kettlebell is all you need.",
    prep: [["Hip hinge with a broomstick", 10], ["Goblet squat hold", "20s"], ["Halo", 5, "Each way"]],
    blocks: [
      { name: "Power Round", rounds: [3, 4, 5], rest: 45, part: "HIIT", items: [[["Kettlebell deadlift", "Kettlebell swing", "Kettlebell swing"], "40s", "Snap the hips, arms just guide"], ["Kettlebell goblet squat", "40s"], ["Kettlebell one arm row", "40s", "Switch sides halfway"]] },
      { name: "Finisher", rounds: [2, 3, 3], rest: 30, part: "HIIT", items: [["Kettlebell thruster", "30s"], [CORE, "30s"]] },
    ],
    cool: [["Half pigeon", "30s", "Each side"], ["Cat-cow", 8], BREATHE],
  },
  {
    key: "hiit-low-impact", cat: "hiit", name: "Low-Impact Cardio Blast", focus: "Conditioning, Full Body", equipment: "None", gear: "none", impact: "low",
    format: "45 s on, 15 s off", fig: "custom-jumping-jacks",
    desc: "All the heart rate, none of the jumping. Kind to knees, ankles and neighbours downstairs.",
    prep: [["March in place", "60s"], ["Arm circles", "30s"], ["Hip circles", "30s"]],
    blocks: [{ name: "No-Jump Circuit", rounds: [2, 3, 4], rest: 60, part: "HIIT", items: [["Step jacks (no jump)", "45s"], ["Squat to calf raise", "45s"], ["Step-back mountain climber", "45s"], ["Standing cross-body knee drive", "45s"], ["Skater step-touch", "45s"]] }],
    cool: [["Standing forward fold", "30s"], ["Calf stretch on a wall", "30s", "Each side"], BREATHE],
  },

  // ---------- STRENGTH (home: dumbbells, kettlebell, bands, bodyweight) ----------
  {
    key: "str-full-body-db", cat: "strength", name: "Full Body Dumbbell", focus: "Total Body Strength", equipment: "Dumbbells", gear: "home", impact: "low",
    format: "Supersets", fig: "1760",
    desc: "One pair of dumbbells, every major muscle. Pairs of moves done back to back so you get more done in less time.",
    prep: DYNAMIC,
    blocks: [
      { name: "Lower Body Superset", rounds: [3, 3, 4], rest: 75, part: "Legs", items: [[D.squat, [12, 10, 8], "Use a weight you could do 2 more reps with"], [D.hinge, [12, 10, 8]]] },
      { name: "Upper Body Superset", rounds: [3, 3, 4], rest: 75, part: "Full body", items: [[D.press, [10, 10, 8]], [D.row, 10, "Each side"]] },
      { name: "Finisher", rounds: [2, 2, 3], rest: 45, part: "Core", items: [[D.ohp, 10], [CORE, [8, "40s", 20]]] },
    ],
    cool: STRETCH_LOWER,
  },
  {
    key: "str-upper-builder", cat: "strength", name: "Upper Body Builder", focus: "Chest, Back, Shoulders, Arms", equipment: "Dumbbells, Bench (optional)", gear: "home", impact: "low",
    format: "Straight sets + circuit", fig: "0289",
    desc: "Push, pull and press for a stronger, more balanced upper body. Finish with an arm circuit.",
    prep: [["Arm circles", "30s"], ["Band pull-apart", 15], ["Push-up plus", 8, "Push the floor away at the top"]],
    blocks: [
      { name: "Push + Pull", rounds: [3, 4, 4], rest: 75, part: "Chest", items: [[D.press, [10, 8, 6], "Use a moderate weight"], [D.row, [10, 8, 8], "Each side"]] },
      { name: "Shoulders", rounds: 3, rest: 60, part: "Shoulders", items: [[D.ohp, [10, 8, 8]], [D.raise, 12], [D.rear, 15]] },
      { name: "Arm Circuit", rounds: [2, 3, 3], rest: 45, part: "Arms", items: [[D.curl, 12], [D.tri, 12]] },
    ],
    cool: STRETCH_UPPER,
  },
  {
    key: "str-lower-glutes", cat: "strength", name: "Legs & Glutes", focus: "Quads, Hamstrings, Glutes", equipment: "Dumbbells, Mini band", gear: "home", impact: "low",
    format: "Straight sets + burnout", fig: "3013",
    desc: "Squat, hinge and lunge with a glute burnout at the end. Stronger legs carry you through everything else.",
    prep: [["Glute bridge", 12], ["Mini band side walk", 10, "Each way"], ["Bodyweight squat", 10]],
    blocks: [
      { name: "Strength", rounds: [3, 4, 4], rest: 90, part: "Legs", items: [[D.squat, [12, 10, 8]], [D.hinge, [12, 10, 8]]] },
      { name: "Single Leg", rounds: 3, rest: 60, part: "Legs", items: [[D.lunge, [8, 10, 10], "Each side"], [D.calf, 15]] },
      { name: "Glute Burnout", rounds: 2, rest: 45, part: "Glutes", items: [[D.hipthrust, 15, "Squeeze 2 s at the top"], ["Mini band side-lying clamshell", 15, "Each side"]] },
    ],
    cool: STRETCH_LOWER,
  },
  {
    key: "str-bodyweight", cat: "strength", name: "No Equipment Strength", focus: "Total Body Strength", equipment: "None", gear: "none", impact: "low",
    format: "Circuits", fig: "0662",
    desc: "Real strength work anywhere: hotel room, living room, park. Harder versions unlock as you level up.",
    prep: DYNAMIC,
    blocks: [
      { name: "Circuit A", rounds: [3, 3, 4], rest: 60, part: "Full body", items: [["@pushup", [8, 10, 15]], [["Split squat", "Reverse lunge", "Bulgarian split squat"], 10, "Each side"], [["Bird dog", "Plank", "Plank shoulder taps"], [10, "40s", 20]]] },
      { name: "Circuit B", rounds: [2, 3, 4], rest: 60, part: "Full body", items: [[["Glute bridge", "Single-leg glute bridge", "Single-leg glute bridge"], [12, 10, 12]], [["Doorframe row", "Inverted row", "Inverted row"], [10, 10, 12]], [SIDE_PLANK, [1, 1, 10], "Each side"]] },
    ],
    cool: [["Child's pose", "45s"], ["Half pigeon", "30s", "Each side"], ["Chest stretch in a doorway", "30s", "Each side"]],
  },

  // ---------- FOR THE GYM ----------
  {
    key: "gym-total-volume", cat: "gym", name: "Full Body Power Hour", focus: "Total Body Strength, Muscle", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Heavy pair + finisher", fig: "0025",
    desc: "One heavy squat-and-press pair, one pull-and-hinge pair, then a carry and core finisher. Every big muscle, one session.",
    prep: [["Rower or bike, easy", "4min"], ["World's greatest stretch", 3, "Each side"], ["Band pull-apart", 15], ["Goblet squat hold", "30s"]],
    blocks: [
      { name: "Squat + Press", rounds: [3, 4, 5], rest: 90, part: "Legs", items: [[["Leg press (machine)", "Dumbbell goblet squat · 50 lb", "Barbell back squat"], [12, 10, 5], "Leave 2 reps in the tank"], [["Shoulder press (machine)", "Dumbbell standing overhead press", "Barbell seated overhead press"], [12, 10, 6]]] },
      { name: "Pull + Hinge", rounds: [3, 3, 4], rest: 90, part: "Back", items: [["@vpull", [12, 10, 6]], [["Cable pull through", "Dumbbell romanian deadlift", "Barbell deadlift"], [12, 10, 5]]] },
      { name: "Carry + Core", rounds: [2, 3, 3], rest: 45, part: "Core", items: [[["Farmer carry · 25 lb", "Farmer carry · 45 lb", "Farmer carry · 70 lb"], "40s"], [["Band horizontal pallof press", "Band horizontal pallof press", "Ab wheel rollout"], [10, 12, 10], "Each side for the press"]] },
    ],
    cool: [["Couch stretch", "45s", "Each side"], ["Lat stretch on a bench", "30s"], ["Seated twist", "30s", "Each side"]],
  },
  {
    key: "gym-push", cat: "gym", name: "Push Day", focus: "Chest, Shoulders, Triceps", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Straight sets", fig: "0603",
    desc: "Heavy presses first while you're fresh, then accessories to fill out chest, shoulders and triceps.",
    prep: [["Band pull-apart", 15], ["Push-up plus", 8], ["Empty-bar bench press", 10]],
    blocks: [
      { name: "Main Lift", rounds: [3, 4, 5], rest: 120, part: "Chest", items: [[["Chest press (machine)", "Dumbbell bench press", "Barbell bench press"], [10, 8, 5], "Last set: leave 1–2 reps in the tank"]] },
      { name: "Press + Fly", rounds: 3, rest: 75, part: "Shoulders", items: [[["Shoulder press (machine)", "Dumbbell seated shoulder press", "Barbell seated overhead press"], [10, 10, 8]], ["@fly", 12]] },
      { name: "Accessories", rounds: 3, rest: 60, part: "Arms", items: [["@raise", 15], ["@tri", [12, 12, 10]]] },
    ],
    cool: STRETCH_UPPER,
  },
  {
    key: "gym-pull", cat: "gym", name: "Pull Day", focus: "Back, Rear Delts, Biceps", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Straight sets", fig: "0150",
    desc: "Pulldowns, rows and curls for a wider back, better posture and stronger arms.",
    prep: [["Dead hang", "20s"], ["Band pull-apart", 15], ["Cat-cow", 8]],
    blocks: [
      { name: "Vertical Pull", rounds: [3, 4, 4], rest: 90, part: "Back", items: [["@vpull", [10, 8, 6]]] },
      { name: "Row Superset", rounds: 3, rest: 75, part: "Back", items: [[["Cable seated row", "Cable seated row", "Barbell bent over row"], [12, 10, 8]], ["@rear", 15]] },
      { name: "Arms + Grip", rounds: 3, rest: 60, part: "Arms", items: [["@curl", 12], ["@hammer", 12], [["Farmer carry · 25 lb", "Farmer carry · 45 lb", "Farmer carry · 70 lb"], "40s"]] },
    ],
    cool: STRETCH_UPPER,
  },
  {
    key: "gym-legs", cat: "gym", name: "Leg Day", focus: "Quads, Hamstrings, Glutes", equipment: "Full Gym", gear: "gym", impact: "low",
    format: "Straight sets + superset", fig: "1463",
    desc: "Squat or press heavy, hinge, then machines to finish the job. Don't skip it.",
    prep: [["Bike, easy", "5min"], ["Bodyweight squat", 10], ["Glute bridge", 12], ["Leg swings", 10, "Each side"]],
    blocks: [
      { name: "Main Lift", rounds: [3, 4, 5], rest: 120, part: "Legs", items: [[["Leg press (machine)", "Dumbbell goblet squat · 50 lb", "Barbell back squat"], [12, 10, 5]]] },
      { name: "Hinge", rounds: 3, rest: 90, part: "Glutes", items: [[["Dumbbell romanian deadlift", "Barbell romanian deadlift", "Barbell deadlift"], [10, 8, 5]]] },
      { name: "Machine Superset", rounds: 3, rest: 60, part: "Legs", items: [["Leg extension (machine)", 12], ["Lying leg curl (machine)", 12], ["@calf", 15]] },
    ],
    cool: STRETCH_LOWER,
  },

  // ---------- RUNNING ----------
  {
    key: "run-walk-starter", cat: "running", name: "Run-Walk Starter", focus: "Aerobic Base", equipment: "Running shoes", gear: "none", impact: "high",
    format: "Intervals", fig: "1460",
    desc: "The friendliest way into running. Short runs, walking breaks, and every level runs a little longer.",
    prep: RUN_PREP,
    blocks: [{ name: "Run-Walk", rounds: [6, 8, 8], rest: 0, part: "Full body", items: [["Run, easy", ["60s", "2min", "4min"], "Easy enough to talk in sentences"], ["Walk", ["2min", "90s", "60s"]]] }],
    cool: RUN_COOL,
  },
  {
    key: "run-easy", cat: "running", name: "Easy Run", focus: "Aerobic Base, Recovery", equipment: "Running shoes", gear: "none", impact: "high",
    format: "Steady", fig: "0685",
    desc: "Most of your running should feel like this: relaxed, conversational, and a little longer over time.",
    prep: RUN_PREP,
    blocks: [{ name: "Easy Miles", rounds: 1, rest: 0, part: "Full body", items: [["Run, easy", ["15min", "25min", "40min"], "If you can't talk, slow down"]] }],
    cool: RUN_COOL,
  },
  {
    key: "run-speed", cat: "running", name: "Speed Intervals", focus: "Speed, VO2 Max", equipment: "Running shoes, Track or treadmill", gear: "none", impact: "high",
    format: "Intervals", fig: "0630",
    desc: "Fast running with full recoveries. Makes your easy pace feel easier and your race pace faster.",
    prep: RUN_PREP,
    blocks: [
      { name: "Warm-Up Jog", rounds: 1, rest: 0, part: "Full body", items: [["Run, easy", ["5min", "8min", "10min"]]] },
      { name: "Repeats", rounds: [4, 6, 8], rest: 0, part: "Full body", items: [["Run, fast", ["30s", "60s", "90s"], "About 8 out of 10 effort, smooth not sprinting"], ["Walk or jog easy", "90s"]] },
    ],
    cool: RUN_COOL,
  },
  {
    key: "run-hills", cat: "running", name: "Hill Repeats", focus: "Leg Power, Speed", equipment: "Running shoes, A hill or incline", gear: "none", impact: "high",
    format: "Intervals", fig: "0417",
    desc: "Strength training in disguise. Short hills build power and good form with less pounding than flat sprints.",
    prep: RUN_PREP,
    blocks: [
      { name: "Warm-Up Jog", rounds: 1, rest: 0, part: "Full body", items: [["Run, easy", ["5min", "8min", "10min"]]] },
      { name: "Hills", rounds: [4, 6, 8], rest: 0, part: "Full body", items: [["Hill run, up", ["30s", "45s", "60s"], "Drive the knees, short quick steps"], ["Walk back down", "90s"]] },
    ],
    cool: RUN_COOL,
  },
  {
    key: "run-tempo", cat: "running", name: "Tempo Run", focus: "Endurance, Pace", equipment: "Running shoes", gear: "none", impact: "high",
    format: "Steady", fig: "2612",
    desc: "Comfortably hard: you could say a few words but not chat. Teaches your body to hold pace for longer.",
    prep: RUN_PREP,
    blocks: [
      { name: "Warm-Up Jog", rounds: 1, rest: 0, part: "Full body", items: [["Run, easy", "8min"]] },
      { name: "Tempo", rounds: [2, 1, 1], rest: 0, part: "Full body", items: [["Run, tempo", ["6min", "15min", "25min"], "Comfortably hard: a few words, not sentences"]] },
      { name: "Cool-Down Jog", rounds: 1, rest: 0, part: "Full body", items: [["Run, easy", "5min"]] },
    ],
    cool: RUN_COOL,
  },
  {
    key: "run-strength", cat: "running", name: "Runner's Strength", focus: "Single-Leg Strength, Hips, Ankles", equipment: "Dumbbells or kettlebell, Box or step, Mini band", gear: "home", impact: "low",
    format: "Circuits", fig: "2368",
    desc: "Running is one leg at a time, so train that way. Lunges, step-ups and calf work that keep knees, hips and ankles ready for more miles.",
    prep: [["Mini band side walk", 10, "Each way"], ["Glute bridge", 12], ["Ankle circles", 10, "Each side"], ["A-skips", "30s"]],
    blocks: [
      { name: "Single-Leg Strength", rounds: 3, rest: 60, part: "Legs", items: [["@lunge", 8, "Each side"], [["Single-leg RDL, hand on wall", "Single-leg dumbbell RDL", "Single-leg dumbbell RDL · 35 lb"], 8, "Each side"], ["@stepup", [8, 8, 6], "Each side"]] },
      { name: "Lower Leg + Hips", rounds: [2, 3, 3], rest: 45, part: "Legs", items: [["@calf", 15, "Slow down, 3 s"], ["@p4", 12, "Each side"], [SIDE_PLANK, [1, 1, 10], "Each side"]] },
    ],
    cool: [["Half pigeon", "30s", "Each side"], ["Calf stretch on a wall", "30s", "Each side"], ["Hip flexor stretch", "30s", "Each side"]],
  },

  // ---------- BOXING & KICKBOXING ----------
  {
    key: "box-basics", cat: "boxing", name: "Boxing Basics", focus: "Coordination, Conditioning, Upper Body", equipment: "None (bag optional)", gear: "none", impact: "low",
    format: "Rounds", fig: "2612",
    desc: "Stance, jab, cross and moving your feet. Three-minute rounds like a real boxing class, no bag needed.",
    prep: [["Jump rope or boxer shuffle", "2min"], ["Arm circles", "30s"], ["Torso twists", "30s"]],
    blocks: [
      { name: "Technique Rounds", rounds: 3, rest: 60, part: "Full body", items: [["@b2", ["2min", "3min", "3min"], "Hands up, chin down, exhale on every punch"]] },
      { name: "Power Rounds", rounds: [2, 3, 4], rest: 60, part: "Full body", items: [["@b3", ["1min", "2min", "3min"], "No bag? Shadowbox at full speed"]] },
      { name: "Core Round", rounds: 1, rest: 0, part: "Core", items: [["Russian twist", "45s"], [CORE, "45s"], ["Bicycle crunch", "45s"]] },
    ],
    cool: [["Cross-body shoulder stretch", "30s", "Each side"], ["Chest stretch in a doorway", "30s", "Each side"], BREATHE],
  },
  {
    key: "box-kickboxing", cat: "boxing", name: "Kickboxing Cardio", focus: "Conditioning, Legs, Core", equipment: "None", gear: "none", impact: "high",
    format: "Rounds", fig: "1160",
    desc: "Punches, kicks and knees in fast rounds. A full-body cardio session that never feels like a treadmill.",
    prep: [["Boxer shuffle", "2min"], ["Leg swings", 10, "Each side"], ["Hip circles", "30s"]],
    blocks: [
      { name: "Combo Rounds", rounds: [3, 4, 5], rest: 45, part: "HIIT", items: [["@b2", "60s"], ["@b4", "60s", "Switch your lead leg each round"]] },
      { name: "Fight Finisher", rounds: [2, 3, 3], rest: 30, part: "HIIT", items: [["Speed punches", "20s", "As fast as you can, stay tight"], ["Sprawl", "20s"], ["Knee strikes", "20s"]] },
    ],
    cool: [["Hip flexor stretch", "30s", "Each side"], ["Half pigeon", "30s", "Each side"], BREATHE],
  },
  {
    key: "box-fight-conditioning", cat: "boxing", name: "Fight Conditioning", focus: "Power, Endurance, Core", equipment: "Jump rope, Kettlebell or medicine ball", gear: "home", impact: "high",
    format: "Rounds", fig: "0128",
    desc: "The strength and engine work fighters do between skill sessions: rope, rotations and core.",
    prep: [["Jump rope or boxer shuffle", "3min"], ["Torso twists", "30s"], ["Inchworm", 5]],
    blocks: [
      { name: "Rope Rounds", rounds: [2, 3, 4], rest: 30, part: "HIIT", items: [["Jump rope", ["60s", "90s", "2min"]]] },
      { name: "Power Circuit", rounds: 3, rest: 60, part: "Full body", items: [["Kettlebell swing", [12, 15, 20]], ["Rotational med ball throw", 8, "Each side. No ball? Rotational punch with a light dumbbell"], [["Push-up", "Push-up", "Clap push-up"], [8, 12, 10]], ["Russian twist", 20]] },
    ],
    cool: [["Child's pose", "45s"], ["Cross-body shoulder stretch", "30s", "Each side"], BREATHE],
  },

  // ---------- YOGA ----------
  {
    key: "yoga-morning", cat: "yoga", name: "Morning Flow", focus: "Mobility, Energy", equipment: "Mat", gear: "none", impact: "low",
    format: "Flow", fig: "2368",
    desc: "Wake the whole body up: spine, hips and shoulders, with a few sun salutations to finish.",
    prep: [["Seated breathing", "60s"], ["Neck rolls", "30s"]],
    blocks: [
      { name: "Wake-Up", rounds: 1, rest: 0, part: "Full body", items: [["@y1", ["60s", "60s", "90s"]], ["@y3", "45s"], ["@y2", "30s", "Each side"]] },
      { name: "Sun Flow", rounds: [2, 3, 4], rest: 0, part: "Full body", items: [[["Sun salutation, half", "Sun salutation A", "Sun salutation B"], "60s", "One breath per move"]] },
    ],
    cool: [["@y4", "45s", "Each side"], ["Corpse pose", "2min"]],
  },
  {
    key: "yoga-strength", cat: "yoga", name: "Strength Flow", focus: "Balance, Legs, Core", equipment: "Mat", gear: "none", impact: "low",
    format: "Flow", fig: "3544",
    desc: "Hold the poses longer and they turn into strength work. Legs shake, core fires, mind settles.",
    prep: [["@y1", "60s"], ["Down dog", "45s"]],
    blocks: [
      { name: "Standing Strength", rounds: 2, rest: 0, part: "Legs", items: [["@y2", ["30s", "45s", "60s"], "Each side"], [["Chair pose, hands on thighs", "Chair pose", "Chair pose with twist"], ["30s", "45s", "60s"]], [["Tree pose, toe down", "Tree pose", "Warrior III"], "30s", "Each side"]] },
      { name: "Core + Arms", rounds: 2, rest: 0, part: "Core", items: [[["Forearm plank", "High plank", "Chaturanga hold"], ["20s", "40s", "30s"]], ["Side plank", ["20s", "30s", "45s"], "Each side"], ["Boat pose", ["20s", "30s", "45s"]]] },
    ],
    cool: [["@y5", "45s"], ["Child's pose", "60s"], ["Corpse pose", "2min"]],
  },
  {
    key: "yoga-wind-down", cat: "yoga", name: "Wind-Down Stretch", focus: "Flexibility, Sleep, Stress", equipment: "Mat", gear: "none", impact: "low",
    format: "Long holds", fig: "3013",
    desc: "Slow, floor-based stretches to let go of the day. Great before bed or after a hard training day.",
    prep: [BREATHE],
    blocks: [{ name: "Long Holds", rounds: 1, rest: 0, part: "Full body", items: [["Child's pose", "90s"], ["Cat-cow", "60s"], ["@y4", "60s", "Each side"], ["Seated forward fold", "90s"], ["Supported bridge", "60s"], ["Legs up the wall", ["2min", "3min", "5min"]]] }],
    cool: [["Corpse pose", "3min"]],
  },

  // ---------- PILATES ----------
  {
    key: "pil-core-foundations", cat: "pilates", name: "Core Foundations", focus: "Deep Core, Posture", equipment: "Mat", gear: "none", impact: "low",
    format: "Mat sequence", fig: "0276",
    desc: "The classic mat moves, slow and controlled. Builds the deep core that protects your back in everything else.",
    prep: [["Pelvic tilts", 10], ["Cat-cow", 8], ["Dead bug", 8, "Slow, back flat on the mat"]],
    blocks: [
      { name: "Classical Series", rounds: [1, 2, 2], rest: 30, part: "Core", items: [["@p1", ["60s", "100s", "100s"], "Pump the arms, breathe in for 5, out for 5"], ["@p2", [6, 8, 6]], ["@p3", [8, 10, 12], "Each side"], ["@p5", ["30s", "45s", "45s"]]] },
    ],
    cool: [["Spine stretch forward", 5], ["Child's pose", "45s"], BREATHE],
  },
  {
    key: "pil-glutes-core", cat: "pilates", name: "Glutes & Core Pilates", focus: "Glutes, Hips, Core", equipment: "Mat, Mini band (optional)", gear: "none", impact: "low",
    format: "Mat sequence", fig: "3544",
    desc: "Side-lying series, bridges and planks for strong hips, a firm core and better posture.",
    prep: [["Pelvic tilts", 10], ["Glute bridge", 10]],
    blocks: [
      { name: "Side-Lying Series", rounds: 2, rest: 20, part: "Glutes", items: [["@p4", [10, 12, 15], "Each side"], ["Clamshell", 15, "Each side"], [["Side-lying leg circles", "Side-lying leg circles", "Side plank leg lift"], 10, "Each side"]] },
      { name: "Bridge + Plank", rounds: 2, rest: 30, part: "Core", items: [[["Glute bridge", "Single-leg glute bridge", "Single-leg bridge, leg extended"], 10, "Each side for single-leg"], [["Forearm plank", "Plank", "Plank leg lift"], ["20s", "40s", "45s"]], ["@p5", "30s"]] },
    ],
    cool: [["Figure-4 stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "pil-full-body", cat: "pilates", name: "Full Body Mat", focus: "Total Body, Control", equipment: "Mat, Light dumbbells (optional)", gear: "none", impact: "low",
    format: "Mat sequence", fig: "3544",
    desc: "Core, arms, legs and back in one flowing Pilates session. Light weights make it harder.",
    prep: [["Cat-cow", 8], ["Roll down to roll up, standing", 5]],
    blocks: [
      { name: "Core", rounds: 1, rest: 15, part: "Core", items: [["@p1", ["60s", "100s", "100s"]], ["@p3", 10, "Each side"], ["@p2", 6]] },
      { name: "Arms + Back", rounds: 2, rest: 20, part: "Back", items: [["Arm circles, light weights", "30s"], ["@p5", "30s"], [["Knee push-up", "Push-up", "Pilates push-up"], [6, 8, 8]]] },
      { name: "Legs", rounds: 2, rest: 20, part: "Legs", items: [["@p4", 10, "Each side"], ["Single-leg glute bridge", 8, "Each side"]] },
    ],
    cool: [["Spine stretch forward", 5], ["Seated twist", "30s", "Each side"], BREATHE],
  },

  {
    key: "pil-wall-starter", cat: "pilates", name: "Wall Pilates Starter", focus: "Core, Glutes, Posture", equipment: "A clear wall, Mat", gear: "none", impact: "low",
    format: "Wall sequence", fig: "3013",
    desc: "The wall holds you steady so you can feel every muscle work. Great first Pilates, kind to knees and backs.",
    prep: [["Wall roll-down", 5, "Back flat on the wall, peel down slowly"], ["Pelvic tilts", 10]],
    blocks: [
      { name: "Wall Core", rounds: [1, 2, 2], rest: 20, part: "Core", items: [["Wall dead bug", [8, 10, 12], "Feet on the wall, low back pressed down"], [["Wall bridge, feet high", "Wall bridge march", "Single-leg wall bridge"], [10, 10, 8], "Each side for one leg"], ["Wall plank, hands on wall", ["20s", "30s", "45s"]]] },
      { name: "Wall Legs + Glutes", rounds: 2, rest: 20, part: "Glutes", items: [["Wall sit", ["20s", "30s", "45s"]], ["Standing wall leg lift", 12, "Each side, hand on the wall"], ["Wall calf raise", 15]] },
    ],
    cool: [["Legs up the wall", "90s"], ["Wall chest opener", "30s", "Each side"]],
  },
  {
    key: "pil-wall-sculpt", cat: "pilates", name: "Wall Pilates Sculpt", focus: "Glutes, Thighs, Core", equipment: "A clear wall, Mat, Mini band (optional)", gear: "none", impact: "low",
    format: "Wall sequence", fig: "3544",
    desc: "Longer holds and single-leg work against the wall for strong glutes, thighs and a steady core.",
    prep: [["Wall roll-down", 5], ["Wall hip opener", 6, "Each side"]],
    blocks: [
      { name: "Bridge Series", rounds: [2, 2, 3], rest: 20, part: "Glutes", items: [[["Wall bridge, feet high", "Wall bridge march", "Single-leg wall bridge"], [10, 12, 10], "Each side for one leg"], ["Wall bridge hold", ["20s", "30s", "45s"]], ["Wall bridge, knees out", 12, "Add a mini band to make it harder"]] },
      { name: "Side + Core", rounds: 2, rest: 20, part: "Core", items: [["Side-lying wall leg slide", 12, "Each side"], ["Wall dead bug", 10], [["Wall plank, hands on wall", "Wall plank", "Wall plank, one leg up"], ["30s", "30s", "30s"]]] },
    ],
    cool: [["Legs up the wall", "2min"], ["Figure-4 on the wall", "30s", "Each side"]],
  },

  // ---------- MOBILITY & RECOVERY ----------
  {
    key: "mob-daily-10", cat: "mobility", name: "Daily 10 Mobility", focus: "Hips, Spine, Shoulders", equipment: "None", gear: "none", impact: "low",
    format: "Follow along", fig: "2368",
    desc: "Ten minutes a day to undo all the sitting. The easiest habit with the biggest payoff, at any age.",
    prep: [],
    blocks: [{ name: "Mobility Flow", rounds: [1, 1, 2], rest: 0, part: "Full body", items: [["Cat-cow", "60s"], ["World's greatest stretch", "60s", "Alternate sides"], ["90/90 hip switch", "60s"], ["Thread the needle", "30s", "Each side"], ["Deep squat hold", "45s", "Hold on to something if you need to"], ["Wall angels", 10]] }],
    cool: [BREATHE],
  },
  {
    key: "mob-hips-back", cat: "mobility", name: "Hips & Back Reset", focus: "Low Back, Hips", equipment: "Mat", gear: "none", impact: "low",
    format: "Follow along", fig: "3013",
    desc: "Gentle moves for a stiff or achy lower back: open the hips, wake up the glutes, move the spine.",
    prep: [BREATHE],
    blocks: [{ name: "Reset", rounds: [1, 2, 2], rest: 0, part: "Glutes", items: [["Pelvic tilts", 10], ["Knee to chest", "30s", "Each side"], ["Glute bridge", 10], ["Supine twist", "45s", "Each side"], ["Bird dog", 8, "Each side"], ["Hip flexor stretch", "45s", "Each side"]] }],
    cool: [["Child's pose", "60s"]],
  },
  {
    key: "mob-recovery", cat: "mobility", name: "Recovery Day", focus: "Blood Flow, Recovery", equipment: "None", gear: "none", impact: "low",
    format: "Easy movement", fig: "0798",
    desc: "Easy cardio and long stretches. Muscles grow while you rest; this helps them do it.",
    prep: [],
    blocks: [
      { name: "Easy Cardio", rounds: 1, rest: 0, part: "Full body", items: [["@rec", ["20min", "20min", "25min"], "Keep it easy enough to breathe through your nose"]] },
      { name: "Long Stretches", rounds: 1, rest: 0, part: "Full body", items: [["Half pigeon", "60s", "Each side"], ["Hamstring stretch", "45s", "Each side"], ["Chest stretch in a doorway", "45s", "Each side"], ["Child's pose", "60s"]] },
    ],
    cool: [BREATHE],
  },
];
