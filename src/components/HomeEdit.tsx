"use client";

// Customize Home (owner, Dec 12): "some people don't care about food, so they can take it off their screen". Home
// shows This week, Today's workout and Fuel & water by default (plus the meal plan when there is one); Edit Home
// switches any of them off and adds extras. Saved with your data, so it follows your account.
import { wants } from "@/lib/helpWith";
import Link from "next/link";
import { update } from "@/lib/store";
import { clock } from "@/lib/dates";
import { runsOf, weekMiles } from "@/lib/run";
import type { Data } from "@/lib/types";
import { XIcon } from "./Icons";
import { useState } from "react";
import { openAssistant } from "./Assistant";
import { records } from "@/lib/progress";
import { PRESETS } from "@/lib/content/programs";

export const HOME_CARDS: { k: string; name: string; sub: string; on: boolean }[] = [
  { k: "week", name: "This week", sub: "Your 7 days and what's coming up", on: true },
  { k: "today", name: "Today's workout", sub: "Start, continue or see what you did", on: true },
  { k: "fuel", name: "Fuel & water", sub: "Calories and protein left, water (Gid covers this up top)", on: false },
  { k: "meals", name: "Meal plan", sub: "Today's meals, when you have a plan", on: true },
  { k: "goals", name: "Plan my goals", sub: "Tick your goals; Gid builds the plan (hides once you have one)", on: true },
  { k: "try", name: "Try a plan", sub: "A ready-made plan picked for you (hides once you have one)", on: false },
  { k: "program", name: "Program progress", sub: "Where you are in your plan", on: false },
  { k: "weight", name: "Weight goal", sub: "Your weigh-ins and goal", on: false },
  { k: "runs", name: "Runs", sub: "Miles this week and your last run", on: false },
  { k: "journal", name: "Journal", sub: "A quick \"how did today go?\"", on: false },
  { k: "records", name: "Best lifts", sub: "Your newest personal record", on: false },
  { k: "saved", name: "Saved", sub: "Workouts and moves you bookmarked", on: false },
  { k: "learn", name: "Learn", sub: "Short lessons: form, food, recovery", on: false },
];

// Cards about something you switched off (Settings → What do you want help with?) stay hidden.
const OFF: Record<string, (d: Data) => boolean> = { fuel: (d) => !wants(d, "food") && !wants(d, "water"), meals: (d) => !wants(d, "food") };
export const homeCards = (d: Data) => (d.homeCards ?? HOME_CARDS.filter((c) => c.on).map((c) => c.k)).filter((k) => !OFF[k]?.(d));

export function HomeEditSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const on = homeCards(d);
  const flip = (k: string) => update((x) => { const cur = x.homeCards ?? HOME_CARDS.filter((c) => c.on).map((c) => c.k); x.homeCards = cur.includes(k) ? cur.filter((c) => c !== k) : [...cur, k]; });
  const row = (c: (typeof HOME_CARDS)[number]) => (
    <div key={c.k} className="switch-row">
      <span><b>{c.name}</b><span className="small muted" style={{ display: "block" }}>{c.sub}</span></span>
      <button role="switch" aria-checked={on.includes(c.k)} aria-label={`Show ${c.name} on Home`} className={`switch ${on.includes(c.k) ? "on" : ""}`} onClick={() => flip(c.k)}><i /></button>
    </div>
  );
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Edit Home" onClick={(e) => e.stopPropagation()}>
        <div className="between"><h2 className="h2" style={{ margin: 0 }}>Edit Home</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></div>
        <span className="small muted">Show only what you use. Everything else is still in the app.</span>
        <span className="sec-label">On your Home</span>
        {HOME_CARDS.filter((c) => on.includes(c.k)).map(row)}
        {HOME_CARDS.some((c) => !on.includes(c.k)) && <span className="sec-label">+ Add a card</span>}
        {HOME_CARDS.filter((c) => !on.includes(c.k)).map(row)}
        <button className="btn primary block" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

/** Runs card: miles this week and the last run. */
export function RunsCard({ d }: { d: Data }) {
  const last = runsOf(d)[0];
  return (
    <Link href={last ? `/run/${last.id}` : "/run"} className="card home-mini">
      <span className="hm-ic" aria-hidden>🏃</span>
      <span className="grow"><b>{weekMiles(d).toFixed(1)} mi this week</b><span className="small muted">{last ? `Last: ${last.name} · ${last.miles.toFixed(2)} mi · ${clock(Math.round(last.ms / 1000))}` : "No runs yet. Tap to go for one."}</span></span>
      <span aria-hidden>›</span>
    </Link>
  );
}

/** Journal card: a nudge to write today's entry. */
export function JournalCard({ d, today }: { d: Data; today: string }) {
  const e = d.journal[today];
  return (
    <Link href="/journal" className="card home-mini">
      <span className="hm-ic" aria-hidden>📓</span>
      <span className="grow"><b>{e?.notes?.trim() ? "Today's journal" : "How did today go?"}</b><span className="small muted">{e?.notes?.trim() ? e.notes.trim().slice(0, 70) : "Sleep, mood, a note. Takes a minute."}</span></span>
      <span aria-hidden>›</span>
    </Link>
  );
}

/** Goals → a plan (owner, Dec 12): tick what you want, Gid builds it. Any goal, any way of eating (or
 *  none), any length, kept realistic, with an honest note that results depend on the person. */
const GOALS = ["Build muscle", "Lose fat", "Put on weight", "Get stronger", "Move better & stretch", "Run farther or faster", "Train for a sport", "Just get started"];
const FOOD = ["Food plan too", "Workouts only"];
const LENGTHS = ["1 month", "3 months", "6 months", "1 year +"];
export function GoalsCard() {
  const [g, setG] = useState<string[]>([]);
  const [food, setFood] = useState(FOOD[0]);
  const [len, setLen] = useState(LENGTHS[1]);
  const [days, setDays] = useState(3);
  const flip = (x: string) => setG(g.includes(x) ? g.filter((y) => y !== x) : [...g, x]);
  const build = () => openAssistant(`Build me a plan. My goals: ${g.join(", ").toLowerCase()}. ${food === FOOD[0] ? "Help me with food too." : "Workouts only, no food plan."} How long: ${len}. ${days} days a week. Keep it realistic for me.`, false, true);
  return (
    <section className="card goals-card" aria-label="Plan my goals">
      <b className="goals-q">What are you working toward?</b>
      <span className="small muted">Tick what fits and Gid will build your plan.</span>
      <div className="chips">{GOALS.map((x) => <button key={x} className={`chip sq ${g.includes(x) ? "on" : ""}`} aria-pressed={g.includes(x)} onClick={() => flip(x)}>{g.includes(x) && "✓ "}{x}</button>)}</div>
      {g.length > 0 && <>
        <OneOf label="Food" opts={FOOD} v={food} set={setFood} />
        <OneOf label="How long" opts={LENGTHS} v={len} set={setLen} />
        <OneOf label="Days a week" opts={["2", "3", "4", "5"]} v={String(days)} set={(x) => setDays(Number(x))} />
        <button className="btn primary block" onClick={build}>Build my plan</button>
      </>}
      <span className="small faint">No plan can promise results. They come from consistency and discipline, and everyone&apos;s body, genetics and starting point are different.</span>
    </section>
  );
}

function OneOf({ label, opts, v, set }: { label: string; opts: string[]; v: string; set: (x: string) => void }) {
  return (
    <div className="stack-sm" style={{ gap: 6 }}>
      <span className="label">{label}</span>
      <div className="chips" role="radiogroup" aria-label={label}>{opts.map((x) => <button key={x} role="radio" aria-checked={v === x} className={`chip sq ${v === x ? "on" : ""}`} onClick={() => set(x)}>{x}</button>)}</div>
    </div>
  );
}

/** A ready-made plan to try, by where you're starting. */
export function TryPlanCard({ d }: { d: Data }) {
  const i = d.track === "athlete" || d.track === "exp" ? 3 : d.track === "some" || d.profile?.level ? 2 : 0;
  const [name, , days, , weeks] = PRESETS[i];
  return (
    <Link href={`/programs?p=${i}`} className="card home-mini">
      <span className="hm-ic" aria-hidden>📅</span>
      <span className="grow"><span className="small muted">Want to try a plan?</span><b>{name}</b><span className="small muted">{days} days a week · {weeks} {weeks === 1 ? "week" : "weeks"} · see every day before you start</span></span>
      <span aria-hidden>›</span>
    </Link>
  );
}

export function RecordsCard({ d }: { d: Data }) {
  const r = records(d);
  const last = r[r.length - 1];
  return (
    <Link href="/progress" className="card home-mini">
      <span className="hm-ic" aria-hidden>🏆</span>
      <span className="grow"><b>{r.length ? `${r.length} personal record${r.length === 1 ? "" : "s"}` : "No records yet"}</b><span className="small muted">{last ? `Newest: ${last.name} ${last.text}` : "Finish a workout to set your first."}</span></span>
      <span aria-hidden>›</span>
    </Link>
  );
}

export function SavedCard({ d }: { d: Data }) {
  return (
    <Link href="/saved" className="card home-mini">
      <span className="hm-ic" aria-hidden>🔖</span>
      <span className="grow"><b>Saved · {d.saved.length}</b><span className="small muted">{d.saved.length ? "Your bookmarked workouts and moves" : "Tap the bookmark on any workout to keep it here"}</span></span>
      <span aria-hidden>›</span>
    </Link>
  );
}

export function LearnCard() {
  return (
    <Link href="/learn" className="card home-mini">
      <span className="hm-ic" aria-hidden>🎓</span>
      <span className="grow"><b>Learn something today</b><span className="small muted">Short lessons on form, food and recovery</span></span>
      <span aria-hidden>›</span>
    </Link>
  );
}
