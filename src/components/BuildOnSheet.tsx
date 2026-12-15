"use client";

// "Build on this" (owner, Dec 12): one workout grows into next time, this week, or a 4–8 week plan, with the reason.
import Link from "next/link";
import { useState } from "react";
import { longBuild, partnerFor, shortBuild, SPANS, whyPartner, type Span } from "@/lib/buildOn";
import { shortDate } from "@/lib/dates";
import type { Fit, LibWorkout } from "@/lib/library";
import type { Data, Workout } from "@/lib/types";
import { XIcon } from "./Icons";
import { ProgramCard } from "./ProgramCard";

export function BuildOnSheet({ d, w, fit, onClose }: { d: Data; w: LibWorkout; fit: Fit; onClose: () => void }) {
  const [span, setSpan] = useState<Span | null>(null);
  const [added, setAdded] = useState<Workout[] | null>(null);
  const [started, setStarted] = useState<string | undefined>();
  const long = span === "month" || span === "2months" ? longBuild(w, fit, span) : null;
  const partner = partnerFor(w, fit);
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Build on this" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>{span ? SPANS.find((x) => x.key === span)!.title : "Build on this"}</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        {!span && <>
          <span className="small muted">Doing it again is how you get better. Pick how far ahead to plan.</span>
          <div className="stack-sm">
            {SPANS.map((x) => (
              <button key={x.key} className="pick-row" onClick={() => { setSpan(x.key); setAdded(null); }}>
                <span className="grow" style={{ textAlign: "left" }}><b>{x.title}</b><span className="small muted" style={{ display: "block" }}>{x.line}</span></span><span className="muted">›</span>
              </button>
            ))}
          </div>
        </>}
        {(span === "next" || span === "week") && (added ? (
          <div className="stack-sm">
            <b>On your calendar ✓</b>
            {added.map((x) => <Link key={x.id} href={`/workout/${x.id}`} className="between pt-row" onClick={onClose}><span><b>{x.name}</b><span className="small muted" style={{ display: "block" }}>{shortDate(x.date)}</span></span><span className="muted">›</span></Link>)}
          </div>
        ) : (
          <div className="stack-sm">
            {span === "week" && <>
              <span className="label">Partner workout</span>
              <Link href={`/workout/browse/${partner.key}`} className="between pt-row" onClick={onClose}><span><b>{partner.name}</b><span className="small muted" style={{ display: "block" }}>{partner.focus}</span></span><span className="muted">›</span></Link>
              <p className="small" style={{ margin: 0 }}><b>Why:</b> {whyPartner(w)}</p>
            </>}
            <p className="small" style={{ margin: 0 }}><b>{span === "next" ? "Why again:" : "Then:"}</b> the same exercises again let you add a rep or a little weight. That small step each time is what builds strength.</p>
            <button className="btn primary" onClick={() => setAdded(shortBuild(w, fit, span))}>{span === "next" ? "Add it in 2 days" : "Add both days"}</button>
          </div>
        ))}
        {long && <ProgramCard d={d} p={long} startedId={started} onStarted={setStarted} onDone={onClose} />}
        {span && !added && !started && <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setSpan(null)}>‹ Other options</button>}
      </div>
    </div>
  );
}
