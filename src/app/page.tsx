"use client";

import Link from "next/link";
import { useState } from "react";
import { DayList } from "@/components/DayList";
import { Logo, Screen } from "@/components/Chrome";
import { MonthGrid } from "@/components/MonthGrid";
import { MONTHS, todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

// Home (3.1), stage 1: logo, avatar, the calendar card with tap-a-day. Sent to you, My goals and Learn come in
// later stages.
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
        <Link href="/welcome" className="avatar" aria-label="My profile">{initial}</Link>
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

      {Object.keys(d.workouts).length === 0 && (
        <p className="small muted" style={{ margin: 0 }}>
          Nothing logged yet. Build a workout in the Workout tab; it shows here as Coming up, then Done.
        </p>
      )}
    </>
  );
}
