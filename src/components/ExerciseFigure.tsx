"use client";

// Exercise thumbnails for list rows. The 3D mannequin was removed on Dec 12 (owner: "it doesn't work well");
// people learn a move from the How-to steps and the YouTube video link instead. Rows keep a small tile so lists
// line up: the body part's emoji on a soft background.
import type { CSSProperties } from "react";
import { partColor } from "@/lib/parts";
import { BodyFigure } from "./BodyFigure";
import { STARTER } from "@/lib/workouts";

// Close-up of the part that works (upper body from the head down, legs from the hips down, whole body small).
const ZONE: Record<string, string> = { Chest: "upper", Back: "upper", Shoulders: "upper", Arms: "upper", Core: "mid", Glutes: "lower", Legs: "lower" };
const ZOOM_BY: Record<string, number> = { upper: 2.3, mid: 2.2, lower: 1.5, whole: 0.92 };
// The thumb is the body part's own little figure in its colour (owner, Dec 12: no more same weightlifter on every row).

export function ExerciseThumb({ id, size = 56, bodyPart }: { id: string; size?: number; equipment?: string; bodyPart?: string }) {
  const part = bodyPart ?? STARTER.find((x) => x.id === id)?.body_part;
  const h = Math.round(size * 0.75);
  return (
    <span aria-hidden className="ex-thumb tinted" style={{ width: size, height: h, fontSize: Math.round(h * 0.5), "--c": partColor(part ?? "Full body") } as CSSProperties}>
      <span className="ex-fig" data-zone={ZONE[part ?? ""] ?? "whole"}>
        <BodyFigure part={part ?? "Full body"} height={Math.round(h * (ZOOM_BY[ZONE[part ?? ""] ?? "whole"]))} color={partColor(part ?? "Full body")} />
      </span>
    </span>
  );
}
