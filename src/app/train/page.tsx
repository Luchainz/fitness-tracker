"use client";


import { TourButton } from "@/components/Tour";

import { AppHeader } from "@/components/Brand";
import Link from "next/link";
import { Suspense } from "react";
import { TodayCard } from "@/components/TodayCard";
import { Screen } from "@/components/Chrome";
import { useRouter } from "next/navigation";
import { PlayIcon } from "@/components/Icons";
import { addDays, duration, todayKey } from "@/lib/dates";
import { countExercises, estimateSeconds, sortedWorkouts } from "@/lib/workouts";
import { materialize, occurrences, type Occurrence } from "@/lib/routines";
import { lookOf } from "@/lib/weekLook";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function Train() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

// The Train tab while nothing is running (owner, Dec 15): "that page is just waiting and it's highlighting what's
// to come." Once a workout starts, the tab goes straight to the live workout. So here: the next workout with one big
// Start, one small line for a plan you're following, or "No workout to preview yet" with two ways in. Nothing else.
function Body({ d }: { d: Data }) {
  const router = useRouter();
  const today = todayKey();
  const all = sortedWorkouts(d);
  const live = all.find((w) => w.status === "in_progress" || w.status === "paused");
  const next = live ? null : nextWorkout(d, today);
  const plan = planLine(d, today);
  const start = () => {
    if (!next) return;
    const id = next.w ? next.w.id : materialize(next.occ!);
    update((x) => { const w = x.workouts[id]; if (w) { w.date = today; w.status = "in_progress"; w.startedAt ??= Date.now(); w.runningSince = Date.now(); } });
    router.push(`/workout/${id}`);
  };
  return (
    <>
      <AppHeader d={d} />
      <h1 className="title">Train <TourButton page="train" /></h1>
      {live ? <TodayCard d={d} all={all} today={today} /> : next ? (
        <section className="train-next" style={{ ["--c" as string]: next.look.color }}>
          <span className="label">{next.date === today ? "Up next · Today" : `Up next · ${dayName(next.date)}`}</span>
          <h2>{next.name}</h2>
          <span className="muted">{next.sub}</span>
          {next.moves.length > 0 && <ul className="tn-moves">{next.moves.slice(0, 4).map((m, i) => <li key={i}>{m}</li>)}{next.moves.length > 4 && <li className="muted">+{next.moves.length - 4} more</li>}</ul>}
          <button className="btn primary block big" onClick={start}><PlayIcon size={18} /> Start</button>
          {next.href && <Link className="link small" href={next.href} style={{ alignSelf: "center" }}>See the workout ›</Link>}
        </section>
      ) : (
        <section className="train-empty">
          <span className="te-ic" aria-hidden><PlayIcon size={26} /></span>
          <h2>No workout to preview yet</h2>
          <p className="muted">Want to start something? Pick a ready-made workout or build one from the exercises you like.</p>
          <div className="row" style={{ gap: 10, alignSelf: "stretch" }}>
            <Link className="btn primary grow" href="/workout">Find a workout</Link>
            <Link className="btn grow" href="/workout/categories">Build my own</Link>
          </div>
        </section>
      )}
      {!live && plan && <Link className="train-plan" href={plan.href}><span className="grow">{plan.text}</span><span aria-hidden>›</span></Link>}
    </>
  );
}

const dayName = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

/** The next planned workout or scheduled one of yours, in the next two weeks. */
function nextWorkout(d: Data, today: string) {
  const to = addDays(today, 14);
  const ws = Object.values(d.workouts).filter((w) => w.status === "planned" && w.date >= today && w.date <= to)
    .map((w) => ({ date: w.date, name: w.name || "Workout", look: lookOf(w.blocks, w.kind, w.name), sub: `${countExercises(w)} exercises · about ${duration(estimateSeconds(w.blocks, w.extras))}`, href: `/workout/${w.id}` as string | null, w, occ: null as Occurrence | null, moves: w.blocks.flatMap((b) => b.exercises.map((e) => e.name)) }));
  const os = occurrences(d, today, to).map((o) => ({ date: o.date, name: o.routine.name, look: lookOf(o.routine.blocks, o.routine.kind, o.routine.name), sub: `${o.routine.blocks.reduce((n, b) => n + b.exercises.length, 0)} exercises · ${o.routine.planDay ? "from your plan" : "one of yours"}`, href: null, w: null, occ: o, moves: o.routine.blocks.flatMap((b) => b.exercises.map((e) => e.name)) }));
  return [...ws, ...os].sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}

/** One small line for a plan you're following: "Day 3 of 12 · Upper body" (owner, Dec 15: highlight it without getting in the way). */
function planLine(d: Data, today: string): { text: string; href: string } | null {
  const run = d.programs.find((p) => p.status === "active");
  if (run) {
    const ws = Object.values(d.workouts).filter((w) => w.programId === run.id).sort((a, b) => a.date.localeCompare(b.date));
    const done = ws.filter((w) => w.status === "completed").length;
    const nx = ws.find((w) => w.status === "planned" && w.date >= today);
    if (ws.length) return { text: `Day ${Math.min(done + 1, ws.length)} of ${ws.length} · ${run.name}${nx?.name ? ` · next: ${nx.name}` : ""}`, href: "/progress" };
  }
  const mp = (d.myPlans ?? []).find((p) => p.startDate && p.startDate <= today);
  if (mp?.startDate) {
    const wk = Math.floor((Date.parse(today) - Date.parse(mp.startDate)) / (7 * 864e5)) + 1;
    if (!mp.weeks || wk <= mp.weeks) return { text: `Week ${wk}${mp.weeks ? ` of ${mp.weeks}` : ""} · ${mp.name}`, href: "/programs/mine" };
  }
  return null;
}

