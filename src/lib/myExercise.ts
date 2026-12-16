// Your own exercises (owner, Dec 16): "if a workout isn't in the library I should be able to add it". Type any
// variation (diamond push-ups, wide push-ups, Mike Tyson push-ups, muscle-ups) and it becomes its own exercise.
// The muscles are guessed from the words, and you can change them before adding. Reps or timed is guessed too.
import { uid, update } from "./store";
import type { BodyPart, Equipment, Exercise } from "./types";

/** The muscles people pick from, with the raw names the exercise data uses and the body part each belongs to. */
export const MY_MUSCLES: { label: string; raw: string; part: BodyPart }[] = [
  { label: "Chest", raw: "chest", part: "Chest" },
  { label: "Back", raw: "lats", part: "Back" },
  { label: "Shoulders", raw: "delts", part: "Shoulders" },
  { label: "Biceps", raw: "biceps", part: "Arms" },
  { label: "Triceps", raw: "triceps", part: "Arms" },
  { label: "Forearms", raw: "forearms", part: "Arms" },
  { label: "Abs", raw: "abs", part: "Core" },
  { label: "Obliques", raw: "obliques", part: "Core" },
  { label: "Quads", raw: "quads", part: "Legs" },
  { label: "Hamstrings", raw: "hamstrings", part: "Legs" },
  { label: "Glutes", raw: "glutes", part: "Glutes" },
  { label: "Calves", raw: "calves", part: "Legs" },
  { label: "Cardio", raw: "cardiovascular system", part: "Full body" },
];

// First match wins; the first muscle is the main one. Variations before the plain move.
const GUESS: [RegExp, string[]][] = [
  [/diamond|close[- ]?grip push|triangle push/, ["Triceps", "Chest"]],
  [/pike|handstand|shoulder tap|hspu/, ["Shoulders", "Triceps"]],
  [/tyson|dive[- ]?bomb|hindu push/, ["Chest", "Shoulders", "Triceps"]],
  [/push[- ]?ups?|press[- ]?ups?/, ["Chest", "Triceps", "Shoulders"]],
  [/muscle[- ]?ups?/, ["Back", "Triceps", "Biceps"]],
  [/chin[- ]?ups?/, ["Back", "Biceps"]],
  [/pull[- ]?ups?|rows?\b|lat pull|australian/, ["Back", "Biceps"]],
  [/dips?\b/, ["Triceps", "Chest"]],
  [/curls?\b/, ["Biceps", "Forearms"]],
  [/hang|grip|farmer/, ["Forearms", "Back"]],
  [/calf|calves/, ["Calves"]],
  [/lunges?|step[- ]?ups?|split squat/, ["Quads", "Glutes", "Hamstrings"]],
  [/squats?|pistol|wall sit|leg press/, ["Quads", "Glutes"]],
  [/bridge|hip thrust|kickback|donkey|fire hydrant/, ["Glutes", "Hamstrings"]],
  [/deadlift|good morning|hamstring|nordic/, ["Hamstrings", "Glutes", "Back"]],
  [/twist|side plank|oblique|windshield/, ["Obliques", "Abs"]],
  [/plank|crunch|sit[- ]?ups?|leg raises?|hollow|v[- ]?ups?|flutter|l[- ]?sit|toes to bar|ab\b|abs\b|core/, ["Abs"]],
  [/mountain climb/, ["Abs", "Cardio"]],
  [/burpees?|jumping jacks?|sprints?|jump rope|skip|high knees|run|jog|bike|row machine|shuttle/, ["Cardio", "Quads"]],
  [/jump|box|bound|broad/, ["Quads", "Calves", "Glutes"]],
  [/press|raise/, ["Shoulders", "Triceps"]],
  [/fly|flye/, ["Chest", "Shoulders"]],
];

const TIMED = /\bhold\b|plank|wall sit|hang\b|l[- ]?sit|hollow|sprint|run|jog|jumping jacks?|high knees|jump rope|skip|bike|carry|\b\d+\s*(s|sec|secs|seconds|min)\b/;

/** What a typed exercise probably works, and whether it's done for reps or for time. */
export function guessMine(name: string): { muscles: string[]; kind: "reps" | "timed" } {
  const t = name.toLowerCase();
  const hit = GUESS.find(([re]) => re.test(t));
  return { muscles: hit ? hit[1] : [], kind: TIMED.test(t) ? "timed" : "reps" };
}

/** Save a new exercise of your own and hand back its id. Muscles in order: the first is the main one. */
export function saveMine(name: string, muscles: string[], kind: "reps" | "timed"): Exercise {
  const picked = muscles.map((m) => MY_MUSCLES.find((x) => x.label === m)).filter((x): x is (typeof MY_MUSCLES)[number] => !!x);
  const ex: Exercise = {
    id: `c_${uid()}`, name: tidy(name), body_part: picked[0]?.part ?? "Full body", equipment: gearIn(name),
    target: picked[0]?.raw ?? "", secondary: picked.slice(1).map((m) => m.raw), steps: [], mine: true, kind,
  };
  update((d) => { d.customExercises.push(ex); });
  return ex;
}

const GEAR: [RegExp, Equipment][] = [[/dumbbell|\bdb\b/i, "Dumbbells"], [/kettlebell|\bkb\b/i, "Kettlebell"], [/barbell|\bbb\b/i, "Barbell"], [/band/i, "Bands"], [/cable/i, "Cable"], [/machine|smith/i, "Machine"]];
/** Park moves (push-ups, pull-ups, muscle-ups) are body weight; a named tool wins. */
const gearIn = (name: string): Equipment => GEAR.find(([re]) => re.test(name))?.[1] ?? "Bodyweight";

/** "diamond pushups" → "Diamond pushups": a capital first letter, the rest as typed. */
export const tidy = (s: string) => { const t = s.trim().replace(/\s+/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); };
