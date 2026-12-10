"use client";

import Link from "next/link";
import { KINDS, LV, PRESETS } from "@/lib/content/programs";
import { ChevronRight } from "./Icons";

// Ready-made programs and plans by body type (owner, Dec 10). Shown on Programs, on Workouts → Browse by → Programs.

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

/** Plans by body type: each opens Build my week set up for it. */
export function BodyTypePlans() {
  return (
    <section className="stack-sm" aria-label="Plans by body type">
      <span className="label">By body type</span>
      <div className="stack-sm" style={{ gap: 8 }}>
        {([["ecto", "Naturally lean", "Ectomorph · 3 days · heavy, 6–8 reps", "ppl", 3], ["meso", "Naturally muscular", "Mesomorph · 4 days · 8–12 reps", "ul", 4], ["endo", "Gains easily", "Endomorph · 5 days · circuits and HIIT", "full", 5]] as const).map(([k, name, sub, kind, days]) => (
          <Link key={k} href={`/plan?kind=${kind}&days=${days}&body=${k}`} className="repeat-cta">
            <span className="grow"><b>{name}</b><span className="small muted" style={{ display: "block" }}>{sub}</span></span>
            <ChevronRight />
          </Link>
        ))}
      </div>
      <Link className="link small" href="/learn?topic=body">What are body types? ›</Link>
    </section>
  );
}
