"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { keepWorkout, saveWorkoutChanges } from "@/lib/mine";
import { uid, update } from "@/lib/store";
import type { Block } from "@/lib/types";

// Keep as my workout (3.2, v5; was "Save as routine"): name, "Just save it" or "Put it on a date" (date + Just once / Every week).
// Editing one of yours (?routine=<id>&edit=1): save over it, or keep this as a new one next to it.
export function SaveRoutine({ name, kind, blocks, onClose, editId }: { name: string; kind: string; blocks: Block[]; onClose: () => void; editId?: string }) {
  const [asNew, setAsNew] = useState(!editId);
  const [title, setTitle] = useState(name);
  const [when, setWhen] = useState<"none" | "date">("none");
  const [date, setDate] = useState(addDays(todayKey(), 1));
  const [repeat, setRepeat] = useState<"once" | "weekly">("once");
  const [saved, setSaved] = useState<string | null>(null);

  const save = () => {
    const n = title.trim() || "My workout";
    let id = editId;
    if (editId && !asNew) saveWorkoutChanges(editId, { name: n, kind, blocks });
    else id = keepWorkout({ name: n, kind, blocks });
    if (when === "date") update((d) => { d.schedules.push({ id: uid(), routineId: id!, date, repeat, skip: [] }); });
    setSaved(
      when === "date"
        ? `${n} · Planned for ${shortDate(date)}${repeat === "weekly" ? ", then every week" : ""}. It shows as Coming up on your calendar; start, pause, finish, mark incomplete or delete it from that day.`
        : editId && !asNew ? `${n} is updated. Any plan that uses it gets the change.` : `${n} is in My workouts. Use it again, change it, or put it in a plan.`,
    );
  };

  if (saved) {
    return (
      <div className="card featured">
        <b className="accent">Saved ✓</b>
        <span className="small">{saved}</span>
        <div className="row">
          <button className="btn small grow" onClick={onClose}>Keep building</button>
          <Link className="btn small primary grow" href="/saved?tab=mine">See it in Made by me</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="card featured">
      <span className="card-title">{editId ? "Save your changes" : "Save as my workout"}</span>
      {editId && (
        <div className="seg" style={{ alignSelf: "flex-start", background: "var(--surface-2)" }}>
          <button className={!asNew ? "on" : ""} onClick={() => setAsNew(false)}>Update it</button>
          <button className={asNew ? "on" : ""} onClick={() => { setAsNew(true); if (title === name) setTitle(`${name} 2`); }}>Save as a new one</button>
        </div>
      )}
      <input className="input" value={title} placeholder="Name it, e.g. Push day + core" onChange={(e) => setTitle(e.target.value)} aria-label="Workout name" autoFocus />
      <div className="seg" style={{ alignSelf: "flex-start", background: "var(--surface-2)" }}>
        <button className={when === "none" ? "on" : ""} onClick={() => setWhen("none")}>Just save it</button>
        <button className={when === "date" ? "on" : ""} onClick={() => setWhen("date")}>Put it on a date</button>
      </div>
      {when === "date" && (
        <div className="row wrap">
          <input className="input sm" style={{ width: 170 }} type="date" value={date} min={todayKey()} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date" />
          <div className="seg" style={{ background: "var(--surface-2)" }}>
            <button className={repeat === "once" ? "on" : ""} onClick={() => setRepeat("once")}>Just once</button>
            <button className={repeat === "weekly" ? "on" : ""} onClick={() => setRepeat("weekly")}>Every week</button>
          </div>
        </div>
      )}
      <div className="row">
        <button className="btn small grow" onClick={onClose}>Cancel</button>
        <button className="btn small primary grow" onClick={save}>Save</button>
      </div>
    </div>
  );
}
