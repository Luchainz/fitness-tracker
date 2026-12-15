"use client";

// "Giddit recommends" (owner, Dec 15): 2 picks whenever you swap or add a move, each with one line on why it fits
// the rest of your workout. Same look everywhere: builder, bag, live workout, ready-made workouts.
import { wants } from "@/lib/helpWith";
import type { Rec } from "@/lib/pairs";
import type { Data, Exercise } from "@/lib/types";
import { ExerciseThumb } from "./ExerciseFigure";

export function GiddRecs({ d, recs, onPick, verb = "Add", on }: { d: Data; recs: Rec[]; onPick: (e: Exercise) => void; verb?: string; on?: (id: string) => boolean }) {
  if (!recs.length || !wants(d, "tips")) return null;
  return (
    <div className="gidd-recs" role="group" aria-label="Giddit recommends">
      <span className="label accent">Giddit recommends</span>
      {recs.map(({ ex, why }) => {
        const picked = on?.(ex.id);
        return (
          <button key={ex.id} className={`gr-row ${picked ? "on" : ""}`} onClick={() => onPick(ex)} aria-pressed={picked}>
            <ExerciseThumb id={ex.id} equipment={ex.equipment} bodyPart={ex.body_part} size={44} />
            <span className="grow" style={{ minWidth: 0, textAlign: "left" }}>
              <b>{ex.name}</b>
              <span className="small muted">{why}</span>
            </span>
            <span className="gr-go">{picked ? "✓" : verb}</span>
          </button>
        );
      })}
    </div>
  );
}
