"use client";

import { useEffect, useState } from "react";
import { BODY_PARTS, EQUIPMENT, type Block, type BlockPart, type Data, type Equipment, type Exercise } from "@/lib/types";
import { recsFor } from "@/lib/pairs";
import { GiddRecs } from "./GiddRecs";
import { mainMuscle } from "@/lib/muscles";
import { HIIT_MOVES, allExercises, findExercise, hiitExerciseId } from "@/lib/workouts";
import { ExerciseThumb } from "./ExerciseFigure";
import { PlugIn } from "./PlugIn";

export type Checked = { id: string; name: string; equipment: string; part: BlockPart };

// Add exercises (owner, Dec 10): one full-screen checklist instead of body-part tiles and sections. Tap a body part
// chip, tick boxes, switch body part and keep ticking, then Add. No typing unless you open search. The other tab
// copies a starter set, a routine or a past workout in one tap.
export function ExerciseChecklist({ d, have, onAdd, onCopy, onClose, start }: {
  d: Data;
  start?: BlockPart; // opens on this body part (the builder's step 1)
  have: string[]; // exercise ids already in the workout: shown ticked and locked
  onAdd: (list: Checked[]) => void;
  onCopy: (blocks: Block[]) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"pick" | "copy">("pick");
  const [part, setPart] = useState<BlockPart>(start ?? "Chest");
  const [equipment, setEquipment] = useState<"" | Equipment>("");
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Checked[]>([]);

  // Lock the page behind the sheet so it doesn't scroll or jump.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const text = q.trim().toLowerCase();
  let rows: Checked[];
  if (part === "HIIT" && !text) {
    rows = HIIT_MOVES.map((n) => ({ id: hiitExerciseId(n), name: n, equipment: "Bodyweight", part: "HIIT" }));
  } else {
    const pool = allExercises(d).filter((e) => !equipment || e.equipment === equipment);
    rows = (text ? pool.filter((e) => e.name.toLowerCase().includes(text)).slice(0, 40) : pool.filter((e) => e.body_part === part))
      .map((e) => ({ id: e.id, name: e.name, equipment: e.equipment, part: e.body_part }));
  }
  const muscleOf = (id: string) => { const e = allExercises(d).find((x) => x.id === id); return e ? mainMuscle(e) : null; };

  // Giddit recommends 2 (owner, Dec 15): pair with what's ticked last, or what's already in the workout.
  const moves = [...have, ...sel.map((x) => x.id)].map((id) => findExercise(d, id)).filter((e): e is Exercise => !!e);
  const recs = part === "HIIT" || text ? [] : recsFor(d, { moves: moves.filter((m) => m.body_part === part).length ? moves.filter((m) => m.body_part === part) : moves.slice(-1), part });
  const isOn = (id: string) => sel.some((s) => s.id === id);
  const toggle = (r: Checked) => setSel((s) => (s.some((x) => x.id === r.id) ? s.filter((x) => x.id !== r.id) : [...s, r]));
  const countFor = (p: BlockPart) => sel.filter((s) => s.part === p).length;

  return (
    <div className="picker-full" role="dialog" aria-modal="true" aria-label="Add exercises">
      <div className="picker-head">
        <button className="link" onClick={onClose}>Cancel</button>
        <b>Add exercises</b>
        <button className="icon-btn sm plain" aria-label={searching ? "Close search" : "Search"} aria-pressed={searching}
          onClick={() => { setSearching(!searching); setQ(""); }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        </button>
      </div>

      <div className="seg" role="tablist" style={{ alignSelf: "stretch", display: "flex" }}>
        <button role="tab" aria-selected={tab === "pick"} className={tab === "pick" ? "on" : ""} style={{ flex: 1 }} onClick={() => setTab("pick")}>By body part</button>
        <button role="tab" aria-selected={tab === "copy"} className={tab === "copy" ? "on" : ""} style={{ flex: 1 }} onClick={() => setTab("copy")}>Copy from before</button>
      </div>

      {tab === "copy" ? (
        <div className="picker-list">
          <span className="small muted">Adds every exercise in it. You can change anything after.</span>
          <PlugIn d={d} onPlug={(bs) => { onCopy(bs); onClose(); }} />
        </div>
      ) : (
        <>
          {searching && (
            <input className="input" autoFocus placeholder="Search all exercises" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" />
          )}
          {!text && (
            <div className="chips nowrap" role="group" aria-label="Body part">
              {[...BODY_PARTS, "HIIT" as const].map((p) => (
                <button key={p} className={`chip ${part === p ? "on" : ""}`} aria-pressed={part === p} onClick={() => setPart(p)}>
                  {p}{countFor(p) ? ` · ${countFor(p)}` : ""}
                </button>
              ))}
            </div>
          )}
          {part !== "HIIT" && (
            <div className="chips nowrap" role="group" aria-label="Equipment">
              <button className={`chip sm ${!equipment ? "on" : ""}`} aria-pressed={!equipment} onClick={() => setEquipment("")}>Any equipment</button>
              {EQUIPMENT.filter((x) => x !== "Other").map((x) => (
                <button key={x} className={`chip sm ${equipment === x ? "on" : ""}`} aria-pressed={equipment === x} onClick={() => setEquipment(x)}>{x}</button>
              ))}
            </div>
          )}

          <div className="picker-list">
            <GiddRecs d={d} recs={recs} on={isOn} onPick={(e) => toggle({ id: e.id, name: e.name, equipment: e.equipment, part: e.body_part })} />
            {rows.length === 0 && <span className="small muted" style={{ padding: "12px 0" }}>{text ? `Nothing called “${q.trim()}”.` : "Nothing with that equipment. Try Any equipment."}</span>}
            {rows.map((r) => {
              const already = have.includes(r.id);
              const on = already || isOn(r.id);
              const muscle = r.part === "HIIT" ? null : muscleOf(r.id);
              return (
                <button key={r.id + r.name} className={`check-row ${on ? "on" : ""}`} role="checkbox" aria-checked={on} disabled={already} onClick={() => toggle(r)}>
                  <span className="check-box" aria-hidden>{on ? "✓" : ""}</span>
                  <span className="grow" style={{ minWidth: 0 }}>
                    <span className="check-name">{r.name}</span>
                    <span className="small muted">{already ? "Already in this workout" : [muscle, r.equipment].filter(Boolean).join(" · ")}</span>
                  </span>
                  {r.part !== "HIIT" && <ExerciseThumb id={r.id} equipment={r.equipment} bodyPart={r.part} size={44} />}
                </button>
              );
            })}
          </div>

          <div className="picker-foot">
            <span className="small grow">{sel.length ? <><b>{sel.length} selected</b>{sel.length > 1 ? ` · ${[...new Set(sel.map((s) => s.part))].join(", ")}` : ""}</> : <span className="muted">Tick as many as you like</span>}</span>
            <button className="btn primary" disabled={!sel.length} onClick={() => { onAdd(sel); onClose(); }}>
              Add{sel.length ? ` ${sel.length}` : ""}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
