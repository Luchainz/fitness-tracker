"use client";

// How to do a named move (owner, Dec 9): the moves in workouts that aren't in the exercise library (yoga, Pilates,
// stretches, drills, cardio). Same page layout as every exercise (Dec 12): facts, options, YouTube, steps.
// /moves?name=Tree%20pose%2C%20toe%20down
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Screen } from "@/components/Chrome";
import { ExerciseDetail } from "@/components/ExerciseDetail";
import { howtoFor, videoUrl } from "@/lib/content/howto";

export default function MovePage() {
  return (
    <Suspense>
      <Screen>{() => <Body />}</Screen>
    </Suspense>
  );
}

function Body() {
  const name = useSearchParams().get("name") ?? "";
  const h = howtoFor(name);
  const part = h?.part ?? "Full body";
  return (
    <ExerciseDetail
      name={name || "Move"} part={part} video={videoUrl(name, h)}
      facts={[{ v: part, k: "Body part" }, { v: "None", k: "Equipment" }, { v: h && h.name.toLowerCase() !== name.toLowerCase() ? h.name : "Move", k: h && h.name.toLowerCase() !== name.toLowerCase() ? "A version of" : "Type" }]}
      steps={h?.steps ?? []} feel={h?.feel} avoid={h?.avoid}
      similarHref={`/workout/browse?part=${encodeURIComponent(part)}#part-exercises`}
    />
  );
}
