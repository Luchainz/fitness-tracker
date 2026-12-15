"use client";

// Exercise thumbnails for list rows (owner, Dec 15, picked "B · Mini body"): a small front-and-back body with the
// move's main muscle in its group colour and its helper muscles lighter. One look in every list.
import { useMemo } from "react";
import { BodyPair, type Lit } from "./BodyPair";
import { PART_GROUPS } from "./BodyFigure";
import { GROUPS_FOR } from "@/lib/bodymap";
import { helperMuscles, mainMuscle } from "@/lib/muscles";
import { STARTER } from "@/lib/workouts";

/** What a move lights up: main muscle full, helpers lighter; else its body part. */
export function litFor(id: string, bodyPart?: string): Lit {
  const e = STARTER.find((x) => x.id === id);
  const lit: Lit = {};
  if (e) {
    for (const h of helperMuscles(e)) for (const g of GROUPS_FOR[h] ?? []) lit[g] = 0.45;
    for (const g of GROUPS_FOR[mainMuscle(e) ?? ""] ?? []) lit[g] = 1;
  }
  if (!Object.values(lit).some((v) => v === 1)) {
    const pg = PART_GROUPS[e?.body_part ?? bodyPart ?? "Full body"] ?? PART_GROUPS["Full body"];
    for (const g of [...(pg.front ?? []), ...(pg.back ?? [])]) lit[g] = 1;
  }
  return lit;
}

export function ExerciseThumb({ id, size = 56, bodyPart }: { id: string; size?: number; equipment?: string; bodyPart?: string }) {
  const lit = useMemo(() => litFor(id, bodyPart), [id, bodyPart]);
  return (
    <span aria-hidden className="ex-thumb mini" style={{ width: size, height: size }}>
      <BodyPair lit={lit} size="xs" label="" />
    </span>
  );
}
