"use client";

import { giddOn } from "../../lib/helpWith";
import { wants } from "../../lib/helpWith";
import { CameraButton } from "../CameraButton";
import { Sparkle, openAssistant } from "../Assistant";

// Active session cockpit (Master UI, Dec 12). Top bar: Minimize · title + live timer (tap to pause) · + Co-Train ·
// End. Under it the rest timer (auto-starts when a set is checked: −15s, +15s, Skip). Then one exercise at a time:
// "EXERCISE 1 OF 3 · CHEST", ⓘ, Swap, last time, a row per set with ±5 lb and ±1 rep steppers pre-filled from last
// session so an identical set is one tap on ✓, + Add Set, the barbell plate calculator (tap the underlined weight),
// Prev / Next. Co-Train adds a "You | Partner" switcher: on the partner's side you adjust their weight and reps
// between sets (spotter mode); Leave goes back to solo.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { clock } from "@/lib/dates";
import { howtoHref } from "@/lib/moves";
import { partnerSets } from "@/lib/together";
import type { Data, SetEntry, Workout, WorkoutExercise } from "@/lib/types";
import { elapsedSeconds, lastTime } from "@/lib/workouts";
import { countDown, nudge, timerMs, type Timer } from "./timer";
import { OpenClose, XIcon } from "../Icons";

type Props = {
  d: Data;
  w: Workout;
  now: number;
  timer: Timer | null;
  setTimer: (t: Timer | null) => void;
  mutate: (fn: (x: Workout) => void) => void;
  toggleSet: (euid: string, idx: number) => void;
  onSwap: (euid: string) => void;
  onMinimize: () => void;
  onEnd: () => void;
  onPause: () => void;
  onResume: () => void;
  onList: () => void;
};

const PLATES = [45, 35, 25, 10, 5, 2.5];
/** Plates on each side of a 45 lb bar for a total weight. */
export function platesPerSide(total: number, bar = 45): number[] {
  let side = Math.max(0, (total - bar) / 2);
  const out: number[] = [];
  for (const p of PLATES) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return out;
}
const isBarbell = (e: WorkoutExercise) => /barbell/i.test(e.equipment) || /barbell/i.test(e.name);
const step = (e: WorkoutExercise) => (/dumbbell|kettlebell/i.test(e.equipment) ? 5 : 5);

function Plates({ total }: { total: number }) {
  const ps = platesPerSide(total);
  const h: Record<number, number> = { 45: 54, 35: 48, 25: 42, 10: 34, 5: 28, 2.5: 22 };
  const c: Record<number, string> = { 45: "#2563eb", 35: "#eab308", 25: "#16a34a", 10: "#111315", 5: "#ef4444", 2.5: "#6b7280" };
  return (
    <div className="plates" role="img" aria-label={ps.length ? `${ps.join(" + ")} lb on each side of a 45 lb bar` : "Just the 45 lb bar"}>
      <div className="plates-bar">
        <span className="plates-side left">{[...ps].reverse().map((p, i) => <i key={i} style={{ height: h[p], background: c[p] }} />)}</span>
        <span className="plates-shaft" />
        <span className="plates-side">{ps.map((p, i) => <i key={i} style={{ height: h[p], background: c[p] }} />)}</span>
      </div>
      <span className="small num"><b>{ps.length ? `${ps.join(" + ")} lb` : "Empty bar"}</b> per side · 45 lb bar</span>
    </div>
  );
}

export function Cockpit({ d, w, now, timer, setTimer, mutate, toggleSet, onSwap, onMinimize, onEnd, onPause, onResume, onList }: Props) {
  const list = useMemo(() => w.blocks.flatMap((b) => b.exercises.map((e) => ({ e, b }))), [w]);
  const firstOpen = Math.max(0, list.findIndex(({ e }) => e.sets.some((s) => !s.done && !s.skipped)));
  const [i, setI] = useState(firstOpen);
  const [plateFor, setPlateFor] = useState<number | null>(null);
  const [info, setInfo] = useState(false);
  const [swipe, setSwipe] = useState<{ x: number; y: number } | null>(null);
  const [swiped] = useState(() => { try { return !!localStorage.getItem("giddit:swiped"); } catch { return true; } });
  const partner = w.blocks.find((b) => b.partner)?.partner;
  const [side, setSide] = useState<"me" | "partner">("me");
  useEffect(() => { if (i >= list.length) setI(Math.max(0, list.length - 1)); }, [i, list.length]);
  useEffect(() => { setPlateFor(null); setInfo(false); }, [i]);

  const cur = list[Math.min(i, list.length - 1)];
  const paused = w.status === "paused";
  const elapsed = clock(Math.floor(elapsedSeconds(w, now)));
  const tLeft = timer ? timerMs(timer, now) : 0;
  const timeUp = !!timer && timer.mode === "down" && tLeft <= 0;
  const me = d.profile?.firstName || "You";

  const setEx = (euid: string, fn: (e: WorkoutExercise) => void) => mutate((x) => { for (const b of x.blocks) for (const e of b.exercises) if (e.uid === euid) fn(e); });
  const setPartner = (buid: string, euid: string, mine: SetEntry[], fn: (sets: SetEntry[]) => void) => mutate((x) => {
    const b = x.blocks.find((y) => y.uid === buid);
    if (!b?.partner) return;
    const sets = partnerSets(b.partner, euid, mine).map((s) => ({ ...s }));
    fn(sets);
    b.partner.sets[euid] = sets;
  });
  const leave = () => { setSide("me"); mutate((x) => { for (const b of x.blocks) if (b.partner && !Object.values(b.partner.sets).some((ss) => ss.some((s) => s.done))) delete b.partner; }); };

  if (!cur) return null;
  const { e, b } = cur;
  const last = lastTime(d, e.exerciseId, w);
  const lastSet = last?.sets.filter((s) => s.done).slice(-1)[0];
  const timed = e.kind === "timed";
  const head = `Exercise ${i + 1} of ${list.length} · ${b.part}`;
  const target = e.sets[0]?.target ?? 10;
  const reps = new Set(e.sets.map((s) => s.target));
  const scheme = `${e.sets.length} sets × ${timed ? `${target}s` : reps.size > 1 ? `${Math.min(...reps)}–${Math.max(...reps)} reps` : `${target} reps`}`;
  const pSets = b.partner ? partnerSets(b.partner, e.uid, e.sets) : null;

  // Rest sits right under the set you just finished (owner, Dec 12), and only while it's counting.
  const lastDone = e.sets.reduce((n, x, k) => (x.done ? k : n), -1);
  // Last time's numbers, set by set (owner, Dec 12: "make it feel alive"): set 2 starts where set 2 was last time.
  const lastW = (k: number) => { const ls = last?.sets.filter((x) => x.done) ?? []; return (ls[k] ?? ls[ls.length - 1])?.weight ?? ""; };
  // What's next, shown on the rest timer so you can get set up while you rest.
  const nextOpen = e.sets.findIndex((x) => !x.done && !x.skipped);
  const after = list.slice(i + 1).find(({ e: x }) => x.sets.some((y) => !y.done && !y.skipped));
  const nextText = nextOpen >= 0
    ? `Set ${nextOpen + 1}${e.sets[nextOpen].weight || lastW(nextOpen) ? ` · ${e.sets[nextOpen].weight || lastW(nextOpen)} lb` : ""} × ${e.sets[nextOpen].target}${timed ? "s" : ""}`
    : after ? after.e.name : "Last one. Finish strong";
  const restRow = (
    <div className={`ck-rest-in ${timeUp ? "up" : ""}`} role="timer">
      <span className="grow ck-rest-txt">
        <span>{timeUp ? "Time's up. Go!" : <>Rest <b className="num">{clock(Math.ceil(tLeft / 1000))}</b></>}</span>
        <span className="ck-next">Next: {nextText}</span>
      </span>
      {timer && !timeUp && <button onClick={() => setTimer(nudge(timer, -15, Date.now()))} aria-label="15 seconds less">−15</button>}
      {timer && !timeUp && <button onClick={() => setTimer(nudge(timer, 15, Date.now()))} aria-label="15 seconds more">+15</button>}
      <button className="x" onClick={() => setTimer(null)} aria-label="Close the rest timer"><XIcon size={16} /></button>
    </div>
  );

  return (
    <div className="cockpit">
      {/* One dark block on top (owner, Dec 12): the workout clock and the rest timer in one place, kept when you
          move between exercises or leave the screen (the timer is saved, lib: useSharedTimer). */}
      {/* Slim top (owner, Dec 12: "everything feels cluttered"): − to tuck it away, name + clock (tap to pause),
          Giddit as one icon, End. The camera moved onto the exercise card; rest lives with your sets. */}
      <div className="ck-bar">
        <button className="ck-min oc-btn" onClick={onMinimize} aria-label="Minimize workout"><OpenClose open /></button>
        <button className="ck-title" onClick={paused ? onResume : onPause} aria-label={paused ? "Resume the clock" : "Pause the clock"}>
          <b>{w.name}</b><span className="num">{paused ? "Paused · " : ""}{elapsed}</span>
        </button>
        {giddOn(d) && <button className="ck-gid icon" onClick={() => openAssistant()} aria-label="Ask Giddit, your trainer"><Sparkle size={17} /></button>}
        <button className="ck-end" onClick={onEnd}>End</button>
      </div>

      {partner && (
        <div className="card ck-co-card">
          <div className="between">
            <div className="seg ck-switch" role="tablist" aria-label="Whose sets">
              <button role="tab" aria-selected={side === "me"} className={side === "me" ? "on" : ""} onClick={() => setSide("me")}>{me}</button>
              <button role="tab" aria-selected={side === "partner"} className={side === "partner" ? "on" : ""} onClick={() => setSide("partner")}>Partner ({partner.name})</button>
            </div>
            <button className="link small" style={{ color: "var(--danger-text)" }} onClick={leave}>Leave</button>
          </div>
          {side === "partner" && pSets && (
            <div className="ck-spot">
              <span className="hero-label">Live spotter control · {partner.name}</span>
              {(() => {
                const k = Math.max(0, pSets.findIndex((s) => !s.done));
                const s = pSets[k] ?? pSets[0];
                return (
                  <>
                    <div className="ck-spot-row"><span>Prescribed weight: <b className="num">{s?.weight ? `${s.weight} lb` : "Body"}</b></span>
                      <span className="row" style={{ gap: 6 }}>
                        <button onClick={() => setPartner(b.uid, e.uid, e.sets, (ss) => { for (let j = k; j < ss.length; j++) if (!ss[j].done) ss[j].weight = String(Math.max(0, (Number(ss[j].weight) || 0) - 5)); })}>−5</button>
                        <button className="on" onClick={() => setPartner(b.uid, e.uid, e.sets, (ss) => { for (let j = k; j < ss.length; j++) if (!ss[j].done) ss[j].weight = String((Number(ss[j].weight) || 0) + 5); })}>+5</button>
                      </span></div>
                    <div className="ck-spot-row"><span>Prescribed {timed ? "seconds" : "reps"}: <b className="num">{s?.target ?? 0}</b></span>
                      <span className="row" style={{ gap: 6 }}>
                        <button onClick={() => setPartner(b.uid, e.uid, e.sets, (ss) => { for (let j = k; j < ss.length; j++) if (!ss[j].done) ss[j].target = Math.max(1, ss[j].target - 1); })}>−1</button>
                        <button className="on" onClick={() => setPartner(b.uid, e.uid, e.sets, (ss) => { for (let j = k; j < ss.length; j++) if (!ss[j].done) ss[j].target += 1; })}>+1</button>
                      </span></div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}


      <section className="card ck-ex" aria-label={e.name}
        // Swipe left on the move to swap it for a similar one (owner, Dec 12). The Swap button does the same.
        onTouchStart={(ev) => { const t = ev.touches[0]; setSwipe({ x: t.clientX, y: t.clientY }); }}
        onTouchEnd={(ev) => { const t = ev.changedTouches[0]; if (swipe && swipe.x - t.clientX > 70 && Math.abs(t.clientY - swipe.y) < 40) { onSwap(e.uid); try { localStorage.setItem("giddit:swiped", "1"); } catch {} } setSwipe(null); }}>
        {/* Room to breathe (owner, Dec 12): the label gets its own line with Swap; the small tools sit by the sets line. */}
        <div className="between" style={{ alignItems: "center", gap: 10 }}>
          <span className="ck-head">{head}</span>
            <button className="ck-swap" onClick={() => onSwap(e.uid)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9h14l-3-3M20 15H6l3 3" /></svg>Swap
            </button>
        </div>
        <h2 className="ck-name-h">{e.name}</h2>
        {i === 0 && !swiped && <span className="small faint">Tip: swipe left on a move to swap it.</span>}
        <div className="between" style={{ alignItems: "center", gap: 10 }}>
          <span className="ck-scheme num">{scheme}{lastSet ? ` · Last: ${lastSet.weight ? `${lastSet.weight} lb × ` : ""}${lastSet.target}${timed ? "s" : ""}` : ""}</span>
          <span className="row" style={{ gap: 6, flex: "none" }}>
              {wants(d, "photos") && <CameraButton owner={{ where: "workout", workoutId: w.id, date: w.date }} className="ck-ic" />}
              {!timer && <button className="ck-ic" onClick={() => setTimer(countDown(e.rest || 90, `Rest · ${e.name}`))} aria-label="Start a rest timer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="12" cy="13" r="7.5" /><path d="M12 9v4l2.5 2M10 2.5h4" /></svg></button>}
              <button className="ck-ic" aria-label="How to do it" aria-expanded={info} onClick={() => setInfo(!info)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" strokeLinecap="round" /></svg>
              </button>
          </span>
        </div>
        {info && <span className="small muted">{e.exerciseId.startsWith("move:") ? "Move from a ready-made workout." : <Link className="link" href={howtoHref(e.name, e.exerciseId)}>See how to do it ›</Link>}</span>}

        <div className="ck-sets">
          {timer && lastDone < 0 && restRow}
          {e.sets.map((s, k) => {
            const restHere = !!timer && k === lastDone;
            const ps = side === "partner" && pSets ? pSets[k] : null;
            const row = ps ?? s;
            const wNum = Number(row.weight) || 0;
            const body = !row.weight && !(lastSet?.weight) && /bodyweight|band/i.test(e.equipment);
            const shown = row.weight || lastW(k) || (k > 0 ? e.sets[k - 1]?.weight ?? "" : "");
            const upd = (fn: (x: SetEntry) => void) => (ps ? setPartner(b.uid, e.uid, e.sets, (ss) => { if (ss[k]) fn(ss[k]); }) : setEx(e.uid, (x) => { if (x.sets[k]) fn(x.sets[k]); }));
            return (
              <div key={k} className={`ck-set ${row.done ? "done" : ""}`}>
                <span className="ck-s num">S{k + 1}</span>
                {body ? <span className="ck-step body">Body</span> : (
                  <span className="ck-step">
                    <button aria-label={`Set ${k + 1}: ${step(e)} lb less`} onClick={() => upd((x) => { x.weight = String(Math.max(0, (Number(x.weight || shown) || 0) - step(e))); })}>−</button>
                    {isBarbell(e) && !ps
                      ? <button className="ck-val u num" onClick={() => setPlateFor(plateFor === k ? null : k)} aria-label={`Plates for ${shown || 0} lb`}>{shown || 0}<small> lb</small></button>
                      : <span className="ck-val num">{shown || 0}<small> lb</small></span>}
                    <button aria-label={`Set ${k + 1}: ${step(e)} lb more`} onClick={() => upd((x) => { x.weight = String((Number(x.weight || shown) || 0) + step(e)); })}>+</button>
                  </span>
                )}
                <span className="ck-step">
                  <button aria-label={`Set ${k + 1}: one ${timed ? "second" : "rep"} less`} onClick={() => upd((x) => { x.target = Math.max(1, x.target - (timed ? 5 : 1)); })}>−</button>
                  <span className="ck-val num">{row.target}<small>{timed ? "s" : " rep"}</small></span>
                  <button aria-label={`Set ${k + 1}: one ${timed ? "second" : "rep"} more`} onClick={() => upd((x) => { x.target += timed ? 5 : 1; })}>+</button>
                </span>
                <button className={`ck-check ${row.done ? "on" : ""}`} aria-label={`Set ${k + 1} ${row.done ? "done, tap to undo" : "done"}`} aria-pressed={row.done}
                  onClick={() => {
                    if (ps) { upd((x) => { x.done = !x.done; if (!x.weight && shown) x.weight = shown; }); return; }
                    if (!s.weight && shown && !s.done) setEx(e.uid, (x) => { x.sets[k].weight = shown; });
                    toggleSet(e.uid, k);
                  }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                </button>
                {plateFor === k && <div className="ck-plates"><Plates total={wNum || Number(shown) || 45} /></div>}
                {restHere && restRow}
              </div>
            );
          })}
        </div>
        <button className="ck-add" onClick={() => setEx(e.uid, (x) => { const l = x.sets[x.sets.length - 1]; x.sets.push({ done: false, target: l?.target ?? 10, weight: l?.weight ?? "" }); })}>+ Add Set</button>
        <div className="ck-nav">
          <button disabled={i === 0} onClick={() => setI(i - 1)}>Prev</button>
          <button disabled={i >= list.length - 1} onClick={() => setI(i + 1)}>Next</button>
        </div>
      </section>
      <button className="link small" style={{ alignSelf: "center" }} onClick={onList}>See all exercises ›</button>
    </div>
  );
}

