"use client";

import Link from "next/link";
import { useState } from "react";
import { libWorkout } from "@/lib/library";
import { addDays, todayKey } from "@/lib/dates";
import { occurrences } from "@/lib/routines";
import type { Data } from "@/lib/types";

// Your workouts (owner, Dec 10): a 2-column grid on the Workouts tab, so 6 show at once. No sideways scrolling.
// Saved / Scheduled / Completed / Made by me open their list on the same screen (onPick).
function Art({ d, fill = false }: { d: string; fill?: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill={fill ? "#fff" : "none"} stroke="#fff" strokeWidth={fill ? 1.2 : 2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export type ListTile = "saved" | "scheduled" | "completed" | "mine";
export function YourWorkoutsGrid({ d, onPick, open }: { d: Data; onPick?: (k: ListTile) => void; open?: ListTile | null }) {
  const [more, setMore] = useState(false);
  const today = todayKey();
  const ws = Object.values(d.workouts);
  const saved = d.saved.filter((k) => (k.startsWith("w:") ? d.workouts[k.slice(2)] : k.startsWith("p:") ? d.programs.find((p) => p.id === k.slice(2)) : k.startsWith("l:") ? libWorkout(k.slice(2)) : d.routines[k.slice(2)])).length;
  const scheduled = ws.filter((w) => w.status === "planned").length + occurrences(d, today, addDays(today, 60)).length;
  const completed = ws.filter((w) => w.status === "completed" || w.status === "incomplete").length;
  const mine = Object.keys(d.routines).length;
  const n = (k: number) => `${k} workout${k === 1 ? "" : "s"}`;

  const tiles = [
    { k: "saved" as ListTile, href: "/workout?tab=saved", name: "Saved", sub: n(saved), bg: "#4f8a1e", art: <Art d="M6 3.5h12v17l-6-4.2-6 4.2z" fill /> },
    { k: "scheduled" as ListTile, href: "/workout?tab=scheduled", name: "Scheduled", sub: n(scheduled), bg: "#1f7fa8", art: <Art d="M3.5 5h17v15h-17zM3.5 10h17M8 3v4M16 3v4" /> },
    { k: "completed" as ListTile, href: "/workout?tab=completed", name: "Completed", sub: n(completed), bg: "#c2602a", art: <Art d="M5 12.5l4.5 4.5L19 7.5" /> },
    { k: "mine" as ListTile, href: "/workout?tab=mine", name: "Made by me", sub: n(mine), bg: "#9b4fb8", art: <Art d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /> },
    { href: "/programs", name: "Programs", sub: "2–4 weeks", bg: "#17877a", art: <Art d="M4 19h16M5 15l4-5 4 3 6-7" /> },
    { href: "/exercises", name: "Exercises", sub: "Every move", bg: "#5b5bd6", art: <Art d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" /> },
  ];
  const shown = more ? tiles : tiles.slice(0, 6);
  const extra = tiles.length - 6;

  return (
    <section className="stack-sm" aria-label="Your workouts">
      <h2 className="title" style={{ fontSize: 22 }}>Your workouts</h2>
      <div className="yw-grid">
        {shown.map((t) => {
          const inner = (
            <>
              <span className="yw-art" style={{ background: t.bg }}>{t.art}</span>
              <span style={{ minWidth: 0 }}>
                <b>{t.name}</b>
                <span className="small muted">{t.sub}</span>
              </span>
            </>
          );
          const k = "k" in t ? t.k : undefined;
          return k && onPick
            ? <button key={t.name} className={`yw-tile ${open === k ? "on" : ""}`} aria-pressed={open === k} onClick={() => onPick(k)}>{inner}</button>
            : <Link key={t.name} href={t.href} className="yw-tile">{inner}</Link>;
        })}
      </div>
      {extra > 0 && (
        <button className="link small" style={{ alignSelf: "center", padding: "4px 12px" }} onClick={() => setMore(!more)} aria-expanded={more}>
          {more ? "Show less ▴" : `Show ${extra} more ▾`}
        </button>
      )}
    </section>
  );
}
