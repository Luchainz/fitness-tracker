"use client";

import Link from "next/link";
import { howtoHref } from "@/lib/moves";
import { useState } from "react";
import { clock } from "@/lib/dates";
import type { WorkoutExercise } from "@/lib/types";
import { SIDE_TEXT, sideCue, weightText } from "@/lib/workouts";
import { ExerciseControls, SetLine, restText, weightRange } from "../ExerciseControls";
import { ExerciseThumb } from "../ExerciseFigure";
import { CheckIcon, DotsIcon, PlayIcon } from "../Icons";

const IDEAS = ["Push-up", "Bodyweight squat", "Glute bridge", "Band row", "Mountain climber"];

export type SetRun = { euid: string; idx: number; endsAt: number };

/** One exercise in a workout (3.10): set rows with checks, timed sets, + Add set, and the ⋯ menu. */
export function ExerciseCard({
  e, hiit, others, last, canCheck, canEdit, run, now, suggestion,
  onToggleSet, onRunSet, onChange, onDuplicate, onRemove, onAddAfter, onSuperset, onSwap, onTimer, media,
}: {
  media?: (tools: React.ReactNode[]) => React.ReactNode; // photos of this exercise (Dec 9); gets Swap/Timer so Photo joins their row
  suggestion?: { line: string; short: string; weight: string | null } | null;
  onSwap?: () => void;
  onTimer?: () => void; // ⏱ on the card: a rest countdown for this exercise (owner, Dec 10)
  e: WorkoutExercise;
  hiit: boolean;
  others: WorkoutExercise[]; // the rest of the workout, for supersets
  last: WorkoutExercise | null;
  canCheck: boolean;
  canEdit: boolean;
  run: SetRun | null;
  now: number;
  onToggleSet: (idx: number) => void;
  onRunSet: (idx: number) => void;
  onChange: (fn: (e: WorkoutExercise) => WorkoutExercise) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onAddAfter: (name: string) => void;
  onSuperset: (otherUid: string | null) => void;
}) {
  const [menu, setMenu] = useState<null | "menu" | "edit" | "after" | "remove" | "rest">(null);
  const [afterText, setAfterText] = useState("");
  const [editSet, setEditSet] = useState<number | null>(null);
  const [why, setWhy] = useState(false); // ⓘ on the last-time line shows the full sentence
  const [justTick, setJustTick] = useState<number | null>(null); // the plate drop plays only on the set you just ticked
  const done = e.sets.filter((s) => s.done).length;
  const allDone = done === e.sets.length && e.sets.length > 0;
  const first = e.sets[0];
  const timed = e.kind === "timed";
  const target = (t: number) => (timed ? clock(t) : `${t} reps`);
  const partner = e.superset ? others.find((o) => o.superset === e.superset) : undefined;
  const isLibrary = !e.exerciseId.startsWith("move:");
  const side = sideCue(e.name, e.perSide);

  const summary = first
    ? `${e.sets.length} × ${timed ? clock(first.target) : `${first.target} reps`} · ${weightRange(e.sets, e.equipment)} · ${done}/${e.sets.length} done`
    : "No sets";
  const lastLine = last
    ? `Last time: ${last.sets.filter((s) => s.done).map((s) => `${last.kind === "timed" ? clock(s.target) : s.target}${s.weight ? ` × ${weightText(s.weight, last.equipment)}` : ""}`).join(", ")}`
    : null;

  return (
    <article className={`ex-card ${allDone ? "all-done" : ""}`}>
      <div className="between" style={{ alignItems: "flex-start" }}>
        {isLibrary && (
          <Link href={`/exercises/${encodeURIComponent(e.exerciseId)}`} aria-label={`How to do ${e.name}`} style={{ flex: "none" }}>
            <ExerciseThumb id={e.exerciseId} size={52} equipment={e.equipment} />
          </Link>
        )}
        <div className="grow stack-sm" style={{ gap: 4 }}>
          <div className="row wrap" style={{ gap: 6 }}>
            {isLibrary ? (
              <Link href={`/exercises/${encodeURIComponent(e.exerciseId)}`} style={{ fontWeight: 700, fontSize: 16.5 }}>{e.name}</Link>
            ) : (
              <Link href={howtoHref(e.name, e.exerciseId)} style={{ fontWeight: 700, fontSize: 16.5 }}>{e.name} <span className="small faint">ⓘ</span></Link>
            )}
          </div>
          {/* One short line under the name (owner, Dec 10): the set rows already show reps and weight. */}
          <div className="row wrap ex-meta">
            {onTimer && !hiit ? (
              <button className={`rest-chip ${menu === "rest" ? "on" : ""}`} aria-expanded={menu === "rest"} aria-label={`Rest ${clock(e.rest > 0 ? e.rest : 60)}: change or start the timer`} onClick={() => setMenu(menu === "rest" ? null : "rest")}>⏱ {clock(e.rest > 0 ? e.rest : 60)}</button>
            ) : e.rest > 0 && !hiit ? <span className="small muted">Rest {clock(e.rest)}</span> : null}
            {timed && <span className="tag blue">Timed</span>}
            {e.superset && <span className="tag pink">Superset {e.superset}{partner ? ` · ${partner.name}` : ""}</span>}
            {!onTimer && <span className="small muted">{summary}</span>}
          </div>
          {side && <span className="side-cue"><b>L</b><b>R</b>{SIDE_TEXT[side]}</span>}
          {lastLine && !suggestion && <span className="small faint">{lastLine}</span>}
        </div>
        {canEdit && (
          <button className="icon-btn sm plain" aria-label={`More for ${e.name}`} aria-expanded={menu !== null} onClick={() => setMenu(menu ? null : "menu")}><DotsIcon size={18} /></button>
        )}
      </div>

      {suggestion && (
        // One slim line (owner, Dec 10): "Last 3 × 12 · 30 lb ✓  ⓘ  [↑ 35 lb]". ⓘ shows the full reason.
        <div className="suggest slim">
          <span className="grow sg-short">{suggestion.short}</span>
          <button className="sg-info" aria-label="Why this weight" aria-expanded={why} onClick={() => setWhy(!why)}>ⓘ</button>
          {canEdit && suggestion.weight && e.sets.some((s) => !s.done && s.weight !== suggestion.weight) && (
            <button className="btn tiny primary" aria-label={`Use ${suggestion.weight} lb`} onClick={() => onChange((x) => ({ ...x, sets: x.sets.map((s) => (s.done ? s : { ...s, weight: suggestion.weight! })) }))}>
              {Number(suggestion.weight) > Math.max(0, ...e.sets.map((s) => Number(s.weight) || 0)) ? "↑ " : ""}{suggestion.weight} lb
            </button>
          )}
          {why && <span className="sg-why">{suggestion.line}</span>}
        </div>
      )}
      {/* ⋯ menu: every less-used action as even cards. Photo comes from the media strip, so it sits in the grid too. */}
      {(() => {
        const items: React.ReactNode[] = menu === "menu" ? [
          ...(onSwap && !allDone ? [<button key="swap" className="ex-tool" onClick={() => { setMenu(null); onSwap(); }} aria-label={`Swap ${e.name}`}><span aria-hidden>⇄</span>Swap</button>] : []),
          <button key="edit" className="ex-tool" onClick={() => setMenu("edit")}><span aria-hidden>✎</span>Edit sets</button>,
          <button key="after" className="ex-tool" onClick={() => setMenu("after")}><span aria-hidden>＋</span>Add after</button>,
          <button key="dup" className="ex-tool" onClick={() => { onDuplicate(); setMenu(null); }}><span aria-hidden>⧉</span>Duplicate</button>,
          <button key="remove" className="ex-tool danger" onClick={() => setMenu("remove")}><span aria-hidden>✕</span>Remove</button>,
        ] : [];
        return media ? media(items) : items.length ? <div className="ex-tools two">{items}</div> : null;
      })()}
      {menu === "rest" && onTimer && (
        // Tap ⏱ (owner, Dec 10): change the rest, nudge it, and start it, all in one place.
        <div className="panel rest-panel">
          <div className="rest-presets" role="group" aria-label="Rest between sets">
            {[30, 45, 60, 90, 120, 180].map((sec) => (
              <button key={sec} className={(e.rest > 0 ? e.rest : 60) === sec ? "on" : ""} aria-pressed={(e.rest > 0 ? e.rest : 60) === sec} onClick={() => onChange((x) => ({ ...x, rest: sec }))}>{clock(sec)}</button>
            ))}
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small" aria-label="15 seconds less rest" onClick={() => onChange((x) => ({ ...x, rest: Math.max(15, (x.rest > 0 ? x.rest : 60) - 15) }))}>−15</button>
            <button className="btn small" aria-label="15 seconds more rest" onClick={() => onChange((x) => ({ ...x, rest: Math.min(600, (x.rest > 0 ? x.rest : 60) + 15) }))}>+15</button>
            <button className="btn small primary grow" onClick={() => { onTimer(); setMenu(null); }}>Start {clock(e.rest > 0 ? e.rest : 60)} now</button>
          </div>
          <span className="small muted">Starts by itself after each set you check off.</span>
        </div>
      )}
      {menu === "remove" && (
        <div className="confirm">
          <span className="small">Take {e.name} out of this workout?</span>
          <div className="row">
            <button className="btn small grow" onClick={() => setMenu(null)}>Keep</button>
            <button className="btn small danger grow" onClick={onRemove}>Remove</button>
          </div>
        </div>
      )}
      {menu === "after" && (
        <div className="panel">
          <span className="small">Improvise: add an exercise right after {e.name}</span>
          <div className="chips">
            {IDEAS.map((i) => (
              <button key={i} className={`chip ${afterText === i ? "on" : ""}`} style={{ height: 32 }} onClick={() => setAfterText(i)}>{i}</button>
            ))}
          </div>
          <input className="input sm" placeholder="or type a name" value={afterText} onChange={(ev) => setAfterText(ev.target.value)} aria-label="Exercise name" />
          <div className="row">
            <button className="btn tiny grow" onClick={() => setMenu(null)}>Cancel</button>
            <button className="btn tiny primary grow" disabled={!afterText.trim()} onClick={() => { onAddAfter(afterText.trim()); setAfterText(""); setMenu(null); }}>Add 3 × 10</button>
          </div>
        </div>
      )}
      {menu === "edit" && (
        <div className="panel">
          {!hiit && (
            <div className="seg" role="group" aria-label="Reps or timed" style={{ alignSelf: "flex-start" }}>
              <button className={!timed ? "on" : ""} onClick={() => onChange((x) => ({ ...x, kind: "reps", sets: x.sets.map((s) => (s.done ? s : { ...s, target: 10 })) }))}>Reps</button>
              <button className={timed ? "on" : ""} onClick={() => onChange((x) => ({ ...x, kind: "timed", sets: x.sets.map((s) => (s.done ? s : { ...s, target: 45 })) }))}>Timed</button>
            </div>
          )}
          <ExerciseControls e={e} hiit={hiit} onChange={onChange} />
          <label className="field">
            <span className="label">Equipment</span>
            <input className="input sm" value={e.equipment} onChange={(ev) => onChange((x) => ({ ...x, equipment: ev.target.value.slice(0, 40) }))} />
          </label>
          {!hiit && others.length > 0 && (
            <label className="field">
              <span className="label">Superset with</span>
              <select className="select" style={{ height: 40 }} value={partner?.uid ?? ""} onChange={(ev) => onSuperset(ev.target.value || null)}>
                <option value="">No superset</option>
                {others.map((o) => <option key={o.uid} value={o.uid}>{o.name}{o.superset ? ` (Superset ${o.superset})` : ""}</option>)}
              </select>
            </label>
          )}
          {partner && <span className="small" style={{ color: "var(--friend-text)" }}>Superset with {partner.name}: do one set of each, then rest.</span>}
          <span className="small muted">Rest {restText(e.rest).toLowerCase()} · changes skip sets already checked off.</span>
          <button className="btn small primary" onClick={() => setMenu(null)}>Done</button>
        </div>
      )}

      <div className="stack-sm" style={{ gap: 2 }}>
        {e.sets.map((s, i) => {
          const running = run && run.euid === e.uid && run.idx === i;
          const left = running ? Math.ceil((run.endsAt - now) / 1000) : 0;
          return (
            <div key={i} className="set-row">
              <span className="small muted" style={{ width: 44 }}>Set {i + 1}</span>
              {s.skipped && !s.done ? (
                <span className="grow muted"><span className="strike">{target(s.target)} · {weightText(s.weight, e.equipment)}</span> · Skipped</span>
              ) : canEdit && !s.done && !running ? (
                <button className="grow set-tap" aria-expanded={editSet === i} aria-label={`Change set ${i + 1}: ${target(s.target)}, ${weightText(s.weight, e.equipment)}`}
                  onClick={() => setEditSet(editSet === i ? null : i)}>
                  {target(s.target)}{side && <span className="side-mini" aria-label={side === "each" ? "each side" : "alternating sides"}><b>L</b><b>R</b></span>} · {weightText(s.weight, e.equipment)} <span className="set-pen" aria-hidden>{editSet === i ? "✕" : "✎"}</span>
                </button>
              ) : (
                <span className={`grow ${s.done ? "strike" : ""}`}>
                  {running ? <b className="accent">{clock(left)} left</b> : <>{target(s.target)}{side && <span className="side-mini" aria-label={side === "each" ? "each side" : "alternating sides"}><b>L</b><b>R</b></span>} · {weightText(s.weight, e.equipment)}</>}
                </span>
              )}
              {canCheck && !s.done && !running && (s.skipped || !canEdit) && (
                <button className="skip-btn" onClick={() => onChange((x) => ({ ...x, sets: x.sets.map((ss, j) => (j === i ? { ...ss, skipped: !ss.skipped } : ss)) }))} aria-label={s.skipped ? `Undo skip set ${i + 1}` : `Skip set ${i + 1}`}>{s.skipped ? "Undo" : "Skip"}</button>
              )}
              {timed && canCheck && !s.done && !s.skipped && !running && (
                <button className="icon-btn sm" aria-label={`Start set ${i + 1} timer`} onClick={() => onRunSet(i)}><PlayIcon size={16} /></button>
              )}
              <button
                className={`check ${s.done ? "on" : ""} ${s.done && justTick === i ? "just" : ""}`}
                disabled={!canCheck}
                aria-pressed={s.done}
                aria-label={`Set ${i + 1} done`}
                onClick={() => { setJustTick(s.done ? null : i); onToggleSet(i); }}
              >
                {s.done && <CheckIcon size={18} />}
              </button>
              {editSet === i && !s.done && (
                <div className="set-grid bare" style={{ width: "100%", padding: "2px 0 10px" }}>
                  <span className="label">{timed ? "Seconds" : "Reps"}</span>
                  <span className="label">Weight · lb</span>
                  <SetLine bare i={i} s={s} timed={timed} equipment={e.equipment}
                    onChange={(p) => onChange((x) => ({ ...x, sets: x.sets.map((ss, j) => (j === i ? { ...ss, ...p } : ss)) }))} />
                  <div className="row" style={{ gridColumn: "1 / -1", gap: 16 }}>
                    {canCheck && <button className="link small skip-set" onClick={() => { setEditSet(null); onChange((x) => ({ ...x, sets: x.sets.map((ss, j) => (j === i ? { ...ss, skipped: true } : ss)) })); }}>Skip set {i + 1}</button>}
                    {e.sets.length > 1 && <button className="link small" style={{ color: "var(--danger-text)" }} onClick={() => { setEditSet(null); onChange((x) => ({ ...x, sets: x.sets.filter((_, j) => j !== i) })); }}>Remove set {i + 1}</button>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {canEdit && (
        <button
          className="link"
          style={{ alignSelf: "flex-start", fontWeight: 500 }}
          onClick={() => onChange((x) => ({ ...x, sets: x.sets.length >= 10 ? x.sets : [...x.sets, { ...(x.sets[x.sets.length - 1] ?? { target: 10, weight: "" }), done: false }] }))}
        >
          + Add set
        </button>
      )}
    </article>
  );
}
