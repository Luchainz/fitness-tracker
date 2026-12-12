"use client";

// How to do a named move (owner, Dec 9): the moves in workouts that aren't in the exercise library (yoga, Pilates,
// stretches, drills, cardio). Same page layout as every exercise (Dec 12): facts, options, YouTube, steps.
// /moves?name=Tree%20pose%2C%20toe%20down
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Screen } from "@/components/Chrome";
import { matchExercise } from "@/lib/moves";
import { inQueue, toggleNamedMove } from "@/lib/queue";
import { BODY_PARTS, type BodyPart, type Data } from "@/lib/types";
import { ExerciseDetail } from "@/components/ExerciseDetail";
import { howtoFor, videoUrl } from "@/lib/content/howto";

export default function MovePage() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

function Body({ d }: { d: Data }) {
  const name = useSearchParams().get("name") ?? "";
  const h = howtoFor(name);
  const part = h?.part ?? "Full body";
  // Every move can join the workout you're building, whichever section you found it in (round 24).
  const id = matchExercise(name).id;
  const bp: BodyPart = (BODY_PARTS as readonly string[]).includes(part) ? (part as BodyPart) : "Full body";
  const queued = inQueue(d, id);
  return (
    <ExerciseDetail
      name={name || "Move"} part={part} video={videoUrl(name, h)}
      facts={[{ v: part, k: "Body part" }, { v: "None", k: "Equipment" }, { v: h && h.name.toLowerCase() !== name.toLowerCase() ? h.name : "Move", k: h && h.name.toLowerCase() !== name.toLowerCase() ? "A version of" : "Type" }]}
      steps={h?.steps ?? []} feel={h?.feel} avoid={h?.avoid}
      similarHref={`/workout/browse?part=${encodeURIComponent(part)}#part-exercises`}
      primary={name ? { label: queued ? "✓ In my workout" : "+ Add to my workout", on: queued, onClick: () => toggleNamedMove(id, name, bp) } : undefined}
    />
  );
}
