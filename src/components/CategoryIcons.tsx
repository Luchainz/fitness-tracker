// Category emblems (owner, Dec 10): one simple line drawing in the middle of each category square, no figures.
// HIIT a stopwatch with a lightning bolt, Strength a kettlebell, For the Gym a loaded barbell, Running a shoe with
// speed lines, Cross-Training a boxing glove, Yoga a lotus, Pilates a Pilates ring, Mobility & Recovery a foam roller.
import type { ReactNode } from "react";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const ICONS: Record<string, ReactNode> = {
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
      <path d="M24 12c-4 5-5 11-5 15s2 8 5 10c3-2 5-6 5-10s-1-10-5-15z" />
      <path d="M19 29c-4-5-9-7-13-7 0 8 6 15 18 15" />
      <path d="M29 29c4-5 9-7 13-7 0 8-6 15-18 15" />
      <path d="M12 41h24" />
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
};

export function CategoryIcon({ k, size = 64 }: { k: string; size?: number }) {
  const icon = ICONS[k];
  if (!icon) return null;
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className="cat-icon">{icon}</svg>;
}
