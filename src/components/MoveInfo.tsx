"use client";

// One move's page as a layer over the live workout (owner, Dec 15: "1–2 ways to show the same thing"). It is the
// same exercise page as /exercises/<id> and /moves?name=…, with Back returning to the workout.
import type { ReactNode } from "react";
import { ExerciseDetail } from "./ExerciseDetail";
import { howtoFor, videoUrl } from "@/lib/content/howto";
import { alsoWorksWith } from "@/lib/swap";
import { mainMuscle } from "@/lib/muscles";
import { moveType } from "@/lib/moves";
import type { Data } from "@/lib/types";
import { findExercise } from "@/lib/workouts";

export function MoveInfo({ d, name, id, onBack, children }: { d: Data; name: string; id: string; onBack: () => void; children?: ReactNode }) {
  const e = id ? findExercise(d, id) : undefined;
  if (e) {
    return (
      <ExerciseDetail name={e.name} part={e.body_part} video={videoUrl(e.name)} also={alsoWorksWith(d, e)} onBack={onBack}
        facts={[{ v: mainMuscle(e) ?? e.body_part, k: "Main muscle" }, { v: e.equipment, k: "Equipment" }, { v: moveType(e.name), k: "Type" }]}
        steps={e.steps} notes={e.notes}>{children}</ExerciseDetail>
    );
  }
  const h = howtoFor(name);
  const part = h?.part ?? "Full body";
  const other = h && h.name.toLowerCase() !== name.toLowerCase();
  return (
    <ExerciseDetail name={name} part={part} video={videoUrl(name, h)} onBack={onBack}
      facts={[{ v: part, k: "Body part" }, { v: "None", k: "Equipment" }, { v: other ? h!.name : moveType(name), k: other ? "A version of" : "Type" }]}
      steps={h?.steps ?? []} feel={h?.feel} avoid={h?.avoid}>{children}</ExerciseDetail>
  );
}
