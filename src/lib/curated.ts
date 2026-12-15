// Curated by Giddit (owner, Dec 15): the Workouts tab is 6 cards, one per kind of person or goal. A card opens its
// subcategories; each subcategory holds exactly 3 one-day workouts (never more, so nobody is overloaded). Every workout
// can be extended from 1 day up to 3 months (lib/extend.ts). Body parts, muscle groups and the rest of the library
// stay behind the scenes: search, Build my own and Giddit use them.
// "Booty" is said once (the Booty Builder group); everywhere else it is Glutes (owner, Dec 15).
// Owner, Dec 15: wheelchair and seated workouts are off the curated page for now (they stay in the library).
import { libWorkout, type LibWorkout } from "./library";

export type CuratedKey = "quick" | "women" | "men" | "athlete" | "rehab" | "stretch" | "cardio";
export type Sub = { key: string; name: string; line: string; workouts: [string, string, string]; /** sisters that balance it in a 5-day week */ balance?: [string, string] };
export type Curated = { key: CuratedKey; name: string; line: string; icon: string; color: string; from: string; to: string; flavor: "build" | "rehab" | "stretch"; subs: Sub[] };

export const CURATED: Curated[] = [
  // Quick (owner, Dec 15): "get a quick workout in", 15 to 25 minutes, at the gym or at home. First, so it's easy to find.
  {
    key: "quick", name: "Quick Workouts", line: "15 to 25 minutes. Short on time? Get one in, gym or home.", icon: "hiit", color: "#FACC15", from: "#e8b80c", to: "#3d2e02", flavor: "build",
    subs: [
      { key: "upper", name: "Quick Upper", line: "Push-ups, dips, dumbbells: chest, triceps and biceps.", workouts: ["q-pushup-circuit", "q-dips-dumbbells", "q-gym-upper"], balance: ["lower", "full"] },
      { key: "lower", name: "Quick Legs", line: "Squats, lunges and glutes, with or without gear.", workouts: ["q-legs-bodyweight", "q-legs-dumbbells", "q-gym-legs"], balance: ["upper", "stretch"] },
      { key: "full", name: "Quick Full Body & Sweat", line: "Everything in one circuit, or a fast sweat.", workouts: ["q-full-dumbbell", "hiit-emom", "cross-jump-rope"], balance: ["upper", "lower"] },
      { key: "stretch", name: "Quick Stretch", line: "Just legs, just back, or head to toe.", workouts: ["yoga-runners", "yoga-back", "mob-daily-10"], balance: ["upper", "lower"] },
    ],
  },
  {
    key: "women", name: "Women's Focus", line: "Glutes, legs, tone and strength. Full workouts built for you.", icon: "women", color: "#F472B6", from: "#e062a4", to: "#481036", flavor: "build",
    subs: [
      { key: "booty-builder", name: "Booty Builder", line: "Grow and lift the glutes.", workouts: ["w-booty-machines", "glute-gym-builder", "glute-home-builder"], balance: ["arms-back", "pilates-yoga"] },
      { key: "booty-tone", name: "Glutes & Tone", line: "Glutes plus arms, abs or back in one session.", workouts: ["w-booty-arms", "w-booty-abs", "w-booty-back"], balance: ["leg-day", "pilates-yoga"] },
      { key: "tone-strength", name: "Tone & Strength", line: "Dumbbells, kettlebells, abs and quads. Light, moderate or heavy.", workouts: ["str-db-total", "w-kb-strength", "w-quads-core"], balance: ["booty-builder", "pilates-yoga"] },
      { key: "leg-day", name: "Leg Day", line: "The leg machines you love, plus squats and holds.", workouts: ["w-quad-day", "w-ham-calves", "gym-leg-machines"], balance: ["arms-back", "booty-tone"] },
      { key: "arms-back", name: "Arms, Shoulders & Back", line: "Light dumbbells, assisted pull-ups and sit-ups.", workouts: ["tone-arms-shoulders", "w-pullup-starter", "w-upper-situps"], balance: ["leg-day", "pilates-yoga"] },
      { key: "pilates-yoga", name: "Pilates, Yoga & Stretch", line: "Planks, light kettlebell flows and long stretches.", workouts: ["pil-glutes-core", "w-yoga-sculpt", "tone-stretch-flow"], balance: ["booty-builder", "tone-strength"] },
    ],
  },
  {
    key: "men", name: "Men's Focus", line: "Build muscle and keep the strength. Weights that climb over time.", icon: "strength", color: "#A8E030", from: "#8fc21f", to: "#1a2806", flavor: "build",
    subs: [
      { key: "chest", name: "Chest Day", line: "Presses, flys, dips and supersets.", workouts: ["m-chest-wreck", "m-chest-arms", "gym-chest-shoulders"], balance: ["back", "legs"] },
      { key: "arms-shoulders", name: "Arms & Shoulders", line: "Curls, extensions and boulder shoulders.", workouts: ["m-arm-pump", "m-boulder-shoulders", "gym-cable-arms"], balance: ["legs", "back"] },
      { key: "back", name: "Back & Pull", line: "Pulldowns, rows and your first (or next) pull-up.", workouts: ["gym-cable-back", "gym-pull-day", "m-pullup-builder"], balance: ["chest", "legs"] },
      { key: "legs", name: "Leg Day", line: "Squat, hinge and machines.", workouts: ["gym-legs", "gym-leg-machines", "str-lower-glutes"], balance: ["chest", "back"] },
      { key: "full", name: "Full Body Strength", line: "The big basics, with dumbbells or a full gym.", workouts: ["gym-total-volume", "str-full-body-db", "gym-home-total"], balance: ["chest", "legs"] },
    ],
  },
  {
    key: "athlete", name: "Athlete", line: "For every athlete, any sport: jumps, ball slams, speed and strength.", icon: "athletic", color: "#B07CFF", from: "#9a68ee", to: "#260d4f", flavor: "build",
    subs: [
      { key: "sports", name: "Sports Conditioning", line: "Hand-eye, balance, arms and legs: every muscle, like a team practice.", workouts: ["a-game-ready", "a-hand-eye", "a-court-field"], balance: ["strength", "power"] },
      { key: "power", name: "Power & Plyo", line: "Jump higher, slam and throw harder, land safe. Basketball, football, baseball, any sport.", workouts: ["plyo-basics", "plyo-lower-power", "plyo-upper"], balance: ["strength", "speed"] },
      { key: "single-leg", name: "Single-Leg & Agility", line: "One-leg jumps, bounds and quick feet.", workouts: ["a-single-leg", "plyo-agility", "cross-agility"], balance: ["strength", "hiit-weights"] },
      { key: "hiit-weights", name: "HIIT + Weights", line: "Lift, then move fast. Sweat and strength.", workouts: ["plyo-contrast", "hiit-kettlebell", "hiit-db-complex"], balance: ["power", "speed"] },
      { key: "speed", name: "Speed & Conditioning", line: "Sprints, hills, ropes and sleds.", workouts: ["track-sprint-starts", "run-hills", "cross-ropes"], balance: ["strength", "power"] },
      { key: "strength", name: "Athlete Strength", line: "Strong legs, strong back, strong everything.", workouts: ["tmpl-gym-athletic", "track-strength", "cross-athletic"], balance: ["power", "single-leg"] },
    ],
  },
  {
    key: "rehab", name: "Rehab & Recovery", line: "Coming back from an injury? Strengthen and stretch, the way a PT would.", icon: "lowimpact", color: "#D9BC8C", from: "#c4a677", to: "#3a2c18", flavor: "rehab",
    subs: [
      { key: "lower", name: "Lower-Body Rebuild", line: "Hamstring, knee or ankle.", workouts: ["rehab-hamstring", "rehab-knee", "rehab-ankle"], balance: ["gym-rehab", "mobility"] },
      { key: "upper", name: "Upper-Body Rebuild", line: "Shoulder, neck, wrist or elbow.", workouts: ["rehab-shoulder", "rehab-neck", "rehab-wrist-elbow"], balance: ["back-hips", "mobility"] },
      { key: "back-hips", name: "Back & Hips", line: "Lower back, hips and groin.", workouts: ["rehab-low-back", "rehab-hip-groin", "pil-back-care"], balance: ["mobility", "lower"] },
      { key: "gym-rehab", name: "Gym Rehab", line: "Light machines, cables and a safe return to jumping.", workouts: ["r-light-legs", "r-cable-shoulders", "r-return-jump"], balance: ["lower", "mobility"] },
      { key: "mobility", name: "Mobility & Recovery", line: "Loosen up, roll out and recover.", workouts: ["mob-daily-10", "mob-foam-roll", "mob-recovery"], balance: ["back-hips", "lower"] },
    ],
  },
  {
    key: "stretch", name: "Stretch, Yoga & Pilates", line: "For everybody, guys included. Move better, feel better.", icon: "yoga", color: "#2CC9B0", from: "#22b39c", to: "#03362f", flavor: "stretch",
    subs: [
      { key: "stretch", name: "Stretch & Mobility", line: "Full-body stretch, desk reset, deep stretch.", workouts: ["mob-full-stretch", "mob-desk", "yoga-yin"], balance: ["yoga", "pilates"] },
      { key: "yoga", name: "Yoga", line: "Morning flow, strength and balance, wind down.", workouts: ["yoga-morning", "yoga-strength", "yoga-wind-down"], balance: ["pilates", "lifters"] },
      { key: "pilates", name: "Pilates", line: "Core, abs and full-body control on the mat.", workouts: ["pil-core-foundations", "pil-abs", "pil-full-body"], balance: ["yoga", "stretch"] },
      { key: "lifters", name: "For Lifters & Athletes", line: "Hips, shoulders and a proper warm-up.", workouts: ["mob-hips-back", "mob-shoulders", "mob-dynamic-warmup"], balance: ["yoga", "stretch"] },
    ],
  },
  {
    key: "cardio", name: "Cardio & Conditioning", line: "Cross training, boxing, jump rope, HIIT and running.", icon: "cross", color: "#FF7A3D", from: "#f0703a", to: "#4a1606", flavor: "build",
    subs: [
      { key: "cross", name: "Cross Training", line: "Boot camp, kettlebells and AMRAPs.", workouts: ["cross-bootcamp", "cross-kettlebell", "cross-amrap"], balance: ["hiit", "running"] },
      { key: "boxing", name: "Boxing & Jump Rope", line: "Rounds, bag work and rope skills.", workouts: ["cross-boxing", "cross-heavy-bag", "cross-jump-rope"], balance: ["cross", "running"] },
      { key: "hiit", name: "HIIT", line: "Big sweat, little time.", workouts: ["hiit-20-sweat", "hiit-tabata", "hiit-low-impact"], balance: ["cross", "steady"] },
      { key: "running", name: "Running & Track", line: "Strides, fartlek and track drills.", workouts: ["run-strides", "run-fartlek", "run-drills"], balance: ["cross", "steady"] },
      { key: "steady", name: "Steady Cardio", line: "Walk, jog, row or bike at an easy pace.", workouts: ["run-walk-starter", "run-easy", "cross-engine"], balance: ["hiit", "boxing"] },
    ],
  },
];

export const curated = (k: string) => CURATED.find((c) => c.key === k);
export const subOf = (c: Curated, k: string) => c.subs.find((s) => s.key === k);
export const subWorkouts = (s: Sub): LibWorkout[] => s.workouts.map((k) => libWorkout(k)).filter((w): w is LibWorkout => !!w);

/** Where a ready-made workout sits in the curated list (its first home), if it does. */
export function homeOf(key: string): { c: Curated; s: Sub } | null {
  for (const c of CURATED) for (const s of c.subs) if (s.workouts.includes(key)) return { c, s };
  return null;
}

/** The curated card a workout belongs to, for its colour everywhere it shows up (owner, Dec 15: "keep it uniform":
 *  a Women's Focus workout is pink on its card, in lists, on Home). First match wins. */
export function curatedOf(key?: string | null): Curated | undefined {
  if (!key) return undefined;
  return CURATED.find((c) => c.subs.some((s) => s.workouts.includes(key)));
}
