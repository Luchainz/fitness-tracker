"use client";

// Browse by → Body part, opened in place (owner, Dec 10): tap a part's card and its exercises drop down under it.
// Search inside the part with keywords ("dumbbell", "kb curl", "cable") or tap an equipment chip; every row has
// a big + that puts it in the workout queue (✓ when it's in; tap again to take it out).
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Fragment, useEffect, useRef, useState } from "react";
import { hasPartner, pairMoves, pairTip, pairedTo } from "@/lib/pairs";
import { wants } from "@/lib/helpWith";
import { allExercises } from "@/lib/workouts";
import { MUSCLE_GROUPS, partInfo, partsIn, type PartInfo, muscleNote } from "@/lib/parts";
import { ExerciseMenu } from "./RowMenus";
import { TONES, toneOf } from "./BodyFigure";
import { ExerciseThumb } from "./ExerciseFigure";

/** Lit muscles on the body part cards: red-orange, so the part reads on every card colour (owner, Dec 10). */
export const MUSCLE_HOT = "#FF5A1F";
import { toggleNamedMove } from "@/lib/queue";
import { howtoFor } from "@/lib/content/howto";
import { BODY_PARTS } from "@/lib/types";
import { balanceHint, equipmentIn, inQueue, keywordMatch, lastLifted, planText, queuedExercises, toggleQueue } from "@/lib/queue";
import type { BodyPart, Data, Exercise } from "@/lib/types";
import { CheckIcon, PlusIcon, SearchIcon, XIcon } from "./Icons";

const EQUIP_WORD: Record<string, string> = { Dumbbells: "Dumbbell", Kettlebell: "Kettlebell", Barbell: "Barbell", Bands: "Band", Machine: "Machine", Cable: "Cable", Bodyweight: "Bodyweight", Other: "Other" };

export function PartExercises({ d, p, workouts, onPage = false }: { d: Data; p: PartInfo; workouts: number; onPage?: boolean }) {
  const pool = allExercises(d).filter((e) => p.part === "Full body" || (partsIn(p.part) as readonly string[]).includes(e.body_part));
  const hint = p.part in MUSCLE_GROUPS ? null : balanceHint(p.part as BodyPart, queuedExercises(d));
  return (
    <MoveBook d={d} pool={pool} label={p.part} hint={hint}>
      {!onPage && <Link className="link small" style={{ padding: "4px 2px" }} href={`/workout/browse?part=${encodeURIComponent(p.part)}`}>See {workouts} ready-made {p.part.toLowerCase()} workouts ›</Link>}
    </MoveBook>
  );
}

/** The moves half of a category's "book" (owner, Dec 12): search, equipment taps, then each move with + to add it
 *  to the workout you're building. Same for a body part, a muscle group, a style or Women's focus. */
export function MoveBook({ d, pool, label, hint, named = [], children, groups }: { d: Data; pool: Exercise[]; label: string; hint?: string | null; named?: { id: string; name: string }[]; children?: ReactNode;
  /** "All upper body" and the like (owner, Dec 15 walkthrough): the 6 best per area under its name, search for the rest. */
  groups?: { label: string; pool: Exercise[]; href: string }[] }) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const [openG, setOpenG] = useState<Record<string, boolean>>({});
  const p = { part: label };
  const list = pool.filter((e) => keywordMatch(e, q));
  const shown = all || q ? list : list.slice(0, 6);
  const gear = equipmentIn(pool);
  const word = (g: string) => EQUIP_WORD[g] ?? g;
  const qWords = q.toLowerCase().split(/\s+/);
  // Giddit recommends (owner, Dec 15): under the move you just added, 1 or 2 that superset with it.
  const [hidden, setHidden] = useState<string[]>([]);
  const lastPick = d.picks[d.picks.length - 1];
  const anchor = lastPick && wants(d, "tips") && !pairedTo(d, lastPick) && !hasPartner(d, lastPick) && !hidden.includes(lastPick) ? lastPick : null;

  return (
    <div className="part-drop">
      <label className="search-field">
        <SearchIcon size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${p.part.toLowerCase()}: ${[...gear.filter((g) => g !== "Bodyweight").slice(0, 2).map((g) => word(g).toLowerCase()), pool[0]?.name.toLowerCase()].filter(Boolean).join(", ")}…`} aria-label={`Search ${p.part} exercises`} enterKeyHint="search" />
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

      {groups && !q ? groups.map((g) => (
        <Fragment key={g.label}>
          {/* Every move of every area lives here (owner, Dec 15): top 6 per area, "Show all N" opens the rest in place. */}
          <div className="between mb-group"><b>{g.label}</b>{g.pool.length > 6 && <button className="link small" aria-expanded={!!openG[g.label]} onClick={() => setOpenG((o) => ({ ...o, [g.label]: !o[g.label] }))}>{openG[g.label] ? "Show fewer" : `Show all ${g.pool.length}`}</button>}</div>
          {(openG[g.label] ? g.pool : g.pool.slice(0, 6)).map((e) => (
            <Fragment key={e.id}>
              <MoveRow d={d} e={e} />
              {e.id === anchor && <PairCard d={d} e={e} onClose={() => setHidden((h) => [...h, e.id])} />}
            </Fragment>
          ))}
        </Fragment>
      )) : shown.map((e) => (
        <Fragment key={e.id}>
          <MoveRow d={d} e={e} />
          {e.id === anchor && <PairCard d={d} e={e} onClose={() => setHidden((h) => [...h, e.id])} />}
        </Fragment>
      ))}
      {(all || q || list.length <= 6) && named.filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase())).map((m) => <NamedMoveRow key={m.id} d={d} id={m.id} name={m.name} />)}
      {list.length === 0 && !named.length && <span className="small muted">Nothing for “{q}” in {p.part.toLowerCase()}. Try another word, or <button className="link" onClick={() => setQ("")}>clear</button>.</span>}
      {!q && !all && !groups && list.length > 6 && <button className="btn small" onClick={() => setAll(true)}>Show all {list.length + named.length} {p.part.toLowerCase()} exercises</button>}
      {children}
    </div>
  );
}

/** A move that only lives in workouts (a yoga pose, a stretch, a seated move): how-to page, + to add it. */
function NamedMoveRow({ d, id, name }: { d: Data; id: string; name: string }) {
  const h = howtoFor(name);
  const part: BodyPart = (BODY_PARTS as readonly string[]).includes(h?.part ?? "") ? (h!.part as BodyPart) : "Full body";
  const on = inQueue(d, id);
  const info = partInfo(part);
  const href = `/moves?name=${encodeURIComponent(name)}`;
  return (
    <div className={`list-item ${on ? "on" : ""}`}>
      <Link href={href} className="li-art" style={{ "--from": TONES[toneOf(part)].lo, "--to": TONES[toneOf(part)].edge } as CSSProperties} aria-hidden tabIndex={-1}>
        <span className="li-letter">{name[0]}</span>
      </Link>
      <Link href={href} className="li-txt">
        <b>{name}</b>
        <span className="num">{part} · How-to steps</span>
      </Link>
      <button className={`li-add ${on ? "on" : ""}`} onClick={() => toggleNamedMove(id, name, part)} aria-pressed={on} aria-label={on ? `Take ${name} out` : `Add ${name} to your workout`}>
        {on ? <CheckIcon size={18} /> : <PlusIcon size={20} />}
      </button>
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
      {/* Mini body (owner, Dec 15 picked B): the same picture as every other exercise row. */}
      <Link href={`/exercises/${e.id}`} aria-hidden tabIndex={-1} style={{ flex: "none" }}><ExerciseThumb id={e.id} bodyPart={e.body_part} size={56} /></Link>
      <Link href={`/exercises/${e.id}`} className="li-txt">
        <b>{e.name}</b>
        <span className="num">{e.body_part}{muscleNote(e.body_part, e.target) ? ` (${muscleNote(e.body_part, e.target)})` : ""} · {e.equipment === "Bodyweight" ? "No equipment" : e.equipment} · {planText(e)}{last ? ` · Last: ${last}` : ""}</span>
      </Link>
      <button className={`li-add ${on ? "on" : ""}`} onClick={() => toggleQueue(e.id)} aria-pressed={on} aria-label={on ? `Take ${e.name} out of your workout` : `Add ${e.name} to your workout`}>
        {on ? <CheckIcon size={18} /> : <PlusIcon size={20} />}
      </button>
      <ExerciseMenu d={d} e={e} />
    </div>
  );
}

/** "Giddit recommends · superset it with": one line why, then 1 or 2 moves, each one tap to pair. */
function PairCard({ d, e, onClose }: { d: Data; e: Exercise; onClose: () => void }) {
  const tip = pairTip(d, e);
  // Bring it into view above the bag bar when it appears, without jumping the page.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, []);
  if (!tip) return null;
  return (
    <div className="pair-card" ref={ref} role="note" aria-label="Giddit recommends">
      <div className="between" style={{ alignItems: "flex-start", gap: 8 }}>
        <span className="stack-sm" style={{ gap: 2 }}>
          <span className="label accent">Giddit recommends · superset it</span>
          <span className="small muted">{tip.why}</span>
        </span>
        <button className="icon-btn sm plain" aria-label="Hide this tip" onClick={onClose}><XIcon size={16} /></button>
      </div>
      {tip.picks.map(({ ex, inBag }) => (
        <div key={ex.id} className="pair-row">
          <Link href={`/exercises/${ex.id}`} className="grow" style={{ minWidth: 0 }}>
            <b>{ex.name}</b>
            <span className="small muted">{inBag ? "Already in your workout" : `${ex.equipment === "Bodyweight" ? "No equipment" : ex.equipment}`}</span>
          </Link>
          <button className="btn tiny primary" onClick={() => pairMoves(e.id, ex.id)}>{inBag ? "⛓ Pair" : "+ Pair"}</button>
        </div>
      ))}
    </div>
  );
}
