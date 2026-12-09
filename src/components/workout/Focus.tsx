"use client";

import { ExerciseMedia } from "../MediaStrip";
// Focus screen (3.10, Dec 9): one exercise at a time. Lifting → Log sets (reps × weight, Log set);
// timed moves → Follow along (big countdown, back / done / skip, a segment per exercise).
// The app picks the mode from the exercise; Swap, history and how-to are one tap away.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clock } from "@/lib/dates";
import { howtoHref } from "@/lib/moves";
import { suggestWeight } from "@/lib/swap";
import type { Data, Workout, WorkoutExercise } from "@/lib/types";
import { lastTime, weightText } from "@/lib/workouts";
import { HeroFigure } from "../ExerciseFigure";
import { CheckIcon, ChevronLeft, ChevronRight, PlayIcon } from "../Icons";
import type { SetRun } from "./ExerciseCard";

const nextSet = (e: WorkoutExercise) => e.sets.findIndex((s) => !s.done);

/** Barbell plate math: what goes on each side of a 45 lb bar ("Bar 45 + 45 + 10 a side"). */
function plates(weight: string): string | null {
  const w = Number(weight);
  if (!Number.isFinite(w) || w < 45) return null;
  if (w === 45) return "Just the bar";
  let side = (w - 45) / 2;
  const out: number[] = [];
  for (const p of [45, 35, 25, 10, 5, 2.5]) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return `Bar 45 + ${out.join(" + ")} a side${side > 0.01 ? " (about)" : ""}`;
}

/** Where to go after a set: the next move of a circuit, else stay until this move is done, else the next unfinished one. */
function after(list: WorkoutExercise[], i: number): number {
  const e = list[i];
  if (e.superset) {
    for (let k = 1; k < list.length; k++) {
      const j = (i + k) % list.length;
      if (list[j].superset === e.superset && nextSet(list[j]) >= 0) return j;
    }
  }
  if (nextSet(e) >= 0) return i;
  const j = list.findIndex((x, k) => k > i && nextSet(x) >= 0);
  return j >= 0 ? j : Math.max(0, list.findIndex((x) => nextSet(x) >= 0));
}

export function Focus({
  d, w, now, run, resting, canCheck,
  onLog, onRun, onChange, onSwap,
}: {
  d: Data;
  w: Workout;
  now: number;
  run: SetRun | null;
  resting: boolean;
  canCheck: boolean;
  onLog: (euid: string, idx: number) => void;
  onRun: (euid: string, idx: number, secs: number) => void;
  onChange: (euid: string, fn: (e: WorkoutExercise) => WorkoutExercise) => void;
  onSwap: (euid: string) => void;
}) {
  const list = w.blocks.flatMap((b) => b.exercises);
  const first = Math.max(0, list.findIndex((x) => nextSet(x) >= 0));
  const [at, setAt] = useState(first);
  const [history, setHistory] = useState(false);
  const i = Math.min(at, list.length - 1);
  const e = list[i];
  const idx = e ? nextSet(e) : -1;

  // Follow along: when a timed set ends by itself, move on, and start the next timed move if there's no rest.
  const lastRun = useRef<SetRun | null>(null);
  useEffect(() => {
    const was = lastRun.current;
    lastRun.current = run;
    if (!was || run) return;
    const j = list.findIndex((x) => x.uid === was.euid);
    if (j < 0) return;
    const to = after(list, j);
    setAt(to);
    const n = list[to];
    const k = n ? nextSet(n) : -1;
    if (n && k >= 0 && n.kind === "timed" && !resting && canCheck) {
      const t = setTimeout(() => onRun(n.uid, k, n.sets[k].target), 1200);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  if (!e) return <div className="dashed-box">No exercises left in this workout.</div>;
  const timed = e.kind === "timed";
  const done = list.every((x) => nextSet(x) < 0);
  const running = run && run.euid === e.uid ? Math.max(0, Math.ceil((run.endsAt - now) / 1000)) : null;
  const sug = suggestWeight(d, w, e);
  const last = lastTime(d, e.exerciseId, w);
  const go = (k: number) => { setAt((k + list.length) % list.length); setHistory(false); };
  const log = () => { if (idx < 0) return; onLog(e.uid, idx); setAt(after(list.map((x) => (x.uid === e.uid ? { ...x, sets: x.sets.map((s, k) => (k === idx ? { ...s, done: true } : s)) } : x)), i)); };
  const setField = (field: "target" | "weight", v: string) =>
    onChange(e.uid, (x) => ({ ...x, sets: x.sets.map((s, k) => (k < idx ? s : field === "target" ? { ...s, target: Math.max(0, Number(v) || 0) } : { ...s, weight: v })) }));
  const isLibrary = !e.exerciseId.startsWith("move:");

  return (
    <section className="focus" aria-label="Current exercise">
      <div className="seg-bar" aria-hidden>
        {list.map((x, k) => <i key={x.uid} className={nextSet(x) < 0 ? "done" : k === i ? "on" : ""} />)}
      </div>
      <div className="between small muted">
        <span>Exercise {i + 1} of {list.length}{e.superset ? ` · circuit ${e.superset}` : ""}</span>
        <Link className="link" href={howtoHref(e.name, e.exerciseId)}>▶ How-to</Link>
      </div>

      <div className="focus-fig"><HeroFigure id={e.exerciseId} size={220} /></div>
      <h2 className="focus-name">{e.name}</h2>

      {done ? (
        <p className="accent" style={{ textAlign: "center", margin: 0, fontWeight: 700 }}>Every set is done. Press Finish workout below.</p>
      ) : timed ? (
        <>
          <div className="focus-clock" aria-live="off">{clock(running ?? e.sets[Math.max(0, idx)]?.target ?? 0)}</div>
          <div className="small muted" style={{ textAlign: "center" }}>
            {idx >= 0 ? `Round ${idx + 1} of ${e.sets.length}` : "Done"}{resting ? " · resting" : ""}
          </div>
          <div className="focus-ctrl">
            <button className="round-btn" aria-label="Previous exercise" onClick={() => go(i - 1)}><ChevronLeft /></button>
            {running !== null ? (
              <button className="big-btn" aria-label="Done, next" onClick={log}><CheckIcon size={28} /></button>
            ) : (
              <button className="big-btn" aria-label="Start" disabled={!canCheck || idx < 0} onClick={() => onRun(e.uid, idx, e.sets[idx].target)}><PlayIcon size={26} /></button>
            )}
            <button className="round-btn" aria-label="Skip to next exercise" onClick={() => go(i + 1)}><ChevronRight /></button>
          </div>
        </>
      ) : (
        <>
          <div className="focus-chips">
            {e.rest > 0 && <span className="ex-chip ghost">⏱ Rest {clock(e.rest)}</span>}
            {last && <button className="ex-chip" aria-pressed={history} onClick={() => setHistory(!history)}>📈 History</button>}
            {canCheck && <button className="ex-chip" onClick={() => onSwap(e.uid)}>⇄ Swap</button>}
          </div>
          <ExerciseMedia d={d} w={w} name={e.name} />
          {history && last && (
            <span className="small muted">Last time: {last.sets.filter((s) => s.done).map((s) => `${s.target} × ${weightText(s.weight, last.equipment)}`).join(", ")}</span>
          )}
          {sug && (
            <div className="suggest">
              <span className="grow">{sug.line}</span>
              {sug.weight && e.sets[idx]?.weight !== sug.weight && <button className="btn tiny primary" onClick={() => setField("weight", sug.weight!)}>Use {sug.weight} lb</button>}
            </div>
          )}
          <div className="focus-sets">
            {e.sets.map((s, k) => (
              <div key={k} className={`fset ${s.done ? "done" : k === idx ? "now" : ""}`}>
                <span className="fnum">{s.done ? <CheckIcon size={14} /> : k + 1}</span>
                {k === idx ? (
                  <>
                    <label className="fbox"><span>Reps</span><input inputMode="numeric" value={s.target || ""} onChange={(ev) => setField("target", ev.target.value)} aria-label="Reps" /></label>
                    <label className="fbox">
                      <span>Weight (lb{e.equipment === "Dumbbells" || e.equipment === "Kettlebell" ? ", per hand" : ""})</span>
                      <input inputMode="decimal" value={s.weight} placeholder="body" onChange={(ev) => setField("weight", ev.target.value)} aria-label="Weight in pounds" />
                      {e.equipment === "Barbell" && plates(s.weight) && <small className="muted">{plates(s.weight)}</small>}
                    </label>
                  </>
                ) : (
                  <span className="grow">{s.target} reps · {weightText(s.weight, e.equipment)}</span>
                )}
              </div>
            ))}
          </div>
          <div className="focus-ctrl">
            <button className="round-btn" aria-label="Previous exercise" onClick={() => go(i - 1)}><ChevronLeft /></button>
            <button className="big-btn wide" disabled={!canCheck || idx < 0} onClick={log}>Log set {idx >= 0 ? idx + 1 : ""}</button>
            <button className="round-btn" aria-label="Next exercise" onClick={() => go(i + 1)}><ChevronRight /></button>
          </div>
        </>
      )}

      {!done && (() => {
        const n = list[after(list.map((x) => (x.uid === e.uid ? { ...x, sets: x.sets.map((s, k) => (k === idx ? { ...s, done: true } : s)) } : x)), i)];
        return n && n.uid !== e.uid ? <span className="small muted" style={{ textAlign: "center" }}>Next: <b style={{ color: "var(--text)" }}>{n.name}</b></span> : null;
      })()}
      {timed && canCheck && !done && <button className="link" style={{ alignSelf: "center" }} onClick={() => onSwap(e.uid)}>⇄ Swap or do later</button>}
    </section>
  );
}
