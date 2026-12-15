"use client";

// Watch the moves (3.4 workout page): every move in a section, one card each, so you can see them all before you
// start. The 3D figure was removed Dec 12 (it didn't work well): each card links to the How-to steps and a
// YouTube video, which is how people learn a move they don't know.
import Link from "next/link";
import { howtoFor, videoUrl } from "@/lib/content/howto";
import type { Line } from "@/lib/library";
import { matchExercise } from "@/lib/moves";
import { PlayIcon, XIcon } from "./Icons";

export function WatchMoves({ title, lines, onClose, onSteps }: { title: string; lines: Line[]; onClose: () => void; onSteps?: (i: number) => void }) {
  return (
    <div className="watch" role="dialog" aria-modal="true" aria-label={`Watch the exercises: ${title}`}>
      <div className="watch-head">
        <div>
          <span className="label accent">Watch the exercises · {lines.length}</span>
          <h2 className="title" style={{ fontSize: 24, margin: "4px 0 0" }}>{title}</h2>
        </div>
        <button className="icon-btn" aria-label="Close" onClick={onClose}><XIcon /></button>
      </div>
      <div className="watch-list">
        {lines.map((l, i) => {
          const ex = matchExercise(l.name);
          const library = !ex.id.startsWith("move:");
          return (
            <article key={i} className="watch-card">
              <div className="watch-body">
                <div className="between" style={{ alignItems: "flex-start", gap: 10 }}>
                  <span className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                    <span className="watch-n">{i + 1}</span>
                    <b style={{ fontSize: 18, paddingTop: 2 }}>{l.name}</b>
                  </span>
                  <span className="amt-pill">{l.secs !== null ? `${Math.floor(l.secs / 60)}:${String(l.secs % 60).padStart(2, "0")}` : `×${l.reps}`}</span>
                </div>
                {(l.extra || l.note) && <span className="small muted">{[l.extra, l.note].filter(Boolean).join(" · ")}</span>}
                <div className="watch-actions">
                  {onSteps
                    ? <button className="btn" onClick={() => onSteps(i)}>How-to steps</button>
                    : library
                    ? <Link className="btn" href={`/exercises/${encodeURIComponent(ex.id)}`}>How-to steps</Link>
                    : <Link className="btn" href={`/moves?name=${encodeURIComponent(l.name)}`}>How-to steps</Link>}
                  <a className="btn primary" href={videoUrl(l.name, howtoFor(l.name))} target="_blank" rel="noopener noreferrer"><PlayIcon size={14} /> Watch on YouTube</a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
