"use client";

import Link from "next/link";
import { useState } from "react";
import { Screen } from "@/components/Chrome";
import { CalendarIcon, CheckIcon, PlusIcon, SearchIcon, TimerIcon } from "@/components/Icons";
import { shortDate, todayKey } from "@/lib/dates";
import type { Data, Workout } from "@/lib/types";
import { STATUS_TEXT, countExercises, countSets, sortedWorkouts } from "@/lib/workouts";

// Workout tab (3.4), stage 1: + New, search, and Your workouts (Scheduled / Completed). Programs, Saved, Made by me
// and Browse by kind come in later stages.
export default function WorkoutTab() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

type Tile = "scheduled" | "completed";

function Body({ d }: { d: Data }) {
  const all = sortedWorkouts(d);
  const today = todayKey();
  const active = all.filter((w) => w.status === "in_progress" || w.status === "paused");
  const scheduled = all.filter((w) => w.status === "planned").sort((a, b) => (a.date < b.date ? -1 : 1));
  const completed = all.filter((w) => w.status === "completed" || w.status === "incomplete").reverse();
  const [tile, setTile] = useState<Tile>(scheduled.length || !completed.length ? "scheduled" : "completed");
  const [showAll, setShowAll] = useState(false);
  const list = tile === "scheduled" ? scheduled : completed;
  const shown = showAll ? list : list.slice(0, 3);

  return (
    <>
      <div className="between">
        <h1 className="title">Workout</h1>
        <div className="row">
          <Link className="icon-btn" href="/exercises" aria-label="Search exercises"><SearchIcon /></Link>
          <Link className="btn primary small" href="/workout/new"><PlusIcon size={18} /> New</Link>
        </div>
      </div>

      {active.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="card featured">
          <span className="label accent">{STATUS_TEXT[w.status]}</span>
          <span className="between"><span className="card-title">{w.name}</span><span className="link">Continue ›</span></span>
        </Link>
      ))}

      <section className="stack-sm">
        <span className="label">Your workouts</span>
        <div className="row" style={{ gap: 10 }}>
          {([
            { k: "scheduled", name: "Scheduled", n: scheduled.length, Icon: TimerIcon },
            { k: "completed", name: "Completed", n: completed.length, Icon: CheckIcon },
          ] as const).map(({ k, name, n, Icon }) => (
            <button
              key={k}
              className="card grow"
              style={{ alignItems: "flex-start", gap: 6, border: tile === k ? "1px solid var(--accent)" : "1px solid transparent", textAlign: "left" }}
              aria-pressed={tile === k}
              onClick={() => { setTile(k); setShowAll(false); }}
            >
              <span className={tile === k ? "accent" : "muted"}><Icon size={20} /></span>
              <span style={{ fontWeight: 600 }}>{name}</span>
              <span className="small muted">{n}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card" style={{ gap: 0 }}>
        {shown.length === 0 && (
          <span className="muted small">
            {tile === "scheduled"
              ? "Nothing scheduled. Press + New and pick a day to plan a workout."
              : "No finished workouts yet. Start one, check off your sets, and press Finish."}
          </span>
        )}
        {shown.map((w) => <WorkoutRow key={w.id} w={w} today={today} />)}
        {list.length > 3 && !showAll && (
          <button className="link" style={{ paddingTop: 10, alignSelf: "flex-start" }} onClick={() => setShowAll(true)}>Show all {list.length}</button>
        )}
      </section>

      <Link href="/exercises" className="card">
        <span className="between"><span className="card-title">Exercise library</span><span className="link">Open ›</span></span>
        <span className="small muted">87 starter exercises with how-to steps. Pick some and add them to a new workout.</span>
      </Link>
    </>
  );
}

function WorkoutRow({ w, today }: { w: Workout; today: string }) {
  const sub = `${shortDate(w.date)}${w.date === today ? " · Today" : ""} · ${countExercises(w)} ex · ${countSets(w)} sets`;
  const done = w.status === "completed" || w.status === "incomplete";
  return (
    <div className="list-row">
      <span className="muted"><CalendarIcon size={18} /></span>
      <div className="grow">
        <Link href={done ? `/day/${w.id}` : `/workout/${w.id}`} style={{ fontWeight: 600 }}>{w.name}</Link>
        <div className="small muted">{sub}{w.status === "incomplete" ? " · Incomplete" : ""}</div>
      </div>
      {done ? (
        <Link className="btn tiny" href={`/workout/new?from=${w.id}`}>Do again</Link>
      ) : (
        <Link className="btn tiny primary" href={`/workout/${w.id}`}>{w.date === today ? "Start" : "Open"}</Link>
      )}
    </div>
  );
}
