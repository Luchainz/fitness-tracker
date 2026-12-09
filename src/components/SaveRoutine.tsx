"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { uid, update } from "@/lib/store";
import type { Block } from "@/lib/types";
import { copyBlocks } from "@/lib/workouts";

// Save as routine (3.2, v5): name, "Just save it" or "Put it on a date" (date + Just once / Every week).
export function SaveRoutine({ name, kind, blocks, onClose }: { name: string; kind: string; blocks: Block[]; onClose: () => void }) {
  const [title, setTitle] = useState(name);
  const [when, setWhen] = useState<"none" | "date">("none");
  const [date, setDate] = useState(addDays(todayKey(), 1));
  const [repeat, setRepeat] = useState<"once" | "weekly">("once");
  const [saved, setSaved] = useState<string | null>(null);

  const save = () => {
    const id = uid();
    const n = title.trim() || "My routine";
    update((d) => {
      d.routines[id] = {
        id, name: n, kind, createdAt: Date.now(), timesUsed: 0,
        blocks: copyBlocks(blocks.filter((b) => b.exercises.length)).map((b) => ({ ...b, from: undefined })),
      };
      if (when === "date") d.schedules.push({ id: uid(), routineId: id, date, repeat, skip: [] });
    });
    setSaved(
      when === "date"
        ? `${n} · Planned for ${shortDate(date)}${repeat === "weekly" ? ", then every week" : ""}. It shows as Coming up on your calendar; start, pause, finish, mark incomplete or delete it from that day.`
        : `${n} is in Made by me on the Workout tab.`,
    );
  };

  if (saved) {
    return (
      <div className="card featured">
        <b className="accent">Saved ✓</b>
        <span className="small">{saved}</span>
        <div className="row">
          <button className="btn small grow" onClick={onClose}>Keep building</button>
          <Link className="btn small primary grow" href="/workout?tab=mine">See my routines</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="card featured">
      <span className="card-title">Save as routine</span>
      <input className="input" value={title} placeholder="Routine name, e.g. Push day A" onChange={(e) => setTitle(e.target.value)} aria-label="Routine name" autoFocus />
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
