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
  // Owner, Dec 12: the whole arm, the whole leg (quads, hamstrings, calves; glutes have their own card), and glutes
  // seen from behind with the hamstrings and lower back that work with them.
  Arms: { front: ["biceps", "triceps", "forearms"], back: ["triceps", "forearms"] },
  Legs: { front: ["quads", "adductors", "calves"], back: ["hamstrings", "calves"] },
  Glutes: { back: ["glutes", "hamstrings", "lowerback"] },
  Core: { front: ["abs", "obliques"] },
  "Upper body": { front: ["chest", "shoulders", "biceps", "triceps", "forearms"], back: ["traps", "lats", "triceps"] },
  "Lower body": { front: ["quads", "adductors", "calves"], back: ["glutes", "hamstrings", "calves"] },
  // Full body (owner, Dec 12): everything lit but the head, the whole person in view.
  "Full body": { front: ["traps", "shoulders", "chest", "biceps", "triceps", "forearms", "abs", "obliques", "quads", "adductors", "calves"], back: ["traps", "shoulders", "lats", "triceps", "forearms", "lowerback", "glutes", "hamstrings", "calves"] },
};

function One({ list, lit, female, height, color }: { list: [string, string, string][]; lit: string[]; female: boolean; height: number; color: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 420" style={{ height, width: "auto", overflow: "visible" }} aria-hidden>
      <defs>
        <filter id={`${id}g`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {[undefined, MIRROR].map((tf) => (
        <path key={tf ?? "r"} d={warp(BODY, female)} transform={tf} style={{ fill: "var(--bf-body, rgba(0,0,0,.30))", stroke: "var(--bf-line, rgba(255,255,255,.35))" }} strokeWidth="1.2" />
      ))}
      <ellipse cx="100" cy="32" rx={female ? 15 : 17} ry={female ? 21 : 23} style={{ fill: "var(--bf-body, rgba(0,0,0,.30))", stroke: "var(--bf-line, rgba(255,255,255,.35))" }} strokeWidth="1.2" />
      {list.filter(([g]) => g !== "knee").map(([g, d]) =>
        [undefined, MIRROR].map((tf) => {
          const on = lit.includes(g);
          return (
            <path key={g + (tf ?? "")} d={warp(d, female)} transform={tf}
              style={on ? { fill: `var(--bf-on, ${color})`, stroke: `var(--bf-on, ${color})` } : { fill: "var(--bf-off, rgba(255,255,255,.10))", stroke: "var(--bf-off-line, rgba(255,255,255,.18))" }} strokeWidth=".8"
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
