// Copied from the design board docs/design/Programs.dc.html (the spec says its data and rules live there).
// Edit the board and this file together.
// Each slot is a ladder: [beginner, intermediate, advanced]
export const L: Record<string, [string, string, string]> = {
  squat: ['Goblet squat · 15 lb dumbbell', 'Dumbbell front squat · 2 × 25 lb', 'Barbell back squat · 95 lb'],
  press: ['Incline push-up', 'Dumbbell bench press · 2 × 20 lb', 'Barbell bench press · 95 lb'],
  ohp: ['Seated dumbbell press · 2 × 10 lb', 'Standing dumbbell press · 2 × 20 lb', 'Push press · 65 lb'],
  raise: ['Lateral raise · 5 lb', 'Lateral raise · 12 lb', 'Cable lateral raise · 15 lb'],
  tri: ['Bench dip', 'Triceps pushdown · 30 lb', 'Weighted dip · +25 lb'],
  row: ['Band row', 'One-arm dumbbell row · 25 lb', 'Barbell row · 85 lb'],
  vpull: ['Lat pulldown · 50 lb', 'Assisted pull-up', 'Pull-up'],
  rear: ['Band pull-apart', 'Face pull · 30 lb', 'Rear-delt fly · 15 lb'],
  curl: ['Dumbbell curl · 10 lb', 'Hammer curl · 20 lb', 'Barbell curl · 50 lb'],
  hinge: ['Glute bridge', 'Dumbbell RDL · 2 × 25 lb', 'Barbell deadlift · 135 lb'],
  lunge: ['Split squat', 'Walking lunge · 2 × 15 lb', 'Bulgarian split squat · 2 × 30 lb'],
  calf: ['Calf raise', 'Single-leg calf raise', 'Weighted calf raise · 45 lb'],
  core: ['Dead bug', 'Plank · 45 s', 'Hanging knee raise'],
  h1: ['Jumping jacks', 'Burpees', 'Burpee tuck jumps'],
  h2: ['Bodyweight squat', 'Jump squat', 'Kettlebell swing · 35 lb'],
  h3: ['Step-back mountain climber', 'Mountain climbers', 'Plank jack + climber'],
  h4: ['March in place', 'High knees', 'Sprint in place'],
  h5: ['Reverse lunge', 'Jump lunge', 'Skater jumps'],
  p1: ['The hundred, knees bent', 'The hundred', 'The hundred, legs low'],
  p2: ['Half roll-back', 'Roll-up', 'Teaser'],
  p3: ['Single-leg stretch', 'Double-leg stretch', 'Criss-cross'],
  p4: ['Side-lying leg lifts', 'Side kick series', 'Side plank leg lift'],
  p5: ['Swimming, arms only', 'Swimming', 'Swimming + leg pull'],
  y1: ['Cat-cow', 'Sun salutation A', 'Sun salutation B'],
  y2: ['Low lunge', 'Warrior II', 'Warrior III'],
  y3: ['Child’s pose', 'Down dog', 'Crow pose'],
  y4: ['Supine twist', 'Pigeon', 'Lizard + twist'],
  b1: ['Jump rope · 3 × 1 min', 'Jump rope · 4 × 2 min', 'Jump rope · 5 × 3 min'],
  b2: ['Shadowbox: jab-cross', 'Shadowbox: 1-2-3 combos', 'Shadowbox: slips + rolls'],
  b3: ['Bag: jab-cross', 'Bag: 1-2-hook', 'Bag: 6-punch combos'],
  b4: ['Kicks on pads: round kick', 'Punch-kick combos', 'Switch kicks + knees'],
  rec: ['Easy walk · 20 min', 'Easy bike · 20 min', 'Easy row · 20 min'],
  mob: ['Hip flexor stretch', 'Hip flexor + hamstring flow', 'Full mobility flow · 20 min'],
  // Not in any program by default: suggestions for swaps and adds
  fly: ['Band chest fly', 'Dumbbell fly · 15 lb', 'Cable fly · 25 lb'],
  pushup: ['Knee push-up', 'Push-up', 'Decline push-up'],
  arnold: ['Band shoulder press', 'Arnold press · 15 lb', 'Arnold press · 30 lb'],
  chin: ['Band-assisted chin-up', 'Negative chin-up', 'Chin-up'],
  shrug: ['Band shrug', 'Dumbbell shrug · 30 lb', 'Barbell shrug · 135 lb'],
  hammer: ['Band hammer curl', 'Hammer curl · 20 lb', 'Cable rope curl · 40 lb'],
  skull: ['Overhead band extension', 'Overhead dumbbell extension · 20 lb', 'Skull crusher · 50 lb'],
  legpress: ['Leg press · 90 lb', 'Leg press · 180 lb', 'Leg press · 270 lb'],
  hipthrust: ['Glute bridge, feet raised', 'Dumbbell hip thrust · 40 lb', 'Barbell hip thrust · 135 lb'],
  stepup: ['Step-up, low box', 'Dumbbell step-up · 2 × 15 lb', 'Box jump'],
  legcurl: ['Swiss-ball leg curl', 'Lying leg curl · 40 lb', 'Nordic curl'],
  core2: ['Side plank · 20 s', 'Russian twist · 10 lb', 'Ab wheel rollout'],
  core3: ['Bird dog', 'Bicycle crunch', 'Hanging leg raise'],
  cardio1: ['Brisk walk · 10 min', 'Bike intervals · 10 min', 'Rower sprints · 8 × 30 s'],
  y5: ['Seated forward fold', 'Bridge pose', 'Wheel pose'],
};
export const MUSCLE: Record<string, string> = { press: 'Chest', fly: 'Chest', pushup: 'Chest', ohp: 'Shoulders', raise: 'Shoulders', arnold: 'Shoulders', rear: 'Shoulders', shrug: 'Back',
  row: 'Back', vpull: 'Back', chin: 'Back', curl: 'Arms', hammer: 'Arms', tri: 'Arms', skull: 'Arms',
  squat: 'Legs', lunge: 'Legs', calf: 'Legs', legpress: 'Legs', stepup: 'Legs', legcurl: 'Legs', hinge: 'Glutes', hipthrust: 'Glutes',
  core: 'Core', core2: 'Core', core3: 'Core', p1: 'Core', p2: 'Core', p3: 'Core', p5: 'Core', p4: 'Glutes',
  h1: 'Cardio', h2: 'Cardio', h3: 'Cardio', h4: 'Cardio', h5: 'Cardio', b1: 'Cardio', b2: 'Cardio', b3: 'Cardio', b4: 'Cardio', rec: 'Cardio', cardio1: 'Cardio',
  y1: 'Mobility', y2: 'Mobility', y3: 'Mobility', y4: 'Mobility', y5: 'Mobility', mob: 'Mobility' };
export const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Glutes', 'Core', 'Cardio', 'Mobility'];
export const DAYS: Record<string, string[]> = {
  'Push day': ['press', 'ohp', 'raise', 'tri'], 'Pull day': ['row', 'vpull', 'rear', 'curl'], 'Leg day': ['squat', 'hinge', 'lunge', 'calf'],
  'Upper body': ['press', 'row', 'ohp', 'vpull'], 'Lower body': ['squat', 'hinge', 'lunge', 'core'], 'Full body': ['squat', 'press', 'row', 'hinge', 'core'],
  'HIIT A': ['h1', 'h2', 'h3', 'h4'], 'HIIT B': ['h5', 'h3', 'h2', 'h1'], 'Pilates': ['p1', 'p2', 'p3', 'p4', 'p5'], 'Flow': ['y1', 'y2', 'y3', 'y4'],
  // Glutes & tone (owner, Dec 12, round 24): two glute days and an upper-body tone day.
  'Glutes & hamstrings': ['hipthrust', 'hinge', 'legcurl', 'p4'], 'Upper tone': ['curl', 'tri', 'raise', 'row', 'core'], 'Glutes & quads': ['squat', 'stepup', 'lunge', 'hipthrust', 'calf'],
  'Boxing': ['b1', 'b2', 'b3', 'core'], 'Kickboxing': ['b1', 'b4', 'b3', 'core'], 'Recovery': ['rec', 'mob'],
};
export const KINDS: Record<string, { name: string; cyc: string[]; gear: string; color: string; type: "lift" | "hiit" | "mat" | "box"; icon: string }> = {
  ppl: { name: 'Push / Pull / Legs', cyc: ['Push day', 'Pull day', 'Leg day'], gear: 'dumbbells, bands, then a barbell', color: '#5BA8FF', type: 'lift', icon: 'M4 8h13l-3-3M20 16H7l3 3' },
  ul: { name: 'Upper / Lower', cyc: ['Upper body', 'Lower body'], gear: 'dumbbells, cable or bands, barbell later', color: '#5BA8FF', type: 'lift', icon: 'M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5' },
  full: { name: 'Full body', cyc: ['Full body'], gear: 'dumbbells, a mat', color: '#A98BFF', type: 'lift', icon: 'M12 6a2 2 0 1 0 0-.01M6 9h12M12 9v5M8 21l4-7 4 7' },
  hiit: { name: 'HIIT', cyc: ['HIIT A', 'HIIT B'], gear: 'none, a kettlebell later', color: '#FF9F43', type: 'hiit', icon: 'M13 2L4 14h7l-1 8 9-12h-7z' },
  pilates: { name: 'Pilates', cyc: ['Pilates'], gear: 'a mat, a band or ring later', color: '#F38BD4', type: 'mat', icon: 'M12 6a2 2 0 1 0 0-.01M3 19h18M6 16c2-5 10-5 12 0' },
  yoga: { name: 'Yoga + stretch', cyc: ['Flow'], gear: 'a mat, a block if you have one', color: '#4FE0C2', type: 'mat', icon: 'M12 20c-4 0-8-3-9-7 4 0 7 2 9 7zm0 0c4 0 8-3 9-7-4 0-7 2-9 7zm0 0c-2-3-2-9 0-14 2 5 2 11 0 14z' },
  glute: { name: 'Glutes & tone', cyc: ['Glutes & hamstrings', 'Upper tone', 'Glutes & quads'], gear: 'dumbbells and a mini band, a barbell later', color: '#F38BD4', type: 'lift', icon: 'M12 6a2 2 0 1 0 0-.01M8 21l1-7h6l1 7M7 11c2 2 8 2 10 0' },
  box: { name: 'Boxing', cyc: ['Boxing', 'Kickboxing'], gear: 'gloves, wraps, a rope; a bag or pads', color: '#FF5A4E', type: 'box', icon: 'M7 10V7a4 4 0 0 1 8 0v1h1a3 3 0 0 1 3 3v3a6 6 0 0 1-6 6h-3a3 3 0 0 1-3-3zM7 13h6' },
};
export const SCHEME: Record<"lift" | "hiit" | "mat" | "box", [string, string, string]> = {
  lift: ['3 sets × 10–12 · rest 90 s · learn the exercise', '4 sets × 8–10 · rest 75 s', '5 sets × 5–8 · rest 2 min · heavy'],
  hiit: ['30 s on / 30 s off · 3 rounds', '40 s on / 20 s off · 4 rounds', '45 s on / 15 s off · 5 rounds'],
  mat: ['6–8 slow reps each · hold 20 s', '10 reps each · hold 30 s', '12 reps each · hold 45 s, add a band'],
  box: ['3 rounds × 2 min · 1 min rest', '5 rounds × 2 min · 1 min rest', '6 rounds × 3 min · 45 s rest'],
};
export const BODY: Record<string, string> = { any: '', ecto: ' Ectomorph plan: fewer, heavier sets and very little extra cardio.', meso: ' Mesomorph plan: mix heavy days and quicker days.', endo: ' Endomorph plan: shorter rests and a 10-min finisher.' };
export const WD: Record<number, string[]> = { 3: ['Mon', 'Wed', 'Fri'], 5: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'], 7: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
export const HARD = [1, 3, 5, 0, 2, 4, 6]; // which days go up a level first in a "between" week: Tue/Wed first, Mon last
export const LV: [string, string, string][] = [['Beginner', '#4FE0C2', '#10302A'], ['Intermediate', '#5BA8FF', '#16243A'], ['Advanced', '#FF9F43', '#3A250F']];
export const PRESETS: [string, string, number, number, number, string][] = [
  ['Push/Pull Foundations', 'ppl', 3, 0, 3, 'any'], ['Pilates Core Builder', 'pilates', 3, 0, 2, 'any'], ['HIIT Burn', 'hiit', 3, 1, 2, 'endo'],
  ['7-Day Strong', 'ppl', 7, 1, 4, 'meso'], ['Boxing Basics', 'box', 3, 0, 3, 'any'], ['Lean Gainer', 'ul', 5, 0, 4, 'ecto'],
  // Round 24 (owner: show a few, then View all): three more, added at the end so old links keep their number.
  ['Full-Body Basics', 'full', 3, 0, 4, 'any'], ['Yoga Flow Weeks', 'yoga', 3, 0, 3, 'any'], ['Upper/Lower Power', 'ul', 5, 2, 6, 'meso'],
  ['Glute & Legs Builder', 'glute', 3, 0, 6, 'any'], ['Glutes & Tone 5-Day', 'glute', 5, 1, 8, 'any'],
];
