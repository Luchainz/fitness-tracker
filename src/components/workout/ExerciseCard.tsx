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
import { isBarbell, Plates, platesPerSide } from "./Plates";
import { ActionMenu, MI } from "../ActionMenu";
import { editLabel, saveShareTops } from "../RowMenus";
import { useData } from "@/lib/store";
import { videoUrl } from "@/lib/content/howto";
import { NumPad } from "./NumPad";

const IDEAS = ["Push-up", "Bodyweight squat", "Glute bridge", "Band row", "Mountain climber"];

export type SetRun = { euid: string; idx: number; endsAt: number };

/** One exercise in a workout (3.10): set rows with checks, timed sets, + Add set, and the ⋯ menu. */
export function ExerciseCard({
  e, hiit, others, last, canCheck, canEdit, run, now, suggestion,
  onToggleSet, onRunSet, onChange, onRemove, onAddAfter, onSwap, onTimer, media, live = false, onUp, onDown, upTo, downTo, focus, onFocus, nextUp, stepUp,
}: {
  /** Focus list (owner, Dec 16): mid-workout only the exercise you're on is open, showing just the set you're on.
   *  "now" = that exercise, "next" = the one after it; the rest are one line. Tap a line to make it the one you're on. */
  focus?: "now" | "next" | null;
  /** "Next: Cable Flyes · 3 sets" under Log set (Dec 16), so you know what's coming without opening the list. */
  nextUp?: string | null;
  /** Felt easy twice in a row → the next sets start a little heavier (lib/swap autoStep). */
  stepUp?: string | null;
  onFocus?: () => void;
  /** Move one slot within its part (owner, Dec 15), with the exercise it lands above / below. */
  onUp?: () => void; onDown?: () => void; upTo?: string; downTo?: string;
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
  const [allSets, setAllSets] = useState(false); // Focus list: "All sets" opens every row again
  const [pad, setPad] = useState<null | "weight" | "reps">(null); // tap the big number → a number pad (Dec 16)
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

  // One set's numbers mid-workout: what to show when it's blank (your last time, else the set before).
  const lastDone = last?.sets.filter((x) => x.done) ?? [];
  const setView = (k: number) => {
    const s = e.sets[k];
    const lastW = (lastDone[k] ?? lastDone[lastDone.length - 1])?.weight ?? "";
    const shown = s.weight || stepUp || lastW || (k > 0 ? e.sets[k - 1]?.weight ?? "" : "");
    const body = !s.weight && !lastW && !stepUp && /bodyweight|band/i.test(e.equipment);
    const upd = (fn: (x: WorkoutExercise["sets"][number]) => void) => onChange((x) => ({ ...x, sets: x.sets.map((ss, j) => { if (j !== k) return ss; const c = { ...ss }; fn(c); return c; }) }));
    return { s, shown, body, upd };
  };
  const setLine = (k: number) => { const { s, shown, body } = setView(k); const t = timed ? clock(s.target) : String(s.target); return body || !shown ? t : `${shown} lb × ${t}`; };
  const doneLine = e.sets.map((s, k) => (s.done ? setLine(k) : null)).filter(Boolean).join(" · ");
  const focusMode = live && focus !== undefined && !allSets;
  const at = e.sets.findIndex((s) => !s.done && !s.skipped);
  const setMenuRows = live ? [
    { icon: MI.add, label: "Add a set", onClick: () => onChange((x) => { if (x.sets.length >= 10) return x; const l = x.sets[x.sets.length - 1]; return { ...x, sets: [...x.sets, { done: false, target: l?.target ?? 10, weight: l?.weight ?? "" }] }; }) },
    ...(e.sets.length > 1 && e.sets.some((x) => !x.done) ? [{ icon: MI.minus, label: "Remove a set", sub: "The last one you haven't done", onClick: () => onChange((x) => { let j = -1; x.sets.forEach((ss, k) => { if (!ss.done) j = k; }); return j >= 0 && x.sets.length > 1 ? { ...x, sets: x.sets.filter((_, k) => k !== j) } : x; }) }] : []),
  ] : [];

  // Focus list: everything but the exercise you're on is one line.
  if (focusMode && focus !== "now") {
    return (
      <article className={`ex-card fx-line ${allDone ? "all-done" : ""}`}>
        <button className="fx-row" onClick={() => (allDone ? setAllSets(true) : onFocus?.())} aria-label={allDone ? `${e.name}, done. Show its sets` : `Go to ${e.name}`}>
          <span className="grow">
            <b>{e.name}</b>
            <span className="small muted" style={{ display: "block" }}>
              {allDone ? <>✓ {e.sets.length} {e.sets.length === 1 ? "set" : "sets"} · {doneLine}</> : <>{done ? `${done} of ${e.sets.length} sets` : `${e.sets.length} ${e.sets.length === 1 ? "set" : "sets"}`}</>}
            </span>
          </span>
          <span className="fx-go" aria-hidden>›</span>
        </button>
      </article>
    );
  }

  // One exercise menu everywhere (owner, Dec 15): Swap, Save, Share on top; then edit, photo or add, remove.
  const exMenu = (
          <ActionMenu label={e.name}
            top={[
              ...(onSwap && !allDone ? [{ icon: MI.swap, label: "Swap", onClick: onSwap, close: true }] : []),
              ...saveShareTops(dd, e.name, e.exerciseId),
            ]}
            groups={[[
              ...(onUp ? [{ icon: MI.up, label: "Move up", sub: upTo ? `Above ${upTo}` : undefined, onClick: onUp }] : []),
              ...(onDown ? [{ icon: MI.down, label: "Move down", sub: downTo ? `Below ${downTo}` : undefined, onClick: onDown }] : []),
            ], [
              // Watch it here (owner, Dec 15: everything in the one ⋯): a YouTube how-to in a new tab.
              { icon: MI.play, label: "Watch on YouTube", sub: "How to do it", onClick: () => { window.open(videoUrl(e.name), "_blank", "noopener"); } },
              ...setMenuRows,
              { icon: MI.edit, label: editLabel(e), onClick: () => setMenu("edit") },
              ...(media ? [{ icon: MI.camera, label: "Add a photo", onClick: () => setShoot((n) => n + 1) }] : [{ icon: MI.add, label: "Add exercise after", onClick: () => setMenu("after") }]),
              { icon: MI.remove, label: "Remove exercise", onClick: onRemove },
            ]]} />
  );

  // The set you're on (stone mockup, Dec 16): name, "Set 2 of 4 · Working set" with the target, last time and plate
  // math in one quiet row, then weight and reps side by side with − and +, and one black Log set.
  if (focusMode && focus === "now" && at >= 0) {
    const { s, shown, body, upd } = setView(at);
    const running = run && run.euid === e.uid && run.idx === at;
    const prev = lastDone[at] ?? lastDone[lastDone.length - 1];
    const lastTxt = prev ? `Last: ${prev.weight ? `${prev.weight} × ` : ""}${last?.kind === "timed" ? clock(prev.target) : prev.target}` : null;
    const step = (n: number) => upd((x) => { x.weight = String(Math.max(0, (Number(x.weight || shown) || 0) + n)); });
    const rstep = (n: number) => upd((x) => { x.target = Math.max(1, x.target + n); });
    const plates = isBarbell(e) && Number(shown) >= 45 ? platesPerSide(Number(shown)) : null;
    const upBy = stepUp && !s.weight ? Number(stepUp) - (Number(prev?.weight) || 0) : 0;
    return (
      <>
      <article className="ex-card fx-now st-set">
        <div className="st-top">
          <Link href={isLibrary ? `/exercises/${encodeURIComponent(e.exerciseId)}` : howtoHref(e.name, e.exerciseId)} className="st-name">{e.name}</Link>
          {canEdit && exMenu}
        </div>
        <div className="st-sub">
          <span>Set {at + 1} of {e.sets.length} · {at === 0 && e.sets.length > 2 && /warm/i.test(e.name) ? "Warm-up set" : "Working set"}</span>
          <span className="st-badge">{upBy > 0 ? `Up +${upBy} lb` : `Target: ${timed ? clock(s.target) : `${s.target} reps`}`}</span>
        </div>
        {(lastTxt || plates) && (
          <div className="st-last">
            <span className="num">{lastTxt ?? "First time. Pick a weight you can do with good form."}</span>
            {plates && <span className="st-plates num">{plates.length ? `${plates.join(" + ")} per side` : "Empty bar"}</span>}
          </div>
        )}
        <div className="st-cols">
          <div className="st-col">
            {body ? <><span className="st-n num">Body</span><span className="st-u">weight</span></> : <>
              <button className="st-pm" aria-label="5 lb less" onClick={() => step(-5)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 12h12" /></svg></button>
              <button className="st-n num" onClick={() => setPad("weight")} aria-label={`${shown || 0} pounds. Tap to type a weight`}>{shown || 0}</button>
              <span className="st-u">lbs</span>
              <button className="st-pm" aria-label="5 lb more" onClick={() => step(5)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 6v12M6 12h12" /></svg></button>
            </>}
          </div>
          <span className="st-div" aria-hidden />
          <div className="st-col">
            <button className="st-pm" aria-label={`One ${timed ? "second" : "rep"} less`} onClick={() => rstep(timed ? -5 : -1)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 12h12" /></svg></button>
            {running ? <b className="st-n num accent">{clock(Math.max(0, Math.ceil((run.endsAt - now) / 1000)))}</b>
              : <button className="st-n num" onClick={() => setPad("reps")} aria-label={`${timed ? clock(s.target) : `${s.target} reps`}. Tap to type it`}>{timed ? clock(s.target) : s.target}</button>}
            <span className="st-u">{timed ? "time" : "reps"}</span>
            <button className="st-pm" aria-label={`One ${timed ? "second" : "rep"} more`} onClick={() => rstep(timed ? 5 : 1)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 6v12M6 12h12" /></svg></button>
          </div>
        </div>
        {timed && !running ? (
          <button className="fx-log st-log" onClick={() => onRunSet(at)}><PlayIcon size={16} /> Start set</button>
        ) : (
          <button className="fx-log st-log" disabled={!canCheck} onClick={() => { if (!s.weight && shown) upd((x) => { x.weight = shown; }); onToggleSet(at); }}>Log set</button>
        )}
        {media ? media([], shoot) : null}
        {menu === "edit" && (
          <div className="panel">
            <ExerciseControls e={e} hiit={hiit} onChange={onChange} />
            <button className="btn small primary" onClick={() => setMenu(null)}>Done</button>
          </div>
        )}
        {pad && (
          <NumPad
            title={pad === "weight" ? "Weight" : timed ? "Time" : "Reps"}
            unit={pad === "weight" ? "lb" : timed ? "sec" : "reps"}
            value={pad === "weight" ? Number(shown) || 0 : s.target}
            steps={pad === "weight" ? [-5, 5, 10] : timed ? [-15, 15, 30] : [-1, 1, 5]}
            barbell={pad === "weight" && isBarbell(e)}
            onDone={(v) => { if (pad === "weight") upd((x) => { x.weight = String(Math.max(0, v)); }); else upd((x) => { x.target = Math.max(1, Math.round(v)); }); setPad(null); }}
            onClose={() => setPad(null)}
          />
        )}
      </article>
      {nextUp && <p className="st-next">Next: {nextUp}</p>}
      </>
    );
  }

  return (
    <article className={`ex-card ${allDone ? "all-done" : ""} ${focusMode ? "fx-now" : ""}`}>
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
            {e.superset && (others.filter((o) => o.superset === e.superset).length >= 2
              ? <span className="tag pink">Circuit</span>
              : <span className="tag pink">Superset {e.superset}{partner ? ` · ${partner.name}` : ""}</span>)}
            {!onTimer && <span className="small muted">{summary}</span>}
          </div>
          {side && <span className="side-cue"><b>L</b><b>R</b>{SIDE_TEXT[side]}</span>}
          {lastLine && !suggestion && <span className="small faint">{lastLine}</span>}
        </div>
        {canEdit && exMenu}
      </div>

      {suggestion && !(focusMode && focus === "now") && (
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

      {focusMode && focus === "now" ? (() => {
        if (at < 0) return <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setAllSets(true)}>✓ {doneLine || "All sets done"} · All sets</button>;
        const { s, shown, body, upd } = setView(at);
        const running = run && run.euid === e.uid && run.idx === at;
        // "Last: 50 lb × 10" (Dec 16): what you did last time on this set, so you know what to beat. Giddit's
        // step up, when there is one, sits on the same line as one small chip.
        const prev = lastDone[at] ?? lastDone[lastDone.length - 1];
        const lastTxt = prev ? `Last: ${prev.weight ? `${weightText(prev.weight, last?.equipment ?? e.equipment)} × ` : ""}${last?.kind === "timed" ? clock(prev.target) : prev.target}` : null;
        const up = !stepUp && canEdit && suggestion?.weight && Number(suggestion.weight) > (Number(shown) || 0) ? suggestion.weight : null;
        const step = (n: number) => upd((x) => { x.weight = String(Math.max(0, (Number(x.weight || shown) || 0) + n)); });
        const rstep = (n: number) => upd((x) => { x.target = Math.max(1, x.target + n); });
        return (
          <div className="fx-set">
            <div className="between">
              <span className="small muted">Set {at + 1} of {e.sets.length}{done ? <> · ✓ {doneLine}</> : null}</span>
              <button className="link small" onClick={() => setAllSets(true)}>All sets</button>
            </div>
            {(lastTxt || up) && (
              <div className="fx-last">
                {lastTxt && <span className="num">{lastTxt}</span>}
                {stepUp && !s.weight && <span className="fx-auto" title="It felt easy the last two times">Up +{Number(stepUp) - (Number(prev?.weight) || 0)} lb from last time</span>}
                {up && <button className="fx-up" onClick={() => onChange((x) => ({ ...x, sets: x.sets.map((ss) => (ss.done ? ss : { ...ss, weight: up })) }))} aria-label={`Use ${up} lb, Giddit's step up`}>Try {up} lb ↑</button>}
              </div>
            )}
            <div className="fx-rows">
              {body ? (
                <div className="fx-r"><span className="fx-k">Weight</span><b className="fx-n num">Body<small>weight</small></b></div>
              ) : (
                <div className="fx-r">
                  <span className="fx-k">Weight</span>
                  <span className="fx-nw">
                    <button className="fx-n num" onClick={() => setPad("weight")} aria-label={`${shown || 0} pounds. Tap to type a weight`}>{shown || 0}<small>lb</small></button>
                    {/* Plate math (Dec 16): what goes on each side of a 45 lb bar, right under the number. */}
                    {isBarbell(e) && Number(shown) >= 45 && <span className="fx-plates num">{platesPerSide(Number(shown)).join(" + ") || "Empty bar"}{platesPerSide(Number(shown)).length ? " per side" : ""}</span>}
                  </span>
                  <span className="fx-pm">
                    <button aria-label="5 lb less" onClick={() => step(-5)}>−</button>
                    <button aria-label="5 lb more" onClick={() => step(5)}>+</button>
                  </span>
                </div>
              )}
              <div className="fx-r">
                <span className="fx-k">{timed ? "Time" : "Reps"}</span>
                {running ? <b className="fx-n num accent">{clock(Math.max(0, Math.ceil((run.endsAt - now) / 1000)))}</b>
                  : <button className="fx-n num" onClick={() => setPad("reps")} aria-label={`${timed ? clock(s.target) : `${s.target} reps`}. Tap to type it`}>{timed ? clock(s.target) : s.target}</button>}
                <span className="fx-pm">
                  <button aria-label={`One ${timed ? "second" : "rep"} less`} onClick={() => rstep(timed ? -5 : -1)}>−</button>
                  <button aria-label={`One ${timed ? "second" : "rep"} more`} onClick={() => rstep(timed ? 5 : 1)}>+</button>
                </span>
              </div>
            </div>
            {plateFor === at && <div className="ck-plates"><Plates total={Number(shown) || 45} /></div>}
            {timed && !running ? (
              <button className="fx-log" onClick={() => onRunSet(at)}><PlayIcon size={18} /> Start set</button>
            ) : (
              <button className="fx-log" disabled={!canCheck} onClick={() => { if (!s.weight && shown) upd((x) => { x.weight = shown; }); onToggleSet(at); }}>Log set</button>
            )}
            {nextUp && <span className="fx-next">Next: {nextUp}</span>}
            {pad && (
              <NumPad
                title={pad === "weight" ? "Weight" : timed ? "Time" : "Reps"}
                unit={pad === "weight" ? "lb" : timed ? "sec" : "reps"}
                value={pad === "weight" ? Number(shown) || 0 : s.target}
                steps={pad === "weight" ? [-5, 5, 10] : timed ? [-15, 15, 30] : [-1, 1, 5]}
                barbell={pad === "weight" && isBarbell(e)}
                onDone={(v) => { if (pad === "weight") upd((x) => { x.weight = String(Math.max(0, v)); }); else upd((x) => { x.target = Math.max(1, Math.round(v)); }); setPad(null); }}
                onClose={() => setPad(null)}
              />
            )}
          </div>
        );
      })() : live ? (
        <>
          {focus !== undefined && <button className="link small" style={{ alignSelf: "flex-end" }} onClick={() => setAllSets(false)}>Show less</button>}
          <div className="ck-sets">
            {e.sets.map((s, k) => {
              const lastW = ((ls) => (ls[k] ?? ls[ls.length - 1])?.weight ?? "")(last?.sets.filter((x) => x.done) ?? []);
              const shown = s.weight || (s.done ? "" : stepUp) || lastW || (k > 0 ? e.sets[k - 1]?.weight ?? "" : "");
              const body = !s.weight && !lastW && !stepUp && /bodyweight|band/i.test(e.equipment);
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
          {/* Add / Remove a set live in the ⋯ in the Focus list (owner, Dec 16); the old row stays only without it. */}
          {focus === undefined && (
          <div className="ck-addrow">
            <button className="ck-add" disabled={e.sets.length <= 1 || !e.sets.some((x) => !x.done)} aria-label="Remove a set"
              onClick={() => onChange((x) => { let j = -1; x.sets.forEach((ss, k) => { if (!ss.done) j = k; }); return j >= 0 && x.sets.length > 1 ? { ...x, sets: x.sets.filter((_, k) => k !== j) } : x; })}>− Remove Set</button>
            <button className="ck-add" disabled={e.sets.length >= 10} onClick={() => onChange((x) => { const l = x.sets[x.sets.length - 1]; return { ...x, sets: [...x.sets, { done: false, target: l?.target ?? 10, weight: l?.weight ?? "" }] }; })}>+ Add Set</button>
          </div>)}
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
