"use client";

// Today's card (Home 3.1, and the Train page since Dec 10): a workout in progress → Continue; planned today → Start;
// a routine today → Open; done today → Done ✓ and Do this again; nothing on today → no card.
import { WaterNudge } from "./workout/FeelCheck";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RepeatIcon } from "@/components/Icons";
import { RepeatSheet } from "@/components/RepeatSheet";
import { duration } from "@/lib/dates";
import { materialize, occurrences } from "@/lib/routines";
import { update } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { countExercises, countSets, elapsedSeconds, estimateSeconds } from "@/lib/workouts";

/** The one big card at the top of Home. */
export function TodayCard({ d, all, today }: { d: Data; all: Workout[]; today: string }) {
  const router = useRouter();
  const [repeating, setRepeating] = useState<Workout | null>(null);
  const active = all.find((w) => w.status === "in_progress" || w.status === "paused");
  const plannedToday = all.filter((w) => w.date === today && w.status === "planned");
  const routinesToday = occurrences(d, today, today);
  const doneToday = all.filter((w) => w.date === today && (w.status === "completed" || w.status === "incomplete"));

  const startPlanned = (w: Workout) => {
    update((dd) => {
      const x = dd.workouts[w.id];
      if (!x) return;
      x.status = "in_progress"; x.startedAt ??= Date.now(); x.runningSince = Date.now();
    });
    router.push(`/workout/${w.id}`);
  };

  // 1. In progress
  if (active) {
    const done = active.blocks.reduce((n, b) => n + b.exercises.reduce((m, e) => m + e.sets.filter((s) => s.done).length, 0), 0);
    return (
      <section className="today-card">
        <span className="label accent">{active.status === "paused" ? "Paused" : "In progress"}</span>
        <h2 className="today-name">{active.name || "Workout"}</h2>
        <span className="muted">{done} of {countSets(active)} sets done · {duration(elapsedSeconds(active))} so far</span>
        <Link href={`/workout/${active.id}`} className="btn primary block big">Continue</Link>
      </section>
    );
  }

  // 2. Planned for today
  const next = plannedToday[0];
  if (next || routinesToday.length) {
    const more = plannedToday.length + routinesToday.length - 1;
    if (!next) {
      const o = routinesToday[0];
      return (
        <section className="today-card">
          <span className="label accent">Today&apos;s workout</span>
          <h2 className="today-name">{o.routine.name}</h2>
          <span className="muted">My routine{o.routine.kind ? ` · ${o.routine.kind}` : ""}</span>
          <button className="btn primary block big" onClick={() => router.push(`/workout/${materialize(o)}`)}>Open</button>
        </section>
      );
    }
    const names = next.blocks.flatMap((b) => b.exercises.map((e) => e.name));
    return (
      <>
      <section className="today-card">
        <span className="label accent">Today&apos;s workout</span>
        <h2 className="today-name">{next.name || "Workout"}</h2>
        <span className="muted">{countExercises(next)} exercises · about {duration(estimateSeconds(next.blocks, next.extras))}{next.kind ? ` · ${next.kind}` : ""}</span>
        {names.length > 0 && <span className="small faint">{names.slice(0, 3).join(" · ")}{names.length > 3 ? ` · +${names.length - 3} more` : ""}</span>}
        <div className="row" style={{ gap: 10 }}>
          <Link href={`/workout/${next.id}`} className="btn grow">View &amp; edit</Link>
          <button className="btn primary grow big" onClick={() => startPlanned(next)}>Start</button>
        </div>
        {more > 0 && <Link className="link small" href="/progress">+{more} more planned today ›</Link>}
      </section>
      <WaterNudge d={d} w={next} />
      </>
    );
  }

  // 3. Done today
  if (doneToday.length) {
    const w = doneToday[doneToday.length - 1];
    return (
      <section className="today-card done">
        <span className="label accent">Done today ✓</span>
        <h2 className="today-name">{w.name || "Workout"}</h2>
        <span className="muted">{countSets(w, true)} sets · {duration(elapsedSeconds(w))}. Nice work. Rest up or stretch.</span>
        <div className="row" style={{ gap: 10 }}>
          <Link href={`/day/${w.id}`} className="btn grow">Summary</Link>
          <button className="btn primary grow" onClick={() => setRepeating(w)}><RepeatIcon size={16} /> Do this again</button>
        </div>
        {repeating && <RepeatSheet d={d} w={repeating} onClose={() => setRepeating(null)} />}
      </section>
    );
  }

  // 4. Nothing on today: no card (owner, Dec 10). The quick buttons under it are the ways in.
  return null;
}

