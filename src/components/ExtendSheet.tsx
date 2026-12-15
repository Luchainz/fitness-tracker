"use client";

// Extend (owner, Dec 15): grow this one-day workout. 1, 2, 3, 5 or 7 days on the days you pick, or 2 weeks up to
// 3 months as a plan written week by week (what, why, what goes up). Giddit's suggestions are marked "Giddit
// recommends" and can always be changed. Replaces "Build on this".
import Link from "next/link";
import { useState } from "react";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { LONG, RECOMMENDED_PER_WEEK, RECOMMENDED_SEVEN, SHORT, addShort, longPlan, shortSlots, suggestedDays, type LongW, type SevenChoice, type ShortN } from "@/lib/extend";
import type { Fit, LibWorkout } from "@/lib/library";
import type { Data, Workout } from "@/lib/types";
import { XIcon } from "./Icons";
import { ProgramCard } from "./ProgramCard";

type Pick = { short: ShortN } | { long: LongW } | null;

export function ExtendSheet({ d, w, fit, onClose }: { d: Data; w: LibWorkout; fit: Fit; onClose: () => void }) {
  const [pick, setPick] = useState<Pick>(null);
  const title = !pick ? "Extend this workout" : "short" in pick ? SHORT.find((x) => x.n === pick.short)!.title : LONG.find((x) => x.w === pick.long)!.title;
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Extend" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>{title}</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        {!pick && <>
          <span className="small muted">Doing it again is how you get better. Pick how far to take it.</span>
          <span className="label">A few days</span>
          <div className="stack-sm">
            {SHORT.map((x) => (
              <button key={x.n} className="pick-row" onClick={() => setPick({ short: x.n })}>
                <span className="grow" style={{ textAlign: "left" }}><b>{x.title}</b><span className="small muted" style={{ display: "block" }}>{x.line}</span></span><span className="muted">›</span>
              </button>
            ))}
          </div>
          <span className="label">A plan, week by week</span>
          <div className="stack-sm">
            {LONG.map((x) => (
              <button key={x.w} className="pick-row" onClick={() => setPick({ long: x.w })}>
                <span className="grow" style={{ textAlign: "left" }}><b>{x.title}</b><span className="small muted" style={{ display: "block" }}>{x.line}</span></span><span className="muted">›</span>
              </button>
            ))}
          </div>
        </>}
        {pick && "short" in pick && <ShortPick w={w} fit={fit} n={pick.short} onClose={onClose} />}
        {pick && "long" in pick && <LongPick d={d} w={w} fit={fit} weeks={pick.long} onClose={onClose} />}
        {pick && <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setPick(null)}>‹ Other lengths</button>}
      </div>
    </div>
  );
}

function ShortPick({ w, fit, n, onClose }: { w: LibWorkout; fit: Fit; n: ShortN; onClose: () => void }) {
  const today = todayKey();
  const [days, setDays] = useState<string[]>(() => suggestedDays(n, today));
  const [seven, setSeven] = useState<SevenChoice>(RECOMMENDED_SEVEN);
  const [added, setAdded] = useState<Workout[] | null>(null);
  const slots = shortSlots(w, fit, n, seven);
  const two = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const sorted = [...days].sort();
  const toggle = (k: string) => setDays(days.includes(k) ? days.filter((x) => x !== k) : days.length < n ? [...days, k] : days);
  const recommended = days.join() === suggestedDays(n, today).join();
  if (added) return (
    <div className="stack-sm">
      <b>On your calendar ✓</b>
      {added.map((x) => <Link key={x.id} href={`/workout/${x.id}`} className="between pt-row" onClick={onClose}><span><b>{x.name}</b><span className="small muted" style={{ display: "block" }}>{shortDate(x.date)}</span></span><span className="muted">›</span></Link>)}
      <span className="small muted">Each day is its own workout you can change or move.</span>
    </div>
  );
  return (
    <div className="stack-sm">
      <span className="label">Pick {n} day{n === 1 ? "" : "s"} <span className="muted">· {days.length} of {n}</span></span>
      <div className="ext-days" role="group" aria-label="Days">
        {two.map((k) => {
          const dt = new Date(`${k}T12:00:00`);
          return (
            <button key={k} className={days.includes(k) ? "on" : ""} aria-pressed={days.includes(k)} onClick={() => toggle(k)}>
              <span>{dt.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2)}</span><b>{dt.getDate()}</b>
            </button>
          );
        })}
      </div>
      {recommended
        ? <span className="small muted"><b className="accent">Giddit recommends</b> these days{n <= 3 ? ": a day of rest between, so you come back fresh." : "."} Tap to change.</span>
        : <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setDays(suggestedDays(n, today))}>Use Giddit&apos;s days</button>}
      {n === 7 && (
        <div className="stack-sm">
          <span className="small"><b className="accent">Giddit recommends</b> 5 training days, 1 recovery day and 1 rest day. Change it if you like:</span>
          <div className="seg full" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <button className={seven.recovery === "recovery" ? "on" : ""} onClick={() => setSeven({ ...seven, recovery: "recovery" })}>Recovery day</button>
            <button className={seven.recovery === "workout" ? "on" : ""} onClick={() => setSeven({ ...seven, recovery: "workout" })}>Workout instead</button>
          </div>
          <div className="seg full" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <button className={seven.rest === "rest" ? "on" : ""} onClick={() => setSeven({ ...seven, rest: "rest" })}>Rest day</button>
            <button className={seven.rest === "workout" ? "on" : ""} onClick={() => setSeven({ ...seven, rest: "workout" })}>Workout instead</button>
          </div>
        </div>
      )}
      <div className="card" style={{ gap: 0, padding: "4px 12px" }}>
        {slots.map((s, i) => (
          <div key={i} className="ext-slot">
            <span className="ext-n">{sorted[i] ? shortDate(sorted[i]).replace(/,.*$/, "") : `Day ${i + 1}`}</span>
            <span className="grow">
              {s.w ? <Link className="link" href={`/workout/browse/${s.w.key}`} onClick={onClose}><b>{s.w.name}</b></Link> : <b>Rest</b>}
              {s.kind === "recovery" && <span className="small muted"> · recovery</span>}
              <span className="small muted" style={{ display: "block" }}>{s.why}</span>
            </span>
          </div>
        ))}
      </div>
      <button className="btn primary" disabled={days.length !== n} onClick={() => setAdded(addShort(slots, days, fit))}>
        {days.length === n ? `Put ${slots.filter((s) => s.w).length === 1 ? "it" : `these ${slots.filter((s) => s.w).length}`} on my calendar` : `Pick ${n - days.length} more day${n - days.length === 1 ? "" : "s"}`}
      </button>
    </div>
  );
}

function LongPick({ d, w, fit, weeks, onClose }: { d: Data; w: LibWorkout; fit: Fit; weeks: LongW; onClose: () => void }) {
  const [per, setPer] = useState(RECOMMENDED_PER_WEEK);
  const [started, setStarted] = useState<string | undefined>();
  const p = longPlan(w, fit, weeks, per);
  return (
    <div className="stack-sm">
      <span className="label">Days a week</span>
      <div className="seg full" style={{ gridTemplateColumns: "repeat(5, 1fr)" }} role="radiogroup" aria-label="Days a week">
        {[2, 3, 4, 5, 6].map((n) => <button key={n} role="radio" aria-checked={per === n} className={per === n ? "on" : ""} onClick={() => setPer(n)}>{n}</button>)}
      </div>
      <span className="small muted">{per === RECOMMENDED_PER_WEEK ? <><b className="accent">Giddit recommends</b> 3 days a week to start: enough to grow, with rest days between.</> : "You can change this any time."}</span>
      <ProgramCard d={d} p={p} startedId={started} onStarted={setStarted} onDone={onClose} />
    </div>
  );
}
