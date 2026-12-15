"use client";

import Link from "next/link";
import { howtoHref } from "@/lib/moves";
import { useState } from "react";
import { clock } from "@/lib/dates";
import type { WorkoutExercise } from "@/lib/types";
import { SIDE_TEXT, sideCue, weightText } from "@/lib/workouts";
import { ExerciseControls, REST_OPTIONS, restText, weightRange } from "../ExerciseControls";
import { ExerciseThumb } from "../ExerciseFigure";
import { CheckIcon, PlayIcon } from "../Icons";
import { TimerIcon } from "./ExtrasCard";
import { isBarbell, Plates } from "./Plates";
import { ActionMenu, MI } from "../ActionMenu";
import { editLabel, saveShareTops } from "../RowMenus";
import { useData } from "@/lib/store";
import { videoUrl } from "@/lib/content/howto";

const IDEAS = ["Push-up", "Bodyweight squat", "Glute bridge", "Band row", "Mountain climber"];

export type SetRun = { euid: string; idx: number; endsAt: number };

/** One exercise in a workout (3.10): set rows with checks, timed sets, + Add set, and the ⋯ menu. */
export function ExerciseCard({
  e, hiit, others, last, canCheck, canEdit, run, now, suggestion,
  onToggleSet, onRunSet, onChange, onRemove, onAddAfter, onSwap, onTimer, media, live = false,
}: {
  live?: boolean; // mid-workout (owner, Dec 15): steppers on every set, Remove Set / Add Set, ⏱ starts rest on a tap
  media?: (tools: React.ReactNode[], shoot: number) => React.ReactNode; // photos of this exercise (Dec 9); shoot bumps open the picker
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
  onRemove: () => void;
  onAddAfter: (name: string) => void;
}) {
  const [menu, setMenu] = useState<null | "edit" | "after" | "rest">(null);
  const dd = useData();
  const [plateFor, setPlateFor] = useState<number | null>(null);
  const [shoot, setShoot] = useState(0);
  const [afterText, setAfterText] = useState("");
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
            {/* Suggested rest, quiet (owner, Dec 15): tap ⏱ to time it, or rest as long as you like. */}
            {onTimer && !hiit ? (
              <button className="rest-chip" aria-label={`Start a ${clock(e.rest > 0 ? e.rest : 60)} rest timer`} onClick={onTimer}>Rest ~{clock(e.rest > 0 ? e.rest : 60)} <TimerIcon size={15} /></button>
            ) : e.rest > 0 && !hiit ? <span className="small muted">Rest ~{clock(e.rest)}</span> : null}
            {timed && <span className="tag blue">Timed</span>}
            {e.superset && <span className="tag pink">Superset {e.superset}{partner ? ` · ${partner.name}` : ""}</span>}
            {!onTimer && <span className="small muted">{summary}</span>}
          </div>
          {side && <span className="side-cue"><b>L</b><b>R</b>{SIDE_TEXT[side]}</span>}
          {lastLine && !suggestion && <span className="small faint">{lastLine}</span>}
        </div>
        {canEdit && (
          // One exercise menu everywhere (owner, Dec 15): Swap, Save, Share on top; then edit, photo or add, remove.
          <ActionMenu label={e.name}
            top={[
              ...(onSwap && !allDone ? [{ icon: MI.swap, label: "Swap", onClick: onSwap, close: true }] : []),
              ...saveShareTops(dd, e.name, e.exerciseId),
            ]}
            groups={[[
              { icon: MI.edit, label: editLabel(e), onClick: () => setMenu("edit") },
              ...(media ? [{ icon: MI.camera, label: "Add a photo", onClick: () => setShoot((n) => n + 1) }] : [{ icon: MI.add, label: "Add exercise after", onClick: () => setMenu("after") }]),
              { icon: MI.remove, label: "Remove exercise", onClick: onRemove },
            ]]} />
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
      {media ? media([], shoot) : null}
      {menu === "after" && (
        <div className="panel">
          <span className="small">Add an exercise right after {e.name}</span>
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
          {!hiit && (
            // Rest lives here too (owner, Dec 15): sets, reps or time, weight and rest in one place. Equipment changes
            // go through Swap, pairing through the part's ⋯ Superset, so neither has a field here.
            <div className="stack-sm">
              <span className="small">Rest after each set</span>
              <div className="chips">
                {REST_OPTIONS.map((r) => (
                  <button key={r} className={`chip sm ${e.rest === r ? "on" : ""}`} aria-pressed={e.rest === r} onClick={() => onChange((x) => ({ ...x, rest: r }))}>{r ? restText(r) : "None"}</button>
                ))}
              </div>
            </div>
          )}
          <button className="btn small primary" onClick={() => setMenu(null)}>Done</button>
        </div>
      )}

      {live ? (
        <>
          <div className="ck-sets">
            {e.sets.map((s, k) => {
              const lastW = ((ls) => (ls[k] ?? ls[ls.length - 1])?.weight ?? "")(last?.sets.filter((x) => x.done) ?? []);
              const shown = s.weight || lastW || (k > 0 ? e.sets[k - 1]?.weight ?? "" : "");
              const body = !s.weight && !lastW && /bodyweight|band/i.test(e.equipment);
              const upd = (fn: (x: WorkoutExercise["sets"][number]) => void) => onChange((x) => ({ ...x, sets: x.sets.map((ss, j) => { if (j !== k) return ss; const c = { ...ss }; fn(c); return c; }) }));
              const running = run && run.euid === e.uid && run.idx === k;
              return (
                <div key={k} className={`ck-set ${s.done ? "done" : ""}`}>
                  <span className="ck-s num">S{k + 1}</span>
                  {body ? <span className="ck-step body">Body</span> : (
                    <span className="ck-step">
                      <button aria-label={`Set ${k + 1}: 5 lb less`} onClick={() => upd((x) => { x.weight = String(Math.max(0, (Number(x.weight || shown) || 0) - 5)); })}>−</button>
                      {isBarbell(e)
                        ? <button className="ck-val u num" onClick={() => setPlateFor(plateFor === k ? null : k)} aria-label={`Plates for ${shown || 0} lb`}>{shown || 0}<small> lb</small></button>
                        : <span className="ck-val num">{shown || 0}<small> lb</small></span>}
                      <button aria-label={`Set ${k + 1}: 5 lb more`} onClick={() => upd((x) => { x.weight = String((Number(x.weight || shown) || 0) + 5); })}>+</button>
                    </span>
                  )}
                  {running ? <span className="ck-step"><b className="ck-val accent num">{clock(Math.max(0, Math.ceil((run.endsAt - now) / 1000)))}</b></span> : (
                    <span className="ck-step">
                      <button aria-label={`Set ${k + 1}: one ${timed ? "second" : "rep"} less`} onClick={() => upd((x) => { x.target = Math.max(1, x.target - (timed ? 5 : 1)); })}>−</button>
                      <span className="ck-val num">{s.target}<small>{timed ? "s" : " rep"}</small></span>
                      <button aria-label={`Set ${k + 1}: one ${timed ? "second" : "rep"} more`} onClick={() => upd((x) => { x.target += timed ? 5 : 1; })}>+</button>
                    </span>
                  )}
                  {timed && !s.done && !running ? (
                    <button className="ck-check" aria-label={`Start set ${k + 1} timer`} onClick={() => onRunSet(k)}><PlayIcon size={16} /></button>
                  ) : (
                    <button className={`ck-check ${s.done ? "on" : ""}`} aria-label={`Set ${k + 1} ${s.done ? "done, tap to undo" : "done"}`} aria-pressed={s.done}
                      onClick={() => { if (!s.weight && shown && !s.done) upd((x) => { x.weight = shown; }); onToggleSet(k); }}>
                      <CheckIcon size={20} />
                    </button>
                  )}
                  {plateFor === k && <div className="ck-plates"><Plates total={Number(shown) || 45} /></div>}
                </div>
              );
            })}
          </div>
          {/* Sets you can take away too (owner, Dec 15): − drops the last set you haven't done, down to one. */}
          <div className="ck-addrow">
            <button className="ck-add" disabled={e.sets.length <= 1 || !e.sets.some((x) => !x.done)} aria-label="Remove a set"
              onClick={() => onChange((x) => { let j = -1; x.sets.forEach((ss, k) => { if (!ss.done) j = k; }); return j >= 0 && x.sets.length > 1 ? { ...x, sets: x.sets.filter((_, k) => k !== j) } : x; })}>− Remove Set</button>
            <button className="ck-add" disabled={e.sets.length >= 10} onClick={() => onChange((x) => { const l = x.sets[x.sets.length - 1]; return { ...x, sets: [...x.sets, { done: false, target: l?.target ?? 10, weight: l?.weight ?? "" }] }; })}>+ Add Set</button>
          </div>
        </>
      ) : (<>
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
                <button className="grow set-tap" aria-expanded={menu === "edit"} aria-label={`${editLabel(e)}: set ${i + 1} is ${target(s.target)}, ${weightText(s.weight, e.equipment)}`}
                  onClick={() => setMenu(menu === "edit" ? null : "edit")}>
                  {target(s.target)}{side && <span className="side-mini" aria-label={side === "each" ? "each side" : "alternating sides"}><b>L</b><b>R</b></span>} · {weightText(s.weight, e.equipment)}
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
            </div>
          );
        })}
      </div>
      {canEdit && menu !== "edit" && (
        <button
          className="link"
          style={{ alignSelf: "flex-start", fontWeight: 500 }}
          onClick={() => onChange((x) => ({ ...x, sets: x.sets.length >= 10 ? x.sets : [...x.sets, { ...(x.sets[x.sets.length - 1] ?? { target: 10, weight: "" }), done: false }] }))}
        >
          + Add set
        </button>
      )}
      </>)}
    </article>
  );
}
