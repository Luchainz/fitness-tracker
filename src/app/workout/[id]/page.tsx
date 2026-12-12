"use client";

import { wants } from "@/lib/helpWith";
import { blockTint } from "@/lib/parts";
import { shareLink, shareUrl, workoutPayload } from "@/lib/share";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FoldChevron, useFolds } from "@/components/Fold";
import { WARMUPS, countSkipped, skippedSummary } from "@/lib/workouts";
import { SuggestRow } from "@/components/Suggest";
import { afterWorkout, forWorkout, hidden, newBest, type Suggestion } from "@/lib/suggest";
import { RepeatTimes } from "@/components/Icons";
import { BackButton, Screen } from "@/components/Chrome";
import { DotsIcon, PauseIcon, PlayIcon } from "@/components/Icons";
import { MicButton } from "@/components/MicButton";
import { ExerciseCard, type SetRun } from "@/components/workout/ExerciseCard";
import { ExtrasCard } from "@/components/workout/ExtrasCard";
import { SwapSheet } from "@/components/workout/SwapSheet";
import { WaterNudge } from "@/components/workout/FeelCheck";
import { CameraButton } from "@/components/CameraButton";
import { CARDIO, COOLDOWNS, addSection, setExtras, moveSection, removeExtras, removeSection, sectionTitle, swapExtras, swapSection } from "@/lib/sections";
import { ExercisePicker } from "@/components/ExercisePicker";
import { ExerciseMedia, MediaStrip } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import { MusicButton } from "@/components/MusicButton";
import { doLater, endForSwitch, restoreWorkout, shortenWorkout, skipExercise, swapExercise } from "@/lib/improvise";
import { SwitchSheet } from "@/components/workout/SwitchSheet";
import { Cockpit } from "@/components/workout/Cockpit";
import { Celebrate } from "@/components/Celebrate";
import { streaks } from "@/lib/achievements";
import { RepeatSheet } from "@/components/RepeatSheet";
import { RepeatIcon } from "@/components/Icons";
import { defaultFit, libWorkout, placeOf, switchOptions, toWorkout } from "@/lib/library";
import { suggestWeight } from "@/lib/swap";
import { JoinBlock, PartnerSets } from "@/components/workout/Together";
import { newPartner } from "@/lib/together";
import { buzz, countDown, countUp, nudge, timerMs, toggleTimer, useNow, useSharedTimer } from "@/components/workout/timer";
import { clock, duration, labelDate, shortDate, todayKey } from "@/lib/dates";
import { countRoutineUse } from "@/lib/routines";
import { uid, update } from "@/lib/store";
import type { Data, Workout, WorkoutExercise } from "@/lib/types";
import {
  countReps, countSets, elapsedSeconds, estimateSeconds, hiitExerciseId, lastTime, newWorkoutExercise,
} from "@/lib/workouts";

// Workout in progress, completed, edit, delete (3.10).
export default function WorkoutPage() {
  return <Screen>{(d) => <WorkoutView d={d} />}</Screen>;
}

const EFFORT = [
  { v: "easy", e: "😎", t: "Easy", next: "Nice. Next time, go up a little: 5 lb more or a couple more reps." },
  { v: "right", e: "💪", t: "Just right", next: "Right where you should be. Keep pushing." },
  { v: "tough", e: "🔥", t: "Tough", next: "That's how you get better. Same again next time and own it." },
] as const;
const PRESETS = [30, 45, 60, 90, 120, 180, 300];

function WorkoutView({ d }: { d: Data }) {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const w = d.workouts[id];
  const [snapshot, setSnapshot] = useState<Workout | null>(null); // set while editing a completed workout
  const [confirm, setConfirm] = useState<null | "delete" | "incomplete" | "finish">(null);
  const [shared, setShared] = useState("");
  const [wrapOpen, setWrapOpen] = useState(false);
  const [timer, setTimer] = useSharedTimer(id);
  const [timerPanel, setTimerPanel] = useState(false);
  const [panelMode, setPanelMode] = useState<"down" | "up">("down");
  const [preset, setPreset] = useState(90);
  const [run, setRun] = useState<SetRun | null>(null);
  const [swapFor, setSwapFor] = useState<string | null>(null); // exercise uid with the Swap sheet open
  const [undo, setUndo] = useState<{ text: string; before: Workout } | null>(null);
  const [secMenu, setSecMenu] = useState<string | null>(null);
  const [addingSec, setAddingSec] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [justDone, setJustDone] = useState(false); // the celebration plays once, right after Finish
  const [repeating, setRepeating] = useState(false);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  // Fold any block (owner, Dec 10): close the warm-up or a section when you're done with it, open it to change it.
  const folds = useFolds(`w:${id}`);
  // When a section's last set (or the warm-up's last item) is checked, fold it so the next one moves up (owner, Dec 10).
  const wasDone = useRef<Record<string, boolean> | null>(null);
  useEffect(() => {
    const cur = d.workouts[id];
    if (!cur) return;
    const now: Record<string, boolean> = {};
    const warm = cur.extras.filter((x) => x.where === "warmup");
    if (warm.length) now.warmup = warm.every((x) => x.done || x.skipped);
    for (const b of cur.blocks) { const sets = b.exercises.flatMap((e) => e.sets); if (sets.length) now[b.uid] = sets.every((x) => x.done || x.skipped); }
    const before = wasDone.current;
    wasDone.current = now;
    if (!before || (cur.status !== "in_progress" && cur.status !== "paused")) return;
    const justDone = Object.keys(now).filter((k) => now[k] && before[k] === false);
    if (justDone.length) folds.setAll(justDone, false);
  });
  const [more, setMore] = useState(false);
  const [listView, setListView] = useState(false); // the cockpit (one exercise at a time) or every section as a list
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
  const [best, setBest] = useState<string | null>(null);
  const keepUndo = (text: string) => setUndo({ text, before: structuredClone(w) });
  // Giddit's ready suggestion for this workout (Dec 12): one at most, only when it makes sense.
  const sugg = ((x: Suggestion | null) => (x && wants(d, "tips") && !hidden(d, x.key) ? x : null))(w.status === "completed" ? afterWorkout(d, w) : w.status === "planned" ? ((x) => (x?.op === "warmup" ? null : x))(forWorkout(d, w)) : null); // the empty warm-up card already asks for one here
  const onSugg = (op: NonNullable<Suggestion["op"]>) => {
    if (op === "warmup") { keepUndo("Warm-up added"); mutate((x) => setExtras(x, "warmup", [WARMUPS[0]])); }
    if (op === "cooldown") { keepUndo("Stretch added at the end"); mutate((x) => setExtras(x, "after", [COOLDOWNS[0]])); }
    if (op === "bump") { keepUndo("Up 5 lb on every weighted set"); mutate((x) => x.blocks.forEach((b) => b.exercises.forEach((e) => e.sets.forEach((st) => { const n = Number(st.weight); if (n > 0 && !st.done) st.weight = String(n + 5); })))); }
  };

  const all = w.blocks.flatMap((b) => b.exercises);
  const total = countSets(w);
  const doneSets = countSets(w, true);
  const skippedSets = countSkipped(w);
  const skippedLine = skippedSummary(w);
  const est = estimateSeconds(w.blocks, w.extras);
  const elapsed = elapsedSeconds(w, now);

  // What comes after a set, for the rest timer label.
  function nextAfter(euid: string, idx: number, x: Workout): string | null {
    const list = x.blocks.flatMap((b) => b.exercises);
    const i = list.findIndex((e) => e.uid === euid);
    const e = list[i];
    const nextSet = e.sets.findIndex((s, k) => k !== idx && !s.done && !s.skipped);
    if (nextSet >= 0) return `Next: set ${nextSet + 1}`;
    const open = (o: WorkoutExercise) => o.sets.some((s) => !s.done && !s.skipped);
    const nextEx = list.slice(i + 1).find(open) ?? list.slice(0, i).find(open);
    return nextEx ? `Next: ${nextEx.name}` : null;
  }

  function toggleSet(euid: string, idx: number, forceDone?: boolean) {
    let restFor: { secs: number; next: string } | null = null;
    // New best? Say so the second the set is checked (Dec 12).
    for (const b of w.blocks) for (const e of b.exercises) if (e.uid === euid && e.sets[idx] && !(e.sets[idx].done) && forceDone !== false && newBest(d, w.id, e.exerciseId, e.sets[idx].weight)) {
      setBest(`New best · ${e.sets[idx].weight} lb × ${e.sets[idx].target}`);
      setTimeout(() => setBest(null), 3500);
    }
    mutate((x) => {
      for (const b of x.blocks) for (const e of b.exercises) {
        if (e.uid !== euid || !e.sets[idx]) continue;
        const nowDone = forceDone ?? !e.sets[idx].done;
        e.sets[idx].done = nowDone;
        if (nowDone) delete e.sets[idx].skipped;
        if (nowDone && x.status === "in_progress") {
          const next = nextAfter(euid, idx, x);
          // Supersets: rest after the last exercise of the pair, not between them.
          const partnerPending = e.superset && b.exercises.some((o) => o.uid !== e.uid && o.superset === e.superset && o.sets[idx] && !o.sets[idx].done);
          const secs = e.sets[idx].rest ?? e.rest;
          if (next && secs > 0 && !partnerPending) restFor = { secs, next };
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
    });
    setTimer(null); setRun(null); setConfirm(null); setJustDone(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const markIncomplete = () => { mutate((x) => { stopClock(x); x.status = "incomplete"; }); setTimer(null); setRun(null); setConfirm(null); };
  const remove = () => { deleted.current = true; setRun(null); setTimer(null); update((dd) => { delete dd.workouts[id]; }); router.replace("/"); };
  const beginEdit = () => setSnapshot(structuredClone(w));
  const cancelEdit = () => { const s = snapshot; update((dd) => { if (s) dd.workouts[id] = s; }); setSnapshot(null); };
  const saveEdit = () => setSnapshot(null);

  const banner = {
    planned: { title: w.date === todayKey() ? "Planned for today" : `Planned for ${shortDate(w.date)}`, line: `${total} sets · about ${duration(est)} with rests`, clock: "0:00" },
    in_progress: { title: "In progress", line: doneSets + skippedSets >= total && total > 0 ? `All ${total} sets ${skippedSets ? `done or skipped (${skippedSets} skipped)` : "done"} · tap Finish workout` : `${doneSets} of ${total} sets${skippedSets ? ` · ${skippedSets} skipped` : ""} · about ${duration(Math.round((est * (total - doneSets - skippedSets)) / Math.max(1, total)))} left`, clock: clock(elapsed) },
    paused: { title: "Paused", line: "The clock is stopped", clock: clock(elapsed) },
    completed: { title: "Completed · saved", line: `Took ${duration(elapsed)} · we estimated ${duration(est)}${skippedSets ? ` · ${skippedSets} sets skipped` : ""}`, clock: clock(elapsed) },
    incomplete: { title: "Marked incomplete", line: `${doneSets} of ${total} sets saved`, clock: clock(elapsed) },
    editing: { title: "Editing a completed workout", line: "Changes save when you press Save changes", clock: clock(elapsed) },
  }[status];

  const tLeft = timer ? timerMs(timer, now) : 0;
  const timeUp = timer?.mode === "down" && tLeft <= 0;

  // Active session cockpit (Master UI, Dec 12): one exercise at a time, rest timer on top, Co-Train, End.
  if ((w.status === "in_progress" || w.status === "paused") && !editing && !listView) {
    const swapE = swapFor ? all.find((x) => x.uid === swapFor) : null;
    const keep = (text: string) => setUndo({ text, before: structuredClone(w) });
    return (
      <>
        {best && <div className="best-toast" role="status" key={best}>🏆 {best}</div>}
        <Cockpit d={d} w={w} now={now} timer={timer} setTimer={setTimer} mutate={mutate} toggleSet={toggleSet}
          onSwap={(u) => setSwapFor(u)} onMinimize={() => router.push("/")} onEnd={() => setConfirm("finish")}
          onPause={pause} onResume={resume} onList={() => setListView(true)} />
        {confirm === "finish" && (
          <div className="sheet-back" onClick={() => setConfirm(null)}>
            <div className="sheet" role="dialog" aria-modal="true" aria-label="End workout" onClick={(ev) => ev.stopPropagation()}>
              <h2 className="h2" style={{ margin: 0 }}>End workout?</h2>
              <span className="small muted num">{doneSets} of {total} sets done · {clock(elapsed)}{total - doneSets ? ` · ${total - doneSets} not checked off are saved as skipped` : ""}</span>
              <button className="btn primary block" onClick={finish}>Finish &amp; save</button>
              <button className="btn block" onClick={() => { setConfirm(null); setSwitching(true); }}>⇄ Switch workout</button>
              <button className="btn block" onClick={markIncomplete}>Mark incomplete</button>
              <button className="btn block ghost" style={{ color: "var(--danger-text)" }} onClick={remove}>Delete workout</button>
              <button className="btn block ghost" onClick={() => setConfirm(null)}>Keep going</button>
            </div>
          </div>
        )}
        {swapE && (
          <SwapSheet
            d={d} w={w} e={swapE} have={placeOf(d)?.equipment}
            onClose={() => setSwapFor(null)}
            onSwap={(x, scope) => { keep(`Swapped ${swapE.name} for ${x.name}${scope === "always" ? " (always)" : ""}`); swapExercise(w.id, swapE.uid, x, scope); setSwapFor(null); }}
            onLater={() => { keep(`${swapE.name} moved to the end`); doLater(w.id, swapE.uid); setSwapFor(null); }}
            onSkip={() => { keep(`Skipped ${swapE.name} today`); skipExercise(w.id, swapE.uid); setSwapFor(null); }}
          />
        )}
        {switching && (
          <SwitchSheet
            options={switchOptions(d, todayKey(), w.libraryId ? libWorkout(w.libraryId) : undefined)}
            started={doneSets > 0}
            onClose={() => setSwitching(false)}
            onShorter={() => { keep("Shorter version: fewer sets left"); shortenWorkout(w.id); setSwitching(false); }}
            onPick={(x) => {
              endForSwitch(w.id);
              const nw = toWorkout(x, defaultFit(d), todayKey(), "in_progress");
              update((dd) => { dd.workouts[nw.id] = nw; });
              setSwitching(false); setTimer(null); setRun(null);
              router.replace(`/workout/${nw.id}`);
            }}
          />
        )}
        {undo && (
          <div className="undo-bar" role="status">
            <span className="grow">{undo.text}</span>
            <button className="link" onClick={() => { restoreWorkout(undo.before); setUndo(null); }}>Undo</button>
          </div>
        )}
      </>
    );
  }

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
        {/* Music (owner, Dec 12): a small circle up top, always in reach mid-workout. */}
        {(status === "in_progress" || status === "paused") && <MusicButton d={d} className="music-btn top" />}
      </div>

      {(status === "in_progress" || status === "paused") && listView && (
        <button className="btn small" style={{ alignSelf: "flex-start" }} onClick={() => setListView(false)}>← Back to one exercise at a time</button>
      )}
      {(status === "in_progress" || status === "paused") ? (
        <div className={`live-bar ${status}`} role="status">
          {/* One line (owner, Dec 10): clock · sets and time left · ⋯ · pause, all centered on the same row. */}
          <span className="live-big num">{banner.clock}</span>
          <span className="grow live-sub">
            <b>{status === "paused" ? "Paused · " : ""}{banner.line.split(" · ")[0]}</b>
            {banner.line.includes(" · ") && <span>{banner.line.split(" · ").slice(1).join(" · ").replace(/^about /, "~")}</span>}
          </span>
          {!editing && <button className="live-more" aria-label="More" aria-expanded={more} onClick={() => setMore(!more)}><DotsIcon size={20} /></button>}
          <button className="live-pause" onClick={status === "paused" ? resume : pause} aria-label={status === "paused" ? "Resume" : "Pause"}>
            {status === "paused" ? <PlayIcon size={22} /> : <PauseIcon size={22} />}
          </button>
        </div>
      ) : status === "completed" && !editing ? null : (
      // Finished: the celebration below says it all, so no status banner (owner, Dec 10: no duplicates).
      <div className={`banner ${status}`} role="status">
        <span className="dot" />
        <div className="grow">
          <div style={{ fontWeight: 700 }}>{banner.title}</div>
          <div className="small muted">{banner.line}</div>
        </div>
        <span className="clock">{banner.clock}</span>
      </div>
      )}

      {shared && <span className="small accent" role="status" style={{ wordBreak: "break-all" }}>{shared}</span>}
      {/* Actions row (v5): Pause / Resume, Mark incomplete, Delete… */}
      {/* Live: one ⋯ in the clock bar opens these as cards; no row of buttons above the workout (owner, Dec 10). */}
      {!editing && (w.status === "in_progress" || w.status === "paused") && more && (
        <div className="menu">
          <button className="btn small" onClick={() => { setMore(false); setSwitching(true); }}>⇄ Switch workout</button>
          {!timerPanel && <button className="btn small" onClick={() => { setMore(false); setTimerPanel(true); }}>⏱ Stopwatch</button>}
          <button className="btn small" onClick={() => { setMore(false); setConfirm("incomplete"); }}>Mark incomplete</button>
          <button className="btn small" style={{ color: "var(--danger-text)" }} onClick={() => { setMore(false); setConfirm("delete"); }}>Delete…</button>
        </div>
      )}
      {!editing && wants(d, "water") && <WaterNudge d={d} w={w} />}
      {!editing && w.status === "planned" && <SuggestRow s={sugg} onOp={onSugg} />}
      {/* One clean row (owner, Dec 12): Switch and Share; the rest (open all, delete) sits behind ⋯. */}
      {!editing && !(w.status === "in_progress" || w.status === "paused") && (
        <div className="row" style={{ gap: 8, position: "relative" }}>
          {w.status === "planned" && <button className="btn small" onClick={() => setSwitching(true)}>⇄ Switch</button>}
          {w.status === "planned" && <button className="btn small" onClick={async () => setShared(await shareLink(w.name, shareUrl(workoutPayload(w, d.profile?.firstName))))}>↗ Share</button>}
          {w.status === "incomplete" && <button className="btn small primary" onClick={resume}>Pick it back up</button>}
          <span className="grow" />
          {wants(d, "photos") && <CameraButton owner={{ where: "workout", workoutId: w.id, date: w.date }} />}
          <button className="icon-btn sm" aria-label="More" aria-expanded={more} onClick={() => setMore(!more)}>⋯</button>
          {more && (
            <div className="pop-menu" role="menu">
              {(() => { const keys = [...(w.extras.some((x) => x.where === "warmup") ? ["warmup"] : []), ...w.blocks.map((b) => b.uid), ...(w.extras.some((x) => x.where === "after") ? ["after"] : [])]; const allOpen = keys.every((k) => folds.isOpen(k));
                return <button role="menuitem" onClick={() => { folds.setAll(keys, !allOpen); setMore(false); }}>{allOpen ? "Close every section" : "Open every section"}</button>; })()}
              <button role="menuitem" className="danger" onClick={() => { setMore(false); setConfirm("delete"); }}>Delete…</button>
            </div>
          )}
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

      {(status === "completed" || status === "incomplete") && skippedLine && (
        <div className="skipped-note small"><b>Skipped</b> · {skippedLine}</div>
      )}
      {status === "completed" && (() => {
        const lifts = w.blocks.flatMap((b) => b.exercises.flatMap((e) => e.sets.filter((x) => x.done && Number(x.weight) > 0).map((x) => ({ name: e.name, w: Number(x.weight), r: x.target, perSide: e.perSide }))));
        const volume = Math.round(lifts.reduce((t, l) => t + l.w * l.r, 0));
        const best = [...lifts].sort((a, b) => b.w - a.w)[0];
        return (
          <Celebrate fresh={justDone} minutes={Math.max(1, Math.round(elapsed / 60))} sets={doneSets} total={total} reps={countReps(w)} volume={volume} exercises={w.blocks.reduce((t, b) => t + b.exercises.length, 0)}
            top={best ? `${best.name} ${best.w} lb × ${best.r}` : undefined} streak={streaks(d).now}
            onShare={async () => setShared(await shareLink(w.name, shareUrl(workoutPayload(w, d.profile?.firstName))))} />
        );
      })()}

      {(() => {
        // One list (owner, Dec 10: no "One at a time / Whole list"): every section is a card you fold when done.
        const warm = w.extras.filter((x) => x.where === "warmup");
        const isOpen = warm.length === 0 || folds.isOpen("warmup");
        const flip = () => folds.toggle("warmup");
        return (
          <>
            <ExtrasCard n={1} canSkip={canCheck} open={isOpen} onToggle={flip} where="warmup" extras={w.extras} canCheck={status !== "completed"} canEdit={canEdit} onChange={(fn) => mutate((x) => { x.extras = fn(x.extras); if (x.extras.some((e) => e.where === "warmup")) x.noWarmup = false; })}
              skipped={!!w.noWarmup} onSkip={(skip) => mutate((x) => { x.noWarmup = skip; })}
              onSwapAll={() => mutate((x) => swapExtras(x, "warmup"))} onRemoveAll={() => { keepUndo("Warm-up removed"); mutate((x) => removeExtras(x, "warmup")); }} />
          </>
        );
      })()}

      {w.blocks.map((b, bi) => { const bOpen = folds.isOpen(b.uid); const bDone = b.exercises.reduce((t, e) => t + e.sets.filter((x) => x.done).length, 0); const bAll = b.exercises.reduce((t, e) => t + e.sets.length, 0); const bSkip = b.exercises.reduce((t, e) => t + e.sets.filter((x) => x.skipped && !x.done).length, 0); const setSkip = (on: boolean) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) for (const e of bb.exercises) for (const st of e.sets) { if (on && !st.done) st.skipped = true; if (!on) delete st.skipped; } }); return (
        <section key={b.uid} className="stack-sm" aria-label={b.part}>
          <div className={`sec-card live tinted ${bOpen ? "" : "closed"}`} style={{ "--c": blockTint(b), "--tint": blockTint(b) } as React.CSSProperties}>
          <div className="sec-head">
            <button className="row sec-toggle block-fold" style={{ gap: 12, alignItems: "center" }} onClick={() => folds.toggle(b.uid)} aria-expanded={bOpen}>
              <span className="sec-n" style={{ background: blockTint(b), color: "#0b0b0b" }}>{bi + (w.extras.some((x) => x.where === "warmup") ? 2 : 1)}</span>
              <span className="sec-titles">
                <h3>{sectionTitle(b)}</h3>
                <small className="num">{b.exercises.length} exercise{b.exercises.length === 1 ? "" : "s"} · {bAll && bDone === bAll ? "✓ all done" : bSkip && bDone + bSkip === bAll ? (bDone ? `${bDone} done · ${bSkip} skipped` : "Skipped") : `${bDone} of ${bAll} sets${bSkip ? ` · ${bSkip} skipped` : ""}`}{bOpen ? "" : " · tap to open"}{b.part === "HIIT" && bOpen ? " · rounds of work, then rest" : ""}</small>
              </span>
              <FoldChevron open={bOpen} />
            </button>
            {canEdit && !bDone ? (
              <span style={{ position: "relative" }}>
                <button className="icon-btn sm plain" aria-label={`${sectionTitle(b)} options`} aria-expanded={secMenu === b.uid} onClick={() => setSecMenu(secMenu === b.uid ? null : b.uid)}>⋯</button>
                {secMenu === b.uid && (
                  <span className="pop-menu" role="menu">
                    {b.from !== "Cardio" && b.part !== "HIIT" && <button role="menuitem" onClick={() => { keepUndo(`${sectionTitle(b)} swapped`); mutate((x) => swapSection(d, x, b.uid)); setSecMenu(null); }}>Swap the whole section</button>}
                    {bi > 0 && <button role="menuitem" onClick={() => { mutate((x) => moveSection(x, b.uid, -1)); setSecMenu(null); }}>Move up</button>}
                    {bi < w.blocks.length - 1 && <button role="menuitem" onClick={() => { mutate((x) => moveSection(x, b.uid, 1)); setSecMenu(null); }}>Move down</button>}
                    <button role="menuitem" className="danger" onClick={() => { keepUndo(`${sectionTitle(b)} removed`); mutate((x) => removeSection(x, b.uid)); setSecMenu(null); }}>Remove section</button>
                  </span>
                )}
              </span>
            ) : (() => { const m = Math.max(0, ...b.exercises.map((e) => e.sets.length)); return <span className={`repeat-badge ${m > 1 ? "" : "one"}`}><RepeatTimes n={m} size={34} /><span className="repeat-word">{m === 1 ? "set" : "sets"}</span></span>; })()}
          </div>
          {bOpen && <div className="sec-body">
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
              onTimer={canCheck ? () => setTimer(countDown(e.rest > 0 && b.part !== "HIIT" ? e.rest : 60, `Rest · ${e.name}`)) : undefined}
              suggestion={canCheck || w.status === "planned" ? suggestWeight(d, w, e) : null}
              media={(tools) => <ExerciseMedia d={d} w={w} name={e.name} tools={tools} />}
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
            <button className="sec-add" onClick={() => setPickerFor(b.uid)}>+ Add exercise</button>
          ))}
          {canCheck && bDone < bAll && (bSkip && bDone + bSkip === bAll
            ? <button className="sec-skip" onClick={() => setSkip(false)}>Skipped · Undo</button>
            : <button className="sec-skip" onClick={() => setSkip(true)}>Skip the rest of {b.part.toLowerCase()} <span className="muted">· kept in your history</span></button>)}
          </div>}
          </div>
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

      {canEdit && (
        <div className="add-sec-row">
          <button className="sec-add" onClick={() => setAddingSec(!addingSec)} aria-expanded={addingSec}>+ Add a section</button>
          {addingSec && (
            <div className="chips">
              {(["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core", "Full body"] as const).map((p) => (
                <button key={p} className="chip" onClick={() => { mutate((x) => addSection(d, x, p)); setAddingSec(false); }}>{p}</button>
              ))}
              {CARDIO.map((c) => <button key={c.name} className="chip" onClick={() => { mutate((x) => addSection(d, x, "Cardio", { cardio: c.name, at: "start" })); setAddingSec(false); }}>🏃 {c.label}</button>)}
            </div>
          )}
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
        <ExtrasCard canSkip={canCheck} n={w.blocks.length + (w.extras.some((x) => x.where === "warmup") ? 2 : 1)} open={folds.isOpen("after")} onToggle={() => folds.toggle("after")} where="after" extras={w.extras} canCheck={status !== "completed"} canEdit={canEdit} onChange={(fn) => mutate((x) => { x.extras = fn(x.extras); })}
          onSwapAll={() => mutate((x) => swapExtras(x, "after"))} onRemoveAll={() => { keepUndo("Cool-down removed"); mutate((x) => removeExtras(x, "after")); }} />

        {(() => {
          // Photos (owner, Dec 12): just the 📷 icon (top row and this card); what you took shows here as small
          // thumbnails, and in You › Photos with the workout, date and time.
          const mine = mediaWhere(d, (m) => m.where === "workout" && m.workoutId === w.id);
          if (!mine.length) return null;
          return <MediaStrip items={mine} owner={{ where: "workout", workoutId: w.id, date: w.date }} size={56} canAdd={false} />;
        })()}

        {w.status !== "planned" && <section className="card journal">
          {/* After the workout (owner, Dec 12): no mood check. A proud word, and one tap on how hard it was, used
              only so next time can move you up (Easy → a little more). It never makes a workout easier. */}
          <div className="between" style={{ gap: 10 }}>
            <span className="card-title">{w.status === "completed" ? "You showed up. Be proud of that." : "How hard was that?"}</span>
            {wants(d, "photos") && <CameraButton owner={{ where: "workout", workoutId: w.id, date: w.date }} label="Add a photo: progress, food, anything" />}
          </div>
          {w.status === "completed" && <span className="small muted">How hard was that?</span>}
          <div className="feel-row">
            {EFFORT.map((f) => (
              <button key={f.v} className={`feel-btn ${w.effort === f.v ? "on" : ""}`} aria-pressed={w.effort === f.v}
                onClick={() => mutate((x) => { x.effort = x.effort === f.v ? undefined : f.v; })}>
                <span aria-hidden>{f.e}</span><small>{f.t}</small>
              </button>
            ))}
          </div>
          {w.effort && <span className="small">{EFFORT.find((f) => f.v === w.effort)!.next}</span>}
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
        </section>}
        {w.status === "completed" && <SuggestRow s={sugg} />}
        </>
      )}

      {best && <div className="best-toast" role="status" key={best}>🏆 {best}</div>}
      <div className="bottombar">
        {timer && (
          <div className={`timer-strip ${timeUp ? "up" : ""}`} role="timer" aria-live="off">
            {/* One row like the clock bar (owner, Dec 10): time (tap to pause) · what it is · −15 +15 Skip. */}
            {/* Time with what it is underneath, then the controls (owner, Dec 10). Tap the time to pause too. */}
            <button className="ts-time grow" aria-label={timer.running ? "Pause timer" : "Resume timer"} onClick={() => !timeUp && setTimer(toggleTimer(timer, Date.now()))}>
              <span className="t">{clock(Math.ceil(tLeft / 1000))}</span>
              <span className="ts-label">{!timer.running && !timeUp ? "Paused · " : ""}{(timeUp ? `Time's up${timer.next ? ` · ${timer.next}` : ""}` : timer.label.replace(/^Rest · /, ""))}</span>
            </button>
            {timeUp ? (
              <button className="btn small" style={{ background: "var(--on-accent)", color: "var(--accent)" }} onClick={() => setTimer(null)}>Done</button>
            ) : (
              <>
                {timer.mode === "down" && <button className="btn tiny" onClick={() => setTimer(nudge(timer, -15, Date.now()))}>−15</button>}
                {timer.mode === "down" && <button className="btn tiny" onClick={() => setTimer(nudge(timer, 15, Date.now()))}>+15</button>}
                {/* Pause turns into Play to resume (owner, Dec 10). */}
                <button className="icon-btn sm ts-pp" aria-label={timer.running ? "Pause timer" : "Resume timer"} onClick={() => setTimer(toggleTimer(timer, Date.now()))}>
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
