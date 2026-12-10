"use client";

import { CalendarView } from "@/components/CalendarView";
import Link from "next/link";
import { useState } from "react";
import { Screen } from "@/components/Chrome";
import { MuscleHeat, StrengthSnapshot, WeekCard } from "@/components/ProgressCards";
import { shortDate, todayKey } from "@/lib/dates";
import { loggedExercises, records, setsPerPart } from "@/lib/progress";
import type { Data } from "@/lib/types";
import { streaks } from "@/lib/achievements";
import { reportMonths } from "@/lib/report";
import { Thumb, Viewer } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import type { MediaMeta } from "@/lib/types";

// Progress (3.7, redone Dec 10 by the owner): This week (ring, compared with last week, streak, day bars), the
// calendar, Goals · Badges · Report, Strength (your top lifts; tap one for its chart), Muscles worked (heat map),
// progress photos and new personal records. All from saved sets.
export default function Progress() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}


function Body({ d }: { d: Data }) {
  const today = todayKey();
  const month = today.slice(0, 7);
  const logged = loggedExercises(d);
  const recs = records(d);
  const recsThisMonth = recs.filter((r) => r.date.startsWith(month)).reverse();

  if (logged.length === 0 && setsPerPart(d, month).length === 0 && !Object.values(d.workouts).some((w) => w.status === "completed")) {
    return (
      <>
        <h1 className="title">Progress</h1>
        <WeekCard d={d} />
        <CalendarView d={d} embedded />
        <Hub d={d} />
        <ProgressPhotos d={d} />
        <section className="card">
          <span className="card-title">Nothing to chart yet</span>
          <span className="muted small">Finish a workout with weights or reps checked off. Your lifts, muscles and records fill in from there.</span>
          <Link className="btn primary" href="/workout/new">Build a workout</Link>
        </section>
      </>
    );
  }

  return (
    <>
      <h1 className="title">Progress</h1>
      <WeekCard d={d} />
      <CalendarView d={d} embedded />
      <Hub d={d} />
      <StrengthSnapshot d={d} />
      <MuscleHeat d={d} />
      <ProgressPhotos d={d} />

      <section className="card">
        <div className="between">
          <span className="card-title">New personal records</span>
          <span className="small accent">{recsThisMonth.length} this month</span>
        </div>
        {recsThisMonth.length === 0 && <span className="small muted">Lift more weight, or do more reps on a bodyweight move, than ever before and it shows here.</span>}
        {recsThisMonth.map((r) => (
          <Link key={r.workoutId + r.exerciseId} href={`/day/${r.workoutId}`} className="between list-row">
            <span>{r.name}<span className="small muted" style={{ display: "block" }}>{shortDate(r.date)}</span></span>
            <b>{r.text}</b>
          </Link>
        ))}
      </section>
    </>
  );
}

function Hub({ d }: { d: Data }) {
  const today = todayKey();
  const streak = streaks(d, today).now;
  const goals = d.goals.length + (d.weightGoal ? 1 : 0);
  const lastMonth = reportMonths(d).filter((m) => m < today.slice(0, 7)).pop();
  const tiles = [
    { href: "/goals", name: "Goals", sub: goals ? `${goals} set` : "Set one", emoji: "🎯" },
    { href: "/achievements", name: "Badges", sub: streak ? `${streak}-day streak` : "Streaks", emoji: "🏅" },
    { href: lastMonth ? `/report?m=${lastMonth}` : "/report", name: "Report", sub: "Your month", emoji: "📊" },
  ];
  return (
    <div className="hub-tiles">
      {tiles.map((t) => (
        <Link key={t.name} href={t.href} className="hub-tile">
          <span aria-hidden style={{ fontSize: 24 }}>{t.emoji}</span>
          <b>{t.name}</b>
          <span className="small muted">{t.sub}</span>
        </Link>
      ))}
    </div>
  );
}

/** Progress photos and videos, newest first. Only shows once someone has added any: it's optional. */
function ProgressPhotos({ d }: { d: Data }) {
  const all = mediaWhere(d, (m) => m.where === "workout" && m.kind !== "file").reverse();
  const [open, setOpen] = useState<MediaMeta | null>(null);
  if (!all.length) return null;
  return (
    <section className="card">
      <div className="between">
        <span className="card-title">📷 Photos &amp; videos</span>
        <span className="small muted">{all.length} · on this phone</span>
      </div>
      <div className="m-grid">{all.slice(0, 12).map((m) => <Thumb key={m.id} m={m} onOpen={() => setOpen(m)} />)}</div>
      {open && <Viewer m={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
