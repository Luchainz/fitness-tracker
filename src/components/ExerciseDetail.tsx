"use client";

// The one exercise page (owner, Dec 12: "like a store, every product page looks the same"). Same layout as a
// workout's page: hero, three facts, an options row, Learn it (YouTube + steps), the details, then one bottom bar.
// Used for library exercises (/exercises/<id>) and named moves from ready-made workouts (/moves?name=…).
import Link from "next/link";
import type { ReactNode } from "react";
import { BackButton } from "./Chrome";
import { partInfo } from "@/lib/parts";
import { FoundationCard } from "./FoundationCard";

export type DetailFact = { v: string; k: string };

export function ExerciseDetail({
  name, part, facts, video, save, steps, feel, avoid, notes, children, primary, similarHref,
}: {
  name: string; part: string; facts: DetailFact[]; video: string; save?: ReactNode;
  steps: string[]; feel?: string; avoid?: string; notes?: string; children?: ReactNode;
  primary?: { label: string; on?: boolean; onClick: () => void }; similarHref?: string;
}) {
  const pi = partInfo(part);
  const from = pi?.color ?? "#7cc22e", to = pi?.to ?? "#1f3a10";
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <>
      <div className="cat-card cat-hero" style={{ "--from": from, "--to": to, height: 200 } as React.CSSProperties}>
        <span className="hero-word">{part}</span>
      </div>
      <div className="float-top" style={{ right: 14, display: "flex", justifyContent: "space-between" }}>
        <BackButton />
        {save && <span style={{ background: "var(--surface)", borderRadius: "50%" }}>{save}</span>}
      </div>

      <div className="stack-sm">
        <span className="cat-tag" style={{ color: `color-mix(in srgb, ${from} 65%, var(--text))` }}>Exercise · {part}</span>
        <h1 className="title" style={{ fontSize: 30 }}>{name}</h1>
      </div>

      <div className="stat-strip">
        {facts.slice(0, 3).map((f) => <div key={f.k} className="stat"><span className="v">{f.v}</span><span className="k">{f.k}</span></div>)}
      </div>

      <div className="fit-chips" role="group" aria-label="Options">
        {similarHref
          ? <Link className="fit-chip" href={similarHref}>⇄ Similar moves</Link>
          : <button className="fit-chip" onClick={() => go("similar")}>⇄ Similar moves</button>}
      </div>

      <div className="watch-actions">
        <a className="btn primary big" href={video} target="_blank" rel="noopener noreferrer">▶ Watch on YouTube</a>
        <button className="btn big" onClick={() => go("steps")}>How-to steps</button>
      </div>

      <section className="card" id="steps">
        <span className="card-title">How to do it</span>
        {steps.length === 0 && !notes && <span className="small muted">No written steps for this one yet. The video shows how it&apos;s done.</span>}
        {steps.map((s, i) => (
          <div key={i} className="row" style={{ alignItems: "flex-start" }}>
            <span className="step-n">{i + 1}</span>
            <span style={{ color: "var(--text-2)" }}>{s}</span>
          </div>
        ))}
        {notes && <p style={{ margin: 0, whiteSpace: "pre-wrap", color: "var(--text-2)" }}>{notes}</p>}
        {(feel || avoid) && (
          <div className="stack-sm" style={{ gap: 8, paddingTop: 4 }}>
            {feel && <div className="stack-sm" style={{ gap: 2 }}><span className="label accent">You should feel it in</span><span>{feel}</span></div>}
            {avoid && <div className="stack-sm" style={{ gap: 2 }}><span className="label" style={{ color: "var(--warn)" }}>Avoid</span><span>{avoid}</span></div>}
          </div>
        )}
      </section>

      <FoundationCard name={name} />

      {children}

      <span className="small faint">Videos open YouTube; they&apos;re made by other people, so pick one from a coach you trust.</span>

      {primary && (
        <button className={`btn block big ${primary.on ? "" : "primary"}`} style={{ marginBottom: 64 }} onClick={primary.onClick}>{primary.label}</button>
      )}
    </>
  );
}
