// Everything is optional (owner, Dec 12): "Different people care about different things… I don't care for food
// tracking and knowing my calories while some ppl prefer it." Each person picks what they want help with. Anything
// switched off disappears from Home, Activity, You and Gid's nudges. Workouts are the app itself, so always on.
import type { Data } from "./types";

export type Help = "food" | "water" | "photos" | "tips";
export const HELP: { k: Help; name: string; sub: string; ic: string }[] = [
  { k: "food", name: "Food & calories", sub: "What to eat, calories, protein, meal plans", ic: "🍽" },
  { k: "water", name: "Water", sub: "Reminders and your daily water", ic: "💧" },
  { k: "photos", name: "Progress photos", sub: "A camera button on your workouts", ic: "📷" },
  { k: "tips", name: "Gid's suggestions", sub: "Ideas from your own history, like what to train next", ic: "✦" },
];
/** Unset = everything on. */
export const wants = (d: Data, k: Help) => !d.helpWith || d.helpWith.includes(k);
export const helpList = (d: Data): Help[] => d.helpWith ?? HELP.map((h) => h.k);
