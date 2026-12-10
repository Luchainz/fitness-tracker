"use client";

// Watch the moves (3.4 workout page, Dec 9): every move in a section, one card each, so you can see them all
// before you start. Our own 3D figure: a still first, tap ▶ to play it live (drag to turn). Moves we don't draw
// yet say so and show the coaching note instead of a wrong picture.
import Link from "next/link";
import { howtoFor, videoUrl } from "@/lib/content/howto";
import { useState } from "react";
import { figureKind } from "@/lib/figure3d";
import type { Line } from "@/lib/library";
import { matchExercise } from "@/lib/moves";
import { ExerciseDemo, HeroFigure } from "./ExerciseFigure";
import { PlayIcon, XIcon } from "./Icons";

export function WatchMoves({ title, lines, onClose }: { title: string; lines: Line[]; onClose: () => void }) {
  const [playing, setPlaying] = useState<number | null>(null); // one live 3D at a time keeps phones fast
  return (
    <div className="watch" role="dialog" aria-modal="true" aria-label={`Watch the moves: ${title}`}>
      <div className="watch-head">
        <div>
          <span className="label accent">Watch the moves · {lines.length}</span>
          <h2 className="title" style={{ fontSize: 24, margin: "4px 0 0" }}>{title}</h2>
        </div>
        <button className="icon-btn" aria-label="Close" onClick={onClose}><XIcon /></button>
      </div>
      <div className="watch-list">
        {lines.map((l, i) => {
          const ex = matchExercise(l.name);
          const kind = figureKind(ex.id);
          const library = !ex.id.startsWith("move:");
          return (
            <article key={i} className="watch-card">
              <div className="watch-media">
                <span className="watch-n">{i + 1}</span>
                {kind === null ? (
                  <div className="watch-none">
                    <span aria-hidden className="watch-letter">{l.name.replace(/[^a-z]/i, "").charAt(0).toUpperCase()}</span>
                    <span className="small">Tap How-to steps or Video below</span>
                  </div>
                ) : playing === i ? (
                  <ExerciseDemo id={ex.id} name={l.name} equipment={ex.equipment} />
                ) : (
                  <button className="watch-still" aria-label={`Play ${l.name}`} onClick={() => setPlaying(i)}>
                    <HeroFigure id={ex.id} size={230} />
                    <span className="watch-play"><PlayIcon size={22} /></span>
                  </button>
                )}
              </div>
              <div className="watch-body">
                <div className="between" style={{ alignItems: "flex-start" }}>
                  <b style={{ fontSize: 17 }}>{l.name}</b>
                  <span className="amt-pill">{l.secs !== null ? `${Math.floor(l.secs / 60)}:${String(l.secs % 60).padStart(2, "0")}` : `×${l.reps}`}</span>
                </div>
                {(l.extra || l.note) && <span className="small muted">{[l.extra, l.note].filter(Boolean).join(" · ")}</span>}
                <div className="row" style={{ gap: 10 }}>
                  {kind === "close" && <span className="small faint">Close match shown</span>}
                  {library
                    ? <Link className="link" href={`/exercises/${encodeURIComponent(ex.id)}`}>How-to steps ›</Link>
                    : <Link className="link" href={`/moves?name=${encodeURIComponent(l.name)}`}>How-to steps ›</Link>}
                  <a className="link" href={videoUrl(l.name, howtoFor(l.name))} target="_blank" rel="noopener noreferrer">▶ Video</a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
