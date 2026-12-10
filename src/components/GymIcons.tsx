// Gym icons (owner, Dec 10): drawn for GIDDIT, one 2px stroke on a 24px grid, so they sit together and need no licence.
export type GymIcon = "dumbbell" | "kettlebell" | "barbell" | "plate" | "heart" | "run" | "yoga" | "rope" | "flame" | "moon"
  | "meal" | "drop" | "steps" | "scale" | "smile" | "note" | "clip" | "book" | "target" | "chart" | "people" | "journal";

const PATHS: Record<GymIcon, string> = {
  dumbbell: "M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12",
  kettlebell: "M9 8a3 3 0 0 1 6 0M7.6 10h8.8a6 6 0 1 1-8.8 0z",
  barbell: "M2 12h20M5 7v10M8 5v14M16 5v14M19 7v10",
  plate: "M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18zM12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6z",
  heart: "M3 12h4l2-5 4 10 2-5h6",
  run: "M14 2.5a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM9 21l2.5-6 3 2.5V22M6 12l3-4h5l2 4 3 1M11.5 15l1.5-5",
  yoga: "M12 3a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM12 7.5v6M5 11l7 2 7-2M7 19c2-1.5 3.5-2.5 5-5.5 1.5 3 3 4 5 5.5",
  rope: "M5 3v5M19 3v5M5 8c0 10 14 10 14 0",
  flame: "M12 21c-4 0-6.5-2.7-6.5-6 0-4 4-6 4-10 2.5 1.5 4 3.5 4.5 6 1-1 1.5-2 1.5-3.5 2 2 3 4.5 3 7.5 0 3.3-2.5 6-6.5 6z",
  moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  meal: "M6 3v7a2 2 0 0 0 4 0V3M8 3v18M17 3c-2 0-3 2.5-3 6s1 4 3 4v8",
  drop: "M12 3c3.5 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.5-6.5 6-11z",
  steps: "M8 3c1.7 0 2.5 2 2.5 4.5S9.7 12 8 12 5.5 10 5.5 7.5 6.3 3 8 3zM6 14.5h4v2a2 2 0 0 1-4 0zM16 8c1.7 0 2.5 2 2.5 4.5S17.7 17 16 17s-2.5-2-2.5-4.5S14.3 8 16 8zM14 19.5h4v.5a2 2 0 0 1-4 0z",
  scale: "M4 6h16l-2 14H6zM9 10a3 3 0 0 1 6 0M12 10l1.5-1.5",
  smile: "M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18zM8.5 14c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2M9 9.5h.01M15 9.5h.01",
  note: "M5 4h10l4 4v12H5zM15 4v4h4M8 12h8M8 16h6",
  clip: "M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.5 3.5 0 0 1 5 5L10 17.5a2 2 0 0 1-3-3l7.5-7.5",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7",
  target: "M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18zM12 7.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9zM12 11a1 1 0 1 1 0 2a1 1 0 1 1 0-2z",
  chart: "M4 20h16M6 16l4-5 3 3 5-7M15 7h3v3",
  people: "M9 4a3 3 0 1 1 0 6a3 3 0 1 1 0-6zM3 20c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5M16 4.5a3 3 0 0 1 0 5.5M18 14.5c1.8.7 3 2.6 3 5.5",
  journal: "M6 3h11a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 3v18M12 8h4M12 12h4",
};

/** Colour for each app section's icon tile (one place, so Quick log, Journal and Explore agree). */
export const ICON_COLOR: Partial<Record<GymIcon, string>> = {
  meal: "#ff9f43", drop: "#2f8cff", steps: "#18b6a4", scale: "#8a4fd8", smile: "#f5b700", moon: "#6366f1", note: "#64748b",
  clip: "#db2777", dumbbell: "#ff6a3d", book: "#0ea5e9", journal: "#f97316", target: "#e8364a", chart: "#16a34a", people: "#2563eb",
};

/** An icon on a soft tile in its colour (Quick log, Journal cards, Explore). */
export function IconTile({ name, size = 22, box = 40 }: { name: GymIcon; size?: number; box?: number }) {
  const c = ICON_COLOR[name] ?? "#64748b";
  return (
    <span className="icon-tile" style={{ width: box, height: box, background: `color-mix(in srgb, ${c} 16%, var(--surface))`, color: `color-mix(in srgb, ${c} 82%, var(--text))` }} aria-hidden>
      <Gym name={name} size={size} />
    </span>
  );
}

export function Gym({ name, size = 20, className }: { name: GymIcon; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
