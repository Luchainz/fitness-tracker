"use client";

import Link from "next/link";
import { useState } from "react";
import { DayList } from "@/components/DayList";
import { Logo, Screen } from "@/components/Chrome";
import { GoalCard } from "@/components/GoalCard";
import { MonthGrid } from "@/components/MonthGrid";
import { AccountLink, SentToYou } from "@/components/SentToYou";
import { MONTHS, todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

// Home (3.1): logo, account, the calendar card with tap-a-day, Sent to you (signed in), My goals, Learn.
export default function Home() {
  return <Screen>{(d) => <HomeBody d={d} />}</Screen>;
}

function HomeBody({ d }: { d: Data }) {
  const now = new Date();
  const [selected, setSelected] = useState(todayKey());
  const y = now.getFullYear();
  const m = now.getMonth();
  const prefix = `${y}-${String(m + 1).padStart(2, "0")}`;
  const doneThisMonth = new Set(
    Object.values(d.workouts).filter((w) => w.status === "completed" && w.date.startsWith(prefix)).map((w) => w.date),
  ).size;
  const initial = (d.profile?.firstName[0] ?? "?").toUpperCase();
  const active = Object.values(d.workouts).find((w) => w.status === "in_progress" || w.status === "paused");

  return (
    <>
      <div className="between">
        <Logo />
        <AccountLink initial={initial} />
      </div>

      {active && (
        <Link href={`/workout/${active.id}`} className="card featured">
          <span className="label accent">{active.status === "paused" ? "Paused" : "In progress"}</span>
          <span className="between"><span className="card-title">{active.name || "Workout"}</span><span className="link">Continue ›</span></span>
        </Link>
      )}

      <section className="card" aria-label="Calendar">
        <div className="between">
          <h2 className="h2">{MONTHS[m]}</h2>
          <Link href="/calendar" className="small muted">{doneThisMonth} done · <span className="accent">Open calendar ›</span></Link>
        </div>
        <MonthGrid d={d} year={y} month={m} selected={selected} onSelect={setSelected} />
        <div className="legend">
          <span><i style={{ background: "var(--accent)" }} />Done</span>
          <span><i style={{ boxShadow: "inset 0 0 0 2px var(--accent)" }} />Coming up</span>
          <span>Tap a day</span>
        </div>
        <div style={{ borderTop: "1px solid var(--divider)", paddingTop: 12 }}>
          <DayList d={d} date={selected} />
        </div>
      </section>

      <SentToYou />

      <section className="stack-sm" aria-label="My goals">
        <div className="between">
          <span className="label">My goals</span>
          <span className="small"><Link className="link" href="/goals">+ New goal</Link> <span className="muted">·</span> <Link className="link" href="/goals">See all</Link></span>
        </div>
        {d.weightGoal && (
          <Link href="/goals/weight" className="card">
            <span className="label">Weight</span>
            <span className="between"><b>{d.weightGoal.startLb} → {d.weightGoal.targetLb} lb</b><span className="link">Open ›</span></span>
          </Link>
        )}
        {d.goals.filter((g) => g.type === "strength").slice(0, 1).map((g) => <GoalCard key={g.id} d={d} g={g} compact />)}
        {!d.weightGoal && d.goals.length === 0 && (
          <Link href="/goals" className="card" style={{ border: "2px dashed var(--surface-3)", background: "transparent" }}>
            <span className="small muted">Set a strength, weight or fitness goal, and track it here.</span>
          </Link>
        )}
      </section>

      <Link href="/learn" className="card" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3V4z" /><path d="M5 17a3 3 0 013-3h10" /></svg>
        <span className="grow">
          <b>Learn</b>
          <span className="small muted" style={{ display: "block" }}>
            {d.learn.read.length ? `${d.learn.read.length} of 27 lessons read · keep going` : "New to the gym? 7 short lessons to start. All free."}
          </span>
        </span>
        <span className="link">›</span>
      </Link>

      {Object.keys(d.workouts).length === 0 && (
        <p className="small muted" style={{ margin: 0 }}>
          Nothing logged yet. Build a workout in the Workout tab; it shows here as Coming up, then Done.
        </p>
      )}
    </>
  );
}
