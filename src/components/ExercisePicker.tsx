"use client";

import { useState } from "react";
import { uid, update } from "@/lib/store";
import { EQUIPMENT, type BlockPart, type BodyPart, type Data, type Equipment } from "@/lib/types";
import { HIIT_MOVES, allExercises, hiitExerciseId } from "@/lib/workouts";
import { PlusIcon } from "./Icons";

export type Picked = { id: string; name: string; equipment: string };

/** "+ Add exercise" picker (3.9 step 6). */
export function ExercisePicker({
  d, part, onPick, onClose,
}: {
  d: Data;
  part: BlockPart;
  onPick: (e: Picked) => void;
  onClose: () => void;
}) {
  const [equipment, setEquipment] = useState<"" | Equipment>("");
  const [q, setQ] = useState("");
  const text = q.trim().toLowerCase();

  let results: Picked[];
  if (part === "HIIT") {
    results = HIIT_MOVES.filter((n) => !text || n.toLowerCase().includes(text)).map((n) => ({
      id: hiitExerciseId(n), name: n, equipment: "Bodyweight",
    }));
    if (!text) results = results.slice(0, 8);
  } else {
    const pool = allExercises(d).filter((e) => !equipment || e.equipment === equipment);
    results = (text ? pool.filter((e) => e.name.toLowerCase().includes(text)) : pool.filter((e) => e.body_part === part))
      .slice(0, text ? 12 : 6);
  }
  const exact = results.some((r) => r.name.toLowerCase() === text);

  const makeOwn = () => {
    const name = q.trim();
    if (part === "HIIT") {
      onPick({ id: hiitExerciseId(name), name, equipment: "Bodyweight" });
    } else {
      const id = `c_${uid()}`;
      const eq: Equipment = equipment || "Other";
      update((dd) => {
        dd.customExercises.push({ id, name, body_part: part as BodyPart, equipment: eq, target: "", secondary: [], steps: [], mine: true });
      });
      onPick({ id, name, equipment: eq });
    }
    setQ("");
  };

  return (
    <div className="panel">
      <div className="row">
        {part !== "HIIT" && (
          <select className="select" style={{ width: "44%", height: 40 }} value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment | "")} aria-label="Equipment">
            <option value="">Any equipment</option>
            {EQUIPMENT.map((x) => <option key={x}>{x}</option>)}
          </select>
        )}
        <input className="input sm grow" placeholder="Type an exercise…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" autoFocus />
      </div>
      <div className="stack-sm">
        {results.map((r) => (
          <button key={r.id + r.name} className="between" style={{ background: "none", border: 0, padding: "6px 0", textAlign: "left" }} onClick={() => onPick(r)}>
            <span>{r.name} <span className="muted small">· {r.equipment}</span></span>
            <span className="accent" aria-label={`Add ${r.name}`}><PlusIcon size={20} /></span>
          </button>
        ))}
        {results.length === 0 && !text && <span className="small muted">No exercises with that equipment for {part}.</span>}
        {text && !exact && (
          <button className="link" style={{ textAlign: "left", padding: "6px 0" }} onClick={makeOwn}>
            + Make my own: “{q.trim()}”
          </button>
        )}
      </div>
      <button className="btn small" onClick={onClose}>Done adding</button>
    </div>
  );
}
