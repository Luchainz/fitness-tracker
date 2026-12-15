// Plyometrics and Seated & Adaptive (owner, Dec 12: "something for everyone, even someone in a wheelchair").
// Same format as ./library: a value written [beginner, intermediate, advanced] is picked by level; "30s" / "2min" =
// time, a number = reps. Seated workouts are done fully sitting (chair or wheelchair); anything that needs legs says
// "if you can" and can be skipped.
import type { LibItem, LibWorkout } from "./library";

const SEATED_BREATHE: LibItem = ["Seated deep breathing", "60s", "Sit tall. In through the nose for 4, out for 6"];
const PLYO_PREP: LibItem[] = [["Jog in place", "2min"], ["Leg swings", 10, "Each side"], ["Bodyweight squat", 10], ["Ankle hops in place", "20s", "Small and quick"]];
const PLYO_COOL: LibItem[] = [["Easy walk", "2min"], ["Calf stretch on a wall", "30s", "Each side"], ["Quad stretch", "30s", "Each side"], ["Hip flexor stretch", "30s", "Each side"]];
const SEATED_PREP: LibItem[] = [["Seated shoulder rolls", "30s", "Forward, then back"], ["Seated arm circles", "30s", "Small to big"], ["Seated torso twist", 8, "Each side, slow"]];
const SEATED_COOL: LibItem[] = [["Seated chest opener", "30s", "Hands behind your head, elbows wide"], ["Seated cross-body shoulder stretch", "30s", "Each side"], ["Seated side bend", "30s", "Each side"], SEATED_BREATHE];
const LAND = "Land soft and quiet, knees over toes";

export const ADAPTIVE: LibWorkout[] = [
  // ---------- PLYOMETRICS: jump, land, repeat ----------
  {
    key: "plyo-basics", cat: "athletic", name: "Jump Training Basics", focus: "Landing, Power, Ankles", equipment: "None", gear: "none", impact: "high",
    format: "Jumps", fig: "0685", parts: ["Legs", "Glutes"],
    desc: "Learn to land before you learn to fly. Soft landings, quick feet and small jumps build springy legs and protect your knees for everything else.",
    prep: PLYO_PREP,
    blocks: [{ name: "Land & Jump", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [["Snap-down to a soft landing", [6, 8, 8], LAND], [["Pogo hops", "Pogo hops", "Pogo hops, higher"], ["15s", "20s", "25s"], "Stiff ankles, quick off the ground"], [["Squat jump, land soft", "Squat jump", "Squat jump, pause at the bottom"], [5, 6, 8], LAND], [["Skater step", "Skater jumps", "Skater jumps, hold the landing"], [6, 8, 8], "Each side"]] }],
    cool: PLYO_COOL,
  },
  {
    key: "plyo-lower-power", cat: "athletic", name: "Lower-Body Power", focus: "Explosive Legs, Glutes", equipment: "Box or step (optional)", gear: "none", impact: "high",
    format: "Jumps", fig: "0685", parts: ["Legs", "Glutes"],
    desc: "Big jumps with full rest. Every rep is fast and crisp. Stop the set when the jumps get lower.",
    prep: PLYO_PREP,
    blocks: [
      { name: "Vertical", rounds: [2, 3, 4], rest: 75, part: "Legs", items: [[["Squat jump", "Box jump, step down", "Box jump, step down"], [5, 5, 6], LAND], [["Split squat, then a small hop", "Split squat jump", "Split squat jump"], [4, 6, 6], "Each side"]] },
      { name: "Horizontal", rounds: [2, 3, 3], rest: 75, part: "Glutes", items: [[["Standing broad jump, step back", "Standing broad jump", "Double broad jump"], [4, 5, 5]], [["Lateral hop over a line", "Lateral bounds", "Lateral bounds, stick it"], [6, 8, 8], "Each side"]] },
    ],
    cool: PLYO_COOL,
  },
  {
    key: "plyo-upper", cat: "athletic", name: "Upper-Body Power", focus: "Chest, Shoulders, Core Speed", equipment: "Medicine ball or a wall (optional)", gear: "home", impact: "low",
    format: "Power", fig: "1160", parts: ["Chest", "Shoulders", "Core"],
    desc: "Fast pushes and throws for punch and push power. No jumping, so it's easy on knees and ankles.",
    prep: [["Arm circles", "30s"], ["Incline push-up", 8, "Slow"], ["Band pull-apart", 12]],
    blocks: [{ name: "Push Fast", rounds: [2, 3, 4], rest: 60, part: "Chest", items: [[["Fast incline push-up", "Explosive push-up", "Clap push-up"], [6, 6, 6], "Push the floor away hard"], [["Chest pass to a wall", "Medicine ball chest pass", "Medicine ball chest pass, step in"], [8, 10, 10]], [["Overhead throw to a wall", "Medicine ball slam", "Medicine ball slam"], [8, 10, 12]], [["Plank shoulder taps", "Plank shoulder taps", "Plank shoulder taps, fast"], [10, 16, 20]]] }],
    cool: [["Chest stretch in a doorway", "30s", "Each side"], ["Cross-body shoulder stretch", "30s", "Each side"], ["Child's pose", "45s"]],
  },
  {
    key: "plyo-agility", cat: "athletic", name: "Quick Feet & Agility", focus: "Footwork, Ankles, Coordination", equipment: "A line on the floor", gear: "none", impact: "high",
    format: "Drills", fig: "2612", parts: ["Legs"],
    desc: "Fast, light feet. Great for any sport, and a fun change from straight cardio.",
    prep: PLYO_PREP,
    blocks: [{ name: "Feet", rounds: [2, 3, 4], rest: 45, part: "Legs", items: [["Line hops, front and back", ["15s", "20s", "25s"]], ["Line hops, side to side", ["15s", "20s", "25s"]], [["Lateral shuffle", "Lateral shuffle, touch the floor", "Shuffle sprint"], ["20s", "20s", "20s"]], [["High knees in place", "High knees", "High knees, fast"], ["15s", "20s", "20s"]], ["Single-leg hop and hold", [3, 4, 5], "Each leg. Stick each landing for 2 s"]] }],
    cool: PLYO_COOL,
  },
  {
    key: "plyo-contrast", cat: "athletic", name: "Strength + Jumps", focus: "Strength, Power", equipment: "Dumbbell or kettlebell", gear: "home", impact: "high",
    format: "Pairs", fig: "1760", parts: ["Legs", "Glutes"],
    desc: "A strength exercise, then a jump that uses the same muscles. Your legs fire faster after the heavy set. Rest fully between pairs.",
    prep: PLYO_PREP,
    blocks: [
      { name: "Squat + Jump", rounds: [2, 3, 4], rest: 90, part: "Legs", items: [[["Goblet squat · 20 lb", "Goblet squat · 35 lb", "Goblet squat · 50 lb"], [8, 6, 5]], [["Squat jump, land soft", "Squat jump", "Box jump, step down"], [4, 5, 5], LAND]] },
      { name: "Hinge + Jump", rounds: [2, 3, 3], rest: 90, part: "Glutes", items: [[["Glute bridge", "Kettlebell swing", "Kettlebell swing, heavy"], [10, 10, 8]], [["Standing broad jump, step back", "Standing broad jump", "Double broad jump"], [3, 4, 4]]] },
    ],
    cool: PLYO_COOL,
  },

  // ---------- SEATED & ADAPTIVE: chair or wheelchair ----------
  {
    key: "seated-upper", cat: "adaptive", also: ["strength"], seated: true, name: "Seated Upper Body", focus: "Chest, Back, Shoulders, Arms", equipment: "Band or light dumbbells", gear: "home", impact: "low",
    format: "Strength", fig: "1760", parts: ["Chest", "Back", "Shoulders", "Arms"],
    desc: "A full upper-body strength workout, all sitting. Sit tall, brace your core, and move slow and steady.",
    prep: SEATED_PREP,
    blocks: [{ name: "Push & Pull", rounds: [2, 3, 3], rest: 60, part: "Full body", items: [[["Seated band chest press", "Seated band chest press", "Seated dumbbell chest press"], [12, 12, 10]], [["Seated band row", "Seated band row", "Seated one-arm dumbbell row"], [12, 12, 10], "Squeeze your shoulder blades together"], [["Seated dumbbell press · 2 × 5 lb", "Seated dumbbell press · 2 × 10 lb", "Seated dumbbell press · 2 × 20 lb"], [10, 10, 8]], [["Seated dumbbell curl · 5 lb", "Seated dumbbell curl · 10 lb", "Seated hammer curl · 20 lb"], [12, 12, 10]], [["Seated overhead triceps extension · 5 lb", "Seated overhead triceps extension · 10 lb", "Seated overhead triceps extension · 20 lb"], [12, 12, 10]]] }],
    cool: SEATED_COOL,
  },
  {
    key: "seated-cardio", cat: "adaptive", also: ["cardio"], seated: true, name: "Seated Cardio", focus: "Heart Rate, Arms, Core", equipment: "None", gear: "none", impact: "low",
    format: "Intervals", fig: "1160", parts: ["Full body"],
    desc: "Get your heart going without standing up. Move as fast as feels good; slow down any time.",
    prep: SEATED_PREP,
    blocks: [{ name: "Rounds", rounds: [2, 3, 4], rest: 30, part: "HIIT", items: [["Seated punches, fast", ["30s", "40s", "45s"]], ["Seated arm jacks", ["30s", "40s", "45s"], "Arms out and up, like a jumping jack"], ["Seated torso twist, quick", ["30s", "40s", "45s"]], ["Seated overhead reach, alternating", ["30s", "40s", "45s"]], ["Seated marching, if you can", ["30s", "30s", "40s"], "Skip it or keep pumping your arms"]] }],
    cool: SEATED_COOL,
  },
  {
    key: "seated-core", cat: "adaptive", also: ["pilates"], seated: true, name: "Seated Core", focus: "Core, Posture, Balance", equipment: "Band (optional)", gear: "none", impact: "low",
    format: "Strength", fig: "3544", parts: ["Core"],
    desc: "A strong core helps every transfer, push and reach. All sitting, all controlled.",
    prep: SEATED_PREP,
    blocks: [{ name: "Core", rounds: [2, 3, 3], rest: 45, part: "Core", items: [["Seated lean-back hold", ["15s", "25s", "35s"], "Lean back a little, chest up, hold"], ["Seated side bend", [10, 12, 15], "Each side, reach long"], [["Seated twist", "Seated twist with a weight", "Seated band anti-rotation press"], [8, 10, 10], "Each side"], ["Seated knee lift, if you can", [8, 10, 12], "Each side. Or squeeze your belly in and hold"], ["Seated forward lean and back", [8, 10, 12], "Slow, back straight"]] }],
    cool: SEATED_COOL,
  },
  {
    key: "seated-boxing", cat: "adaptive", also: ["cardio", "hiit"], seated: true, name: "Seated Boxing", focus: "Cardio, Shoulders, Core", equipment: "None", gear: "none", impact: "low",
    format: "Rounds", fig: "2612", parts: ["Shoulders", "Core"],
    desc: "Throw punches in rounds, just like a boxer. Turn your body into each punch for more power and more core.",
    prep: SEATED_PREP,
    blocks: [{ name: "Rounds", rounds: [3, 4, 5], rest: 30, part: "HIIT", items: [["Jab-cross", ["30s", "40s", "45s"]], ["Hooks, turn with them", ["30s", "40s", "45s"]], ["Uppercuts", ["30s", "40s", "45s"]], ["Speed bag circles", ["20s", "30s", "30s"]]] }],
    cool: SEATED_COOL,
  },
  {
    key: "seated-stretch", cat: "adaptive", also: ["mobility", "lowimpact"], seated: true, name: "Seated Stretch & Mobility", focus: "Neck, Shoulders, Spine, Wrists", equipment: "None", gear: "none", impact: "low",
    format: "Follow along", fig: "3013", parts: ["Full body"],
    desc: "Loosen everything up from your chair. Great on a rest day, after a long day sitting, or before any workout.",
    prep: [],
    blocks: [{ name: "Stretch", rounds: [1, 1, 2], rest: 0, part: "Full body", items: [["Seated neck tilts", "30s", "Each side, gentle"], ["Seated shoulder rolls", "30s"], ["Seated cat-cow", 8, "Round your back, then lift your chest"], ["Seated chest opener", "30s"], ["Wrist circles", "30s", "Both ways"], ["Seated twist", "30s", "Each side"], ["Ankle circles, if you can", "30s", "Each side"]] }],
    cool: [SEATED_BREATHE],
  },
  {
    key: "seated-full", cat: "adaptive", also: ["strength"], seated: true, name: "Chair Strength", focus: "Total Body Strength", equipment: "Chair, Band or light dumbbells", gear: "home", impact: "low",
    format: "Circuit", fig: "1760", parts: ["Full body"],
    desc: "A full workout from a chair. Stand up between exercises only if you want to. Every exercise works sitting down.",
    prep: SEATED_PREP,
    blocks: [{ name: "Circuit", rounds: [2, 3, 3], rest: 60, part: "Full body", items: [["Seated band pull-apart", [12, 15, 15]], [["Seated lateral raise · 3 lb", "Seated lateral raise · 5 lb", "Seated lateral raise · 10 lb"], [10, 12, 12]], [["Seated band chest press", "Seated dumbbell chest press", "Seated dumbbell chest press, slow down"], [12, 10, 10]], ["Seated leg extension, if you can", [10, 12, 15], "Each side. Or seated band row"], [["Sit to stand, if you can", "Sit to stand", "Sit to stand, slow down"], [6, 10, 12], "Or seated forward lean and back"]] }],
    cool: SEATED_COOL,
  },
];
