"use client";


import { giddOn } from "@/lib/helpWith";
import { wants } from "@/lib/helpWith";
import { TourButton } from "@/components/Tour";

// Train (owner, Dec 12): today's workout if one's planned. If not, Giddit greets you like the trainer you walked up to
// at the gym ("what are we working on?") with a few one-tap starters, and the do-it-yourself picks sit right under
// him, just as easy. Giddit folds away for people who'd rather not talk to him. Runs moved to Workouts > Running.
import { AppHeader } from "@/components/Brand";
import Link from "next/link";
import { Suspense } from "react";
import { TodayCard } from "@/components/TodayCard";
import { Screen } from "@/components/Chrome";
import { GidTop, useGidFold } from "@/components/GidCoach";
import { openAssistant } from "@/components/Assistant";
import { todayKey } from "@/lib/dates";
import { sortedWorkouts } from "@/lib/workouts";
import type { Data } from "@/lib/types";
import { SuggestRow } from "@/components/Suggest";
import { hidden, nextUp } from "@/lib/suggest";

export default function Train() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const active = d.programs.find((p) => p.status === "active");
  const today = todayKey();
  const all = sortedWorkouts(d);
  const anyToday = all.some((w) => w.date === today && w.status !== "incomplete");
  return (
    <>
      <AppHeader d={d} />
      <div className="stack-sm" style={{ gap: 2 }}>
        <h1 className="title">Train <TourButton page="train" /></h1>
        {anyToday && <span className="small muted">Today&apos;s workout is ready.</span>}
      </div>
      {anyToday ? <TodayCard d={d} all={all} today={today} /> : <>
        {giddOn(d) && <GidFloor d={d} />}
        <NextUp d={d} />
        <div className="train-own" aria-label="Do it yourself">
          <Link href="/workout"><b>Pick a workout</b><span className="small muted">By level or body part</span></Link>
          <Link href="/workout/new"><b>Build my own</b><span className="small muted">Choose the moves</span></Link>
        </div>
        <GoAgain d={d} />
      </>}
      {active && <Link className="link small" href="/progress">Following {active.name} ›</Link>}
    </>
  );
}

/** What to train next from your own pattern (only when it makes sense). */
function NextUp({ d }: { d: Data }) {
  const s = nextUp(d);
  return s && wants(d, "tips") && !hidden(d, s.key) ? <SuggestRow s={s} /> : null;
}

/** Giddit on the gym floor (owner, Dec 12): a short hello, then starters for people who'd rather tap than talk. Each one
 *  opens the chat and asks him; he follows up (today or the week, how long, reps, timed, equipment). */
const STARTERS: [string, string][] = [
  ["Build today's workout", "Build me a workout for today. Ask me what I feel like and how long I've got."],
  ["Quick, 20 minutes", "I only have 20 minutes today. Build me something good."],
  ["Plan my week", "Help me plan workouts for this week."],
  ["Missing equipment", "The gym's busy or I don't have some equipment. Help me swap moves for what I have."],
];

function GidFloor({ d }: { d: Data }) {
  const [folded, toggle] = useGidFold("train");
  const first = d.profile?.firstName?.trim();
  const say = `Hey${first ? ` ${first}` : ""}! What are we working on today?`;
  return (
    <section className={`card gid-card ${folded ? "folded" : ""}`} aria-label="Giddit, your trainer">
      <GidTop folded={folded} onToggle={toggle} line={say} />
      {!folded && <>
        <p className="gid-say">{say} Tell me how long you&apos;ve got and what you feel like, and I&apos;ll set it up.</p>
        <div className="gid-starts">
          {STARTERS.map(([label, ask]) => <button key={label} className="chip" onClick={() => openAssistant(ask, false, true)}>{label}</button>)}
        </div>
        <button className="gid-talk" onClick={() => openAssistant()}>
          <span className="grow">Talk to Giddit…</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
        </button>
      </>}
    </section>
  );
}

/** Nothing planned today (owner, Dec 12, instead of a "today's pick"): your last few workouts, one tap to go again. */
function GoAgain({ d }: { d: Data }) {
  const seen = new Set<string>();
  const last = sortedWorkouts(d).filter((w) => w.status === "completed").reverse()
    .filter((w) => { const k = (w.name || "").toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
  if (!last.length) return null;
  return (
    <section className="card" style={{ gap: 0 }} aria-label="Go again">
      <span className="sec-label" style={{ paddingBottom: 6 }}>Go again</span>
      {last.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="set-row saved-link">
          <span className="grow"><b style={{ display: "block" }}>{w.name || "Workout"}</b><span className="small muted">{[...new Set(w.blocks.map((b) => b.part))].join(" · ")} · last {new Date(`${w.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></span>
          <span aria-hidden>›</span>
        </Link>
      ))}
    </section>
  );
}
