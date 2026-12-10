"use client";

import Link from "next/link";
import { KINDS, LV, PRESETS } from "@/lib/content/programs";
import { ChevronRight } from "./Icons";

// Ready-made programs (owner, Dec 10; plans by body type moved to Learn the same day). Shown on Programs, on Workouts → Browse by → Programs.

/** The ready-to-go programs as tiles. Each opens Programs with that one picked. */
export function ProgramTiles() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
      {PRESETS.map(([name, kind, days, lv, weeks], i) => {
        const k = KINDS[kind];
        return (
          <Link key={name} href={`/programs?p=${i}`}
            style={{ position: "relative", minHeight: 82, padding: "10px 12px", borderRadius: 14, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 2,
              border: "1px solid var(--border)", background: `linear-gradient(150deg, ${k.color}33, var(--surface) 70%)`, color: "var(--text)" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={k.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", top: 10, right: 10 }} aria-hidden><path d={k.icon} /></svg>
            <b style={{ fontSize: 13.5, paddingRight: 24 }}>{name}</b>
            <span className="small muted" style={{ fontSize: 11.5 }}>{weeks} wks · {days} days · {LV[lv][0]}</span>
          </Link>
        );
      })}
    </div>
  );
}

