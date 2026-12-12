// Rebuild after an injury (owner, Dec 9): Mobility & Recovery also covers physical-therapy-style comeback work
// for the areas people hurt most. Each workout is a 3-phase return plan, picked with the Level button:
//   Beginner = phase 1, calm & protect (gentle range of motion, isometric holds: press without moving),
//   Intermediate = phase 2, rebuild strength (slow, controlled, especially the lowering part),
//   Advanced = phase 3, back to full speed (heavier, single-leg, faster, sport-like).
// General principles from physiotherapy return-to-activity practice; NOT a diagnosis or a substitute for one.
// Every workout carries the pain rules and a check-with-a-professional line.
import type { LibItem, LibWorkout } from "./library";

const RULES = "Pick your phase with the Level button: Beginner = calm & protect, Intermediate = rebuild, Advanced = back to full speed. Pain up to 3 out of 10 that settles by the next morning is okay; sharp pain, swelling, or the joint giving way means stop and step back a phase. Check with a doctor or physio first, especially after a recent or serious injury.";
const WALK: LibItem = ["Brisk walk", "5min", "Or an easy bike: get warm first"];
const BREATHE: LibItem = ["Deep breathing, lying down", "60s", "In through the nose for 4, out for 6"];

export const REHAB: LibWorkout[] = [
  {
    key: "rehab-hamstring", cat: "lowimpact", also: ["mobility"], name: "Rebuild: Hamstring", focus: "Hamstring strain, old or new", equipment: "Mat, Sliders or a towel, Dumbbells (phase 2+)", gear: "home", impact: "low",
    format: "3 phases", fig: "custom-sliding-leg-curl", parts: ["Legs", "Glutes"],
    desc: `For a healing or old hamstring strain, including one that keeps coming back. Hamstrings re-injure most often when they're strong when short but weak when long, so this builds strength at long lengths and on the way down. ${RULES}`,
    prep: [WALK, ["Leg swings", 8, "Small and easy; only as high as is comfortable"]],
    blocks: [
      { name: "Wake it up", rounds: [2, 3, 3], rest: 45, part: "Glutes", items: [
        [["Heel dig hold", "Low glute bridge on floor", "Single-leg glute bridge"], ["30s", 12, 10], "Phase 1: press the heel into the floor, gently, and hold"],
        [["Isometric bridge hold", "Isometric bridge hold", "Single-leg bridge, leg extended"], ["20s", "40s", 8], "Each side for one-leg versions"],
      ] },
      { name: "Rebuild at long length", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [
        [["Glider", "Glider", "Diver"], [6, 8, 10], "Slow and controlled, each side"],
        [["Extender", "Sliding leg curl", "Nordic curl"], [8, 8, 5], "Lower slowly: 3–5 s on the way down"],
        [["Hip hinge with a broomstick", "Dumbbell romanian deadlift", "Dumbbell romanian deadlift"], [10, 10, 8], "Push the hips back, flat back, feel the stretch"],
      ] },
      { name: "Back to speed", rounds: [1, 1, 2], rest: 60, part: "Full body", items: [
        [["Brisk walk", "A-skips", "Strides"], ["2min", "30s", 4], "Phase 3: strides build to about 80% speed, walk back"],
      ] },
    ],
    cool: [["Hamstring stretch", "30s", "Each side; a gentle pull, never pain"], BREATHE],
  },
  {
    key: "rehab-knee", cat: "lowimpact", also: ["mobility"], name: "Rebuild: Knee & Quads", focus: "Knee pain, sprains, after surgery (once cleared)", equipment: "Mat, Band, Step, Wall", gear: "home", impact: "low",
    format: "3 phases", fig: "0585", parts: ["Legs"],
    desc: `Gets the thigh muscles that protect the knee firing again, then rebuilds strength and control on one leg. ${RULES}`,
    prep: [WALK, ["Heel slides", 10, "Lying down, slide the heel in and out as far as is comfortable"]],
    blocks: [
      { name: "Switch the quads on", rounds: [2, 3, 3], rest: 45, part: "Legs", items: [
        [["Quad sets", "Straight leg raise", "Straight leg raise"], [10, 12, 15], "Tighten the front of the thigh hard; hold 5 s at the top"],
        [["Terminal knee extension with band", "Terminal knee extension with band", "Spanish squat hold"], [15, 15, "40s"], "Straighten the knee fully against the band"],
      ] },
      { name: "Rebuild", rounds: [2, 3, 3], rest: 60, part: "Legs", items: [
        [["Wall sit", "Wall sit", "Wall sit"], ["20s", "40s", "60s"], "Only as deep as is comfortable"],
        [["Step-up", "Step-down", "Step-down"], [10, 10, 10], "Each side. Step-down: lower slowly, knee over the middle toes"],
        [["Low glute bridge on floor", "Split squat", "Bulgarian split squat"], [12, 10, 8], "Each side for split squats"],
      ] },
      { name: "Control", rounds: [1, 2, 2], rest: 45, part: "Legs", items: [
        [["Single-leg balance", "Single-leg balance", "Single-leg hop and stick"], ["30s", "45s", 6], "Each side"],
      ] },
    ],
    cool: [["Quad stretch", "30s", "Each side"], ["Calf stretch on a wall", "30s", "Each side"]],
  },
  {
    key: "rehab-ankle", cat: "lowimpact", also: ["mobility"], name: "Rebuild: Ankle", focus: "Ankle sprains, weak or wobbly ankles", equipment: "Band, Towel, Step", gear: "home", impact: "low",
    format: "3 phases", fig: "0417", parts: ["Legs"],
    desc: `Range of motion first, then strength in every direction, then balance and hops so the ankle trusts itself again. Balance work is the part people skip, and it's the part that stops repeat sprains. ${RULES}`,
    prep: [["Ankle alphabet", "60s", "Draw the alphabet in the air with your big toe"], ["Ankle circles", "30s", "Each foot"]],
    blocks: [
      { name: "Range & strength", rounds: [2, 3, 3], rest: 45, part: "Legs", items: [
        [["Towel scrunches", "Band ankle 4-way", "Band ankle 4-way"], ["45s", 12, 15], "4-way: push up, down, in and out against the band"],
        [["Calf raise", "Calf raise", "Single-leg calf raise"], [12, 15, 12], "Slow down, 3 s; both feet first"],
        [["Tibialis raise", "Tibialis raise", "Tibialis raise"], [12, 15, 20]],
      ] },
      { name: "Balance", rounds: [2, 3, 3], rest: 30, part: "Legs", items: [
        [["Single-leg balance", "Single-leg balance", "Single-leg balance"], ["20s", "30s", "45s"], "Each side. Harder: eyes closed, or stand on a pillow"],
        [["Single-leg balance", "Single-leg squat to toe touch", "Single-leg hop and stick"], ["20s", 6, 8], "Each side"],
      ] },
    ],
    cool: [["Calf stretch on a wall", "30s", "Each side"], ["Knee-to-wall ankle stretch", 10, "Each side"]],
  },
  {
    key: "rehab-low-back", cat: "lowimpact", also: ["mobility"], name: "Rebuild: Lower Back", focus: "Achy or recovering lower back", equipment: "Mat", gear: "none", impact: "low",
    format: "3 phases", fig: "0276", parts: ["Back", "Core"],
    desc: `Moves the spine gently, then builds the 'big three' that steady it (curl-up, side plank, bird dog), then adds the hinge and carries you need in daily life. Most back pain eases with the right movement rather than rest. ${RULES}`,
    prep: [["Pelvic tilts", 10], ["Cat-cow", 8, "Small and slow"], ["Knee to chest", "30s", "Each side"]],
    blocks: [
      { name: "Steady the middle", rounds: [2, 3, 3], rest: 45, part: "Core", items: [
        [["McGill curl-up", "McGill curl-up", "McGill curl-up"], [5, 8, 10], "Hold each for 8–10 s; hands under your lower back"],
        [["Side plank", "Side plank", "Side plank"], ["10s", "20s", "30s"], "Each side; knees down in phase 1"],
        ["Bird dog", [6, 8, 10], "Each side, hold 5 s"],
      ] },
      { name: "Hips & hinge", rounds: [2, 3, 3], rest: 60, part: "Glutes", items: [
        [["Low glute bridge on floor", "Low glute bridge on floor", "Single-leg glute bridge"], [10, 12, 10]],
        [["Hip hinge with a broomstick", "Kettlebell deadlift", "Dumbbell romanian deadlift"], [10, 10, 8], "Flat back; push the hips back"],
        [["Dead bug", "Dead bug", "Farmer carry · 35 lb"], [8, 10, "40s"], "Phase 3: walk tall, don't lean"],
      ] },
    ],
    cool: [["Child's pose", "45s"], ["Supine twist", "30s", "Each side"], BREATHE],
  },
  {
    key: "rehab-shoulder", cat: "lowimpact", also: ["mobility"], name: "Rebuild: Shoulder", focus: "Shoulder pain, rotator cuff, after a dislocation (once cleared)", equipment: "Band, Light dumbbells, Wall", gear: "home", impact: "low",
    format: "3 phases", fig: "bc-cable-external-rotation", parts: ["Shoulders", "Back"],
    desc: `Gentle movement, then the small rotator cuff and shoulder-blade muscles that keep the joint centred, then pressing and pushing again. ${RULES}`,
    prep: [["Pendulum swings", "45s", "Lean on a table, let the arm hang and swing in small circles"], ["Shoulder rolls", 10]],
    blocks: [
      { name: "Move & hold", rounds: [2, 3, 3], rest: 45, part: "Shoulders", items: [
        [["Wall slides", "Wall slides", "Wall angels"], [8, 10, 10], "Only as high as is pain-free"],
        [["Isometric shoulder holds", "Side-lying external rotation", "Cable external rotation"], ["20s", 12, 12], "Phase 1: press gently into a wall in each direction for 20 s"],
        [["Scapular squeezes", "Band pull-apart", "Band pull-apart"], [10, 15, 15], "Squeeze the shoulder blades back and down"],
      ] },
      { name: "Rebuild", rounds: [1, 2, 3], rest: 60, part: "Shoulders", items: [
        [["Wall plank, hands on wall", "Push-up plus", "Push-up"], ["20s", 10, 10]],
        [["Band face pull", "Band face pull", "Cable face pull"], [12, 15, 15]],
        [["Dumbbell lateral raise", "Seated dumbbell press · 2 × 10 lb", "Dumbbell standing overhead press"], [10, 10, 8], "Light; phase 1 raise to shoulder height only"],
      ] },
    ],
    cool: [["Cross-body shoulder stretch", "30s", "Each side"], ["Sleeper stretch", "30s", "Each side, gentle"]],
  },
  {
    key: "rehab-hip-groin", cat: "lowimpact", also: ["mobility"], name: "Rebuild: Hip & Groin", focus: "Groin strains, tight or achy hips", equipment: "Mat, Small ball or pillow, Mini band", gear: "home", impact: "low",
    format: "3 phases", fig: "0597", parts: ["Glutes", "Legs"],
    desc: `Squeezes and side-lying work for the inner thigh (where groin strains happen), outer hip strength, then the Copenhagen plank, which is shown to cut groin injuries in sport. ${RULES}`,
    prep: [WALK, ["90/90 hip switch", "60s"]],
    blocks: [
      { name: "Inner & outer hip", rounds: [2, 3, 3], rest: 45, part: "Glutes", items: [
        [["Adductor squeeze", "Adductor squeeze", "Copenhagen plank"], ["20s", "30s", "20s"], "Squeeze a ball between the knees. Copenhagen: each side, knee on the bench first"],
        [["Clamshell", "Mini band side-lying clamshell", "Side plank leg lift"], [12, 15, 10], "Each side"],
        [["Inner thigh lift", "Inner thigh lift", "Inner thigh lift"], [10, 12, 15], "Each side"],
      ] },
      { name: "Rebuild", rounds: [1, 2, 3], rest: 60, part: "Legs", items: [
        [["Low glute bridge on floor", "Bridge with ball squeeze", "Single-leg glute bridge"], [12, 12, 10]],
        [["Mini band side walk", "Goddess squat", "Lateral shuffle"], [10, "30s", "30s"], "Each way"],
      ] },
    ],
    cool: [["Butterfly stretch", "45s", "Gentle"], ["Figure-4 stretch", "30s", "Each side"]],
  },
  {
    key: "rehab-neck", cat: "lowimpact", also: ["mobility"], name: "Rebuild: Neck & Upper Back", focus: "Stiff neck, desk posture, after whiplash (once cleared)", equipment: "Band", gear: "none", impact: "low",
    format: "3 phases", fig: "0993", parts: ["Back", "Shoulders"],
    desc: `Gentle neck movement and holds, then the upper back muscles that carry your head all day. ${RULES} See someone urgently for neck pain with numbness, weakness or after a fall or crash.`,
    prep: [["Chin tucks", 8], ["Shoulder rolls", 10]],
    blocks: [{ name: "Neck & upper back", rounds: [2, 2, 3], rest: 30, part: "Back", items: [
      [["Neck side stretch", "Isometric neck holds", "Isometric neck holds"], ["20s", "10s", "15s"], "Holds: press your head gently into your hand, front, back and sides; no movement"],
      ["Chin tucks", [8, 10, 12], "Hold 3 s"],
      [["Scapular squeezes", "Band pull-apart", "Band face pull"], [10, 15, 15]],
      ["Thread the needle", "30s", "Each side"],
      [["Wall angels", "Wall angels", "Wall angels"], [6, 10, 12]],
    ] }],
    cool: [["Chest stretch in a doorway", "30s", "Each side"], BREATHE],
  },
  {
    key: "rehab-wrist-elbow", cat: "lowimpact", also: ["mobility"], name: "Rebuild: Wrist & Elbow", focus: "Tennis / golfer's elbow, sore wrists", equipment: "Light dumbbell, Band or a towel", gear: "home", impact: "low",
    format: "3 phases", fig: "custom-dumbbell-reverse-curl", parts: ["Arms"],
    desc: `Stretches and holds first, then slow lowering work for the forearm tendons (the best-studied fix for tennis and golfer's elbow), then grip strength. ${RULES}`,
    prep: [["Wrist circles", "30s"], ["Grip squeeze", 10, "Squeeze a towel or soft ball, 3 s each"]],
    blocks: [
      { name: "Forearms", rounds: [2, 3, 3], rest: 45, part: "Arms", items: [
        [["Wrist flexor stretch", "Eccentric wrist extension", "Eccentric wrist extension"], ["30s", 12, 15], "Lower the weight slowly over 4 s; use the other hand to lift it back up"],
        [["Grip squeeze", "Hammer rotations", "Hammer rotations"], [10, 12, 15], "Rotations: hold a hammer or light dumbbell at one end, turn palm up and down slowly"],
        [["Wrist flexor stretch", "Dumbbell reverse curl", "Dumbbell reverse curl"], ["30s", 12, 12], "Light weight"],
      ] },
    ],
    cool: [["Wrist flexor stretch", "30s", "Each side"], ["Biceps stretch on a wall", "30s", "Each side"]],
  },
];
