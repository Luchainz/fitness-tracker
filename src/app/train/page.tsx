"use client";

// Train (owner, Dec 10): the middle button when no workout is running. Today's card first (Start what's planned, or
// Done ✓), then the two ways in: build a workout, or follow a program. Once a workout starts, the middle button is
// all about it (with its timer) until you finish it; then it comes back here.
import Link from "next/link";
import { Gym } from "@/components/GymIcons";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { GetReady } from "@/components/GetReady";
import { Screen } from "@/components/Chrome";
import { ChevronRight } from "@/components/Icons";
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
        <span className="small muted">{anyToday ? "Today's workout is on Home. Or build something else:" : "Nothing planned today. Pick how you want to train."}</span>
      </div>
      <GetReady d={d} start={ready} />
      <Link href="/workout/new" className="train-card build">
        <span className="add-big-plus lift" aria-hidden><Gym name="dumbbell" size={28} /></span>
        <span className="grow"><b>Build a workout</b><span className="small" style={{ display: "block", opacity: .8 }}>Let me pick the moves, pick them yourself, or start from a past one.</span></span>
        <ChevronRight />
      </Link>
      <Link href="/programs" className="train-card">
        <span className="train-card-ic" aria-hidden>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19h16M5 15l4-5 4 3 6-7" /></svg>
        </span>
        <span className="grow"><b>Programs</b><span className="small muted" style={{ display: "block" }}>{active ? `Following ${active.name}. ` : ""}2–4 week plans that level up each week.</span></span>
        <ChevronRight />
      </Link>
    </>
  );
}
