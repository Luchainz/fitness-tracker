"use client";

// Floating active-session mini-player (Master UI, Dec 12): like a music app's now-playing bar. Shows above the tab
// bar whenever a workout is running or paused and you're anywhere but that workout (tap Minimize, or switch tabs).
// Badge · "Push Day A · Barbell Bench Press" / "18:42 · Set 2 of 4" · Pause/Resume · Collapse.
// Collapsible (owner, Dec 12: the bar repeats the Live button): tap ⌄ and it shrinks to a small pill above the Live
// button with the clock (or the rest countdown) and pause; it stays until the workout ends and remembers the choice.
import { OpenClose } from "./Icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { update } from "@/lib/store";
import { clock } from "@/lib/dates";
import { elapsedSeconds } from "@/lib/workouts";
import type { Data, Workout } from "@/lib/types";
import { PauseIcon, PlayIcon } from "./Icons";
import { timerMs, useSharedTimer } from "./workout/timer";

export function currentSet(w: Workout): { name: string; set: number; of: number } | null {
  for (const b of w.blocks) for (const e of b.exercises) {
    const i = e.sets.findIndex((s) => !s.done && !s.skipped);
    if (i >= 0) return { name: e.name, set: i + 1, of: e.sets.length };
  }
  return null;
}

export const pauseWorkout = (id: string) => update((x) => {
  const w = x.workouts[id];
  if (!w) return;
  if (w.runningSince) { w.elapsedMs += Date.now() - w.runningSince; w.runningSince = undefined; }
  w.status = "paused";
});
export const resumeWorkout = (id: string) => update((x) => { const w = x.workouts[id]; if (w) { w.status = "in_progress"; w.runningSince = Date.now(); } });

export function MiniPlayer({ d }: { d: Data }) {
  const path = usePathname();
  const w = Object.values(d.workouts).find((x) => x.status === "in_progress" || x.status === "paused");
  const [, tick] = useState(0);
  const [small, setSmall] = useState(false);
  useEffect(() => { try { setSmall(localStorage.getItem("giddit:mp-small") === "1"); } catch { /* private mode */ } }, []);
  const shrink = (v: boolean) => { setSmall(v); try { localStorage.setItem("giddit:mp-small", v ? "1" : "0"); } catch { /* full */ } };
  const [timer] = useSharedTimer(w?.id ?? "");
  useEffect(() => {
    if (!w || w.status !== "in_progress") return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [w?.id, w?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!w || path === `/workout/${w.id}`) return null;
  const cur = currentSet(w);
  const paused = w.status === "paused";
  const rest = timer && timer.mode === "down" ? Math.ceil(timerMs(timer, Date.now()) / 1000) : null;
  const time = clock(Math.floor(elapsedSeconds(w)));
  const pauseBtn = (
    <button className="mp-btn" aria-label={paused ? "Resume workout" : "Pause workout"} onClick={() => (paused ? resumeWorkout(w.id) : pauseWorkout(w.id))}>
      {paused ? <PlayIcon size={18} /> : <PauseIcon size={18} />}
    </button>
  );
  if (small) {
    return (
      <div className="mini-player small" role="region" aria-label="Workout in progress">
        <button className="mp-pill" onClick={() => shrink(false)} aria-label="Show the workout bar">
          <span className="live-dot" aria-hidden />
          <b className="num">{rest !== null ? (rest > 0 ? `Rest ${clock(rest)}` : "Rest done") : paused ? `Paused ${time}` : time}</b>
          <OpenClose open={false} size={14} />
        </button>
        {pauseBtn}
      </div>
    );
  }
  return (
    <div className="mini-player" role="region" aria-label="Workout in progress">
      <Link href={`/workout/${w.id}`} className="mp-main">
        <span className="mp-badge" aria-hidden>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111315" strokeWidth="2.6" strokeLinecap="round"><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></svg>
        </span>
        <span className="mp-text">
          <b>{w.name}{cur ? ` · ${cur.name}` : ""}</b>
          <span className="num">{paused ? "Paused · " : ""}{time}{rest !== null ? ` · Rest ${rest > 0 ? clock(rest) : "done"}` : cur ? ` · Set ${cur.set} of ${cur.of}` : " · All sets done"}</span>
        </span>
      </Link>
      {pauseBtn}
      <button className="mp-btn" aria-label="Collapse the workout bar" onClick={() => shrink(true)}>
        <OpenClose open />
      </button>
    </div>
  );
}
