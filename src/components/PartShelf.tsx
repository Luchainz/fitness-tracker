"use client";

// Browse by → Body part, opened in place (owner, Dec 10): tap a part's card and its exercises drop down under it.
// Search inside the part with keywords ("dumbbell", "kb curl", "cable") or tap an equipment chip; every row has
// a big + that puts it in the workout queue (✓ when it's in; tap again to take it out).
import Link from "next/link";
import type { CSSProperties } from "react";
import { useState } from "react";
import { allExercises } from "@/lib/workouts";
import { MUSCLE_GROUPS, exerciseCount, partInfo, partsIn, workoutsFor, type PartInfo , muscleNote } from "@/lib/parts";
import { ExerciseMenu } from "./RowMenus";
import { BodyFigure } from "./BodyFigure";

/** Lit muscles on the body part cards: red-orange, so the part reads on every card colour (owner, Dec 10). */
export const MUSCLE_HOT = "#FF5A1F";
import { balanceHint, equipmentIn, inQueue, keywordMatch, lastLifted, planText, queuedExercises, toggleQueue } from "@/lib/queue";
import type { Fit } from "@/lib/library";
import type { BodyPart, Data, Exercise } from "@/lib/types";
import { CheckIcon, PlusIcon, SearchIcon, XIcon } from "./Icons";

const EQUIP_TAG: Record<string, string> = { Dumbbells: "DB", Kettlebell: "KB", Barbell: "BB", Bands: "Band", Machine: "Mach", Cable: "Cable", Bodyweight: "BW" };
const EQUIP_WORD: Record<string, string> = { Dumbbells: "Dumbbell", Kettlebell: "Kettlebell", Barbell: "Barbell", Bands: "Band", Machine: "Machine", Cable: "Cable", Bodyweight: "Bodyweight", Other: "Other" };

export function PartShelf({ d, p, fit, open, onToggle }: { d: Data; p: PartInfo; fit: Fit; open: boolean; onToggle: () => void }) {
  const n = workoutsFor(p.part, fit).length;
  const ex = exerciseCount(p.part);
  const style = { "--from": p.color, "--to": p.to } as CSSProperties;
  return (
    <div className={`part-shelf ${open ? "open" : ""}`} id={`part-${p.part.replace(/\s/g, "-")}`} style={{ "--c": p.color } as CSSProperties}>
      <button className="cat-card part" style={{ ...style, width: "100%", border: 0, textAlign: "left" }} onClick={onToggle} aria-expanded={open} aria-label={`${p.part}: ${n} workouts, ${ex} exercises. ${open ? "Hide" : "Show"} exercises`}>
        <span className="fig body-fig"><BodyFigure part={p.part} female={d.mapBody === "female"} height={148} color={MUSCLE_HOT} /></span>
        <span className="txt">
          <span className="name">{p.part}</span>
          <span className="sub">{p.line}</span>
        </span>
        <span className="count">{open ? "↓" : "→"}</span>
      </button>
      {open && <PartExercises d={d} p={p} workouts={n} />}
    </div>
  );
}

export function PartExercises({ d, p, workouts, onPage = false }: { d: Data; p: PartInfo; workouts: number; onPage?: boolean }) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const pool = allExercises(d).filter((e) => p.part === "Full body" || (partsIn(p.part) as readonly string[]).includes(e.body_part));
  const list = pool.filter((e) => keywordMatch(e, q));
  const shown = all || q ? list : list.slice(0, 6);
  const gear = equipmentIn(pool);
  const hint = p.part in MUSCLE_GROUPS ? null : balanceHint(p.part as BodyPart, queuedExercises(d));
  const word = (g: string) => EQUIP_WORD[g] ?? g;
  const qWords = q.toLowerCase().split(/\s+/);

  return (
    <div className="part-drop">
      <label className="search-field">
        <SearchIcon size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${p.part.toLowerCase()}: dumbbell, kettlebell, curl…`} aria-label={`Search ${p.part} exercises`} enterKeyHint="search" />
        {q && <button aria-label="Clear search" onClick={() => setQ("")}><XIcon size={16} /></button>}
      </label>
      <div className="chips nowrap" role="group" aria-label="Equipment keywords">
        {gear.map((g) => {
          const on = qWords.includes(word(g).toLowerCase());
          return (
            <button key={g} className={`chip ${on ? "on" : ""}`} style={{ height: 32 }} aria-pressed={on}
              onClick={() => setQ(on ? q.split(/\s+/).filter((w) => w.toLowerCase() !== word(g).toLowerCase()).join(" ") : word(g))}>
              {word(g)}
            </button>
          );
        })}
      </div>
      {hint && <span className="small" style={{ color: "var(--warn, #f0a830)" }}>Queue so far: {hint}.</span>}

      {shown.map((e) => <MoveRow key={e.id} d={d} e={e} />)}
      {list.length === 0 && <span className="small muted">Nothing for “{q}” in {p.part.toLowerCase()}. Try another word, or <button className="link" onClick={() => setQ("")}>clear</button>.</span>}
      {!q && !all && list.length > 6 && <button className="btn small" onClick={() => setAll(true)}>Show all {list.length} {p.part.toLowerCase()} exercises</button>}
      {!onPage && <Link className="link small" style={{ padding: "4px 2px" }} href={`/workout/browse?part=${encodeURIComponent(p.part)}`}>See {workouts} ready-made {p.part.toLowerCase()} workouts ›</Link>}
    </div>
  );
}

/** One exercise, music-list style (owner, Dec 10): square picture, name, grey line, + to queue, ⋯ for more. */
export function MoveRow({ d, e }: { d: Data; e: Exercise }) {
  const on = inQueue(d, e.id);
  const last = lastLifted(d, e.id, e.equipment);
  const info = partInfo(e.body_part);
  return (
    <div className={`list-item ${on ? "on" : ""}`}>
      <Link href={`/exercises/${e.id}`} className="li-art" style={{ "--from": info?.color ?? "#555", "--to": info?.to ?? "#222" } as CSSProperties} aria-hidden tabIndex={-1}>
        <span className="li-letter">{EQUIP_TAG[e.equipment] ?? e.name[0]}</span>
      </Link>
      <Link href={`/exercises/${e.id}`} className="li-txt">
        <b>{e.name}</b>
        <span className="num">{e.body_part}{muscleNote(e.body_part, e.target) ? ` (${muscleNote(e.body_part, e.target)})` : ""} · {e.equipment === "Bodyweight" ? "No equipment" : e.equipment} · {planText(e)}{last ? ` · Last: ${last}` : ""}</span>
      </Link>
      <button className={`li-add ${on ? "on" : ""}`} onClick={() => toggleQueue(e.id)} aria-pressed={on} aria-label={on ? `Take ${e.name} out of the queue` : `Add ${e.name} to the queue`}>
        {on ? <CheckIcon size={18} /> : <PlusIcon size={20} />}
      </button>
      <ExerciseMenu d={d} e={e} />
    </div>
  );
}
