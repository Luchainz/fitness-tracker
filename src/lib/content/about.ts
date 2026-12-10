// What a category or body part is, opened up (owner, Dec 10: "clear descriptions of all categories when they're
// opened, so people know what they're doing"). What it is, what a session looks like, who it's for.
export type About = { what: string; session: string; good: string };

export const CATEGORY_ABOUT: Record<string, About> = {
  hiit: {
    what: "HIIT means high-intensity interval training: short bursts of hard work with short rests in between.",
    session: "A warm-up, then rounds like 40 seconds on, 20 seconds off, or every minute on the minute (EMOM: do the reps as the minute starts, rest for what's left). 15–30 minutes, then a cooldown.",
    good: "Burning calories and building fitness when you're short on time. Low-impact versions skip the jumping.",
  },
  strength: {
    what: "Getting stronger with what you have at home or in a small space: dumbbells, kettlebells, bands, dip bars or just your body.",
    session: "A warm-up, then 2–4 sections of 2–3 moves each. You do a set, rest, and repeat for the rounds shown. 25–45 minutes.",
    good: "Building muscle and strength without a full gym. Every move has an easier and a harder version for your level.",
  },
  gym: {
    what: "Training with full gym equipment: barbells, squat racks, cable machines and weight machines.",
    session: "A warm-up, then a main lift (heavier, fewer reps, longer rest) and 2–3 supporting moves. 40–60 minutes.",
    good: "Lifting heavier over time and training each muscle with the right machine. New to the gym? Machines are a safe place to start.",
  },
  running: {
    what: "Run and walk plans, from your first run to faster miles, plus strength work that keeps runners healthy.",
    session: "A walking warm-up, then runs or run-walk intervals at the pace shown (easy means you can still talk), then a walk and stretch.",
    good: "Heart and lung fitness, endurance and clearing your head. Beginners run and walk in turns.",
  },
  cross: {
    what: "Mixed athletic training: boxing and kickboxing combos, agility drills, carries and conditioning.",
    session: "A warm-up, then rounds of different skills (punch combos, footwork, full-body moves), each with a set time and short rest. 20–40 minutes.",
    good: "Coordination, speed and fitness at once, and a break from the usual sets and reps.",
  },
  yoga: {
    what: "Flowing from one pose to the next with your breath, for strength, balance and calm.",
    session: "Poses held for a few breaths or a set time, moving slowly between them, ending lying down to relax. 10–40 minutes.",
    good: "Flexibility, balance, stress relief and a stronger core. A mat is all you need.",
  },
  pilates: {
    what: "Slow, controlled mat exercises that work your deep core, glutes and the muscles that hold your posture.",
    session: "Small, precise moves done slowly for the reps shown, breathing out on the hard part. Quality over speed. 15–35 minutes.",
    good: "A strong middle, better posture and a healthier back. Gentle on the joints.",
  },
  mobility: {
    what: "Moving your joints through their full range and helping your body recover, including comeback plans after an injury.",
    session: "Easy stretches and gentle movements, each held or repeated slowly. Nothing should hurt. 10–25 minutes.",
    good: "Rest days, stiffness from sitting, feeling loose before or after training, and rebuilding after a strain.",
  },
};

export const PART_ABOUT: Record<string, About> = {
  Chest: { what: "Your pecs: the muscles that push things away from you.", session: "Push-ups, presses (dumbbell, barbell or machine) and flys. Most use your shoulders and triceps too.", good: "Pushing strength and a stronger upper body. Pair it with back work to keep your shoulders healthy." },
  Back: { what: "Your lats, upper back and the muscles along your spine: everything that pulls.", session: "Rows, pull-downs and pull-ups, plus hinges for the lower back.", good: "Posture, pulling strength and balancing out chest work." },
  Shoulders: { what: "Your delts: front, side and back, which lift your arms in every direction.", session: "Overhead presses, raises to the front and side, and rear-delt moves like face pulls.", good: "Broader shoulders and healthier joints for every pressing move." },
  Arms: { what: "Biceps (front, bend your elbow), triceps (back, straighten it) and forearms (grip).", session: "Curls, extensions, dips and close-grip push-ups, often paired: one for the front, one for the back.", good: "Stronger, bigger arms and a better grip for everything else." },
  Legs: { what: "Quads (front of the thigh), hamstrings (back) and calves.", session: "Squats, lunges, hinges like deadlifts, and calf raises. One-leg moves are done on each side: left, then right.", good: "Strength for daily life and sport. Big muscles, so they burn a lot of energy." },
  Glutes: { what: "The muscles of your bum: the strongest in your body, they drive your hips.", session: "Bridges, hip thrusts, kickbacks and side moves with a band. Squeeze at the top of each rep.", good: "Hip strength, a healthier lower back, and running and jumping power." },
  Core: { what: "Your abs, obliques (the sides) and the deep muscles that brace your middle.", session: "Planks and holds (timed), crunches and leg raises (reps), and twists for the sides.", good: "A stable middle that protects your back on every lift. Abs show when body fat is low; training them makes them strong." },
  "Full body": { what: "Every major muscle group in one workout.", session: "A mix of a push, a pull, a leg move and a core move, often as a circuit.", good: "Training 2–3 times a week, or when you want one workout to cover everything." },
};
