"use client";

// Photos (owner, Dec 12): every photo and video you took in one place, newest first, each labelled with where it's
// from (the workout, a meal, a move) and the date and time. On this phone only.
import Link from "next/link";
import { useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { Thumb, Viewer } from "@/components/MediaStrip";
import { PhotoCompare } from "@/components/PhotoCompare";
import { mediaWhere } from "@/lib/media";
import { shortDate } from "@/lib/dates";
import type { Data, MediaMeta } from "@/lib/types";

const KINDS = [["all", "All"], ["workout", "Workouts"], ["journal", "Food & journal"], ["exercise", "Exercises"]] as const;

export default function PhotosPage() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>("all");
  const [open, setOpen] = useState<MediaMeta | null>(null);
  const [compare, setCompare] = useState(false);
  const pics = mediaWhere(d, (m) => m.kind === "photo");
  const all = mediaWhere(d, (m) => m.kind !== "file" && (kind === "all" || m.where === kind)).sort((a, b) => b.createdAt - a.createdAt);
  const label = (m: MediaMeta) => {
    const w = m.workoutId ? d.workouts[m.workoutId] : undefined;
    return m.where === "workout" ? (w?.name || "Workout") : m.where === "exercise" ? (m.exerciseName || "Exercise") : m.mealUid ? "Meal" : "Journal";
  };
  const groups = new Map<string, MediaMeta[]>();
  for (const m of all) { const k = m.date || new Date(m.createdAt).toISOString().slice(0, 10); groups.set(k, [...(groups.get(k) ?? []), m]); }
  return (
    <>
      <div className="head"><BackButton /><h1 className="title page-title grow">Photos</h1></div>
      <span className="small muted">Progress pics, food, anything you took. On this phone only.</span>
      {pics.length >= 2 && !compare && <button className="btn small" style={{ alignSelf: "flex-start" }} onClick={() => setCompare(true)}>⇆ Compare: day 1 vs today</button>}
      {compare && <PhotoCompare photos={pics} onClose={() => setCompare(false)} />}
      <div className="chips">{KINDS.map(([k, t]) => <button key={k} className={`chip ${kind === k ? "on" : ""}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{t}</button>)}</div>
      {!all.length && <span className="small muted">Nothing yet. Tap the camera on a workout to add one.</span>}
      {[...groups.entries()].map(([day, list]) => (
        <section key={day} className="card" style={{ gap: 10 }}>
          <b>{shortDate(day)}</b>
          <div className="photo-list">
            {list.map((m) => (
              <div key={m.id} className="photo-item">
                <Thumb m={m} size={72} onOpen={() => setOpen(m)} />
                <span className="grow" style={{ minWidth: 0 }}>
                  {m.workoutId && d.workouts[m.workoutId] ? <Link className="link" href={`/workout/${m.workoutId}`}><b>{label(m)}</b></Link> : <b>{label(m)}</b>}
                  <small className="muted" style={{ display: "block" }}>{new Date(m.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} · {m.kind === "video" ? "Video" : "Photo"}</small>
                </span>
              </div>
            ))}
          </div>
        </section>
      ))}
      {open && <Viewer m={open} onClose={() => setOpen(null)} />}
    </>
  );
}
