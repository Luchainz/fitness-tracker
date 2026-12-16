"use client";

import { useState } from "react";
import { EQUIPMENT, type BlockPart, type Data, type Equipment } from "@/lib/types";
import { MUSCLES_BY_PART, forMuscle, mainMuscle } from "@/lib/muscles";
import { HIIT_MOVES, allExercises, hiitExerciseId } from "@/lib/workouts";
import Link from "next/link";
import { videoUrl } from "@/lib/content/howto";
import { ExerciseThumb } from "./ExerciseFigure";
import { PlusIcon } from "./Icons";
import { GiddRecs } from "./GiddRecs";
import { recsFor } from "@/lib/pairs";
import { findExercise } from "@/lib/workouts";
import type { Exercise } from "@/lib/types";
import { AddMine } from "./AddMine";

export type Picked = { id: string; name: string; equipment: string; muscle?: string | null };

/** "+ Add exercise" picker (3.9 step 6). */
export function ExercisePicker({
  d, part, onPick, onClose, picked, autoFocus = true, doneLabel = "Done adding", context = [],
}: {
  context?: string[]; // exercise ids already in this part (last = newest): Giddit recommends 2 that pair with them
  picked?: string[]; // ids already chosen: shown with ✓ (tap again to take it out)
  autoFocus?: boolean;
  doneLabel?: string | null;
  d: Data;
  part: BlockPart;
  onPick: (e: Picked) => void;
  onClose: () => void;
}) {
  const [equipment, setEquipment] = useState<"" | Equipment>("");
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [making, setMaking] = useState(false);
  let hidden = 0;
  const text = q.trim().toLowerCase();
  const muscles = part === "HIIT" ? [] : MUSCLES_BY_PART[part];

  let results: Picked[];
  let also: Picked[] = [];
  if (part === "HIIT") {
    results = HIIT_MOVES.filter((n) => !text || n.toLowerCase().includes(text)).map((n) => ({
      id: hiitExerciseId(n), name: n, equipment: "Bodyweight",
    }));
    if (!text) results = results.slice(0, 8);
  } else {
    const pool = allExercises(d).filter((e) => !equipment || e.equipment === equipment);
    const pick = (e: (typeof pool)[number]): Picked => ({ id: e.id, name: e.name, equipment: e.equipment, muscle: mainMuscle(e) });
    if (text) {
      results = pool.filter((e) => e.name.toLowerCase().includes(text)).slice(0, 12).map(pick);
    } else if (muscle) {
      const m = forMuscle(pool, muscle);
      results = m.main.map(pick);
      also = m.also.map(pick);
    } else {
      const every = pool.filter((e) => e.body_part === part);
      hidden = all ? 0 : Math.max(0, every.length - 6);
      results = (all ? every : every.slice(0, 6)).map(pick);
    }
  }
  const moves = [...context, ...(picked ?? [])].map((id) => findExercise(d, id)).filter((e): e is Exercise => !!e);
  const recs = part === "HIIT" || text ? [] : recsFor(d, { moves, part });
  const exact = results.some((r) => r.name.toLowerCase() === text);

  // Not in the library (owner, Dec 16): HIIT takes the name as it is; anywhere else it becomes your own exercise,
  // with the muscles it works guessed and ready to change (AddMine).
  const makeOwn = () => {
    const name = q.trim();
    if (part === "HIIT") { onPick({ id: hiitExerciseId(name), name, equipment: "Bodyweight" }); setQ(""); }
    else setMaking(true);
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
        <input className="input sm grow" placeholder="Type an exercise…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" autoFocus={autoFocus} />
      </div>
      <GiddRecs d={d} recs={recs} onPick={(e) => onPick({ id: e.id, name: e.name, equipment: e.equipment, muscle: mainMuscle(e) })} on={(id) => !!picked?.includes(id)} />
      {muscles.length > 0 && !text && (
        <div className="stack-sm">
          <span className="label">Target a muscle</span>
          <div className="chips">
            {muscles.map((m) => (
              <button key={m} className={`chip ${muscle === m ? "on" : ""}`} style={{ height: 32 }} aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{m}</button>
            ))}
          </div>
        </div>
      )}
      <div className="stack-sm">
        {muscle && !text && <span className="label" style={{ color: "#ff8a5c" }}>Main: {muscle}</span>}
        {results.map((r) => <Row key={r.id + r.name} r={r} onPick={onPick} part={part} on={picked?.includes(r.id)} />)}
        {hidden > 0 && <button className="btn small" onClick={() => setAll(true)}>Show all {results.length + hidden} {String(part).toLowerCase()} exercises</button>}
        {results.length === 0 && !text && <span className="small muted">No exercises with that equipment{muscle ? ` where ${muscle.toLowerCase()} is the main muscle` : ` for ${part}`}.</span>}
        {also.length > 0 && (
          <>
            <span className="label" style={{ color: "#ffd0b0", marginTop: 6 }}>Also works {muscle!.toLowerCase()}</span>
            {also.map((r) => <Row key={r.id} r={r} onPick={onPick} helper={muscle!} part={part} on={picked?.includes(r.id)} />)}
          </>
        )}
        {text && !exact && !making && (
          <button className="add-own" onClick={makeOwn}>
            <PlusIcon size={18} /> <span>Add “{q.trim()}” as my own</span>
          </button>
        )}
        {making && <AddMine name={q} onCancel={() => setMaking(false)} onAdd={(e) => { onPick({ id: e.id, name: e.name, equipment: e.equipment, muscle: mainMuscle(e) }); setMaking(false); setQ(""); }} />}
      </div>
      {doneLabel && <button className="btn small" onClick={onClose}>{doneLabel}</button>}
    </div>
  );
}

function Row({ r, onPick, helper, part, on }: { r: Picked; onPick: (e: Picked) => void; helper?: string; part: BlockPart; on?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="stack-sm" style={{ gap: 6 }}>
      <div className="row" style={{ gap: 10 }}>
        {(
          <button style={{ background: "none", border: 0, padding: 0 }} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`See how to do ${r.name}`}>
            <ExerciseThumb id={r.id} equipment={r.equipment} bodyPart={part} />
          </button>
        )}
        <button className="between grow" style={{ background: "none", border: 0, padding: "6px 0", textAlign: "left" }} onClick={() => onPick(r)}>
          <span className="grow">
            {r.name}
            <span className="muted small" style={{ display: "block" }}>
              {helper ? `Main: ${r.muscle ?? "—"} · also ${helper.toLowerCase()}` : r.muscle ? `${r.muscle} · ${r.equipment}` : r.equipment}
              {helper ? ` · ${r.equipment}` : ""}
            </span>
          </span>
          {on ? <span className="pick-on" aria-label={`${r.name} added`}>✓</span> : <span className="accent" aria-label={`Add ${r.name}`}><PlusIcon size={20} /></span>}
        </button>
      </div>
      {open && (
        <div className="row" style={{ gap: 14, paddingLeft: 66 }}>
          {part !== "HIIT" && <Link className="link small" href={`/exercises/${encodeURIComponent(r.id)}`}>How-to steps ›</Link>}
          <a className="link small" href={videoUrl(r.name)} target="_blank" rel="noopener noreferrer">▶ Watch on YouTube</a>
        </div>
      )}
    </div>
  );
}
