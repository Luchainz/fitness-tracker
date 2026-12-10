"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Logo, Screen } from "@/components/Chrome";
import { ActivityCard, AlmostThere, ExploreGrid, ForYouToday, FriendsToday, LearnCard, QuickLog } from "@/components/HomeCards";
import { ChevronRight } from "@/components/Icons";
import { TodayCard } from "@/components/TodayCard";
import { RepeatSheet } from "@/components/RepeatSheet";
import { AccountLink } from "@/components/SentToYou";
import { WeekStrip, weekDays } from "@/components/MonthGrid";
import { AddToDay } from "@/components/AddToDay";
import { DayList } from "@/components/DayList";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { materialize, occurrences } from "@/lib/routines";
import { update } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { STATUS_TEXT, countExercises, countSets, elapsedSeconds, estimateSeconds, sortedWorkouts } from "@/lib/workouts";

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
  // Swipe the week (owner, Dec 10): left for next week, right for last week, as far as you like. ‹ › do the same.
  const [wk, setWk] = useState(0);
  const [slide, setSlide] = useState<"" | "next" | "prev">("");
  const [adding, setAdding] = useState<string | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const go = (n: number) => { setWk(n === 0 ? 0 : wk + n); setSlide(n > 0 ? "next" : n < 0 ? "prev" : ""); setDay(null); };
  const days = weekDays(d, wk);
  const md = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const range = days[0].slice(0, 7) === days[6].slice(0, 7) ? `${md(days[0])} – ${Number(days[6].slice(8))}` : `${md(days[0])} – ${md(days[6])}`;
  const weekName = wk === 0 ? "This week" : wk === 1 ? "Next week" : wk === -1 ? "Last week" : range;
  // Coming up: planned workouts and scheduled routines in the next 7 days.
  const coming = [
    ...all.filter((w) => w.status === "planned" && w.date > today).map((w) => ({ key: w.id, date: w.date, name: w.name || "Workout", sub: `${countExercises(w)} exercises · about ${duration(estimateSeconds(w.blocks, w.extras))}`, href: `/workout/${w.id}` as string | null, occ: null as null | ReturnType<typeof occurrences>[number] })),
    ...occurrences(d, addDays(today, 1), addDays(today, 7)).map((o) => ({ key: `${o.schedule.id}-${o.date}`, date: o.date, name: o.routine.name, sub: "My routine", href: null, occ: o })),
  ].filter((c) => c.date <= addDays(today, 7)).sort((a, b) => a.date.localeCompare(b.date));
  // Another week: everything on it, done or planned.
  const later = days[6] >= today ? (days[0] > today ? days[0] : today) : null;
  const inWeek: Coming[] = wk === 0 ? coming : [
    ...all.filter((w) => w.date >= days[0] && w.date <= days[6]).map((w) => ({ key: w.id, date: w.date, name: w.name || "Workout", sub: `${STATUS_TEXT[w.status]} · ${countExercises(w)} exercises`, href: w.status === "completed" ? `/day/${w.id}` : `/workout/${w.id}`, occ: null })),
    ...(later ? occurrences(d, later, days[6]).map((o) => ({ key: `${o.schedule.id}-${o.date}`, date: o.date, name: o.routine.name, sub: "My routine", href: null, occ: o })) : []),
  ].sort((a, b) => a.date.localeCompare(b.date));

  // What's coming up shows by default when there is something (owner, Dec 10: the week first).
  const weekShown = weekOpen ?? (wk !== 0 || coming.length > 0);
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

      <section className="card week-card" aria-label="Your week">
        <div className="week-nav">
          <button className="week-arrow" aria-label="Last week" onClick={() => go(-1)}>‹</button>
          <span className="week-name" aria-live="polite">{weekName}{wk !== 0 && Math.abs(wk) === 1 ? <span className="muted"> · {range}</span> : null}</span>
          {wk !== 0 && <button className="week-today" onClick={() => go(0)}>Today</button>}
          <button className="week-arrow" aria-label="Next week" onClick={() => go(1)}>›</button>
        </div>
        <div
          key={wk}
          className={`week-swipe ${slide}`}
          onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={(e) => {
            const t = touch.current; touch.current = null;
            if (!t) return;
            const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
          }}
        >
          <WeekStrip d={d} offset={wk} selected={day} onSelect={(k) => { setDay(day === k ? null : k); setWeekOpen(true); }} />
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="week-toggle grow" onClick={() => { setWeekOpen(!weekShown); setDay(null); }} aria-expanded={weekShown}>
            <span>{wk === 0
              ? (coming.length ? <><b>{coming.length} coming up</b> in the next 7 days</> : "Nothing planned in the next 7 days")
              : (inWeek.length ? <><b>{inWeek.length} workout{inWeek.length === 1 ? "" : "s"}</b> {wk < 0 ? "that week" : "planned"}</> : `Nothing ${wk < 0 ? "logged" : "planned"} that week`)}</span>
            <span aria-hidden style={{ transform: weekShown ? "rotate(180deg)" : undefined, transition: "transform .15s" }}>▾</span>
          </button>
          <button className="week-add" onClick={() => setAdding(day && day >= today ? day : days[0] > today ? days[0] : today)} aria-label="Add a workout">+ Add</button>
        </div>
        {weekShown && (day ? <DayList d={d} date={day} onAdd={setAdding} /> : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {inWeek.map((c) => <ComingRow key={c.key} c={c} />)}
            <div className="between" style={{ paddingTop: 10 }}>
              <span className="small faint">Tap a day to see it or add to it</span>
              <Link className="link small" href="/progress">Full calendar ›</Link>
            </div>
          </div>
        ))}
      </section>
      {adding && <AddToDay date={adding} onClose={() => setAdding(null)} />}

      <QuickLog d={d} />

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

