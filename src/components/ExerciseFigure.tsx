"use client";

// Exercise thumbnails for list rows. The 3D mannequin was removed on Dec 12 (owner: "it doesn't work well");
// people learn a move from the How-to steps and the YouTube video link instead. Rows keep a small tile so lists
// line up: the body part's emoji on a soft background.
import { STARTER } from "@/lib/workouts";

const PART_EMOJI: Record<string, string> = {
  Chest: "🏋️", Back: "🚣", Shoulders: "🤸", Arms: "💪", Legs: "🦵", Glutes: "🍑", Core: "🧘", "Full body": "🔥",
};

export function ExerciseThumb({ id, size = 56, bodyPart }: { id: string; size?: number; equipment?: string; bodyPart?: string }) {
  const part = bodyPart ?? STARTER.find((x) => x.id === id)?.body_part;
  const h = Math.round(size * 0.75);
  return (
    <span aria-hidden className="ex-thumb" style={{ width: size, height: h, fontSize: Math.round(h * 0.5) }}>
      {(part && PART_EMOJI[part]) || "🏋️"}
    </span>
  );
}
