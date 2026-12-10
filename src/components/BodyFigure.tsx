"use client";

// Standing body for the body-part cards (owner, Dec 9): arms at the sides, man or woman (the shape picked on the
// muscle map), with the part's muscles lit up. Back, glutes and hamstrings are seen from behind; Legs and Full body
// show front and back, so a leg day reads as quads, hamstrings, glutes and calves together. Same drawing as the
// Muscles worked map (lib/bodymap.ts).
import { useId } from "react";
import { BACK, BODY, FRONT, warp } from "@/lib/bodymap";

const MIRROR = "matrix(-1 0 0 1 200 0)";

export const PART_GROUPS: Record<string, { front?: string[]; back?: string[] }> = {
  Chest: { front: ["chest"] },
  Back: { back: ["traps", "lats", "lowerback"] },
  Shoulders: { front: ["shoulders", "traps"] },
  Arms: { front: ["biceps", "triceps", "forearms"] },
  Legs: { front: ["quads", "adductors", "calves"], back: ["glutes", "hamstrings", "calves"] },
  Glutes: { back: ["glutes", "hamstrings"] },
  Core: { front: ["abs", "obliques"] },
  "Full body": { front: ["chest", "shoulders", "abs", "quads", "biceps"], back: ["lats", "glutes", "hamstrings", "calves", "triceps"] },
};

function One({ list, lit, female, height, color }: { list: [string, string, string][]; lit: string[]; female: boolean; height: number; color: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 420" style={{ height, width: "auto", overflow: "visible" }} aria-hidden>
      <defs>
        <filter id={`${id}g`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {[undefined, MIRROR].map((tf) => (
        <path key={tf ?? "r"} d={warp(BODY, female)} transform={tf} fill="rgba(0,0,0,.30)" stroke="rgba(255,255,255,.35)" strokeWidth="1.2" />
      ))}
      <ellipse cx="100" cy="32" rx={female ? 15 : 17} ry={female ? 21 : 23} fill="rgba(0,0,0,.30)" stroke="rgba(255,255,255,.35)" strokeWidth="1.2" />
      {list.filter(([g]) => g !== "knee").map(([g, d]) =>
        [undefined, MIRROR].map((tf) => {
          const on = lit.includes(g);
          return (
            <path key={g + (tf ?? "")} d={warp(d, female)} transform={tf}
              fill={on ? color : "rgba(255,255,255,.10)"} stroke={on ? color : "rgba(255,255,255,.18)"} strokeWidth=".8"
              filter={on ? `url(#${id}g)` : undefined} />
          );
        }))}
    </svg>
  );
}

/** `color`: the lit muscles (owner, Dec 10: red-orange on the body part cards so the part stands out). */
export function BodyFigure({ part, female = false, height = 180, color = "#FFFFFF" }: { part: string; female?: boolean; height?: number; color?: string }) {
  const g = PART_GROUPS[part] ?? {};
  const both = g.front && g.back;
  const h = height;
  return (
    <span style={{ display: "inline-flex", gap: both ? 2 : 0, alignItems: "flex-end" }} role="img"
      aria-label={`${female ? "Woman" : "Man"} standing${g.back && !g.front ? ", seen from behind" : both ? ", front and back" : ""}, ${part.toLowerCase()} highlighted`}>
      {g.front && <One list={FRONT} lit={g.front} female={female} height={h} color={color} />}
      {g.back && <One list={BACK} lit={g.back} female={female} height={h} color={color} />}
    </span>
  );
}
