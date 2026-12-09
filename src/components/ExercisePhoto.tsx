"use client";

import { useEffect, useState } from "react";
import photos from "@/lib/exercise-photos.json";
import { PauseIcon, PlayIcon } from "./Icons";

// Exercise photos (3.3 fallback, handoff section 7 item 2): start and end positions from free-exercise-db
// (public domain, github.com/yuhonas/free-exercise-db). Each picture downloads only when it is on screen
// (loading="lazy"; the end photo only once the demo flips to it), then the browser keeps it (next.config.ts).
type Entry = { photos: string[]; same: boolean; source: string };
const INDEX = photos as Record<string, Entry>;

export function photoFor(exerciseId: string): Entry | null {
  return INDEX[exerciseId] ?? null;
}

const src = (file: string) => `/exercises/${file}`;

/** Small still of the start position, for list rows. Nothing renders if the exercise has no photo. */
export function ExerciseThumb({ id, size = 56 }: { id: string; size?: number }) {
  const p = photoFor(id);
  if (!p) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src(p.photos[0])}
      alt=""
      loading="lazy"
      decoding="async"
      width={size}
      height={Math.round(size * 0.75)}
      style={{ width: size, height: Math.round(size * 0.75), objectFit: "cover", borderRadius: 8, flex: "none", background: "#fff" }}
    />
  );
}

/** The demo: start ⇄ end every 1.2 s, with a pause button. Still for people who ask for less motion. */
export function ExerciseDemo({ id, name }: { id: string; name: string }) {
  const p = photoFor(id);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [seenEnd, setSeenEnd] = useState(false);
  const two = !!p && p.photos.length > 1;

  useEffect(() => {
    if (!two || !playing) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setPlaying(false); return; }
    const t = window.setInterval(() => setFrame((f) => 1 - f), 1200);
    return () => window.clearInterval(t);
  }, [two, playing]);
  useEffect(() => { if (frame === 1) setSeenEnd(true); }, [frame]);

  if (!p) return null;
  return (
    <figure style={{ margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ position: "relative", aspectRatio: "3 / 2", borderRadius: 18, overflow: "hidden", background: "#fff" }}>
        {p.photos.map((f, i) =>
          i === 0 || seenEnd || frame === 1 ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={f}
              src={src(f)}
              alt={i === 0 ? `${name}: start position` : `${name}: end position`}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: frame === i ? 1 : 0, transition: "opacity 180ms" }}
            />
          ) : null,
        )}
        {two && (
          <div style={{ position: "absolute", left: 10, right: 10, bottom: 10, display: "flex", gap: 6, alignItems: "center" }}>
            <button className="btn tiny" style={{ background: "rgba(10,12,10,.75)" }} onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause demo" : "Play demo"}>
              {playing ? <PauseIcon size={14} /> : <PlayIcon size={12} />}
            </button>
            {["Start", "End"].map((l, i) => (
              <button key={l} className="btn tiny" style={{ background: frame === i ? "var(--accent)" : "rgba(10,12,10,.75)", color: frame === i ? "var(--on-accent)" : "#fff" }} onClick={() => { setPlaying(false); setFrame(i); }} aria-pressed={frame === i}>
                {l}
              </button>
            ))}
          </div>
        )}
      </div>
      <figcaption className="small faint">
        {p.same ? "" : "Photo shows a similar move. "}Photos: free-exercise-db (public domain).
      </figcaption>
    </figure>
  );
}
