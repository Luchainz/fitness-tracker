"use client";

import { Em } from "@/components/LineIcons";
import { AppHeader } from "@/components/Brand";
import { wants } from "@/lib/helpWith";
import { blockTint } from "@/lib/parts";
import { shareLink, shareUrl, workoutPayload } from "@/lib/share";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FoldChevron, useFolds } from "@/components/Fold";
import { curatedOf } from "@/lib/curated";
import { WARMUPS, countSkipped, skippedSummary } from "@/lib/workouts";
import { SuggestRow } from "@/components/Suggest";
import { afterWorkout, forWorkout, hidden, newBest, type Suggestion } from "@/lib/suggest";
import { RepeatTimes } from "@/components/Icons";
import { BackButton, Screen } from "@/components/Chrome";
import { CheckIcon, PauseIcon, PlayIcon } from "@/components/Icons";
import { MicButton } from "@/components/MicButton";
import { ExerciseCard, type SetRun } from "@/components/workout/ExerciseCard";
import { ExtrasCard, TimerIcon } from "@/components/workout/ExtrasCard";
import { ActionMenu, MI } from "@/components/ActionMenu";
import { SwapSheet } from "@/components/workout/SwapSheet";
import { WaterNudge } from "@/components/workout/FeelCheck";
import { CameraButton } from "@/components/CameraButton";
import { CARDIO, COOLDOWNS, autoCooldown, autoWarmup, addSection, setExtras, moveSection, placeSection, resetOrder, reordered, mergeSameParts, removeExtras, removeSection, sectionTitle, swapExtras, swapSection, isCircuit, circuitable, makeCircuit, undoCircuit } from "@/lib/sections";
import { ExercisePicker } from "@/components/ExercisePicker";
import { ExerciseMedia, MediaStrip } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import { MusicButton } from "@/components/MusicButton";
import { doLater, endForSwitch, restoreWorkout, shortenWorkout, skipExercise, swapExercise } from "@/lib/improvise";
import { SwitchSheet } from "@/components/workout/SwitchSheet";
import { SectionMenu } from "@/components/RowMenus";
import { WatchMoves } from "@/components/WatchMoves";
import type { Line } from "@/lib/library";
import { Celebrate } from "@/components/Celebrate";
import { streaks } from "@/lib/achievements";
import { RepeatIt } from "@/components/RepeatIt";
import { RepeatAsk } from "@/components/WhenRow";
import { RepeatIcon } from "@/components/Icons";
import { defaultFit, libWorkout, placeOf, switchOptions, toWorkout } from "@/lib/library";
import { suggestWeight, autoStep } from "@/lib/swap";
import { JoinBlock, PartnerSets } from "@/components/workout/Together";
import { newPartner } from "@/lib/together";
import { askRestAlerts, buzz, countDown, countUp, nudge, timerMs, toggleTimer, useNow, useSharedTimer, useTabCountdown, type Timer } from "@/components/workout/timer";
import { clock, duration, labelDate, shortDate, todayKey } from "@/lib/dates";
import { countRoutineUse, toggleSaved } from "@/lib/routines";
import { LiveDock } from "@/components/workout/LiveDock";
import { update } from "@/lib/store";
import type { Data, Workout, WorkoutExercise } from "@/lib/types";
import {
  countReps, countSets, elapsedSeconds, estimateSeconds, hiitExerciseId, lastTime, newWorkoutExercise,
} from "@/lib/workouts";

// Workout in progress, completed, edit, delete (3.10).
export default function WorkoutPage() {
  return <Screen>{(d) => <WorkoutView d={d} />}</Screen>;
}

// "How did that feel?" (owner, Dec 15): how people really feel after a workout, one tap. The ones that say easy or
// hard also set effort, so next time can step you up (easy) or hold you steady (tough). Never makes today lighter.
const FELT = [
  { v: "easy", e: "😎", t: "Felt easy", effort: "easy" },
  { v: "great", e: "🔥", t: "Felt great", effort: "right" },
  { v: "proud", e: "🏆", t: "Accomplished", effort: "right" },
  { v: "glad", e: "🙌", t: "Glad I came" },
  { v: "tired", e: "😮‍💨", t: "Tired but good", effort: "tough" },
  { v: "wiped", e: "🥵", t: "Pretty wiped", effort: "tough" },
  { v: "door", e: "🚪", t: "Hardest part was getting here" },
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
  const [stAll, setStAll] = useState(false); // stone live view: the whole list open
  const [timer, setTimer] = useSharedTimer(id);
  const [timerPanel, setTimerPanel] = useState(false);
  const [panelMode, setPanelMode] = useState<"down" | "up">("down");
  const [preset, setPreset] = useState(90);
  const [run, setRun] = useState<SetRun | null>(null);
  const [swapFor, setSwapFor] = useState<string | null>(null); // exercise uid with the Swap sheet open
  const [undo, setUndo] = useState<{ text: string; before: Workout } | null>(null);
  const [watchB, setWatchB] = useState<{ title: string; lines: Line[] } | null>(null);
  const [addingSec, setAddingSec] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [justDone, setJustDone] = useState(false); // the celebration plays once, right after Finish
  // ONE way to repeat (owner, Dec 15): the calendar sheet, opened as Once or More often.
  const [repeating, setRepeating] = useState<false | "once" | "many">(false);
  const [flash, setFlash] = useState<string | null>(null);
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(null), 4000); return () => clearTimeout(t); }, [flash]);
  // "Repeat it?" (owner, Dec 15): shown once, right after a day was picked (…?repeat=1).
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("repeat") === "1") setAsk(true); }, []);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  // Fold any block (owner, Dec 10): close the warm-up or a section when you're done with it, open it to change it.
  const folds = useFolds(`w:${id}`);
  // One list, one part open at a time (owner, Dec 15): when a part's last set (or the warm-up's last item) is checked,
  // it folds and the next unfinished part opens by itself, so there's no hunting or scrolling.
  const wasDone = useRef<Record<string, boolean> | null>(null);
  useEffect(() => {
    const cur = d.workouts[id];
    if (!cur) return;
    const now = partsDone(cur);
    const before = wasDone.current;
    wasDone.current = now;
    const isLive = cur.status === "in_progress" || cur.status === "paused";
    if (!isLive) return;
    const order = Object.keys(now);
    const next = order.find((k) => !now[k]);
    // Everything starts folded and can stay folded (owner, Dec 15), the part you're on is marked "Now" instead.
    if (!before) return;
    const justDone = order.filter((k) => now[k] && before[k] === false);
    if (!justDone.length) return;
    folds.setAll(justDone, false);
    // Keep moving forward: the next unfinished part after the one you just finished, then anything left before it.
    const from = Math.max(...justDone.map((k) => order.indexOf(k)));
    const ahead = order.slice(from + 1).find((k) => !now[k]) ?? next;
    if (ahead) {
      const next = ahead;
      folds.setAll([next], true);
      setTimeout(() => document.querySelector(`[data-part="${next}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
    }
  });
  const [restTip, setRestTip] = useState(false); // one time only: Auto-start rest is there if you want it
  const deleted = useRef(false);

  const running = !!w && (w.status === "in_progress" || !!timer?.running || !!run);
  const now = useNow(running || !!timer);

  // Rest alerts (Dec 16): the countdown shows in the browser tab, and the end chimes, buzzes and (in the background) notifies.
  useTabCountdown(timer, now);
  // Timer reaching zero: buzz once.
  useEffect(() => {
    if (timer && timer.mode === "down" && timer.running && !timer.fired && timerMs(timer, now) <= 0) {
      buzz(timer.label === "Rest" ? "Rest's over" : "Time's up", timer.label === "Rest" ? "Time for your next set" : timer.label);
      setTimer({ ...timer, fired: true });
    }
  }, [now, timer]);

  // A timed set that finishes on its own checks itself off and starts the rest.
  useEffect(() => {
    if (run && now >= run.endsAt) {
      setRun(null);
      buzz("Set done", "Nice work. Rest up");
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

  // A just-started workout holds its clock (owner, Dec 15): it opens on the same page with the warm-up, and the clock
  // waits for Start clock (or the first set). Only for a fresh start: nothing logged, under 5 minutes old.
  useEffect(() => {
    update((dd) => {
      const x = dd.workouts[id];
      if (!x || x.status !== "in_progress" || x.clockOn || x.waiting || !x.runningSince || x.elapsedMs > 0) return;
      if (Date.now() - x.runningSince > 5 * 60_000) { x.clockOn = true; return; }
      if (x.blocks.some((b) => b.exercises.some((e) => e.sets.some((st) => st.done)))) { x.clockOn = true; return; }
      x.runningSince = undefined;
      x.waiting = true;
    });
  }, [id, w?.status]);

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
  // Finished (owner, Dec 15): the page is the summary. A plain list of what you did, how hard, and Repeat.
  const doneView = w.status === "completed" && !editing;
  const canEdit = editing || w.status === "planned" || w.status === "in_progress" || w.status === "paused";
  const mutate = (fn: (x: Workout) => void) => update((dd) => { const x = dd.workouts[id]; if (x) fn(x); });
  // A planned workout with the same muscle twice (e.g. two Glutes parts) shows it as one part (owner, Dec 15).
  useEffect(() => {
    const cur = d.workouts[id];
    if (!cur || cur.status !== "planned") return;
    const keys = cur.blocks.filter((b) => b.part !== "HIIT" && b.from !== "Cardio" && !b.partner).map((b) => `${b.part}|${b.from ?? ""}`);
    if (new Set(keys).size !== keys.length) update((dd) => { const x = dd.workouts[id]; if (x) mergeSameParts(x.blocks); });
  }, [d.workouts, id]);
  const [best, setBest] = useState<string | null>(null);
  const [focusEx, setFocusEx] = useState<string | null>(null); // Focus list: the exercise you tapped to do now
  const keepUndo = (text: string) => setUndo({ text, before: structuredClone(w) });
  // Giddit's ready suggestion for this workout (Dec 12): one at most, only when it makes sense.
  const sugg = ((x: Suggestion | null) => (x && wants(d, "tips") && !hidden(d, x.key) ? x : null))(w.status === "completed" ? afterWorkout(d, w) : w.status === "planned" ? ((x) => (x?.op === "warmup" ? null : x))(forWorkout(d, w)) : null); // the empty warm-up card already asks for one here
  const onSugg = (op: NonNullable<Suggestion["op"]>) => {
    if (op === "warmup") { keepUndo("Warm-up added"); mutate((x) => setExtras(x, "warmup", [autoWarmup(x.blocks.map((b) => b.part))])); }
    if (op === "cooldown") { keepUndo("Cool-down added"); mutate((x) => setExtras(x, "after", [autoCooldown(x.blocks.map((b) => b.part))])); }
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
        if (nowDone && x.waiting) { x.runningSince = Date.now(); x.waiting = false; x.clockOn = true; }
        if (nowDone && x.status === "in_progress") {
          const next = nextAfter(euid, idx, x);
          // Supersets: rest after the last exercise of the pair, not between them.
          const partnerPending = e.superset && b.exercises.some((o) => o.uid !== e.uid && o.superset === e.superset && o.sets[idx] && !o.sets[idx].done);
          const secs = e.sets[idx].rest ?? e.rest;
          // Rest never pushes (owner, Dec 15): it starts on its own only in timed workouts (circuits, HIIT, intervals)
          // or when Auto-start rest is on. Everywhere else the ⏱ chip on the move starts it.
          if (next && secs > 0 && !partnerPending && autoRest(d, x, b)) restFor = { secs, next };
        }
      }
    });
    if (run && run.euid === euid && run.idx === idx) setRun(null);
    const r = restFor as { secs: number; next: string } | null;
    if (r) { setTimer(countDown(r.secs, "Rest")); askRestAlerts(); }
  }

  const changeEx = (euid: string, fn: (e: WorkoutExercise) => WorkoutExercise) =>
    mutate((x) => { for (const b of x.blocks) b.exercises = b.exercises.map((e) => (e.uid === euid ? fn(e) : e)); });

  const removeEx = (euid: string) =>
    mutate((x) => {
      for (const b of x.blocks) b.exercises = b.exercises.filter((e) => e.uid !== euid);
      x.blocks = x.blocks.filter((b) => b.exercises.length);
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
  const resume = () => mutate((x) => { x.status = "in_progress"; x.runningSince = Date.now(); x.waiting = false; x.clockOn = true; });
  // You decide when the clock starts (owner, Dec 15): warm up first, then press Start clock. Checking your first set
  // starts it too, so nobody forgets.
  const startClock = () => mutate((x) => { x.runningSince = Date.now(); x.waiting = false; x.clockOn = true; });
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
    planned: { title: w.date === todayKey() ? "Planned for today" : `Planned for ${shortDate(w.date)}`, line: `${total} sets · about ${duration(est)}`, clock: "0:00" },
    in_progress: { title: "In progress", line: doneSets + skippedSets >= total && total > 0 ? `All ${total} sets ${skippedSets ? `done or skipped (${skippedSets} skipped)` : "done"}` : `${doneSets} of ${total} sets${skippedSets ? ` · ${skippedSets} skipped` : ""} · about ${duration(Math.round((est * (total - doneSets - skippedSets)) / Math.max(1, total)))} left`, clock: clock(elapsed) },
    paused: { title: "Paused", line: "The clock is stopped", clock: clock(elapsed) },
    completed: { title: "Completed · saved", line: `Took ${duration(elapsed)} · we estimated ${duration(est)}${skippedSets ? ` · ${skippedSets} sets skipped` : ""}`, clock: clock(elapsed) },
    incomplete: { title: "Marked incomplete", line: `${doneSets} of ${total} sets saved`, clock: clock(elapsed) },
    editing: { title: "Editing a completed workout", line: "Changes save when you press Save changes", clock: clock(elapsed) },
  }[status];

  const liveNow = (status === "in_progress" || status === "paused") && !editing;
  // The part you're on (owner, Dec 15): the first one not finished, marked "Now" even when folded.
  const curPart = (() => { const pd = partsDone(w); return Object.keys(pd).find((k) => !pd[k]); })();
  const moveEx = (buid: string, i: number, dir: -1 | 1) => mutate((x) => {
    const bb = x.blocks.find((y) => y.uid === buid); const j = i + dir;
    if (!bb || j < 0 || j >= bb.exercises.length) return;
    [bb.exercises[i], bb.exercises[j]] = [bb.exercises[j], bb.exercises[i]];
  });
  const saveKey = w.libraryId ? `l:${w.libraryId}` : `w:${w.id}`;
  const tLeft = timer ? timerMs(timer, now) : 0;
  const timeUp = timer?.mode === "down" && tLeft <= 0;

  // The timer panel (owner, Dec 15): opened from the live dock's ⋯, it shows right above the dock, not up top.
  const timerPanelEl = (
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
          {/* Auto-start rest lives with the timer now (it left the live ⋯ with the dock). */}
          <div className="row" style={{ gap: 10 }}>
            <span className="grow small">Start rest on its own after each set</span>
            <button role="switch" aria-checked={!!d.autoRest} aria-label="Auto-start rest" className={`switch ${d.autoRest ? "on" : ""}`} onClick={() => update((x) => { x.autoRest = !x.autoRest; })}><i /></button>
          </div>
          <div className="row">
            <button className="btn small grow" onClick={() => setTimerPanel(false)}>Close</button>
            <button className="btn small primary grow" onClick={() => { setTimer(panelMode === "down" ? countDown(preset, "Timer") : countUp("Counting up")); setTimerPanel(false); }}>Start</button>
          </div>
        </div>
  );
  const stone = liveNow && !editing; // live set view (stone mockup, Dec 16)
  return (
    <>
      {stone && <AppHeader d={d} />}
      {!stone && <div className="head">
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
      </div>}

      {(status === "in_progress" || status === "paused") ? (
        <div className={`live-bar ${status}`}>
          {(() => {
            // One bar at the top (owner, Dec 16): clock, ‹ › and ⋯, then how far along and the numbered parts.
            const pd = partsDone(w); const keys = Object.keys(pd); const cur = keys.find((k) => !pd[k]);
            const nameOf = (k: string) => (k === "warmup" ? "Warm-up" : k === "after" ? "Cool-down" : sectionTitle(w.blocks.find((b) => b.uid === k)!));
            const shown = keys.find((k) => folds.isOpen(k)) ?? cur ?? keys[0];
            const jump = (k: string) => {
              folds.setAll(keys.filter((x) => x !== k), false); folds.setAll([k], true);
              if (k === "after") setWrapOpen(true);
              setTimeout(() => document.querySelector(`[data-part="${k}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
            };
            const at = shown ? keys.indexOf(shown) : -1;
            const left = total - doneSets - skippedSets; const f = total ? (total - left) / total : 0;
            const cheer = left <= 0 ? "All done. End it when you're ready." : left === 1 ? "Last set!" : f >= 0.8 ? "Almost done" : f >= 0.5 ? "Halfway there" : f > 0 ? "Nice start" : "Let's get started";
            return (
              <>
                <LiveDock paused={status === "paused"} waiting={!!w.waiting && status === "in_progress"} clock={clock(elapsed)}
                  line={banner.line.replace(/ · about /, " · ~").replace(/ left$/, " left")} allDone={total > 0 && doneSets + skippedSets >= total}
                  saved={d.saved.includes(saveKey)} name={w.name}
                  onPrev={at > 0 ? () => jump(keys[at - 1]) : null} onNext={at >= 0 && at < keys.length - 1 ? () => jump(keys[at + 1]) : null}
                  onToggle={status === "paused" ? resume : pause} onStartClock={startClock}
                  onSave={() => { toggleSaved(saveKey); return d.saved.includes(saveKey) ? "Taken out of Saved" : "Saved ✓"; }}
                  onTimer={() => setTimerPanel(true)}
                  onAddPart={() => { setAddingSec(true); setTimeout(() => document.querySelector(".add-sec-row")?.scrollIntoView({ behavior: "smooth", block: "center" }), 120); }}
                  onLater={() => { pause(); router.push("/"); }}
                  onStop={() => setConfirm("incomplete")}
                  onEnd={() => (doneSets >= total ? finish() : setConfirm("finish"))} />
                {!stone && total > 0 && <div className="live-prog" role="status" aria-label={`${Math.round(f * 100)}% done`}><span className="lp-bar"><span style={{ width: `${Math.round(f * 100)}%` }} /></span><span className="lp-cheer">{cheer}</span></div>}
                {!stone && keys.length > 1 && (
                  <div className="part-chips" role="group" aria-label="Parts">
                    {keys.map((k, i) => (
                      <button key={k} className={`pc ${pd[k] ? "done" : ""} ${k === shown ? "cur" : ""}`} aria-label={`${i + 1}: ${nameOf(k)}${pd[k] ? ", done" : ""}`} aria-current={k === shown ? "step" : undefined} onClick={() => jump(k)}>
                        {pd[k] ? <CheckIcon size={14} /> : i + 1}
                      </button>
                    ))}
                    {shown && <span className="pc-name">{nameOf(shown)}</span>}
                  </div>
                )}
              </>
            );
          })()}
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

      {stone && timer && <RestCard timer={timer} setTimer={setTimer} tLeft={tLeft} timeUp={timeUp} />}
      {stone && doneSets > 0 && <SetsDone w={w} n={doneSets} />}
      {shared && <span className="small accent" role="status" style={{ wordBreak: "break-all" }}>{shared}</span>}
      {/* Actions row (v5): Pause / Resume, Mark incomplete, Delete… */}
      {/* Live: one ⋯ in the clock bar opens these as cards; no row of buttons above the workout (owner, Dec 10). */}
      {ask && w.status === "planned" && !editing && <RepeatAsk onClose={() => setAsk(false)} onPick={(n) => { setAsk(false); setRepeating(n === 1 ? "once" : "many"); }} />}
      {!editing && wants(d, "water") && <WaterNudge d={d} w={w} />}
      {!editing && w.status === "planned" && <SuggestRow s={sugg} onOp={onSugg} />}
      {/* One clean row (owner, Dec 12): Switch and Share; the rest (open all, delete) sits behind ⋯. */}
      {!editing && !(w.status === "in_progress" || w.status === "paused") && (
        <div className="row" style={{ gap: 8, position: "relative" }}>
          {w.status === "incomplete" && <button className="btn small primary" onClick={resume}>Pick it back up</button>}
          <span className="grow" />
          {wants(d, "photos") && <CameraButton owner={{ where: "workout", workoutId: w.id, date: w.date }} />}
          {(() => { const keys = [...(w.extras.some((x) => x.where === "warmup") ? ["warmup"] : []), ...w.blocks.map((b) => b.uid), ...(w.extras.some((x) => x.where === "after") ? ["after"] : [])]; const allOpen = keys.every((k) => folds.isOpen(k));
            // The same small ⋯ as everywhere (owner, Dec 15).
            return <ActionMenu label={w.name} top={[
              // One ⋯ holds the extras (owner, Dec 15: "hidden just in case you need it"): Share, Switch, Repeat.
              ...(w.status === "planned" ? [{ icon: MI.share, label: "Share", close: true, onClick: async () => setShared(await shareLink(w.name, shareUrl(workoutPayload(w, d.profile?.firstName)))) }, { icon: MI.swap, label: "Switch", close: true, onClick: () => setSwitching(true) }] : []),
              ...(w.status === "planned" || w.status === "completed" ? [{ icon: MI.extend, label: "Repeat", close: true, onClick: () => setRepeating("many") }] : []),
            ]} groups={[[
              ...(doneView ? [{ icon: MI.edit, label: "Edit workout", onClick: beginEdit }] : [{ icon: MI.list, label: allOpen ? "Close every part" : "Open every part", onClick: () => folds.setAll(keys, !allOpen) }]),
              // Circuit (owner, Dec 16): every exercise one after another, then rest, for N rounds.
              ...(!doneView && (isCircuit(w) || circuitable(w)) ? [isCircuit(w)
                ? { icon: MI.superset, label: "Undo circuit", sub: "Back to one part per body part", onClick: () => mutate((x) => undoCircuit(d, x)) }
                : { icon: MI.superset, label: "Make it a circuit", sub: "One after another, then rest", onClick: () => { keepUndo("Made it a circuit"); mutate((x) => makeCircuit(x)); return "Circuit ✓"; } }] : []),
              ...(reordered(w) ? [{ icon: MI.rounds, label: "Reset to recommended order", onClick: () => mutate((x) => resetOrder(x)) }] : []),
              { icon: MI.remove, label: w.status === "planned" ? "Delete plan" : "Delete workout", onClick: () => setConfirm("delete") },
            ]]} />; })()}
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
      {confirm === "incomplete" && !liveNow && (
        <div className="confirm" style={{ background: "var(--warn-bg)", borderColor: "#5a3a17" }}>
          <b>Mark it incomplete?</b>
          <span className="small">The {doneSets} sets you did are saved, and the day shows as incomplete. You can pick it back up.</span>
          <div className="row">
            <button className="btn small grow" onClick={() => setConfirm(null)}>Keep going</button>
            <button className="btn small grow" style={{ background: "var(--warn)", color: "#1a0f00" }} onClick={markIncomplete}>Mark incomplete</button>
          </div>
        </div>
      )}


      {timerPanel && !liveNow && timerPanelEl}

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
      {doneView && <DoneList w={w} />}

      {/* Stone live view (Dec 16): only the set you're on shows; "All exercises" opens the whole list again. */}
      <div className={stone ? `st-live ${stAll ? "" : "closed"}` : "st-plain"}>
      {!doneView && (() => {
        // One list (owner, Dec 10: no "One at a time / Whole list"): every section is a card you fold when done.
        const warm = w.extras.filter((x) => x.where === "warmup");
        const isOpen = warm.length === 0 || folds.isOpen("warmup");
        const flip = () => folds.toggle("warmup");
        return (
          <>
            <div data-part="warmup" className="part-anchor" />
            <ExtrasCard onAuto={() => onSugg("warmup")} n={1} current={liveNow && curPart === "warmup"} canSkip={canCheck} onTimer={status === "in_progress" || status === "paused" ? (secs, name) => setTimer(countDown(secs, `Go · ${name}`)) : undefined} open={isOpen} onToggle={flip} where="warmup" extras={w.extras} canCheck={status !== "completed"} canEdit={canEdit} onChange={(fn) => mutate((x) => { x.extras = fn(x.extras); if (x.extras.some((e) => e.where === "warmup")) x.noWarmup = false; })}
              skipped={!!w.noWarmup} onSkip={(skip) => mutate((x) => { x.noWarmup = skip; })}
              onSwapAll={() => mutate((x) => swapExtras(x, "warmup"))} onRemoveAll={() => { keepUndo("Warm-up removed"); mutate((x) => removeExtras(x, "warmup")); }} />
          </>
        );
      })()}

      {!doneView && w.blocks.map((b, bi) => { const bOpen = folds.isOpen(b.uid); const bDone = b.exercises.reduce((t, e) => t + e.sets.filter((x) => x.done).length, 0); const bAll = b.exercises.reduce((t, e) => t + e.sets.length, 0); const bSkip = b.exercises.reduce((t, e) => t + e.sets.filter((x) => x.skipped && !x.done).length, 0); const setSkip = (on: boolean) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) for (const e of bb.exercises) for (const st of e.sets) { if (on && !st.done) st.skipped = true; if (!on) delete st.skipped; } }); return (
        <section key={b.uid} className="stack-sm" aria-label={b.part} data-buid={b.uid} data-part={b.uid}>
          <div className={`sec-card live tinted ${bOpen ? "" : "closed"} ${liveNow && curPart === b.uid ? "is-current" : ""}`} style={{ "--c": blockTint(b), "--tint": blockTint(b) } as React.CSSProperties}>
          <div className="sec-head">
            <button className="row sec-toggle block-fold" style={{ gap: 12, alignItems: "center" }} onClick={() => folds.toggle(b.uid)} aria-expanded={bOpen}>
              <span className="sec-n" style={{ background: blockTint(b), color: "#0b0b0b" }}>{bi + (w.extras.some((x) => x.where === "warmup") ? 2 : 1)}</span>
              <span className="sec-titles">
                <h3>{sectionTitle(b)}{liveNow && curPart === b.uid && <span className="now-tag">Now</span>}</h3>
                <small className="num">{bAll && bDone === bAll ? "✓ all done" : bSkip && bDone + bSkip === bAll ? (bDone ? `${bDone} done · ${bSkip} skipped` : "Skipped") : `${bDone} of ${bAll} sets${bSkip ? ` · ${bSkip} skipped` : ""}`}</small>
              </span>
              <FoldChevron open={bOpen} />
            </button>
            {canEdit ? (
              // The same ⋯ as everywhere (owner, Dec 15): add, watch, swap; edit, rounds, superset; move; remove.
              <SectionMenu label={sectionTitle(b)} rounds={Math.max(1, ...b.exercises.map((e) => e.sets.length))}
                onAddMove={w.together ? undefined : () => { folds.setAll([b.uid], true); setPickerFor(b.uid); }}
                onWatch={() => setWatchB({ title: sectionTitle(b), lines: b.exercises.map((e): Line => ({ name: e.name, extra: "", amount: "", text: "", reps: e.sets[0]?.target ?? 10, secs: e.kind === "timed" ? e.sets[0]?.target ?? 30 : null })) })}
                onSwap={b.from !== "Cardio" && b.part !== "HIIT" ? () => { keepUndo(`${sectionTitle(b)} swapped`); mutate((x) => swapSection(d, x, b.uid)); } : undefined}
                onEdit={() => folds.setAll([b.uid], true)}
                onRounds={(n) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) for (const e of bb.exercises) { const base = e.sets[e.sets.length - 1] ?? { target: 10, weight: "", done: false }; e.sets = Array.from({ length: n }, (_, k) => e.sets[k] ?? { ...base, done: false }); } })}
                onSuperset={b.exercises.length > 1 && !b.exercises[0].superset ? () => superset(b.exercises[0].uid, b.exercises[1].uid) : undefined}
                live={liveNow} skipped={!!bSkip && bDone + bSkip === bAll} onSkip={bDone < bAll ? () => setSkip(!(bSkip && bDone + bSkip === bAll)) : undefined}
                onUp={bi > 0 ? () => mutate((x) => placeSection(x, b.uid, bi - 1)) : undefined} upTo={bi > 0 ? sectionTitle(w.blocks[bi - 1]) : undefined}
                onDown={bi < w.blocks.length - 1 ? () => mutate((x) => placeSection(x, b.uid, bi + 1)) : undefined} downTo={bi < w.blocks.length - 1 ? sectionTitle(w.blocks[bi + 1]) : undefined}
                onRemove={() => { keepUndo(`${sectionTitle(b)} removed`); mutate((x) => removeSection(x, b.uid)); }} />
            ) : (() => { const m = Math.max(0, ...b.exercises.map((e) => e.sets.length)); return <span className={`repeat-badge ${m > 1 ? "" : "one"}`}><RepeatTimes n={m} size={34} /><span className="repeat-word">{m === 1 ? "set" : "sets"}</span></span>; })()}
          </div>
          {(bOpen || (stone && !stAll && curPart === b.uid)) && <div className="sec-body">
          {(b.partner || canEdit) && (
            <JoinBlock
              partner={b.partner}
              suggest={w.withFriend}
              locked={!!w.together}
              onAdd={(f) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) bb.partner = newPartner(bb, f); })}
              onRemove={() => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) delete bb.partner; })}
            />
          )}
          {b.exercises.map((e, ei, list) => { const open = (x: typeof e) => x.sets.some((st) => !st.done && !st.skipped);
            // Focus list (owner, Dec 16): the exercise you're on (your pick, else the first one not done) is open;
            // the one after it says "Up next"; the rest are one line. Only while training, never in a superset or with a friend.
            const fUid = liveNow && !b.partner && !b.exercises.some((x) => x.superset) ? ((list.find((x) => x.uid === focusEx && open(x)) ?? list.find(open))?.uid ?? null) : undefined;
            const fAt = fUid ? list.findIndex((x) => x.uid === fUid) : -1;
            const fNext = fAt >= 0 ? list.slice(fAt + 1).find(open)?.uid : undefined;
            const focus = fUid === undefined ? undefined : e.uid === fUid ? "now" as const : e.uid === fNext ? "next" as const : null;
            // Next: the next exercise you haven't finished, in this part or the next one (Dec 16).
            const nxt = focus === "now" ? ((fl) => { const i = fl.findIndex((x) => x.uid === e.uid); return fl.slice(i + 1).find(open); })(w.blocks.flatMap((bb) => bb.exercises)) : undefined;
            const nLeft = nxt ? nxt.sets.filter((st) => !st.done).length : 0;
            const nextUp = nxt ? `${nxt.name} · ${nLeft} ${nLeft === 1 ? "set" : "sets"}` : null;
            return (
            <div key={e.uid} className="stack-sm" style={b.partner ? { gap: 0, borderRadius: 18, border: "1px solid var(--friend-border)", padding: 0, background: "var(--surface)" } : { display: "contents" }}>
            <ExerciseCard
              e={e}
              hiit={b.part === "HIIT"}
              others={all.filter((o) => o.uid !== e.uid)}
              last={lastTime(d, e.exerciseId, w)}
              canCheck={canCheck}
              canEdit={canEdit}
              live={canCheck && (w.status === "in_progress" || w.status === "paused") && !editing}
              run={run}
              now={now}
              onToggleSet={(i) => toggleSet(e.uid, i)}
              onRunSet={(i) => setRun({ euid: e.uid, idx: i, endsAt: Date.now() + (e.sets[i]?.target ?? 45) * 1000 })}
              onChange={(fn) => changeEx(e.uid, fn)}
              onRemove={() => { keepUndo(`${e.name} removed`); removeEx(e.uid); }}
              onAddAfter={(name) => addAfter(e.uid, name)}
              onSwap={() => setSwapFor(e.uid)}
              onUp={canEdit && ei > 0 ? () => moveEx(b.uid, ei, -1) : undefined} upTo={b.exercises[ei - 1]?.name}
              onDown={canEdit && ei < b.exercises.length - 1 ? () => moveEx(b.uid, ei, 1) : undefined} downTo={b.exercises[ei + 1]?.name}
              onTimer={canCheck ? () => { setTimer(countDown(e.rest > 0 && b.part !== "HIIT" ? e.rest : 60, "Rest")); askRestAlerts(); if (!d.autoRest && !d.restTipSeen) { setRestTip(true); update((x) => { x.restTipSeen = true; }); } } : undefined}
              suggestion={canCheck || w.status === "planned" ? suggestWeight(d, w, e) : null}
              media={(tools, shoot) => <ExerciseMedia d={d} w={w} name={e.name} tools={tools} shoot={shoot} />}
              focus={focus} onFocus={() => setFocusEx(e.uid)} nextUp={nextUp} stepUp={canCheck || w.status === "planned" ? autoStep(d, w, e) : null}
            />
            {b.partner && (
              <div style={{ padding: "0 14px 12px" }}>
                <PartnerSets p={b.partner} e={e} editable={canCheck && !w.together}
                  onChange={(sets) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb?.partner) bb.partner.sets[e.uid] = sets; })} />
              </div>
            )}
            </div>
          ); })}
          {canEdit && !w.together && (pickerFor === b.uid ? (
            <ExercisePicker d={d} part={b.part} context={b.exercises.map((x) => x.exerciseId)} onClose={() => setPickerFor(null)}
              onPick={(p) => mutate((x) => { const bb = x.blocks.find((y) => y.uid === b.uid); if (bb) bb.exercises.push(newWorkoutExercise(p, { hiit: b.part === "HIIT" })); })} />
          ) : null)}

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
      {repeating && <RepeatIt w={w} many={repeating === "many"} onClose={() => setRepeating(false)} onDone={(t) => { setUndo(null); setFlash(t); }} />}
      {flash && !undo && <div className="undo-bar" role="status"><span className="grow">{flash}</span><Link className="link" href="/">See it</Link></div>}
      {undo && (
        <div className="undo-bar" role="status">
          <span className="grow">{undo.text}</span>
          <button className="link" onClick={() => { restoreWorkout(undo.before); setUndo(null); }}>Undo</button>
        </div>
      )}

      {/* While training the screen stays calm (owner, Dec 15: "a quick glance"): Add a section moves into the top ⋯. */}
      {canEdit && !doneView && (addingSec || !(status === "in_progress" || status === "paused")) && (
        <div className="add-sec-row">
          <button className="sec-add" onClick={() => setAddingSec(!addingSec)} aria-expanded={addingSec}>+ Add a section</button>
          {addingSec && (
            <div className="chips">
              {(["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core", "Full body"] as const).map((p) => (
                <button key={p} className="chip" onClick={() => { mutate((x) => addSection(d, x, p)); setAddingSec(false); }}>{p}</button>
              ))}
              {CARDIO.map((c) => <button key={c.name} className="chip" onClick={() => { mutate((x) => addSection(d, x, "Cardio", { cardio: c.name, at: "start" })); setAddingSec(false); }}>{c.label}</button>)}
            </div>
          )}
        </div>
      )}
      {/* Cool-down is recommended like the warm-up (owner, Dec 16): it sits right after the last part, never folded away. */}
      <div data-part="after" className="part-anchor" />
      {!doneView && <ExtrasCard onAuto={() => onSugg("cooldown")} current={liveNow && curPart === "after"} canSkip={canCheck} onTimer={status === "in_progress" || status === "paused" ? (secs, name) => setTimer(countDown(secs, `Go · ${name}`)) : undefined} n={w.blocks.length + (w.extras.some((x) => x.where === "warmup") ? 2 : 1)} open={folds.isOpen("after")} onToggle={() => folds.toggle("after")} where="after" extras={w.extras} canCheck={status !== "completed"} canEdit={canEdit} onChange={(fn) => mutate((x) => { x.extras = fn(x.extras); })}
          onSwapAll={() => mutate((x) => swapExtras(x, "after"))} onRemoveAll={() => { keepUndo("Cool-down removed"); mutate((x) => removeExtras(x, "after")); }} />}
      </div>
      {stone && <button className="st-all" aria-expanded={stAll} onClick={() => setStAll(!stAll)}>{stAll ? "Show just this set" : "All exercises"}</button>}
      {/* Calmer while lifting (owner, Dec 9): the end-of-workout bits fold into one row until every set is done. */}
      {stone && !stAll && doneSets < total ? null : (w.status === "in_progress" || w.status === "paused") && doneSets < total && !wrapOpen ? (
        <button className="card between" style={{ textAlign: "left", color: "inherit" }} onClick={() => setWrapOpen(true)} aria-expanded={false}>
          <span><b>After the workout</b><span className="small muted" style={{ display: "block" }}>How it felt, photos · opens when your sets are done</span></span>
          <span className="link">Show</span>
        </button>
      ) : (
        <>

        {(() => {
          // Photos (owner, Dec 12): just the 📷 icon (top row and this card); what you took shows here as small
          // thumbnails, and in You › Photos with the workout, date and time.
          const mine = mediaWhere(d, (m) => m.where === "workout" && m.workoutId === w.id);
          if (!mine.length) return null;
          return <MediaStrip items={mine} owner={{ where: "workout", workoutId: w.id, date: w.date }} size={56} canAdd={false} />;
        })()}

        {/* Only this stays after a workout (owner, Dec 15): one small row, used so next time can step you up.
            Repeating lives in Home's ⋯ on the finished workout. */}
        {w.status === "completed" && (
          <section className="card felt-card" aria-label="How did that feel?">
            <b>How did that feel?</b>
            <div className="felt-chips" role="group" aria-label="How did that feel?">
              {FELT.map((f) => {
                const on = w.felt === f.v;
                return (
                  <button key={f.v} className={`felt-chip ${on ? "on" : ""}`} aria-pressed={on}
                    onClick={() => mutate((x) => {
                      x.felt = on ? undefined : f.v;
                      x.effort = on ? undefined : ("effort" in f ? f.effort : undefined);
                    })}>
                    <span aria-hidden>{f.e}</span>{f.t}
                  </button>
                );
              })}
            </div>
          </section>
        )}
        </>
      )}

      {watchB && <WatchMoves title={watchB.title} lines={watchB.lines} onClose={() => setWatchB(null)} />}
      {best && <div className="best-toast" role="status" key={best}><Em e="🏆" size={16} /> {best}</div>}
      <div className={`bottombar ${(doneView || (liveNow && (!timer || stone) && !timerPanel && confirm !== "finish" && confirm !== "incomplete")) && !restTip ? "empty" : ""}`}>
        {restTip && (
          // One time only (owner, Dec 15): people should know auto-start exists, without being nagged about it.
          <div className="rest-tip" role="status">
            <span className="grow">Want rest to start on its own?</span>
            <button role="switch" aria-checked={!!d.autoRest} aria-label="Auto-start rest" className={`switch ${d.autoRest ? "on" : ""}`} onClick={() => update((x) => { x.autoRest = !x.autoRest; })}><i /></button>
            <button className="icon-btn sm plain" aria-label="Close" onClick={() => setRestTip(false)}>×</button>
          </div>
        )}
        {timer && w.status !== "completed" && !(confirm !== "finish" && !editing && (w.status === "in_progress" || w.status === "paused")) && (
          <TimerStrip timer={timer} setTimer={setTimer} tLeft={tLeft} timeUp={timeUp} />
        )}
        {timerPanel && liveNow ? timerPanelEl : confirm === "incomplete" && liveNow ? (
          // Can't finish (owner, Dec 15): life happens. Keep what you did; pick it back up any time.
          <div className="stack-sm">
            <b>Stop here?</b>
            <span className="small muted">{doneSets ? `Your ${doneSets} ${doneSets === 1 ? "set is" : "sets are"} saved. You can pick it back up later.` : "Nothing's checked off yet. You can pick it back up later."}</span>
            <div className="row">
              <button className="btn grow" onClick={() => setConfirm(null)}>Keep going</button>
              <button className="btn primary grow" onClick={markIncomplete}>Stop &amp; save</button>
            </div>
            <button className="ld-del" onClick={() => setConfirm("delete")}>Delete it instead</button>
          </div>
        ) : confirm === "finish" ? (
          <div className="stack-sm">
            <b>End and save?</b>
            <span className="small muted">{total - doneSets ? `${total - doneSets} sets aren't checked off. They'll be saved as skipped.` : "Nice work. Every set is checked off."}</span>
            <div className="row">
              <button className="btn grow" onClick={() => setConfirm(null)}>Keep going</button>
              <button className="btn primary grow" onClick={finish}>End &amp; save</button>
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
          // End lives in the dock's ⋯ now (owner, Dec 15); only the rest chip sits here, just above the dock.
          timer && !stone ? <TimerStrip timer={timer} setTimer={setTimer} tLeft={tLeft} timeUp={timeUp} /> : null
        ) : w.status === "completed" ? null : (
          <Link className="btn block" href="/progress">Back to calendar</Link>
        )}
      </div>
    </>
  );
}

/** Every part of a workout in order (warm-up, each part, cool-down), and whether it's finished. */
function partsDone(w: Workout): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  const warm = w.extras.filter((x) => x.where === "warmup");
  if (warm.length) out.warmup = warm.every((x) => x.done || x.skipped);
  for (const b of w.blocks) { const sets = b.exercises.flatMap((e) => e.sets); if (sets.length) out[b.uid] = sets.every((x) => x.done || x.skipped); }
  const cool = w.extras.filter((x) => x.where === "after");
  if (cool.length) out.after = cool.every((x) => x.done || x.skipped);
  return out;
}

/** Timed rest is the point here (owner, Dec 15): HIIT parts, circuits, intervals, or Auto-start rest turned on. */
function autoRest(d: Data, w: Workout, b: Workout["blocks"][number]): boolean {
  if (d.autoRest || b.part === "HIIT") return true;
  const lib = w.libraryId ? libWorkout(w.libraryId) : undefined;
  if (lib && (lib.cat === "hiit" || lib.cat === "cross")) return true;
  return /hiit|circuit|interval|emom|tabata|amrap/i.test(`${w.kind} ${w.name}`);
}

/** The rest timer: time (tap to pause), then −15, +15, Skip. No "next" lines, nothing pushy (owner, Dec 15). */
function TimerStrip({ timer, setTimer, tLeft, timeUp }: { timer: Timer; setTimer: (t: Timer | null) => void; tLeft: number; timeUp: boolean }) {
  return (
    <div className={`timer-strip grow ${timeUp ? "up" : ""}`} role="timer" aria-live="off">
      <button className="ts-time grow" aria-label={timer.running ? "Pause timer" : "Resume timer"} onClick={() => !timeUp && setTimer(toggleTimer(timer, Date.now()))}>
        <span className="t">{timeUp ? "0:00" : clock(Math.ceil(tLeft / 1000))}</span>
        <span className="ts-label">{timeUp ? "Done" : !timer.running ? "Paused" : timer.label.replace(/^Rest · .*/, "Rest")}</span>
      </button>
      {timeUp ? (
        <button className="btn tiny" onClick={() => setTimer(null)}>OK</button>
      ) : (
        <>
          {timer.mode === "down" && <button className="btn tiny" aria-label="15 seconds less" onClick={() => setTimer(nudge(timer, -15, Date.now()))}>−15</button>}
          {timer.mode === "down" && <button className="btn tiny" aria-label="15 seconds more" onClick={() => setTimer(nudge(timer, 15, Date.now()))}>+15</button>}
          <button className="btn tiny" onClick={() => setTimer(null)}>{timer.mode === "down" ? "Skip" : "Stop"}</button>
        </>
      )}
    </div>
  );
}

/** Rest (stone mockup, Dec 16): one calm card at the top, "Rest · 01:15" and a ring that empties. Tap for −15 / +15 /
 *  Skip. */
function RestCard({ timer, setTimer, tLeft, timeUp }: { timer: Timer; setTimer: (t: Timer | null) => void; tLeft: number; timeUp: boolean }) {
  const [more, setMore] = useState(false);
  const [start] = useState(() => Math.max(1, Math.ceil(tLeft / 1000)));
  const f = timeUp ? 1 : 1 - Math.ceil(tLeft / 1000) / start;
  const r = 9, c = 2 * Math.PI * r;
  return (
    <section className={`st-rest ${timeUp ? "up" : ""}`} role="timer" aria-live="off">
      <button className="st-rest-main" onClick={() => setMore(!more)} aria-expanded={more} aria-label={`${timer.label.replace(/^Rest · .*/, "Rest")}, ${clock(Math.ceil(tLeft / 1000))} left. Tap for options`}>
        <b className="num">{timeUp ? "Rest's up · Go" : `${!timer.running ? "Paused" : timer.label.replace(/^Rest · .*/, "Rest")} · ${clock(Math.ceil(tLeft / 1000)).padStart(5, "0")}`}</b>
        <svg className="st-ring" width="24" height="24" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r={r} fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="2.4" /><circle cx="12" cy="12" r={r} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * Math.min(1, Math.max(0, f))} transform="rotate(-90 12 12)" /></svg>
      </button>
      {(more || timeUp) && (
        <div className="st-rest-more">
          {timeUp ? <button className="btn tiny" onClick={() => setTimer(null)}>OK</button> : <>
            <button className="btn tiny" onClick={() => setTimer(toggleTimer(timer, Date.now()))}>{timer.running ? "Pause" : "Go on"}</button>
            {timer.mode === "down" && <button className="btn tiny" aria-label="15 seconds less" onClick={() => setTimer(nudge(timer, -15, Date.now()))}>−15</button>}
            {timer.mode === "down" && <button className="btn tiny" aria-label="15 seconds more" onClick={() => setTimer(nudge(timer, 15, Date.now()))}>+15</button>}
            <button className="btn tiny" onClick={() => setTimer(null)}>Skip</button>
          </>}
        </div>
      )}
    </section>
  );
}

/** "Sets 1-7 completed ✓" (stone mockup, Dec 16): everything you've done, folded into one line; open it to see each
 *  exercise. */
function SetsDone({ w, n }: { w: Workout; n: number }) {
  const [open, setOpen] = useState(false);
  const rows = w.blocks.flatMap((b) => b.exercises).map((e) => ({ id: e.uid, name: e.name, done: e.sets.filter((x) => x.done).length, all: e.sets.length })).filter((r) => r.done > 0);
  return (
    <section className="st-done">
      <button className="st-done-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{n === 1 ? "Set 1 completed" : `Sets 1-${n} completed`}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        <span className="grow" />
        <svg className={`st-chev ${open ? "open" : ""}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <ul className="st-done-list">
          {rows.map((r) => <li key={r.id}><span className="grow">{r.name}</span><span className="num muted">{r.done === r.all ? `${r.all} sets ✓` : `${r.done} of ${r.all}`}</span></li>)}
        </ul>
      )}
    </section>
  );
}

/** Finished workout (owner, Dec 15): what you did, folded into one row; open it for one line per exercise, each
 *  marked with the colour of its part, and the curated group it came from. */
function DoneList({ w }: { w: Workout }) {
  const [open, setOpen] = useState(false);
  const rows = w.blocks.flatMap((b) => b.exercises.map((e) => {
    const done = e.sets.filter((x) => x.done);
    if (!done.length) return null;
    const same = done.every((x) => x.target === done[0].target && x.weight === done[0].weight);
    const t = (n: number) => (e.kind === "timed" ? `${n}s` : String(n));
    const wt = (v: unknown) => (Number(v) > 0 ? ` · ${v} lb` : "");
    const text = same ? `${done.length} × ${t(done[0].target)}${wt(done[0].weight)}` : `${done.length} sets`;
    return { id: e.uid, name: e.name, part: b.part, tint: blockTint(b), text, n: done.length };
  })).filter(Boolean) as { id: string; name: string; part: string; tint: string; text: string; n: number }[];
  if (!rows.length) return null;
  const cu = curatedOf(w.libraryId);
  const parts = [...new Map(rows.map((r) => [r.part, r.tint])).entries()];
  return (
    <section className="card done-list" aria-label="What you did">
      <button className="dl-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <FoldChevron open={open} />
        <span className="dl-tags">
          {cu && <span className="dl-tag" style={{ background: cu.color, color: "#111" }}>{cu.name}</span>}
          {parts.map(([p, c]) => <span key={p} className="dl-tag" style={{ ["--c" as string]: c }}><i />{p}</span>)}
        </span>
        <span className="dl-count">{rows.length} exercises · {rows.reduce((t, r) => t + r.n, 0)} sets</span>
      </button>
      {open && rows.map((r) => (
        <div key={r.id} className="dl-row" style={{ ["--c" as string]: r.tint }}>
          <span className="dl-dot" aria-hidden />
          <span className="dl-name">{r.name}</span>
          <span className="dl-sets">{r.text}</span>
        </div>
      ))}
    </section>
  );
}
