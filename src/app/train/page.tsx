"use client";

// Train (owner, Dec 10): the middle button when no workout is running. Today's card first (Start what's planned, or
// Done ✓), then the two ways in: build a workout, or follow a program. Once a workout starts, the middle button is
// all about it (with its timer) until you finish it; then it comes back here.
import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { GetReady } from "@/components/GetReady";
import { TodayCard } from "@/components/TodayCard";
import { TrainChoices } from "@/components/TrainChoices";
import { Screen } from "@/components/Chrome";
import { todayKey } from "@/lib/dates";
import { sortedWorkouts } from "@/lib/workouts";
import type { Data } from "@/lib/types";

export default function Train() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const ready = useSearchParams().get("ready") as "watch" | "audio" | null;
  const active = d.programs.find((p) => p.status === "active");
  const today = todayKey();
  const all = sortedWorkouts(d);
  const anyToday = all.some((w) => w.date === today && w.status !== "incomplete");
  return (
    <>
      <div className="stack-sm" style={{ gap: 2 }}>
        <h1 className="title">Train</h1>
        <span className="small muted">{anyToday ? "Today's workout is ready. Or pick something else below." : "Nothing planned today. Pick how you want to train."}</span>
      </div>
      {/* Today's workout first, right here (owner, Dec 10: Train shouldn't send you back to Home to start it). */}
      <TodayCard d={d} all={all} today={today} />
      <GetReady d={d} start={ready} />
      {/* The same four choices as + on Home, same names and icons. */}
      <section className="stack-sm">
        <span className="label">{anyToday ? "Or train something else" : "How do you want to train?"}</span>
        <TrainChoices program subs />
        {active && <Link className="link small" href="/programs">Following {active.name} ›</Link>}
      </section>
    </>
  );
}
