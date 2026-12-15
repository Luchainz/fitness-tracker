"use client";

// Saved rows (owner, Dec 10): ready-made workouts, your workouts, routines and programs you bookmarked.
// Used by the Saved page (More › Saved) and the Saved tile on Workouts. Saved stays saved after you use it.
import Link from "next/link";
import type { ReactNode } from "react";
import { BookmarkIcon, LibRow } from "@/components/LibraryCards";
import { libWorkout, type Fit } from "@/lib/library";
import { curated, subOf } from "@/lib/curated";

/** A saved Curated group ("c:women/glutes"): its category and group, if both still exist. */
export function curatedSub(k: string) {
  const [ck, sk] = k.slice(2).split("/");
  const c = curated(ck);
  const s = c && subOf(c, sk);
  return c && s ? { c, s } : null;
}
import { shortDate } from "@/lib/dates";
import { isSaved, routineParts, toggleSaved } from "@/lib/routines";
import type { Data, Routine, Workout } from "@/lib/types";
import { countExercises, countSets } from "@/lib/workouts";

/** Saved keys that still point at something: l: ready-made, w: workout, p: program, r: routine. */
export function savedWorkoutKeys(d: Data): string[] {
  return d.saved.filter((k) => (k.startsWith("c:") ? curatedSub(k) : k.startsWith("w:") ? d.workouts[k.slice(2)] : k.startsWith("p:") ? d.programs.find((p) => p.id === k.slice(2)) : k.startsWith("l:") ? libWorkout(k.slice(2)) : k.startsWith("r:") ? d.routines[k.slice(2)] : false));
}

export function savedWorkoutRows(d: Data, keys: string[], fit: Fit, today: string, onStart: (routineId: string) => void): ReactNode[] {
  return keys.map((k) => (k.startsWith("l:")
    ? <LibRow key={k} d={d} w={libWorkout(k.slice(2))!} fit={fit} />
    : k.startsWith("w:")
    ? <WorkoutRow key={k} d={d} w={d.workouts[k.slice(2)]} today={today} />
    : k.startsWith("p:")
      ? <ProgramRow key={k} name={d.programs.find((p) => p.id === k.slice(2))!.name} onRemove={() => toggleSaved(k)} />
    : <RoutineRow key={k} d={d} r={d.routines[k.slice(2)]} onStart={onStart} />));
}

export function Bookmark({ d, k, name }: { d: Data; k: string; name: string }) {
  const on = isSaved(d, k);
  return (
    <button className="icon-btn sm plain" style={{ color: on ? "var(--accent)" : "var(--text-faint)" }} aria-pressed={on} aria-label={`${on ? "Unsave" : "Save"} ${name}`} onClick={() => toggleSaved(k)}>
      <BookmarkIcon on={on} />
    </button>
  );
}

export function WorkoutRow({ d, w, today }: { d: Data; w: Workout; today: string }) {
  const sub = `${shortDate(w.date)}${w.date === today ? " · Today" : ""} · ${countExercises(w)} exercise${countExercises(w) === 1 ? "" : "s"} · ${countSets(w)} sets`;
  const done = w.status === "completed" || w.status === "incomplete";
  return (
    <div className="list-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
      <div className="row" style={{ gap: 8, alignItems: "flex-start" }}>
        <div className="grow" style={{ minWidth: 0 }}>
          <Link href={done ? `/day/${w.id}` : `/workout/${w.id}`} style={{ fontWeight: 700 }}>{w.name}</Link>
          <div className="small muted">{sub}{w.status === "incomplete" ? " · Incomplete" : ""}{w.routineId && d.routines[w.routineId] ? " · One of yours" : ""}</div>
        </div>
        <Bookmark d={d} k={`w:${w.id}`} name={w.name} />
      </div>
      {done ? (
        <Link className="btn small block" href={`/workout/new?from=${w.id}`}>Do again</Link>
      ) : (
        <Link className="btn small primary block" href={`/workout/${w.id}`}>{w.status === "planned" ? (w.date === today ? "Start" : "Open") : "Resume"}</Link>
      )}
    </div>
  );
}

export function RoutineRow({ d, r, onStart }: { d: Data; r: Routine; onStart: (id: string) => void }) {
  const n = r.blocks.reduce((t, b) => t + b.exercises.length, 0);
  return (
    <div className="list-row" style={{ flexDirection: "column", alignItems: "stretch", gap: 8 }}>
      <div className="row" style={{ gap: 8, alignItems: "flex-start" }}>
        <div className="grow" style={{ minWidth: 0 }}>
          <b>{r.name}</b>
          <div className="small muted">
            {routineParts(r)} · {n} exercise{n === 1 ? "" : "s"} · {r.timesUsed ? `used ${r.timesUsed}×${r.lastUsed ? `, last ${shortDate(r.lastUsed)}` : ""}` : "not used yet"}
          </div>
        </div>
        <Bookmark d={d} k={`r:${r.id}`} name={r.name} />
      </div>
      <div className="row" style={{ gap: 8 }}>
        <Link className="btn small grow" href={`/workout/new?routine=${r.id}`}>Edit</Link>
        <button className="btn small primary grow" onClick={() => onStart(r.id)}>Start</button>
      </div>
    </div>
  );
}

export function ProgramRow({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <div className="list-row">
      <div className="grow"><b>{name}</b><div className="small muted">Program · saved for later</div></div>
      <button className="icon-btn sm plain" style={{ color: "var(--accent)" }} aria-label={`Unsave ${name}`} onClick={onRemove}><BookmarkIcon on /></button>
      <Link className="btn tiny primary" href="/programs">Open</Link>
    </div>
  );
}

