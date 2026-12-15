// The foundational moves from the Master Workout Taxonomy (owner, Dec 12). Each one hits several categories at
// once and scales from a full gym to a chair. `match` finds the move by name anywhere in the app (any version: goblet
// squat, chair squat, box squat…), so its page can show which categories it counts for and how to make it fit you.
import type { CategoryKey } from "./library";
import type { Env, Pop } from "../tags";

export type Foundation = { key: string; name: string; match: RegExp; cats: CategoryKey[]; env: Env[]; focus: string; pops: Pop[]; note: string };

export const FOUNDATIONS: Foundation[] = [
  // Lower body & full body
  { key: "goblet-squat", name: "Goblet squat", match: /goblet squat|bodyweight squat|box squat|chair squat|sit-to-stand/i, cats: ["strength", "cross", "hiit", "lowimpact"], env: ["minimal", "none"], focus: "Lower body (quads, glutes) + core", pops: ["all", "youth", "aging", "athlete"],
    note: "Squat to a chair or box to set your depth, or hold a doorframe or TRX for balance." },
  { key: "hinge", name: "Romanian deadlift / hip hinge", match: /romanian deadlift|\brdl\b|good morning|hip hinge/i, cats: ["strength", "cross", "mobility", "lowimpact"], env: ["gym", "minimal", "none"], focus: "Lower body (hamstrings, glutes, lower back)", pops: ["all", "aging", "athlete", "natal"],
    note: "Kickstand (one foot back) for one-leg balance, or a seated band hinge from a chair or wheelchair." },
  { key: "step-up", name: "Step-up", match: /step-up|step up/i, cats: ["cardio", "strength", "cross", "lowimpact"], env: ["gym", "minimal", "none"], focus: "Lower body (quads, glutes, calves)", pops: ["all", "aging", "athlete"],
    note: "Start on a low 4–6 inch step with a handrail, or speed it up for steady cardio." },
  { key: "glute-bridge", name: "Glute bridge / hip thrust", match: /glute bridge|hip thrust/i, cats: ["strength", "pilates", "mobility", "lowimpact"], env: ["gym", "minimal", "none"], focus: "Lower body (glutes, hamstrings) + core", pops: ["all", "natal", "aging", "athlete"],
    note: "No load on your spine. Easy on the floor or a bench; go one leg at a time to make it harder." },
  { key: "split-squat", name: "Reverse lunge / split squat", match: /reverse lunge|split squat/i, cats: ["strength", "athletic", "cross", "mobility"], env: ["gym", "minimal", "none"], focus: "Lower body, one leg at a time", pops: ["all", "youth", "athlete"],
    note: "Hold a wall or a stick for balance. Stepping back is easier on knees than stepping forward." },
  { key: "swing", name: "Kettlebell swing / band pull-through", match: /kettlebell swing|dumbbell swing|pull-through/i, cats: ["hiit", "cross", "athletic", "cardio"], env: ["minimal"], focus: "Full body (glutes, back of legs, core, grip)", pops: ["all", "athlete"],
    note: "A band pull-through teaches the same hip snap with no swinging weight on your lower back." },
  // Upper body push
  { key: "push-up", name: "Push-up (wall, incline, floor)", match: /push-up|push up|pushup/i, cats: ["strength", "hiit", "pilates", "cross"], env: ["none"], focus: "Upper body push (chest, shoulders, triceps) + core", pops: ["all", "youth", "aging", "athlete"],
    note: "Go wall → bench → floor → feet up as you get stronger. One-arm wall push-ups train one side at a time." },
  { key: "ohp", name: "Overhead press, seated or standing", match: /overhead press|shoulder press|dumbbell press|arnold press|pike push-up|wall press/i, cats: ["strength", "adaptive", "cross", "lowimpact"], env: ["gym", "minimal", "none"], focus: "Upper body push (shoulders, triceps, upper back)", pops: ["all", "adaptive", "aging", "athlete"],
    note: "Seated with back support works from any chair or wheelchair. One arm at a time makes your core work too." },
  { key: "chest-press", name: "Chest press", match: /chest press|bench press|floor press/i, cats: ["strength", "adaptive", "lowimpact"], env: ["gym", "minimal"], focus: "Upper body push (chest, front shoulders, triceps)", pops: ["all", "adaptive", "aging", "athlete"],
    note: "A seated cable or anchored band press gives you full pressing from a chair." },
  // Upper body pull
  { key: "row", name: "Seated or bent-over row", match: /\brow\b|rows\b|row machine|inverted row|table row|trx row/i, cats: ["strength", "adaptive", "lowimpact", "cross"], env: ["gym", "minimal", "none"], focus: "Upper body pull (lats, mid-back, rear shoulders, biceps)", pops: ["all", "adaptive", "aging", "natal"],
    note: "A seated band or cable row is one of the best posture exercises there is, for wheelchair users and desk workers alike." },
  { key: "pulldown", name: "Lat pulldown / band pulldown / pull-up", match: /pulldown|pull-down|pull-up|pull up|chin-up/i, cats: ["strength", "adaptive", "cross"], env: ["gym", "minimal"], focus: "Upper body pull (lats, upper back, biceps)", pops: ["all", "adaptive", "youth", "athlete"],
    note: "A band anchored up high works just like the gym pulldown, at home or sitting down." },
  { key: "pull-apart", name: "Band pull-apart / face pull", match: /pull-apart|face pull/i, cats: ["mobility", "adaptive", "lowimpact", "strength"], env: ["minimal", "gym"], focus: "Upper body pull (rear shoulders, rotator cuff, mid-back)", pops: ["all", "aging", "adaptive", "athlete"],
    note: "Do it anywhere, sitting or standing. Great for rounded shoulders." },
  // Core, stability & mind-body
  { key: "dead-bug", name: "Dead bug / seated march", match: /dead bug|seated march/i, cats: ["pilates", "lowimpact", "adaptive", "mobility"], env: ["none"], focus: "Deep core, pelvis control", pops: ["all", "natal", "aging", "athlete"],
    note: "Sit tall and march opposite arm and leg, or press a band out in front, for the same core work upright." },
  { key: "bird-dog", name: "Bird dog", match: /bird dog|bird-dog/i, cats: ["pilates", "yoga", "mobility", "lowimpact"], env: ["none"], focus: "Core, back and balance", pops: ["all", "aging", "natal"],
    note: "Do it standing with hands on a wall or counter, or seated reaching opposite arm and knee." },
  { key: "pallof", name: "Pallof press", match: /pallof|anti-rotation/i, cats: ["pilates", "adaptive", "athletic", "lowimpact"], env: ["gym", "minimal"], focus: "Core (obliques, not twisting)", pops: ["all", "adaptive", "athlete", "aging"],
    note: "Works kneeling, standing or sitting in a wheelchair." },
  { key: "plank", name: "Plank / side plank", match: /plank/i, cats: ["pilates", "yoga", "hiit", "strength"], env: ["none"], focus: "Core, shoulders, glutes", pops: ["all", "youth", "athlete"],
    note: "Hands on a bench or wall to start; great for beginners and older adults." },
  // Cardio, HIIT, athletic & mobility
  { key: "carry", name: "Farmer carry / suitcase carry", match: /farmer|suitcase carry|carry/i, cats: ["cross", "strength", "pilates", "cardio"], env: ["minimal"], focus: "Full body (grip, traps, core, walking)", pops: ["all", "aging", "athlete"],
    note: "One-arm suitcase carry trains your side core. Wheelchair users: wheel intervals with a weight on your lap." },
  { key: "upper-cardio", name: "Battle ropes / seated shadowboxing", match: /battle rope|shadowbox|seated punches|arm bike|arm ergometer|jab-cross/i, cats: ["hiit", "cardio", "adaptive", "cross"], env: ["gym", "none"], focus: "Upper body + heart + core", pops: ["all", "adaptive", "youth", "athlete"],
    note: "Big upper-body cardio with no impact on your legs. Great for wheelchair athletes or a lower-body injury." },
  { key: "thruster", name: "Thruster (squat to press)", match: /thruster/i, cats: ["hiit", "cross", "strength", "cardio"], env: ["gym", "minimal", "none"], focus: "Full body (legs, shoulders, core)", pops: ["all", "youth", "athlete"],
    note: "Stand up from a chair and reach or press overhead for an easy full-body version." },
  { key: "wgs", name: "World's greatest stretch", match: /world'?s greatest stretch/i, cats: ["mobility", "yoga", "athletic", "lowimpact"], env: ["none"], focus: "Full body (hips, hamstrings, mid-back, shoulders)", pops: ["all", "aging", "athlete"],
    note: "Seated version: twist your chest to each side, then cross an ankle over a knee for the hips." },
];

/** The foundation a move belongs to, if any. */
export const foundationFor = (moveName: string) => FOUNDATIONS.find((f) => f.match.test(moveName));
