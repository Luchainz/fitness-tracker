"use client";

import Link from "next/link";
import { useState } from "react";
import { LIBRARY, libWorkout } from "@/lib/library";
import { addDays, todayKey } from "@/lib/dates";
import { occurrences } from "@/lib/routines";
import type { Data } from "@/lib/types";

// Your workouts (owner, Dec 10): moved from the bottom of the Workout tab to Home, as a 2-column grid so 6 show at
// once with Show more for the rest. No sideways scrolling.
function Art({ d, fill = false }: { d: string; fill?: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill={fill ? "#fff" : "none"} stroke="#fff" strokeWidth={fill ? 1.2 : 2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function YourWorkoutsGrid({ d }: { d: Data }) {
  const [more, setMore] = useState(false);
  const today = todayKey();
  const ws = Object.values(d.workouts);
  const saved = d.saved.filter((k) => (k.startsWith("w:") ? d.workouts[k.slice(2)] : k.startsWith("p:") ? d.programs.find((p) => p.id === k.slice(2)) : k.startsWith("l:") ? libWorkout(k.slice(2)) : d.routines[k.slice(2)])).length;
  const scheduled = ws.filter((w) => w.status === "planned").length + occurrences(d, today, addDays(today, 60)).length;
  const completed = ws.filter((w) => w.status === "completed" || w.status === "incomplete").length;
  const mine = Object.keys(d.routines).length;
  const n = (k: number) => `${k} workout${k === 1 ? "" : "s"}`;

  const tiles = [
    { href: "/workout?tab=saved", name: "Saved", sub: n(saved), bg: "#4f8a1e", art: <Art d="M6 3.5h12v17l-6-4.2-6 4.2z" fill /> },
    { href: "/workout/browse", name: "All workouts", sub: n(LIBRARY.length), bg: "#5b5bd6", art: <Art d="M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z" fill /> },
    { href: "/workout?tab=scheduled", name: "Scheduled", sub: n(scheduled), bg: "#1f7fa8", art: <Art d="M3.5 5h17v15h-17zM3.5 10h17M8 3v4M16 3v4" /> },
    { href: "/workout?tab=completed", name: "Completed", sub: n(completed), bg: "#c2602a", art: <Art d="M5 12.5l4.5 4.5L19 7.5" /> },
    { href: "/workout?tab=mine", name: "Made by me", sub: n(mine), bg: "#9b4fb8", art: <Art d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /> },
    { href: "/workout/new", name: "Build your own", sub: "Tick off exercises", bg: "#3a423c", art: <Art d="M12 5v14M5 12h14" /> },
    { href: "/programs", name: "Programs", sub: "2–4 week plans", bg: "#17877a", art: <Art d="M4 19h16M5 15l4-5 4 3 6-7" /> },
    { href: "/coach", name: "Help me build it", sub: "I pick the moves", bg: "#c4466f", art: <Art d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z" fill /> },
  ];
  const shown = more ? tiles : tiles.slice(0, 6);

  return (
    <section className="stack-sm" aria-label="Your workouts">
      <span className="label">Your workouts</span>
      <div className="yw-grid">
        {shown.map((t) => (
          <Link key={t.name} href={t.href} className="yw-tile">
            <span className="yw-art" style={{ background: t.bg }}>{t.art}</span>
            <span style={{ minWidth: 0 }}>
              <b>{t.name}</b>
              <span className="small muted">{t.sub}</span>
            </span>
          </Link>
        ))}
      </div>
      <button className="link small" style={{ alignSelf: "center", padding: "4px 12px" }} onClick={() => setMore(!more)} aria-expanded={more}>
        {more ? "Show less ▴" : `Show ${tiles.length - 6} more ▾`}
      </button>
    </section>
  );
}
