// The 3 ready-to-go templates from the Master Workout Taxonomy (owner, Dec 12). Each is built from the
// foundational moves (./foundations) and shows in every category it hits. Same format as ./library: a value
// written [beginner, intermediate, advanced] is picked by level; "40s" = time, a number = reps.
import type { LibItem, LibWorkout } from "./library";

const SEATED_PREP: LibItem[] = [["Seated shoulder rolls", "30s", "Forward, then back"], ["Seated arm circles", "30s", "Small to big"], ["Seated torso twist", 8, "Each side, slow"]];

export const TEMPLATES: LibWorkout[] = [
  {
    key: "tmpl-universal-20", cat: "hiit", also: ["cross", "lowimpact", "mobility"], name: "Anywhere Full-Body Circuit", focus: "Full Body, Heart Rate, Mobility",
    equipment: "None", gear: "none", impact: "low", format: "40 s on / 20 s off", fig: "1160", parts: ["Full body"],
    pop: ["youth", "aging", "natal"],
    desc: "About 20 minutes of work: five exercises, 40 seconds on and 20 off, up to 4 rounds. No gear, no jumping. Every exercise has a chair or wall version, so anyone can do it anywhere.",
    prep: [["March in place", "60s"], ["Arm circles", "30s"], ["Hip circles", "30s"]],
    blocks: [{ name: "The Circuit", rounds: [3, 4, 4], rest: 60, part: "Full body", items: [
      [["Sit-to-stand from a chair", "Bodyweight squat", "Goblet squat"], "40s", "Use a chair to set your depth"],
      [["Incline push-up", "Incline push-up", "Push-up"], "40s", "Wall or counter is fine too"],
      ["Shadowboxing", "40s", "Standing or seated: jab, cross, keep your hands up"],
      [["Bird dog", "Bird dog", "Bird dog"], "40s", "Or hands on a wall: reach the opposite arm and leg"],
      ["World's greatest stretch", "40s", "Switch sides each rep"],
    ] }],
    cool: [["Standing forward fold", "30s"], ["Hip flexor stretch", "30s", "Each side"], ["Deep breathing, lying down", "60s"]],
  },
  {
    key: "tmpl-seated-power", cat: "adaptive", also: ["strength", "pilates", "cardio"], seated: true, name: "Seated Upper & Core Power", focus: "Back, Shoulders, Core, Heart Rate",
    equipment: "Band or light dumbbells", gear: "home", impact: "low", format: "Strength + finisher", fig: "1760", parts: ["Back", "Shoulders", "Core"],
    desc: "Strength for everything you push, pull and reach for, all from a chair or wheelchair. Three sets of 10–12, then a fast 30-second finisher.",
    prep: SEATED_PREP,
    blocks: [
      { name: "Strength", rounds: [2, 3, 3], rest: 60, part: "Full body", items: [
        ["Seated band row", [12, 12, 10], "Squeeze your shoulder blades together"],
        [["Seated dumbbell press · 2 × 5 lb", "Seated dumbbell press · 2 × 10 lb", "Seated dumbbell press · 2 × 15 lb"], [12, 10, 10], "One arm at a time works your core more"],
        ["Seated band anti-rotation press", [10, 12, 12], "Each side. Press out, don't let the band turn you"],
        ["Seated band pull-apart", [12, 15, 15]],
      ] },
      { name: "Finisher", rounds: 4, rest: 30, part: "HIIT", items: [["Seated punches, fast", "30s", "Or battle ropes if you have them"]] },
    ],
    cool: [["Seated chest opener", "30s"], ["Seated cross-body shoulder stretch", "30s", "Each side"], ["Seated deep breathing", "60s"]],
  },
  {
    key: "tmpl-gym-athletic", cat: "strength", also: ["athletic", "cross"], name: "Gym Athletic Hybrid", focus: "Hinge, Press, Pull, Carry",
    equipment: "Barbell, Dumbbells, Bench, Row machine, Sled or Kettlebells", gear: "gym", impact: "low", format: "Pairs + finisher", fig: "0043", parts: ["Full body"],
    pop: ["athlete"],
    desc: "Strength in pairs, then a carry or sled finisher. Lift, stretch while you rest, and finish strong. About 40 minutes.",
    prep: [["Rower or bike, easy", "4min"], ["Band pull-apart", 15], ["World's greatest stretch", 3, "Each side"]],
    blocks: [
      { name: "Pair 1", rounds: 4, rest: 90, part: "Legs", items: [[["Dumbbell romanian deadlift · 2 × 25 lb", "Barbell romanian deadlift · 95 lb", "Barbell romanian deadlift · 155 lb"], 8], ["World's greatest stretch", 4, "Each side"]] },
      { name: "Pair 2", rounds: 3, rest: 75, part: "Full body", items: [[["Incline dumbbell bench press · 2 × 20 lb", "Incline dumbbell bench press · 2 × 35 lb", "Incline dumbbell bench press · 2 × 55 lb"], 10], [["Chest-supported row machine", "Chest-supported row machine", "Chest-supported row machine"], 10]] },
      { name: "Finisher", rounds: 4, rest: 60, part: "Full body", items: [[["Farmer carry · 25 lb", "Sled push", "Sled push, heavy"], "40s", "About 40 yards. No sled? Farmer carry with heavy dumbbells"]] },
    ],
    cool: [["Hamstring stretch", "30s", "Each side"], ["Chest stretch in a doorway", "30s", "Each side"], ["Child's pose", "45s"]],
  },
];
