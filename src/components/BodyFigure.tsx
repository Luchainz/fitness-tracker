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
  // The finer areas in Build my own (owner, Dec 15): one muscle lit, seen from the side it lives on.
  Biceps: { front: ["biceps"] },
  Triceps: { back: ["triceps"] },
  Forearms: { front: ["forearms"] },
  Quads: { front: ["quads"] },
  Hamstrings: { back: ["hamstrings"] },
  Calves: { back: ["calves"] },
  "Glutes alone": { back: ["glutes"] },
  "Upper body": { front: ["chest", "shoulders", "biceps", "triceps", "forearms"], back: ["traps", "lats", "triceps"] },
  "Lower body": { front: ["quads", "adductors", "calves"], back: ["glutes", "hamstrings", "calves"] },
  // Full body (owner, Dec 12): everything lit but the head, the whole person in view.
  "Full body": { front: ["traps", "shoulders", "chest", "biceps", "triceps", "forearms", "abs", "obliques", "quads", "adductors", "calves"], back: ["traps", "shoulders", "lats", "triceps", "forearms", "lowerback", "glutes", "hamstrings", "calves"] },
};

// Colour by group (owner, Dec 15: "colour coordinate the body parts… so we can find groups easier"): upper body
// red-orange, abs & core gold, lower body blue, full body lime. Only the worked muscles take the colour; the rest of
// the figure stays grey, so it never gets too colourful.
export type Tone = "upper" | "core" | "lower" | "full" | "heat";
export const TONES: Record<Tone, { hi: string; lo: string; edge: string; text: string }> = {
  upper: { hi: "#FF8A5C", lo: "#D42E17", edge: "#8E1E0E", text: "#FF8A5C" },
  core: { hi: "#FFE27A", lo: "#E0A400", edge: "#8A6400", text: "#FFD84D" },
  lower: { hi: "#8DBBFF", lo: "#2F62E0", edge: "#173A8E", text: "#7FB2FF" },
  full: { hi: "#D8FF6A", lo: "#7FB21A", edge: "#46640C", text: "#B8F227" },
  // Weekly heat-map on Activity (Dec 16): one brand teal in three strengths, so it reads as "how much", not "which group".
  heat: { hi: "#5EEAD4", lo: "#0F8A7B", edge: "#0B5F55", text: "#14B8A6" },
};
const LOWER = new Set(["Legs", "Glutes", "Glutes alone", "Quads", "Hamstrings", "Calves", "Lower body"]);
export const toneOf = (part: string): Tone => (part === "Core" ? "core" : part === "Full body" ? "full" : LOWER.has(part) ? "lower" : "upper");

// One look everywhere (owner, Dec 15): the Muscles worked drawing. Grey anatomical body, the part's muscles in the
// same red with a soft glow. `color` is kept for old callers but no longer changes the colour.
function One({ list, lit, female, height, tone }: { list: [string, string, string][]; lit: string[]; female: boolean; height: number; tone: Tone }) {
  const c = TONES[tone];
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 420" style={{ height, width: "auto", overflow: "visible" }} aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8E928D" /><stop offset=".5" stopColor="#C9CCC7" /><stop offset="1" stopColor="#8E928D" /></linearGradient>
        <linearGradient id={`${id}i`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#DDE0DB" /><stop offset="1" stopColor="#A3A7A1" /></linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.hi} /><stop offset="1" stopColor={c.lo} /></linearGradient>
        <filter id={`${id}g`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      {[undefined, MIRROR].map((tf) => (
        <path key={tf ?? "r"} d={warp(BODY, female)} transform={tf} fill={`url(#${id}b)`} stroke="#555A54" strokeWidth="1" />
      ))}
      <ellipse cx="100" cy="32" rx={female ? 15 : 17} ry={female ? 21 : 23} fill={`url(#${id}i)`} stroke="#555A54" strokeWidth="1" />
      {list.map(([g, d, f]) =>
        [undefined, MIRROR].map((tf) => {
          const on = lit.includes(g);
          const knee = g === "knee";
          return (
            <g key={g + (tf ?? "")} transform={tf}>
              <path d={warp(d, female)} fill={on ? `url(#${id}m)` : knee ? "#B5B9B4" : `url(#${id}i)`} stroke={on ? c.edge : "#6A6F69"} strokeWidth=".8" filter={on ? `url(#${id}g)` : undefined} />
              {f && <path d={warp(f, female)} fill="none" stroke={on ? "rgba(120,20,5,.45)" : "rgba(60,64,60,.35)"} strokeWidth=".6" strokeLinecap="round" />}
            </g>
          );
        }))}
    </svg>
  );
}

/** `color`: the lit muscles (owner, Dec 10: red-orange on the body part cards so the part stands out). */
export function BodyFigure({ part, female = false, height = 180 }: { part: string; female?: boolean; height?: number; color?: string }) {
  const g = PART_GROUPS[part] ?? {};
  const both = g.front && g.back;
  const h = height;
  return (
    <span style={{ display: "inline-flex", gap: both ? 2 : 0, alignItems: "flex-end" }} role="img"
      aria-label={`${female ? "Woman" : "Man"} standing${g.back && !g.front ? ", seen from behind" : both ? ", front and back" : ""}, ${part.toLowerCase()} highlighted`}>
      {g.front && <One list={FRONT} lit={g.front} female={female} height={h} tone={toneOf(part)} />}
      {g.back && <One list={BACK} lit={g.back} female={female} height={h} tone={toneOf(part)} />}
    </span>
  );
}
