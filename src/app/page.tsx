"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo, Screen } from "@/components/Chrome";
import { ActivityCard, AlmostThere, ExploreGrid, ForYouToday, FriendsToday, LearnCard } from "@/components/HomeCards";
import { ChevronRight } from "@/components/Icons";
import { TodayCard } from "@/components/TodayCard";
import { RepeatSheet } from "@/components/RepeatSheet";
import { AccountLink } from "@/components/SentToYou";
import { WeekStrip } from "@/components/MonthGrid";
import { DayList } from "@/components/DayList";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { materialize, occurrences } from "@/lib/routines";
import { update } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { countExercises, countSets, elapsedSeconds, estimateSeconds, sortedWorkouts } from "@/lib/workouts";

// Home (3.1, changed Dec 10 by the owner): the week's 7 days at the top (tap to drop down what's coming up, or tap a
// day to see it), then the one focal card, "what am I doing today?", then Your workouts as a tile grid. A workout in progress → Continue. One planned
// today → Start. Done today → Done ✓ and Do this again. Nothing on today → no card (Today's pick removed Dec 10).
// Under it: Build workout (one builder, Dec 10; Repeat is on the Today card and in the builder's Start from…). Then goals.
export default function Home() {
  return <Screen>{(d) => <HomeBody d={d} />}</Screen>;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function HomeBody({ d }: { d: Data }) {
  const today = todayKey();
  const initial = (d.profile?.firstName[0] ?? "?").toUpperCase();
  const first = d.profile?.firstName?.trim();
  const all = sortedWorkouts(d);

  const [weekOpen, setWeekOpen] = useState<boolean | null>(null);
  const [day, setDay] = useState<string | null>(null);
  // Coming up: planned workouts and scheduled routines in the next 7 days.
  const coming = [
    ...all.filter((w) => w.status === "planned" && w.date > today).map((w) => ({ key: w.id, date: w.date, name: w.name || "Workout", sub: `${countExercises(w)} exercises · about ${duration(estimateSeconds(w.blocks, w.extras))}`, href: `/workout/${w.id}` as string | null, occ: null as null | ReturnType<typeof occurrences>[number] })),
    ...occurrences(d, addDays(today, 1), addDays(today, 7)).map((o) => ({ key: `${o.schedule.id}-${o.date}`, date: o.date, name: o.routine.name, sub: "My routine", href: null, occ: o })),
  ].filter((c) => c.date <= addDays(today, 7)).sort((a, b) => a.date.localeCompare(b.date));

  // What's coming up shows by default when there is something (owner, Dec 10: the week first).
  const weekShown = weekOpen ?? coming.length > 0;
  return (
    <>
      <div className="between">
        <Logo />
        <AccountLink initial={initial} />
      </div>

      <div className="stack-sm" style={{ gap: 2 }}>
        <span className="label">{WEEKDAY[new Date(`${today}T12:00:00`).getDay()]}, {shortDate(today).replace(/^\w+, /, "")}</span>
        <h1 className="title" style={{ fontSize: 28 }}>{greeting()}{first ? `, ${first}` : ""}</h1>
      </div>

      <section className="card week-card" aria-label="This week">
        <WeekStrip d={d} selected={day} onSelect={(k) => { setDay(day === k ? null : k); setWeekOpen(true); }} />
        <div className="row" style={{ gap: 8 }}>
          <button className="week-toggle grow" onClick={() => { setWeekOpen(!weekShown); setDay(null); }} aria-expanded={weekShown}>
            <span>{coming.length ? <><b>{coming.length} coming up</b> in the next 7 days</> : "Nothing planned in the next 7 days"}</span>
            <span aria-hidden style={{ transform: weekShown ? "rotate(180deg)" : undefined, transition: "transform .15s" }}>▾</span>
          </button>
          <Link className="week-add" href={day && day >= today ? `/workout/new?date=${day}` : "/workout/new"} aria-label="Add a workout to your week">+ Add</Link>
        </div>
        {weekShown && (day ? <DayList d={d} date={day} /> : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {coming.map((c) => <ComingRow key={c.key} c={c} />)}
            <div className="between" style={{ paddingTop: 10 }}>
              <span />
              <Link className="link small" href="/progress">Full calendar ›</Link>
            </div>
          </div>
        ))}
      </section>

      <TodayCard d={d} all={all} today={today} />

      <AlmostThere d={d} />

      <ActivityCard d={d} />

      <ForYouToday d={d} />

      <FriendsToday />

      <LearnCard d={d} />

      <ExploreGrid d={d} />


    </>
  );
}

type Coming = { key: string; date: string; name: string; sub: string; href: string | null; occ: null | ReturnType<typeof occurrences>[number] };
function ComingRow({ c }: { c: Coming }) {
  const router = useRouter();
  const day = new Date(`${c.date}T12:00:00`);
  const inner = (
    <>
      <span className="coming-day"><b>{day.getDate()}</b><span>{WEEKDAY[day.getDay()].slice(0, 3)}</span></span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</b>
        <span className="small muted">{c.date === addDays(todayKey(), 1) ? "Tomorrow · " : ""}{c.sub}</span>
      </span>
      <ChevronRight />
    </>
  );
  return c.href
    ? <Link href={c.href} className="coming-row">{inner}</Link>
    : <button className="coming-row" onClick={() => router.push(`/workout/${materialize(c.occ!)}`)}>{inner}</button>;
}

