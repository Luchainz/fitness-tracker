"use client";

// A long plan (from Giddit or "Build on this"): its phases, then pick which weeks to add (owner, Dec 12:
// "add week 1 and week 3 and just do those 2"). All weeks are picked to start; tap a week to leave it out.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { daysPerWeek, programWeeks, startProgram, type AiProgram } from "@/lib/assistant";
import type { Data } from "@/lib/types";

export function ProgramCard({ d, p, startedId, onStarted, onDone }: { d: Data; p: AiProgram; startedId?: string; onStarted: (id: string) => void; onDone: () => void }) {
  const router = useRouter();
  const weeks = programWeeks(p);
  const span = weeks >= 52 ? `${Math.round((weeks / 52) * 10) / 10} yr${weeks >= 104 ? "s" : ""}` : weeks >= 8 ? `${Math.round(weeks / 4.345)} months` : `${weeks} weeks`;
  const active = d.programs.find((r) => r.status === "active");
  // Week chips for plans up to 16 weeks; longer plans pick by phase (a chip per phase).
  const byPhase = weeks > 16;
  // Extend plans are written one week at a time (owner, Dec 15): "Week 3: First step up", no "1 wk" after each.
  const weekly = p.phases.every((ph) => Math.round(ph.weeks) === 1 && /^Week \d+/.test(ph.name));
  const ranges: [number, number][] = [];
  { let w = 1; for (const ph of p.phases) { const n = Math.max(1, Math.round(ph.weeks)); ranges.push([w, Math.min(weeks, w + n - 1)]); w += n; } }
  const [off, setOff] = useState<Set<number>>(new Set());
  const all = Array.from({ length: weeks }, (_, i) => i + 1);
  const picked = all.filter((n) => !off.has(n));
  const toggle = (ns: number[]) => { const s = new Set(off); const on = ns.every((n) => !s.has(n)); ns.forEach((n) => (on ? s.add(n) : s.delete(n))); setOff(s); };
  return (
    <div className="ai-card">
      <div className="between"><b>{p.name}</b><span className="small muted num">{span} · {daysPerWeek(p)} days/wk</span></div>
      {p.expect && <span className="small ai-expect">{p.expect}</span>}
      {p.phases.map((ph, i) => (
        <div key={i} className="ai-phase">
          <span className="label">{ph.name}{weekly ? "" : <> · {byPhase || ranges[i][0] === ranges[i][1] ? "" : `weeks ${ranges[i][0]}–${ranges[i][1]} · `}{Math.round(ph.weeks)} wk{Math.round(ph.weeks) === 1 ? "" : "s"}</>}</span>
          <span className="small">{ph.why ? <><b>What:</b> {ph.focus}</> : ph.focus}</span>
          {ph.why && <span className="small"><b>Why:</b> {ph.why}</span>}
          <span className="small muted">{ph.days.map((x) => `${x.weekday} ${x.name}`).join(" · ")}</span>
        </div>
      ))}
      {startedId
        ? <button className="btn small" onClick={() => { onDone(); router.push("/programs"); }}>On your calendar ✓ See it in Programs</button>
        : <>
            {weeks > 1 && <>
              <span className="label">{byPhase ? "Phases to add" : "Weeks to add"} <span className="muted">· tap to leave one out</span></span>
              <div className="week-pick" role="group" aria-label={byPhase ? "Phases to add" : "Weeks to add"}>
                {byPhase
                  ? p.phases.map((ph, i) => { const ns = all.slice(ranges[i][0] - 1, ranges[i][1]); const on = ns.every((n) => !off.has(n)); return <button key={i} className={`chip sq ${on ? "on" : ""}`} aria-pressed={on} onClick={() => toggle(ns)}>{on && "✓ "}{ph.name}</button>; })
                  : all.map((n) => { const on = !off.has(n); return <button key={n} className={`chip sq ${on ? "on" : ""}`} aria-pressed={on} onClick={() => toggle([n])}>{on && "✓ "}Week {n}</button>; })}
              </div>
            </>}
            {active && <span className="small muted">This replaces {active.name}. Finished workouts stay in your history.</span>}
            <button className="btn small primary" disabled={!picked.length} onClick={() => onStarted(startProgram(d, p, undefined, picked.length === weeks ? undefined : picked).id)}>
              {picked.length === weeks ? "Put it on my calendar" : `Add ${picked.length} week${picked.length === 1 ? "" : "s"} to my calendar`}
            </button>
            <span className="small muted">Starts Monday{picked.length < weeks ? ", the weeks you picked back to back" : ""}. You can change any day or move.</span>
          </>}
    </div>
  );
}
