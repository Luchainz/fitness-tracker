"use client";

// When? (owner, Dec 15): finishing a build asks one thing. Now starts it, Pick a day puts it on ONE date, Later keeps
// it (bookmark). Repeating it comes after, as a follow-up ("Repeat it?"), never as a choice up front.
import { useState } from "react";
import { MI } from "./ActionMenu";
import { BookmarkIcon } from "./LibraryCards";
import { PlayIcon } from "./Icons";
import { ScheduleSheet } from "./ScheduleSheet";

export function WhenRow({ name, disabled, kept, onNow, onDay, onLater, nowLabel = "Now" }: {
  name: string; disabled?: boolean; kept?: boolean; nowLabel?: string;
  onNow: () => void; onDay: (day: string, more: string[]) => void; onLater?: () => void;
}) {
  const [sched, setSched] = useState(false);
  return (
    <div className="when-row" role="group" aria-label="When?">
      <button className="btn primary grow" disabled={disabled} onClick={onNow}><PlayIcon size={16} /> {nowLabel}</button>
      <button className="icon-btn when-ic" disabled={disabled} aria-label="Pick a day" onClick={() => setSched(true)}>{MI.calendar}</button>
      {onLater && <button className={`icon-btn when-ic ${kept ? "on" : ""}`} disabled={disabled || kept} aria-pressed={!!kept} aria-label={kept ? "Saved" : "Save as workout"} onClick={onLater}><BookmarkIcon on={!!kept} size={22} /></button>}
      {sched && <ScheduleSheet name={name} onClose={() => setSched(false)} onPick={(day, more) => { setSched(false); onDay(day, more); }} />}
    </div>
  );
}

/** "Repeat it?" (owner, Dec 15): the follow-up after a day is picked. Once, or More often… (both open the one calendar sheet). */
export function RepeatAsk({ onPick, onClose }: { onPick: (n?: number) => void; onClose: () => void }) {
  return (
    <div className="card repeat-ask" role="status">
      <div className="between">
        <b className="row" style={{ gap: 8 }}><span aria-hidden className="ra-ic">{MI.extend}</span>Repeat it?</b>
        <button className="icon-btn sm plain" aria-label="No thanks" onClick={onClose}>×</button>
      </div>
      <div className="chips">
        <button className="chip" onClick={() => onPick(1)}>Once</button>
        <button className="chip" onClick={() => onPick()}>More often…</button>
      </div>
    </div>
  );
}
