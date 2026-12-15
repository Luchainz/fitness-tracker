// Copied from the design board docs/design/Plan.dc.html (the spec says its data and rules live there).
// Edit the board and this file together.
export const KINDS: [string, string, string][] = [
  ['ppl', 'Push / Pull / Legs', 'Split by movement'], ['ul', 'Upper / Lower', 'Top half, bottom half'], ['full', 'Full body', 'Everything, every day'],
  ['hiit', 'HIIT', 'Short and hard'], ['cardio', 'Cardio', 'Heart and lungs'], ['cross', 'Cross-training', 'Boxing, Pilates, stretch'], ['mix', 'A bit of everything', 'Lift + HIIT + boxing'],
];
export const TIPS: Record<string, string> = {
  ppl: 'Push day: chest, shoulders and triceps, the muscles that push things away. Pull day: back and biceps, the muscles that pull things in. Legs day: quads, hamstrings, glutes and calves. Each group rests while you train the others.',
  ul: 'Upper day trains chest, back, shoulders and arms. Lower day trains legs, glutes and core. Simple, and each half gets trained twice in 4 days.',
  full: 'Every workout hits your whole body with a few big exercises. Best for beginners and for 2–3 days a week.',
  hiit: 'Short bursts of hard work with short rests (like 40 s on, 20 s off). Great for fitness and burning energy in less time. Keep a rest day between hard sessions.',
  cardio: 'Steady and interval cardio: running, biking, rowing, rope. Builds your heart and lungs and helps with fat loss.',
  cross: 'Mixes boxing or kickboxing for conditioning, Pilates for core control, stretching for mobility, and one strength day.',
  mix: 'A little of everything: lifting for strength, HIIT for fitness, boxing for fun, and a stretch day to recover.',
};
export const CYCLE: Record<string, string[]> = { ppl: ['Push day', 'Pull day', 'Leg day'], ul: ['Upper body', 'Lower body'], full: ['Full body A', 'Full body B'], hiit: ['HIIT: full body', 'HIIT: legs + core', 'Strength + HIIT'],
  cardio: ['Intervals: run or bike', 'Steady cardio', 'Rope + rower'], cross: ['Boxing', 'Pilates + core', 'Strength: full body', 'Kickboxing', 'Stretch + mobility'], mix: ['Push day', 'Leg day', 'HIIT: full body', 'Pull day', 'Boxing', 'Stretch + mobility'] };
export const EX: Record<string, string[]> = {
  'Push day': ['Barbell bench press', 'Dumbbell incline press', 'Dumbbell shoulder press', 'Lateral raise', 'Triceps pushdown'],
  'Pull day': ['Lat pulldown', 'One-arm dumbbell row', 'Cable seated row', 'Face pull', 'Hammer curl'],
  'Leg day': ['Barbell back squat', 'Romanian deadlift', 'Walking lunge', 'Leg curl', 'Calf raise'],
  'Upper body': ['Dumbbell bench press', 'Lat pulldown', 'Shoulder press', 'Cable row', 'Curl + pushdown superset'],
  'Lower body': ['Goblet squat', 'Romanian deadlift', 'Hip thrust', 'Split squat', 'Calf raise'],
  'Full body A': ['Goblet squat', 'Push-up', 'Dumbbell row', 'Glute bridge', 'Plank'],
  'Full body B': ['Romanian deadlift', 'Shoulder press', 'Lat pulldown', 'Walking lunge', 'Dead bug'],
  'HIIT: full body': ['Burpee', 'Kettlebell swing', 'Mountain climber', 'Jump squat', '4 rounds · 40 s on / 20 s off'],
  'HIIT: legs + core': ['Jump lunge', 'Squat thrust', 'Bicycle crunch', 'High knees', '4 rounds · 40 / 20'],
  'Strength + HIIT': ['Goblet squat', 'Push-up', 'Dumbbell row', 'then 10-min HIIT: swings + burpees'],
  'Intervals: run or bike': ['5 min easy', '8 × 1 min hard / 1 min easy', '5 min easy'],
  'Steady cardio': ['30–40 min at a pace you can talk', 'Then 5 min stretch'],
  'Rope + rower': ['Jump rope 5 × 2 min', 'Row 10 min', 'Battle ropes 4 × 30 s'],
  'Boxing': ['Jump rope', 'Shadowboxing', 'Heavy bag rounds', 'Focus pads', 'Core: plank + twists'],
  'Kickboxing': ['Jump rope', 'Kick pads: round kicks', 'Bag: punch-kick combos', 'Knees + teeps', 'Stretch'],
  'Pilates + core': ['The hundred', 'Roll-up', 'Single-leg stretch', 'Side-lying leg series', 'Swimming'],
  'Strength: full body': ['Goblet squat', 'Dumbbell bench press', 'One-arm row', 'Hip thrust'],
  'Stretch + mobility': ['Hip flexor stretch', 'Hamstring stretch', 'Thoracic rotations', 'Cat-cow', 'Child’s pose'],
};
export const BODIES: [string, string, string][] = [['ecto', 'Ectomorph plan', 'Lean, finds it hard to gain'], ['meso', 'Mesomorph plan', 'Athletic, gains easily'], ['endo', 'Endomorph plan', 'Wider build, gains easily'], ['gen', 'General plan', 'Not sure / any body']];
export const SCHEME: Record<string, string> = { ecto: '3–4 sets × 6–8 reps · rest 2–3 min · heavy compound lifts · little cardio', meso: '3–4 sets × 8–12 reps · rest 1–2 min · mix the tempo', endo: '3 sets × 10–15 reps · rest 30–60 s, circuit style · plus a short HIIT finisher', gen: '3 sets × 8–12 reps · rest 1–2 min' };
export const GOALS = ['Build muscle', 'Lose fat', 'Get stronger', 'Tone up', 'Endurance'];
export const FOCUS: Record<string, string> = { Chest: 'Cable fly', Back: 'Pull-up or assisted pull-up', Shoulders: 'Rear delt raise', Arms: 'Curl + pushdown superset', Legs: 'Leg press', Glutes: 'Hip thrust', Core: 'Hanging knee raise', 'Cardio fitness': '10 min bike intervals' };
export const FOCUS_DAY: Record<string, RegExp> = { Chest: /Push|Upper|Full|Strength/, Back: /Pull|Upper|Full|Strength/, Shoulders: /Push|Upper|Full/, Arms: /Pull|Push|Upper/, Legs: /Leg|Lower|Full|Strength/, Glutes: /Leg|Lower|Full|Strength/, Core: /./, 'Cardio fitness': /./ };
export const WEEKDAYS: Record<number, string[]> = { 2: ['Mon', 'Thu'], 3: ['Mon', 'Wed', 'Fri'], 4: ['Mon', 'Tue', 'Thu', 'Fri'], 5: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'], 6: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], 7: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
export const COLORS = ['#B7F43C', '#5BA8FF', '#FF9F43', '#F38BD4', '#A98BFF', '#4FE0C2'];
