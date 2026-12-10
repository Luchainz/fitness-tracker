"use client";

import { blockTint } from "@/lib/parts";
import { shareLink, shareUrl, workoutPayload } from "@/lib/share";
import { blankEntry } from "@/lib/journal";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FoldAll, FoldChevron, useFolds } from "@/components/Fold";
import { BackButton, Screen } from "@/components/Chrome";
import { PauseIcon, PlayIcon, TimerIcon } from "@/components/Icons";
import { MicButton } from "@/components/MicButton";
import { ExerciseCard, type SetRun } from "@/components/workout/ExerciseCard";
import { ExtrasCard } from "@/components/workout/ExtrasCard";
import { SwapSheet } from "@/components/workout/SwapSheet";
import { ExercisePicker } from "@/components/ExercisePicker";
import { ExerciseMedia, MediaStrip } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import { Focus } from "@/components/workout/Focus";
import { MusicButton } from "@/components/MusicButton";
import { doLater, endForSwitch, restoreWorkout, shortenWorkout, skipExercise, swapExercise, swapRemaining } from "@/lib/improvise";
import { SwitchSheet } from "@/components/workout/SwitchSheet";
import { RepeatSheet } from "@/components/RepeatSheet";
import { RepeatIcon } from "@/components/Icons";
import { defaultFit, libWorkout, placeOf, switchOptions, toWorkout } from "@/lib/library";
import { suggestWeight } from "@/lib/swap";
import { JoinBlock, PartnerSets } from "@/components/workout/Together";
import { newPartner } from "@/lib/together";
import { buzz, countDown, countUp, nudge, timerMs, toggleTimer, useNow, type Timer } from "@/components/workout/timer";
import { clock, duration, labelDate, shortDate, todayKey } from "@/lib/dates";
import { countRoutineUse } from "@/lib/routines";
import { uid, update } from "@/lib/store";
import type { Data, Workout, WorkoutExercise } from "@/lib/types";
import {
  countReps, countSets, elapsedSeconds, estimateSeconds, hiitExerciseId, lastTime, newWorkoutExercise,
} from "@/lib/workouts";

// Workout in progress, completed, edit, delete (3.10).
export default function WorkoutPage() {
  return <Screen tabs={false}>{(d) => <WorkoutView d={d} />}</Screen>;
}

const FEELINGS = [
  { v: 1, e: "😫", t: "Rough" },
  { v: 2, e: "😕", t: "Meh" },
  { v: 3, e: "🙂", t: "Okay" },
  { v: 4, e: "💪", t: "Strong" },
  { v: 5, e: "🔥", t: "On fire" },
];
const PRESETS = [30, 45, 60, 90, 120, 180, 300];

function WorkoutView({ d }: { d: Data }) {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const w = d.workouts[id];
  const [snapshot, setSnapshot] = useState<Workout | null>(null); // set while editing a completed workout
  const [confirm, setConfirm] = useState<null | "delete" | "incomplete" | "finish">(null);
  const [shared, setShared] = useState("");
  const [wrapOpen, setWrapOpen] = useState(false);
  const [timer, setTimer] = useState<Timer | null>(null);
  const [timerPanel, setTimerPanel] = useState(false);
  const [panelMode, setPanelMode] = useState<"down" | "up">("down");
  const [preset, setPreset] = useState(90);
  const [run, setRun] = useState<SetRun | null>(null);
  const [swapFor, setSwapFor] = useState<string | null>(null); // exercise uid with the Swap sheet open
  const [undo, setUndo] = useState<{ text: string; before: Workout } | null>(null);
  const [view, setView] = useState<"focus" | "list">("focus");
  const [switching, setSwitching] = useState(false);
  const [repeating, setRepeating] = useState(false);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false); // block uid with the exercise picker open
  const [warmOpen, setWarmOpen] = useState(false);
  // Fold any block (owner, Dec 10): close the warm-up or a section when you're done with it, open it to change it.
  const folds = useFolds(`w:${id}`);
  const [more, setMore] = useState(false);
  const deleted = useRef(false);

  const running = !!w && (w.status === "in_progress" || !!timer?.running || !!run);
  const now = useNow(running || !!timer);

  // Timer reaching zero: buzz once.
  useEffect(() => {
    if (timer && timer.mode === "down" && timer.running && !timer.fired && timerMs(timer, now) <= 0) {
      buzz();
      setTimer({ ...timer, fired: true });
    }
  }, [now, timer]);

  // A timed set that finishes on its own checks itself off and starts the rest.
  useEffect(() => {
    if (run && now >= run.endsAt) {
      setRun(null);
      buzz();
      toggleSet(run.euid, run.idx, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, run]);

  // Keep the screen awake while a workout runs (the phone dimming mid-set is the worst).
  const live = w?.status === "in_progress";
  useEffect(() => {
    if (!live || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: { release: () => Promise<void> } | null = null;
    const ask = () => (navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock.request("screen").then((l) => { lock = l; }).catch(() => {});
    ask();
    const again = () => { if (document.visibilityState === "visible") ask(); };
    document.addEventListener("visibilitychange", again);
    return () => { document.removeEventListener("visibilitychange", again); lock?.release().catch(() => {}); };
  }, [live]);

  // Undo note goes away after a few seconds.
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(t);
  }, [undo]);

  if (!w) {
    return (
      <div className="stack" style={{ paddingTop: 40 }}>
        <h1 className="title">{deleted.current ? "Deleted" : "Workout not found"}</h1>
        <p className="muted">It may have been deleted.</p>
        <Link className="btn primary" href="/">Go to Home</Link>
      </div>
    );
  }

  const editing = !!snapshot;
  const status = editing ? "editing" : w.status;
  const canCheck = w.status === "in_progress" || editing;
  const canEdit = editing || w.status === "planned" || w.status === "in_progress" || w.status === "paused";
  const mutate = (fn: (x: Workout) => void) => update((dd) => { const x = dd.workouts[id]; if (x) fn(x); });

  const all = w.blocks.flatMap((b) => b.exercises);
  const total = countSets(w);
  const doneSets = countSets(w, true);
  const est = estimateSeconds(w.blocks, w.extras);
  const elapsed = elapsedSeconds(w, now);

  // What comes after a set, for the rest timer label.
  function nextAfter(euid: string, idx: number, x: Workout): string | null {
    const list = x.blocks.flatMap((b) => b.exercises);
    const i = list.findIndex((e) => e.uid === euid);
    const e = list[i];
    const nextSet = e.sets.findIndex((s, k) => k !== idx && !s.done);
    if (nextSet >= 0) return `then set ${nextSet + 1} of ${e.name}`;
    const nextEx = list.slice(i + 1).find((o) => o.sets.some((s) => !s.done)) ?? list.slice(0, i).find((o) => o.sets.some((s) => !s.done));
    return nextEx ? `next: ${nextEx.name}` : null;
  }

  function toggleSet(euid: string, idx: number, forceDone?: boolean) {
    let restFor: { secs: number; next: string } | null = null;
    mutate((x) => {
      for (const b of x.blocks) for (const e of b.exercises) {
        if (e.uid !== euid || !e.sets[idx]) continue;
        const nowDone = forceDone ?? !e.sets[idx].done;
        e.sets[idx].done = nowDone;
        if (nowDone && x.status === "in_progress") {
          const next = nextAfter(euid, idx, x);
          // Supersets: rest after the last exercise of the pair, not between them.
          const partnerPending = e.superset && b.exercises.some((o) => o.uid !== e.uid && o.superset === e.superset && o.sets[idx] && !o.sets[idx].done);
          if (next && e.rest > 0 && !partnerPending) restFor = { secs: e.rest, next };
        }
      }
    });
    if (run && run.euid === euid && run.idx === idx) setRun(null);
    const r = restFor as { secs: number; next: string } | null;
    if (r) setTimer(countDown(r.secs, `Rest · ${r.next}`, r.next.replace(/^then /, "")));
  }

  const changeEx = (euid: string, fn: (e: WorkoutExercise) => WorkoutExercise) =>
    mutate((x) => { for (const b of x.blocks) b.exercises = b.exercises.map((e) => (e.uid === euid ? fn(e) : e)); });

  const removeEx = (euid: string) =>
    mutate((x) => {
      for (const b of x.blocks) b.exercises = b.exercises.filter((e) => e.uid !== euid);
      x.blocks = x.blocks.filter((b) => b.exercises.length);
    });

  const duplicateEx = (euid: string) =>
    mutate((x) => {
      for (const b of x.blocks) {
        const i = b.exercises.findIndex((e) => e.uid === euid);
        if (i >= 0) b.exercises.splice(i + 1, 0, { ...b.exercises[i], uid: uid(), superset: undefined, sets: b.exercises[i].sets.map((s) => ({ ...s, done: false })) });
      }
    });

  const addAfter = (euid: string, name: string) =>
    mutate((x) => {
      for (const b of x.blocks) {
        const i = b.exercises.findIndex((e) => e.uid === euid);
        if (i >= 0) {
          const ex = newWorkoutExercise({ id: hiitExerciseId(name), name, equipment: "Bodyweight" });
          b.exercises.splice(i + 1, 0, ex);
        }
      }
    });

  const superset = (euid: string, other: string | null) =>
    mutate((x) => {
      const list = x.blocks.flatMap((b) => b.exercises);
      const me = list.find((e) => e.uid === euid);
      if (!me) return;
      me.superset = undefined;
      if (!other) return;
      const o = list.find((e) => e.uid === other);
      if (!o) return;
      const used = new Set(list.map((e) => e.superset).filter(Boolean));
      const letter = o.superset ?? "ABCDEFGHIJ".split("").find((l) => !used.has(l)) ?? "A";
      o.superset = letter;
      me.superset = letter;
    });

  // Lifecycle
  const start = () => mutate((x) => { x.status = "in_progress"; x.startedAt ??= Date.now(); x.runningSince = Date.now(); });
  const stopClock = (x: Workout) => { if (x.runningSince) { x.elapsedMs += Date.now() - x.runningSince; x.runningSince = undefined; } };
  const pause = () => mutate((x) => { stopClock(x); x.status = "paused"; });
  const resume = () => mutate((x) => { x.status = "in_progress"; x.runningSince = Date.now(); });
  const finish = () => {
    update((dd) => {
      const x = dd.workouts[id];
      if (!x) return;
      stopClock(x);
      x.status = "completed";
      x.finishedAt = Date.now();
      countRoutineUse(dd, x);
      // "How did it go?" is also today's journal mood, so the journal doesn't ask twice (owner, Dec 9).
      if (x.feeling) { const j = (dd.journal[x.date] ??= blankEntry(x.date)); j.mood ??= x.feeling; }
    });
    setTimer(null); setRun(null); setConfirm(null);
  };
  const markIncomplete = () => { mutate((x) => { stopClock(x); x.status = "incomplete"; }); setTimer(null); setRun(null); setConfirm(null); };
  const remove = () => { deleted.current = true; setRun(null); setTimer(null); update((dd) => { delete dd.workouts[id]; }); router.replace("/"); };
  const beginEdit = () => setSnapshot(structuredClone(w));
  const cancelEdit = () => { const s = snapshot; update((dd) => { if (s) dd.workouts[id] = s; }); setSnapshot(null); };
  const saveEdit = () => setSnapshot(null);

  const banner = {
    planned: { title: w.date === todayKey() ? "Planned for today" : `Planned for ${shortDate(w.date)}`, line: `${total} sets · about ${duration(est)} with rests`, clock: "0:00" },
    in_progress: { title: "In progress", line: doneSets >= total && total > 0 ? `All ${total} sets done · tap Finish workout` : `${doneSets} of ${total} sets · about ${duration(Math.round((est * (total - doneSets)) / Math.max(1, total)))} left`, clock: clock(elapsed) },
    paused: { title: "Paused", line: "The clock is stopped", clock: clock(elapsed) },
    completed: { title: "Completed · saved", line: `Took ${duration(elapsed)} · we estimated ${duration(est)}`, clock: clock(elapsed) },
    incomplete: { title: "Marked incomplete", line: `${doneSets} of ${total} sets saved`, clock: clock(elapsed) },
    editing: { title: "Editing a completed workout", line: "Changes save when you press Save changes", clock: clock(elapsed) },
  }[status];

  const tLeft = timer ? timerMs(timer, now) : 0;
  const timeUp = timer?.mode === "down" && tLeft <= 0;

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow stack-sm" style={{ gap: 4 }}>
          <span className="row wrap" style={{ gap: 8 }}>
            <span className="label">{labelDate(w.date)}</span>
            {w.kind && <span className="tag green">{w.kind}</span>}
          </span>
          <h1 className="title" style={{ fontSize: 24 }}>{w.name}</h1>
        </div>
      </div>

      <div className={`banner ${status}`} role="status">
        <span className="dot" />
        <div className="grow">
          <div style={{ fontWeight: 700 }}>{banner.title}</div>
          <div className="small muted">{banner.line}</div>
        </div>
        <span className="clock">{banner.clock}</span>
      </div>

      {shared && <span className="small accent" role="status" style={{ wordBreak: "break-all" }}>{shared}</span>}
      {/* Actions row (v5): Pause / Resume, Mark incomplete, Delete… */}
      {!editing && (
        <div className="row wrap" style={{ gap: 8 }}>
          {w.status === "in_progress" && <button className="btn small" onClick={pause}><PauseIcon size={16} /> Pause</button>}
          {w.status === "paused" && <button className="btn small primary" onClick={resume}><PlayIcon size={14} /> Resume</button>}
          {(w.status === "in_progress" || w.status === "paused" || w.status === "planned") && <button className="btn small" onClick={() => setSwitching(true)}>⇄ Switch</button>}
          {(w.status === "planned" || w.status === "completed") && <button className="btn small" onClick={async () => setShared(await shareLink(w.name, shareUrl(workoutPayload(w, d.profile?.firstName))))}>↗ Share</button>}
          {(w.status === "in_progress" || w.status === "paused") && !timerPanel && <button className="btn small" onClick={() => setTimerPanel(true)}><TimerIcon size={16} /> Timer</button>}
          {(w.status === "in_progress" || w.status === "paused") && (
            <button className="btn small" aria-label="More" aria-expanded={more} onClick={() => setMore(!more)}>⋯</button>
          )}
          {(w.status === "in_progress" || w.status === "paused") && more && <button className="btn small" onClick={() => { setMore(false); setConfirm("incomplete"); }}>Mark incomplete</button>}
          {w.status === "incomplete" && <button className="btn small primary" onClick={resume}>Pick it back up</button>}
          {(!(w.status === "in_progress" || w.status === "paused") || more) && <button className="btn small ghost" style={{ color: "var(--danger-text)" }} onClick={() => { setMore(false); setConfirm("delete"); }}>Delete…</button>}
        </div>
      )}
      {confirm === "delete" && (
        <div className="confirm">
          <b>{w.status === "planned" ? "Delete this plan?" : "Delete this workout?"}</b>
          <span className="small">
            {w.status === "planned"
              ? "The plan comes off this day."
              : "Every set, note and the calendar day for this workout will be removed. This can't be undone."}
          </span>
          <div className="row">
            <button className="btn small grow" onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn small danger grow" onClick={remove}>Delete</button>
          </div>
        </div>
      )}
      {confirm === "incomplete" && (
        <div className="confirm" style={{ background: "var(--warn-bg)", borderColor: "#5a3a17" }}>
          <b>Mark it incomplete?</b>
          <span className="small">The {doneSets} sets you did are saved, and the day shows as incomplete. You can pick it back up.</span>
          <div className="row">
            <button className="btn small grow" onClick={() => setConfirm(null)}>Keep going</button>
            <button className="btn small grow" style={{ background: "var(--warn)", color: "#1a0f00" }} onClick={markIncomplete}>Mark incomplete</button>
          </div>
        </div>
      )}


      {timerPanel && (
        <div className="panel">
          <div className="seg" style={{ alignSelf: "flex-start", background: "var(--surface)" }}>
            <button className={panelMode === "down" ? "on" : ""} onClick={() => setPanelMode("down")}>Count down</button>
            <button className={panelMode === "up" ? "on" : ""} onClick={() => setPanelMode("up")}>Count up</button>
          </div>
          {panelMode === "down" && (
            <div className="chips">
              {PRESETS.map((p) => <button key={p} className={`chip ${preset === p ? "on" : ""}`} style={{ height: 32 }} onClick={() => setPreset(p)}>{p < 60 ? `${p} s` : clock(p)}</button>)}
            </div>
          )}
          <span className="small muted">The timer runs in GIDDIT and buzzes when time&apos;s up. Keep this screen open.</span>
          <div className="row">
            <button className="btn small grow" onClick={() => setTimerPanel(false)}>Close</button>
            <button className="btn small primary grow" onClick={() => { setTimer(panelMode === "down" ? countDown(preset, "Timer") : countUp("Counting up")); setTimerPanel(false); }}>Start</button>
          </div>
        </div>
      )}

      {status === "completed" && (
        <div className="stats">
          <div className="stat"><span className="label">Duration</span><span className="big-num">{duration(elapsed)}</span></div>
          <div className="stat"><span className="label">Reps</span><span className="big-num">{countReps(w)}</span></div>
          <div className="stat"><span className="label">Sets</span><span className="big-num">{doneSets}<small>/ {total}</small></span></div>
        </div>
      )}

      {(() => {
        // One at a time: the warm-up folds into one row so the current exercise is near the top of the screen.
        const warm = w.extras.filter((x) => x.where === "warmup");
        const focusMode = (w.status === "in_progress" || w.status === "paused") && view === "focus";
        const folded = warm.length > 0 && (focusMode ? !warmOpen : !folds.isOpen("warmup"));
        const flip = () => (focusMode ? setWarmOpen(!warmOpen) : folds.toggle("warmup"));
        if (folded) {
          const n = warm.filter((x) => x.done).length;
          return (
            <button className="pick-row fold-row" onClick={flip} aria-expanded={false}>
              <span><b>Warm-up</b> <span className="small muted">· {n} of {warm.length} done</span></span>
              <span className="row" style={{ gap: 6 }}><span className="link">{n === warm.length ? "✓ Done" : "Open"}</span><FoldChevron open={false} /></span>
            </button>
          );
        }
        return (
          <>
            {warm.length > 0 && (
              <button className="link fold-link" style={{ alignSelf: "flex-end" }} onClick={flip} aria-expanded>Close warm-up <FoldChevron open /></button>
            )}
            <ExtrasCard where="warmup" extras={w.extras} canCheck={status !== "completed"} canEdit={canEdit} onChange={(fn) => mutate((x) => { x.extras = fn(x.extras); if (x.extras.some((e) => e.where === "warmup")) x.noWarmup = false; })}
              skipped={!!w.noWarmup} onSkip={(skip) => mutate((x) => { x.noWarmup = skip; })} />
          </>
        );
      })()}

      {(w.status === "in_progress" || w.status === "paused") && w.blocks.length > 0 && (
        <div className="seg" role="group" aria-label="How to show the workout" style={{ alignSelf: "center" }}>
          <button className={view === "focus" ? "on" : ""} aria-pressed={view === "focus"} onClick={() => setView("focus")}>One at a time</button>
          <button className={view === "list" ? "on" : ""} aria-pressed={view === "list"} onClick={() => setView("list")}>Whole list</button>
        </div>
      )}
      {(w.status === "in_progress" || w.status === "paused") && view === "focus" && w.blocks.length > 0 && (
        <Focus
          d={d} w={w} now={now} run={run} resting={!!timer && timer.mode === "down" && !timeUp} canCheck={canCheck}
          onLog={(euid, i) => toggleSet(euid, i, true)}
          onRun={(euid, i, secs) => setRun({ euid, idx: i, endsAt: Date.now() + secs * 1000 })}
          onChange={(euid, fn) => changeEx(euid, fn)}
          onSwap={(euid) => setSwapFor(euid)}
        />
      )}
      {!((w.status === "in_progress" || w.status === "paused") && view === "focus") && w.blocks.length > 1 && (
        <div style={{ alignSelf: "flex-end" }}><FoldAll folds={folds} keys={[...(w.extras.some((x) => x.where === "warmup") ? ["warmup"] : []), ...w.blocks.map((b) => b.uid)]} /></div>
      )}
      {!((w.status === "in_progress" || w.status === "paused") && view === "focus") && w.blocks.map((b, bi) => { const bOpen = folds.isOpen(b.uid); const bDone = b.exercises.reduce((t, e) => t + e.sets.filter((x) => x.done).length, 0); const bAll = b.exercises.reduce((t, e) => t + e.sets.length, 0); return (
        <section key={b.uid} className="stack-sm" aria-label={b.part}>
          <button className={`block-fold ${bOpen ? "" : "closed"}`} style={{ "--c": blockTint(b) } as React.CSSProperties} onClick={() => folds.toggle(b.uid)} aria-expanded={bOpen}>
            <span className="label" style={{ color: blockTint(b) }}>
              {b.part}{b.from ? ` · ${b.from}` : ""}{b.part === "HIIT" ? " · rounds of work, then rest" : ""}
            </span>
            <span className="row" style={{ gap: 8 }}>
              {!bOpen && <span className="small muted num">{b.exercises.length} ex · {bAll && bDone === bAll ? "✓ done" : `${bDone}/${bAll} sets`}</span>}
              <FoldChevron open={bOpen} />
            </span>
          </button>
          {bOpen && <>
          {(b.partner || canEdit) && (
            <JoinBlock
              partner={b.partner}
              suggest={w.withFriend}
              locked={!!w.together}
              onAdd={(f) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) bb.partner = newPartner(bb, f); })}
              onRemove={() => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) delete bb.partner; })}
            />
          )}
          {b.exercises.map((e) => (
            <div key={e.uid} className="stack-sm" style={b.partner ? { gap: 0, borderRadius: 18, border: "1px solid var(--friend-border)", padding: 0, background: "var(--surface)" } : { display: "contents" }}>
            <ExerciseCard
              e={e}
              hiit={b.part === "HIIT"}
              others={all.filter((o) => o.uid !== e.uid)}
              last={lastTime(d, e.exerciseId, w)}
              canCheck={canCheck}
              canEdit={canEdit}
              run={run}
              now={now}
              onToggleSet={(i) => toggleSet(e.uid, i)}
              onRunSet={(i) => setRun({ euid: e.uid, idx: i, endsAt: Date.now() + (e.sets[i]?.target ?? 45) * 1000 })}
              onChange={(fn) => changeEx(e.uid, fn)}
              onDuplicate={() => duplicateEx(e.uid)}
              onRemove={() => removeEx(e.uid)}
              onAddAfter={(name) => addAfter(e.uid, name)}
              onSuperset={(o) => superset(e.uid, o)}
              onSwap={() => setSwapFor(e.uid)}
              suggestion={canCheck || w.status === "planned" ? suggestWeight(d, w, e) : null}
              media={<ExerciseMedia d={d} w={w} name={e.name} />}
            />
            {b.partner && (
              <div style={{ padding: "0 14px 12px" }}>
                <PartnerSets p={b.partner} e={e} editable={canCheck && !w.together}
                  onChange={(sets) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb?.partner) bb.partner.sets[e.uid] = sets; })} />
              </div>
            )}
            </div>
          ))}
          {canEdit && !w.together && (pickerFor === b.uid ? (
            <ExercisePicker d={d} part={b.part} onClose={() => setPickerFor(null)}
              onPick={(p) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) bb.exercises.push(newWorkoutExercise(p, { hiit: b.part === "HIIT" })); })} />
          ) : (
            <button className="btn small ghost" onClick={() => setPickerFor(b.uid)}>+ Add exercise</button>
          ))}
          </>}
        </section>
      ); })}
      {w.blocks.length === 0 && <div className="dashed-box">No exercises left in this workout.</div>}

      {swapFor && (() => {
        const e = all.find((x) => x.uid === swapFor);
        if (!e) return null;
        const keep = (text: string) => setUndo({ text, before: structuredClone(w) });
        return (
          <SwapSheet
            d={d} w={w} e={e} have={placeOf(d)?.equipment}
            onClose={() => setSwapFor(null)}
            onSwap={(x, scope) => { keep(`Swapped ${e.name} for ${x.name}${scope === "always" ? " (always)" : ""}`); swapExercise(w.id, e.uid, x, scope); setSwapFor(null); }}
            onLater={() => { keep(`${e.name} moved to the end`); doLater(w.id, e.uid); setSwapFor(null); }}
            onSkip={() => { keep(`Skipped ${e.name} today`); skipExercise(w.id, e.uid); setSwapFor(null); }}
          />
        );
      })()}
      {switching && (
        <SwitchSheet
          options={switchOptions(d, todayKey(), w.libraryId ? libWorkout(w.libraryId) : undefined)}
          started={doneSets > 0}
          onClose={() => setSwitching(false)}
          onShorter={() => { setUndo({ text: "Shorter version: fewer sets left", before: structuredClone(w) }); shortenWorkout(w.id); setSwitching(false); }}
          onOtherGear={() => { const before = structuredClone(w); const n = swapRemaining(w.id); setUndo({ text: n ? `${n} exercises swapped: no machines or cables` : "Nothing left to swap", before }); setSwitching(false); }}
          onPick={(x) => {
            endForSwitch(w.id);
            const nw = toWorkout(x, defaultFit(d), todayKey(), "in_progress");
            update((dd) => { dd.workouts[nw.id] = nw; });
            setSwitching(false); setTimer(null); setRun(null);
            router.replace(`/workout/${nw.id}`);
          }}
        />
      )}
      {repeating && <RepeatSheet d={d} w={w} onClose={() => setRepeating(false)} />}
      {(w.status === "completed" || w.status === "planned") && !editing && (
        <button className="card repeat-card" onClick={() => setRepeating(true)}>
          <span className="repeat-ic" aria-hidden><RepeatIcon size={22} /></span>
          <span className="grow" style={{ textAlign: "left" }}>
            <b style={{ display: "block" }}>{w.status === "completed" ? "Do this again" : "Repeat on more days"}</b>
            <span className="small muted">{w.status === "completed" ? "Tomorrow, every other day or the rest of the week. Same, or a little heavier." : "Turn today into a plan: same workout on the days you pick."}</span>
          </span>
          <span className="link">›</span>
        </button>
      )}
      {undo && (
        <div className="undo-bar" role="status">
          <span className="grow">{undo.text}</span>
          <button className="link" onClick={() => { restoreWorkout(undo.before); setUndo(null); }}>Undo</button>
        </div>
      )}

      {/* Calmer while lifting (owner, Dec 9): the end-of-workout bits fold into one row until every set is done. */}
      {(w.status === "in_progress" || w.status === "paused") && doneSets < total && !wrapOpen ? (
        <button className="card between" style={{ textAlign: "left", color: "inherit" }} onClick={() => setWrapOpen(true)} aria-expanded={false}>
          <span><b>After the workout</b><span className="small muted" style={{ display: "block" }}>How it went, notes, stretching, photos · opens when your sets are done</span></span>
          <span className="link">Show</span>
        </button>
      ) : (
        <>
        <ExtrasCard where="after" extras={w.extras} canCheck={status !== "completed"} canEdit={canEdit} onChange={(fn) => mutate((x) => { x.extras = fn(x.extras); })} />

        {(() => {
          // Optional (owner, Dec 9): progress pics or videos, the gym, anything. Folded until you want it.
          const mine = mediaWhere(d, (m) => m.where === "workout" && m.workoutId === w.id);
          return (
            <section className="card" style={{ gap: 10 }}>
              <button className="between" style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left" }} onClick={() => setMediaOpen(!mediaOpen)} aria-expanded={mediaOpen || mine.length > 0}>
                <span><b>📷 Photos &amp; videos</b><span className="small muted" style={{ display: "block" }}>{mine.length ? `${mine.length} saved with this workout` : "Optional: progress pics, the gym, anything. They stay on this phone."}</span></span>
                {!mine.length && <span className="link">{mediaOpen ? "Hide" : "Add"}</span>}
              </button>
              {(mediaOpen || mine.length > 0) && <MediaStrip items={mine} owner={{ where: "workout", workoutId: w.id, date: w.date }} size={72} />}
            </section>
          );
        })()}

        <section className="card journal">
          <span className="card-title">How did it go?</span>
          <div className="row" style={{ justifyContent: "space-between" }}>
            {FEELINGS.map((f) => (
              <button
                key={f.v}
                className="stack-sm"
                style={{ alignItems: "center", gap: 2, background: w.feeling === f.v ? "var(--surface-3)" : "transparent", border: 0, borderRadius: 12, padding: "6px 4px", width: 60 }}
                aria-pressed={w.feeling === f.v}
                onClick={() => mutate((x) => { x.feeling = x.feeling === f.v ? undefined : f.v; })}
              >
                <span style={{ fontSize: 24 }} aria-hidden>{f.e}</span>
                <span className="small">{f.t}</span>
              </button>
            ))}
          </div>
          <textarea className="textarea" placeholder="Notes: what felt good, what to change next time" value={w.note} onChange={(e) => mutate((x) => { x.note = e.target.value; })} aria-label="Workout notes" />
          <MicButton label="Speak a note" onText={(t) => mutate((x) => { x.note = x.note ? `${x.note.trimEnd()} ${t}` : t; })} />
          {w.status === "completed" && (w.note.trim() || w.feeling) ? (
            <span className="small">
              <span className="accent">Saved to {shortDate(w.date).replace(/^\w+, /, "")} ✓</span>{" "}
              <Link className="link" href={w.date === todayKey() ? "/journal" : `/journal?date=${w.date}`}>Open {w.date === todayKey() ? "today's" : "that day's"} journal ›</Link>
            </span>
          ) : (
            <span className="small muted">Saves to your journal when you finish.</span>
          )}
        </section>
        </>
      )}

      <div className="bottombar">
        {timer && (
          <div className={`timer-strip ${timeUp ? "up" : ""}`} role="timer" aria-live="off">
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="label" style={{ color: timeUp ? "var(--on-accent)" : undefined, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {timeUp ? `Time's up${timer.next ? ` · ${timer.next}` : ""}` : timer.label}
              </div>
              <div className="t">{clock(Math.ceil(tLeft / 1000))}</div>
            </div>
            {timeUp ? (
              <button className="btn small" style={{ background: "var(--on-accent)", color: "var(--accent)" }} onClick={() => setTimer(null)}>Done</button>
            ) : (
              <>
                {timer.mode === "down" && <button className="btn tiny" onClick={() => setTimer(nudge(timer, -15, Date.now()))}>−15</button>}
                {timer.mode === "down" && <button className="btn tiny" onClick={() => setTimer(nudge(timer, 15, Date.now()))}>+15</button>}
                <button className="icon-btn sm" style={{ background: "var(--surface-2)" }} aria-label={timer.running ? "Pause timer" : "Resume timer"} onClick={() => setTimer(toggleTimer(timer, Date.now()))}>
                  {timer.running ? <PauseIcon size={16} /> : <PlayIcon size={14} />}
                </button>
                <button className="btn tiny" onClick={() => setTimer(null)}>{timer.mode === "down" ? "Skip" : "Stop"}</button>
              </>
            )}
          </div>
        )}
        {confirm === "finish" ? (
          <div className="stack-sm">
            <b>Finish and save?</b>
            <span className="small muted">{total - doneSets ? `${total - doneSets} sets aren't checked off. They'll be saved as skipped.` : "Nice work. Every set is checked off."}</span>
            <div className="row">
              <button className="btn grow" onClick={() => setConfirm(null)}>Keep going</button>
              <button className="btn primary grow" onClick={finish}>Finish &amp; save</button>
            </div>
          </div>
        ) : editing ? (
          <div className="row">
            <button className="btn grow" onClick={cancelEdit}>Cancel</button>
            <button className="btn primary grow" onClick={saveEdit}>Save changes</button>
          </div>
        ) : w.status === "planned" ? (
          <button className="btn primary block" onClick={start} disabled={!total}>Start workout</button>
        ) : w.status === "in_progress" || w.status === "paused" ? (
          <div className="row" style={{ gap: 10 }}>
            <button className="btn primary block grow" onClick={() => (doneSets >= total ? finish() : setConfirm("finish"))}>Finish workout</button>
            <MusicButton d={d} />
          </div>
        ) : w.status === "completed" ? (
          <div className="row">
            <Link className="btn grow" href={`/day/${w.id}`}>Day summary</Link>
            <button className="btn primary grow" onClick={beginEdit}>Edit workout</button>
          </div>
        ) : (
          <Link className="btn block" href="/progress">Back to calendar</Link>
        )}
      </div>
    </>
  );
}
