// Turns a move written as text in a program or a planned week ("Dumbbell front squat · 2 × 25 lb", "Plank · 45 s",
// "Easy walk · 20 min") into an exercise you can log. Starter exercises are matched by name, so they keep their
// 3D how-to and history; anything else becomes a named move.
import { uid } from "./store";
import type { WorkoutExercise } from "./types";
import { STARTER_BY_ID, STARTER_BY_NAME } from "./workouts";

const ALIAS: Record<string, string> = {
  "goblet squat": "1760", "dumbbell front squat": "1760", "barbell back squat": "0043", "bodyweight squat": "1760", "jump squat": "1760",
  "incline push-up": "0493", "push-up": "0662", "knee push-up": "0493", "decline push-up": "0662", "close-grip push-up": "0259",
  "dumbbell bench press": "0289", "barbell bench press": "0025", "bench press": "0025", "dumbbell incline press": "0314",
  "seated dumbbell press": "0405", "standing dumbbell press": "0426", "dumbbell shoulder press": "0405", "shoulder press": "0405", "push press": "0426",
  "lateral raise": "0334", "cable lateral raise": "0334", "rear-delt fly": "2292", "rear delt raise": "2292", "band pull-apart": "0993",
  "face pull": "custom-cable-face-pull", "triceps pushdown": "0200", "bench dip": "1399", "weighted dip": "0814",
  "band row": "0988", "one-arm dumbbell row": "0292", "dumbbell row": "0292", "one-arm row": "0292", "barbell row": "0027", "cable row": "0861", "cable seated row": "0861",
  "lat pulldown": "0150", "assisted pull-up": "0652", "pull-up": "0652", "pull-up or assisted pull-up": "0652", "chin-up": "1326", "negative chin-up": "1326", "band-assisted chin-up": "1326",
  "dumbbell curl": "0294", "hammer curl": "0313", "barbell curl": "0031", "band hammer curl": "0968", "cable rope curl": "0868",
  "glute bridge": "3013", "glute bridge, feet raised": "3013", "dumbbell rdl": "1459", "romanian deadlift": "0085", "barbell deadlift": "0032",
  "split squat": "2368", "walking lunge": "1460", "bulgarian split squat": "2368", "reverse lunge": "0336", "jump lunge": "1460",
  "calf raise": "0417", "single-leg calf raise": "0417", "weighted calf raise": "0417",
  "dead bug": "0276", "plank": "custom-plank", "hanging knee raise": "0472", "hanging leg raise": "0472", "side plank": "3544",
  "russian twist": "0687", "ab wheel rollout": "0857", "bicycle crunch": "0972", "crunch": "0274",
  "jumping jacks": "custom-jumping-jacks", "burpees": "1160", "burpee": "1160", "kettlebell swing": "0549", "mountain climbers": "0630", "mountain climber": "0630",
  "jump rope": "2612", "leg press": "1463", "lying leg curl": "0586", "leg curl": "0586", "dumbbell hip thrust": "custom-barbell-hip-thrust",
  "barbell hip thrust": "custom-barbell-hip-thrust", "hip thrust": "custom-barbell-hip-thrust", "dumbbell shrug": "0406", "barbell shrug": "0406",
  "cable fly": "0188", "dumbbell fly": "0308", "arnold press": "0523", "band shoulder press": "0997", "battle ropes": "0128",
  "single-leg glute bridge": "3013", "single-leg bridge, leg extended": "3013", "plank shoulder taps": "custom-plank", "plank up-downs": "custom-plank",
  "plank jacks": "custom-plank", "step-back mountain climber": "0630", "cable reverse curl": "custom-cable-reverse-curl",
  "overhead dumbbell extension": "2188", "overhead band extension": "0998", "squat thrust": "1160", "high knees": "0685",
};

/** Where to learn a move: its exercise page, or the how-to page for named moves (yoga, stretches, drills…). */
export function howtoHref(name: string, exerciseId?: string): string {
  const id = exerciseId ?? matchExercise(name).id;
  return id.startsWith("move:") ? `/moves?name=${encodeURIComponent(name)}` : `/exercises/${encodeURIComponent(id)}`;
}

export type Scheme = { sets: number; reps: number; rest: number; timed?: number; hiit?: boolean };

/** Splits "Name · 2 × 25 lb" into its name and what the text says about weight or time. */
export function parseMove(text: string): { name: string; weight: string; seconds?: number; sets?: number } {
  const [rawName, ...rest] = text.split("·").map((x) => x.trim());
  const detail = rest.join(" · ");
  let weight = "", seconds: number | undefined, sets: number | undefined;
  const lbm = /(\+?\d+)\s*lb/.exec(detail);
  if (lbm) weight = lbm[1].startsWith("+") ? `${lbm[1]} lb` : lbm[1];
  const rounds = /(\d+)\s*×\s*(\d+)\s*(min|s)\b/.exec(detail);
  if (rounds) { sets = Number(rounds[1]); seconds = Number(rounds[2]) * (rounds[3] === "min" ? 60 : 1); }
  else {
    const mins = /(\d+)\s*min/.exec(detail), secs = /(\d+)\s*s\b/.exec(detail);
    if (mins) seconds = Number(mins[1]) * 60;
    else if (secs) seconds = Number(secs[1]);
  }
  return { name: rawName, weight, seconds, sets };
}

const matched = new Map<string, { id: string; name: string; equipment: string }>();
export function matchExercise(name: string): { id: string; name: string; equipment: string } {
  const hit = matched.get(name);
  if (hit) return hit;
  const key = name.toLowerCase().trim();
  const exact = STARTER_BY_NAME.get(key);
  const id = ALIAS[key];
  const ex = !exact && id ? STARTER_BY_ID.get(id) : undefined;
  const out = exact ?? (ex ? { id: ex.id, name, equipment: ex.equipment } : { id: `move:${key.replace(/[^a-z0-9]+/g, "-")}`, name, equipment: "Bodyweight" });
  matched.set(name, out);
  return out;
}

/** One loggable exercise from a written move and the day's sets/reps scheme. */
export function toExercise(text: string, s: Scheme): WorkoutExercise {
  const m = parseMove(text);
  const ex = matchExercise(m.name);
  const seconds = m.seconds ?? s.timed;
  const timed = seconds !== undefined || s.hiit;
  const n = m.sets ?? s.sets;
  return {
    uid: uid(), exerciseId: ex.id, name: m.name, equipment: ex.equipment,
    kind: timed ? "timed" : "reps", rest: s.rest,
    sets: Array.from({ length: n }, () => ({ done: false, target: timed ? (seconds ?? 40) : s.reps, weight: m.weight })),
  };
}

/** What kind of move this is, in a word (owner, Dec 15: "Move" told you nothing). Read from the name. */
export function moveType(name: string): string {
  const n = name.toLowerCase();
  if (/stretch|pose|child|pigeon|cobra|fold|twist|butterfly|reach/.test(n)) return "Stretch";
  if (/breath/.test(n)) return "Breathing";
  if (/circle|swing|cat-cow|march|jumping jack|pull-apart|walk|jog|bike|row machine|roll/.test(n)) return "Warm-up";
  if (/plank|hold|wall sit|hollow|bird dog|dead bug|crunch|sit-up|v-up|bug/.test(n)) return "Core";
  if (/sprint|jump|hop|bound|skip|rope|burpee|climber|high knees|shuffle|slam|throw/.test(n)) return "Power & cardio";
  return "Strength";
}
