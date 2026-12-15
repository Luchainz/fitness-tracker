"use client";

// Swap sheet (3.10 Improvise, Dec 9): why (optional), Do it later / Skip it, the best 5 swaps with why each fits,
// search for anything else, then This time only / Always in this workout.
import { useState } from "react";
import { REASONS, baseExercise, swapOptions, type SwapReason } from "@/lib/swap";
import { recsFor } from "@/lib/pairs";
import { GiddRecs } from "../GiddRecs";
import type { Data, Equipment, Exercise, Workout, WorkoutExercise } from "@/lib/types";
import { allExercises } from "@/lib/workouts";
import { ExerciseThumb } from "../ExerciseFigure";
import { SearchIcon, XIcon } from "../Icons";

export type SwapScope = "once" | "always";

export function SwapSheet({
  d, w, e, have, onClose, onSwap, onLater, onSkip,
}: {
  d: Data;
  w: Workout;
  e: WorkoutExercise;
  have?: Equipment[];
  onClose: () => void;
  onSwap: (x: Exercise, scope: SwapScope) => void;
  onLater?: () => void;
  onSkip?: () => void;
}) {
  const [reason, setReason] = useState<SwapReason | null>(null);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Exercise | null>(null);
  const inWorkout = w.blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId));
  const text = q.trim().toLowerCase();
  const list = text
    ? allExercises(d).filter((x) => x.name.toLowerCase().includes(text) && (!have || have.includes(x.equipment))).slice(0, 8).map((ex) => ({ ex, why: ex.equipment }))
    : swapOptions(d, e, reason, inWorkout, have);
  // Giddit recommends 2 (owner, Dec 15), from the rest of this workout.
  const base = baseExercise(d, e);
  const moves = w.blocks.flatMap((b) => b.exercises).filter((x) => x.uid !== e.uid).map((x) => baseExercise(d, x)).filter((x): x is Exercise => !!x);
  const recs = base && !text ? recsFor(d, { swap: base, moves, have }) : [];
  const canAlways = !!(w.libraryId || w.routineId);
  const choose = (x: Exercise) => (canAlways ? setPicked(x) : onSwap(x, "once"));

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Swap ${e.name}`} onClick={(ev) => ev.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>Swap {e.name}</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>

        {picked ? (
          <div className="stack">
            <p style={{ margin: 0 }}>Swap to <b>{picked.name}</b>:</p>
            <button className="btn primary" onClick={() => onSwap(picked, "once")}>This time only</button>
            <button className="btn" onClick={() => onSwap(picked, "always")}>Always in this workout</button>
            <button className="link" style={{ alignSelf: "center" }} onClick={() => setPicked(null)}>Back</button>
          </div>
        ) : (
          <>
            <div className="stack-sm">
              <span className="small muted">Why? (optional, sorts the list)</span>
              <div className="chips">
                {REASONS.map((r) => (
                  <button key={r.k} className={`chip ${reason === r.k ? "on" : ""}`} style={{ height: 32 }} aria-pressed={reason === r.k} onClick={() => setReason(reason === r.k ? null : r.k)}>{r.label}</button>
                ))}
              </div>
            </div>

            {(onLater || onSkip) && (
              <div className="row">
                {onLater && <button className="btn small grow" onClick={onLater}>Do it later</button>}
                {onSkip && <button className="btn small grow" onClick={onSkip}>Skip it today</button>}
              </div>
            )}

            <GiddRecs d={d} recs={recs} onPick={choose} verb="Swap" />

            <div className="stack-sm" style={{ gap: 0 }}>
              <span className="label" style={{ paddingBottom: 4 }}>{text ? "Results" : "More swaps"}</span>
              {list.filter((o) => !recs.some((r) => r.ex.id === o.ex.id)).map(({ ex, why }) => (
                <button key={ex.id} className="swap-row" onClick={() => choose(ex)}>
                  <ExerciseThumb id={ex.id} size={52} equipment={ex.equipment} />
                  <span className="grow" style={{ textAlign: "left" }}>
                    <b style={{ display: "block" }}>{ex.name}</b>
                    <span className="small muted">{why}</span>
                  </span>
                </button>
              ))}
              {list.length === 0 && <span className="small muted" style={{ padding: "8px 0" }}>Nothing that fits. Try search.</span>}
            </div>

            <label className="search-row">
              <SearchIcon size={18} />
              <input placeholder="Search all exercises" value={q} onChange={(ev) => setQ(ev.target.value)} aria-label="Search all exercises" />
            </label>
          </>
        )}
      </div>
    </div>
  );
}
