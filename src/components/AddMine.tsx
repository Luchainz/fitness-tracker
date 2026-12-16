"use client";

// Add your own exercise (owner, Dec 16): type any variation that isn't in the library ("Diamond push-ups",
// "Mike Tyson push-ups", "Muscle-ups") and it becomes its own exercise. The muscles it works are guessed from the
// words and already ticked; tap to change them (the first one ticked is the main one). Reps or timed, then Add.
import { useState } from "react";
import { MY_MUSCLES, guessMine, saveMine, tidy } from "@/lib/myExercise";
import type { Exercise } from "@/lib/types";

export function AddMine({ name, onAdd, onCancel }: { name: string; onAdd: (e: Exercise) => void; onCancel: () => void }) {
  const g = guessMine(name);
  const [text, setText] = useState(tidy(name));
  const [muscles, setMuscles] = useState<string[]>(g.muscles);
  const [kind, setKind] = useState<"reps" | "timed">(g.kind);
  const flip = (m: string) => setMuscles((xs) => (xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m]));
  const ok = text.trim().length > 1;
  return (
    <div className="add-mine" role="group" aria-label="Add your own exercise">
      <input className="input" value={text} onChange={(e) => setText(e.target.value)} aria-label="Exercise name" />
      <span className="label">Works{muscles.length ? ` · main: ${muscles[0]}` : " (tap any)"}</span>
      <div className="am-chips">
        {MY_MUSCLES.map((m) => {
          const i = muscles.indexOf(m.label); // the first one ticked is the main one
          return (
            <button key={m.label} type="button" className={`chip ${i >= 0 ? "on" : ""}`} aria-pressed={i >= 0} onClick={() => flip(m.label)}>
              {m.label}
            </button>
          );
        })}
      </div>
      <div className="st-seg" role="radiogroup" aria-label="Reps or time">
        <button type="button" role="radio" aria-checked={kind === "reps"} className={kind === "reps" ? "on" : ""} onClick={() => setKind("reps")}>Reps</button>
        <button type="button" role="radio" aria-checked={kind === "timed"} className={kind === "timed" ? "on" : ""} onClick={() => setKind("timed")}>Timed</button>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn grow" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn primary grow" disabled={!ok} onClick={() => onAdd(saveMine(text, muscles, kind))}>Add exercise</button>
      </div>
    </div>
  );
}
