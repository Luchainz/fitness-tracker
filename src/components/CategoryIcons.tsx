// Category emblems (owner, Dec 10): one simple line drawing in the middle of each category square, no figures.
// HIIT a stopwatch with a lightning bolt, Strength a kettlebell, Gym a loaded barbell, Running a shoe with
// speed lines, Cross-Training a boxing glove, Yoga a figure sitting cross-legged, Pilates a Pilates ring, Mobility & Recovery a foam roller.
import type { ReactNode } from "react";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const ICONS: Record<string, ReactNode> = {
  // Build your own workout (owner, Dec 15): a builder's wrench crossed over a dumbbell.
  build: (
    <g {...S}>
      <path d="M13 35L35 13" />
      <path d="M11 29l8 8M29 11l8 8M8.5 33.5l6 6M33.5 8.5l6 6" />
      <path d="M7.5 12.5a6 6 0 1 0 5-5l1 4-2 2z" />
      <path d="M17.5 17.5L38 38" strokeWidth={4} />
    </g>
  ),
  // Women's focus (owner, Dec 12): the plain female sign.
  women: (
    <g {...S}>
      <circle cx="24" cy="18" r="11" />
      <path d="M24 29v15M17 37h14" />
    </g>
  ),
  hiit: (
    <g {...S}>
      <circle cx="24" cy="27" r="15" />
      <path d="M20 6h8M24 6v6M36.5 14.5l2.5-2.5" />
      <path d="M26 17l-6 11h6l-2 9 7-12h-6z" fill="currentColor" stroke="none" />
    </g>
  ),
  strength: (
    <g {...S}>
      <path d="M15.5 25.5c-1.5-3-2-5.5-2-8 0-6 4.5-9.5 10.5-9.5s10.5 3.5 10.5 9.5c0 2.5-.5 5-2 8" />
      <path d="M19.5 22.5c-.6-1.4-.9-2.8-.9-4.2 0-3.2 2.2-5.3 5.4-5.3s5.4 2.1 5.4 5.3c0 1.4-.3 2.8-.9 4.2" />
      <circle cx="24" cy="31" r="11.5" />
      <path d="M17 43h14" />
    </g>
  ),
  gym: (
    <g {...S}>
      <path d="M4 24h40" />
      <rect x="9" y="13" width="5" height="22" rx="1.5" />
      <rect x="34" y="13" width="5" height="22" rx="1.5" />
      <rect x="4.5" y="17" width="4" height="14" rx="1.2" />
      <rect x="39.5" y="17" width="4" height="14" rx="1.2" />
    </g>
  ),
  running: (
    <g {...S}>
      <path d="M10 33c0-4 2-8 5-10l4-3 4 4c3 3 6 4 10 4.5 4 .5 8 2 9 5.5H10z" />
      <path d="M10 33v3.5h33V33" />
      <path d="M21 21.5l2.5-2.5M24.5 25l2.5-2.5" />
      <path d="M3 18h7M5 24h5M2 30h5" />
    </g>
  ),
  cross: (
    <g {...S}>
      <path d="M15 22v-6a9 9 0 0 1 9-9h4a9 9 0 0 1 9 9v10a8 8 0 0 1-8 8H17" />
      <path d="M15 22a5 5 0 0 0-5 5v1a6 6 0 0 0 6 6h1" />
      <path d="M15 22h7a4 4 0 0 1 0 8h-4" />
      <rect x="16" y="34" width="16" height="8" rx="2" />
    </g>
  ),
  yoga: (
    <g {...S}>
      <circle cx="24" cy="8" r="4" />
      <path d="M19 15.5c1.5-1.2 3.2-1.8 5-1.8s3.5.6 5 1.8l-1.3 12.5h-7.4z" />
      <path d="M19.3 17c-3.2 2-5.4 5.2-6.8 9.5M28.7 17c3.2 2 5.4 5.2 6.8 9.5" />
      <circle cx="12" cy="28.5" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="36" cy="28.5" r="1.8" fill="currentColor" stroke="none" />
      <path d="M6 35c5-5 12-6.5 18-3.5 6-3 13-1.5 18 3.5" />
      <path d="M8 35.5c5 4 27 4 32 0" />
    </g>
  ),
  pilates: (
    <g {...S}>
      <ellipse cx="24" cy="24" rx="15" ry="14" />
      <ellipse cx="24" cy="24" rx="10.5" ry="9.5" />
      <rect x="20" y="5" width="8" height="5.5" rx="2" fill="currentColor" />
      <rect x="20" y="37.5" width="8" height="5.5" rx="2" fill="currentColor" />
    </g>
  ),
  mobility: (
    <g {...S}>
      <ellipse cx="13" cy="24" rx="5" ry="9" />
      <path d="M13 15h22c3 0 5 4 5 9s-2 9-5 9H13" />
      <path d="M20 15v18M27 15v18M34 15v18" opacity=".55" />
      <path d="M6 40c6 3 30 3 36 0" />
    </g>
  ),
  plyo: (
    <g {...S}>
      <path d="M24 30V8M16 16l8-8 8 8" />
      <path d="M8 40h32" />
      <path d="M14 35l4-4M34 35l-4-4" opacity=".55" />
    </g>
  ),
  rehab: (
    <g {...S}>
      <rect x="8" y="8" width="32" height="32" rx="9" />
      <path d="M24 16v16M16 24h16" />
    </g>
  ),
  seated: (
    <g {...S}>
      <circle cx="22" cy="9" r="3" fill="currentColor" stroke="none" />
      <path d="M21 14v12h12l4 9" />
      <path d="M21 20h9" />
      <circle cx="20" cy="33" r="8" />
    </g>
  ),
  // The 10 master categories (owner, Dec 12). Strength = the barbell, Cross-Training = the kettlebell.
  cardio: (
    <g {...S}>
      <path d="M24 40C14 33 6 26 6 17.5 6 12 10 8 15 8c4 0 7 2.5 9 5.5C26 10.5 29 8 33 8c5 0 9 4 9 9.5C42 26 34 33 24 40z" />
      <path d="M9 23h8l3-5 4 10 3-5h12" />
    </g>
  ),
  athletic: (
    <g {...S}>
      <path d="M27 5L12 27h10l-3 16 17-23H26z" />
    </g>
  ),
  lowimpact: (
    <g {...S}>
      <path d="M9 39C9 21 21 9 40 8c0 19-11 31-29 31z" />
      <path d="M11 37L31 17M19 29h8M24 24v-7" />
    </g>
  ),
  // Body parts (owner, Dec 10): same emblem treatment as the categories.
  "part:Chest": (
    <g {...S}>
      <path d="M5 11h38" />
      <rect x="7" y="6" width="4" height="10" rx="1" /><rect x="37" y="6" width="4" height="10" rx="1" />
      <path d="M18 11v13M30 11v13" />
      <circle cx="10" cy="26" r="3.2" />
      <path d="M13.5 26.5h24l3 5" />
      <path d="M8 31h32M12 31v9M36 31v9" />
    </g>
  ),
  "part:Back": (
    <g {...S}>
      <path d="M5 6h38" />
      <path d="M16 6l3 9M32 6l-3 9" />
      <circle cx="24" cy="17" r="3.5" />
      <path d="M17.5 21.5c2-1 4.2-1.5 6.5-1.5s4.5.5 6.5 1.5l-2 10h-9z" />
      <path d="M21 31.5l-1.5 10M27 31.5l1.5 10" />
    </g>
  ),
  "part:Shoulders": (
    <g {...S}>
      <path d="M8 7v8M16 7v8M8 11h8M32 7v8M40 7v8M32 11h8" />
      <path d="M14 15l3 15M34 15l-3 15" />
      <circle cx="24" cy="24" r="4.5" />
      <path d="M11 43c0-7 5.5-11 13-11s13 4 13 11" />
    </g>
  ),
  "part:Arms": (
    <g {...S}>
      <path d="M7 41v-8c0-5 4-8 9-8h6c0-5-1-10-3-13.5-1-2 .5-4 3-3.5l4 1c2 .5 2 3 1 4.5l-1.5 2.5c3.5 2 5.5 5 6.5 9 5-1 9.5 2 9.5 7.5 0 6-5 9.5-11 9.5z" />
      <path d="M22 25c3-3.2 7.5-3.4 10.5-1" />
    </g>
  ),
  "part:Legs": (
    <g {...S}>
      <circle cx="16" cy="8" r="3.5" />
      <path d="M8 15h20" />
      <circle cx="8" cy="15" r="3" fill="currentColor" stroke="none" />
      <path d="M19 12.5l12 13" />
      <path d="M31 25.5L17 28.5" />
      <path d="M17 28.5l4.5 12.5M21.5 41h-8" />
    </g>
  ),
  "part:Glutes": (
    <g {...S}>
      <path d="M3 41h42" />
      <circle cx="7" cy="36" r="3.2" />
      <path d="M10.5 37L28 23l10 6 1.5 12" />
      <rect x="22" y="14" width="9" height="7" rx="2" />
      <path d="M26.5 21v1.5" />
    </g>
  ),
  "part:Core": (
    <g {...S}>
      <path d="M14 7c3-1 17-1 20 0l-1 32c-3 3.5-15 3.5-18 0z" />
      <path d="M24 9v30M14.6 16h18.8M14.8 24h18.4M15 32h18" />
    </g>
  ),
  "part:Full body": (
    <g {...S}>
      <circle cx="24" cy="8" r="3.8" />
      <path d="M24 13v14M24 16.5L12 8M24 16.5L36 8M24 27l-9 14M24 27l9 14" />
    </g>
  ),
};

// New key → drawing (strength takes the barbell, cross the kettlebell, adaptive the chair); old keys still draw.
const ALIAS: Record<string, string> = { strength: "gym", cross: "strength", adaptive: "seated", running: "cardio", plyo: "athletic", rehab: "lowimpact" };
const NEW_DRAWN = new Set(["build", "hiit", "cardio", "athletic", "yoga", "pilates", "mobility", "lowimpact"]);

export function CategoryIcon({ k, size = 64 }: { k: string; size?: number }) {
  const icon = NEW_DRAWN.has(k) || k.startsWith("part:") ? ICONS[k] : ICONS[ALIAS[k] ?? k] ?? ICONS[k];
  if (!icon) return null;
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="cat-icon">{icon}</svg>;
}
