"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Logo, Screen } from "@/components/Chrome";
import { WhatsNew } from "@/components/WhatsNew";
import { ActivityCard, AlmostThere, ExploreGrid, ForYouToday, FriendsToday, LearnCard } from "@/components/HomeCards";
import { CalendarIcon, ChevronRight } from "@/components/Icons";
import { TodayCard } from "@/components/TodayCard";
import { AccountLink } from "@/components/SentToYou";
import { WeekStrip, weekDays } from "@/components/MonthGrid";
import { AddToDay } from "@/components/AddToDay";
import { TrainChoices } from "@/components/TrainChoices";
import { Gym } from "@/components/GymIcons";
import { streaks } from "@/lib/achievements";
import { inkOn, lookOf } from "@/lib/weekLook";
import { DayLog } from "@/components/DayLog";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { materialize, occurrences } from "@/lib/routines";
import type { Data } from "@/lib/types";
import { STATUS_TEXT, countExercises, estimateSeconds, sortedWorkouts, workoutsOn } from "@/lib/workouts";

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
  const streak = streaks(d).now;
  const all = sortedWorkouts(d);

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
    ...all.filter((w) => w.status === "planned" && w.date > today).map((w) => ({ key: w.id, date: w.date, name: w.name || "Workout", look: lookOf(w.blocks, w.kind, w.name), sub: `${countExercises(w)} exercises · about ${duration(estimateSeconds(w.blocks, w.extras))}`, href: `/workout/${w.id}` as string | null, occ: null as null | ReturnType<typeof occurrences>[number] })),
    ...occurrences(d, addDays(today, 1), addDays(today, 7)).map((o) => ({ key: `${o.schedule.id}-${o.date}`, date: o.date, name: o.routine.name, look: lookOf(o.routine.blocks, o.routine.kind, o.routine.name), sub: "My routine", href: null, occ: o })),
  ].filter((c) => c.date <= addDays(today, 7)).sort((a, b) => a.date.localeCompare(b.date));
  // Another week: everything on it, done or planned.
  const later = days[6] >= today ? (days[0] > today ? days[0] : today) : null;
  const inWeek: Coming[] = wk === 0 ? coming : [
    ...all.filter((w) => w.date >= days[0] && w.date <= days[6]).map((w) => ({ key: w.id, date: w.date, name: w.name || "Workout", look: lookOf(w.blocks, w.kind, w.name), sub: `${STATUS_TEXT[w.status]} · ${countExercises(w)} exercises`, href: w.status === "completed" ? `/day/${w.id}` : `/workout/${w.id}`, occ: null })),
    ...(later ? occurrences(d, later, days[6]).map((o) => ({ key: `${o.schedule.id}-${o.date}`, date: o.date, name: o.routine.name, look: lookOf(o.routine.blocks, o.routine.kind, o.routine.name), sub: "My routine", href: null, occ: o })) : []),
  ].sort((a, b) => a.date.localeCompare(b.date));

  // The day you tapped: its workouts and routines (done, planned or in progress).
  const dayItems: Coming[] = day ? [
    ...workoutsOn(d, day).map((w) => ({ key: w.id, date: w.date, name: w.name || "Workout", look: lookOf(w.blocks, w.kind, w.name), sub: `${STATUS_TEXT[w.status]} · ${countExercises(w)} exercises`, href: w.status === "completed" ? `/day/${w.id}` : `/workout/${w.id}`, occ: null })),
    ...occurrences(d, day, day).map((o) => ({ key: `${o.schedule.id}-${o.date}`, date: o.date, name: o.routine.name, look: lookOf(o.routine.blocks, o.routine.kind, o.routine.name), sub: "My routine", href: null, occ: o })),
  ] : [];
  const list = day ? dayItems : inWeek;
  const n = list.length;
  const head = day
    ? { title: day === today ? "Today" : shortDate(day).replace(/^\w+, /, ""), sub: n ? `${n} workout${n === 1 ? "" : "s"}` : day >= today ? "Nothing planned" : "Rest day" }
    : wk === 0 ? { title: "Coming up", sub: n ? `${n} this week` : "Nothing planned" }
    : { title: wk < 0 ? "That week" : "Planned", sub: n ? `${n} workout${n === 1 ? "" : "s"}` : `Nothing ${wk < 0 ? "logged" : "planned"}` };
  return (
    <>
      <div className="between">
        <Logo />
        <AccountLink initial={initial} />
      </div>

      <div className="stack-sm" style={{ gap: 2 }}>
        <span className="label">{WEEKDAY[new Date(`${today}T12:00:00`).getDay()]}, {shortDate(today).replace(/^\w+, /, "")}</span>
        <div className="row" style={{ gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <h1 className="title" style={{ fontSize: 28 }}>{greeting()}{first ? `, ${first}` : ""}</h1>
          {streak > 0 && (
            // Streak flame (owner, Dec 10): grows at 7, 14 and 30 days.
            <Link href="/achievements" className={`streak-flame s${streak >= 30 ? 3 : streak >= 14 ? 2 : streak >= 7 ? 1 : 0}`} aria-label={`${streak}-day streak`}><Gym name="flame" size={18} /><b className="num">{streak}</b></Link>
          )}
        </div>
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
          <WeekStrip d={d} offset={wk} selected={day} onSelect={(k) => setDay(day === k ? null : k)} />
        </div>
        {/* Coming up (owner, Dec 10): the same card shape as the Journal: title + summary, a round +, then rows. */}
        <div className="wk-list">
          {/* One row under the calendar (owner, Dec 10): what's on, Calendar, + Add, all on one line and the same height. */}
          <div className="wk-bar">
            <span className="wk-title"><b>{head.title}</b>{n > 0 && !day ? <i className="wk-count" aria-label={`${n} ${wk < 0 ? "done" : "planned"}`}>{n}</i> : <span>{head.sub}</span>}</span>
            {day
              ? <button className="wk-btn icon" onClick={() => setDay(null)} aria-label="Back to the whole week"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button>
              : <Link className="wk-btn icon" href="/progress#calendar" aria-label="Full calendar"><CalendarIcon size={18} /></Link>}
            <button className="wk-btn icon add" onClick={() => setAdding(day && day >= today ? day : days[0] > today ? days[0] : today)} aria-label={day ? `Add a workout on ${shortDate(day)}` : "Add a workout"}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg></button>
          </div>
          {day && !list.length && day >= today && (
            // An empty day that helps (owner, Dec 10): three ways to fill it, each opening on this day.
            <TrainChoices date={day} />
          )}
          {list.length > 0 && (
            <div className="ds-rows">
              {list.slice(0, 4).map((c) => <ComingRow key={c.key} c={c} />)}
              {list.length > 4 && <Link className="ds-more" href="/progress">+{list.length - 4} more · Full calendar</Link>}
            </div>
          )}
        </div>
      </section>
      {adding && <AddToDay date={adding} onClose={() => setAdding(null)} />}

      <DayLog d={d} />

      <TodayCard d={d} all={all} today={today} />

      <AlmostThere d={d} />

      <ActivityCard d={d} />

      <ForYouToday d={d} />

      {/* Featured ready-made workout lives on Home now; Workouts is just for finding workouts (owner, Dec 10). */}
      <WhatsNew d={d} />

      <FriendsToday />

      <LearnCard d={d} />

      <ExploreGrid d={d} />


    </>
  );
}

type Coming = { key: string; date: string; name: string; look: ReturnType<typeof lookOf>; sub: string; href: string | null; occ: null | ReturnType<typeof occurrences>[number] };
function ComingRow({ c }: { c: Coming }) {
  const router = useRouter();
  const day = new Date(`${c.date}T12:00:00`);
  const inner = (
    <>
      <span className="wk-date"><b className="num">{day.getDate()}</b><small>{WEEKDAY[day.getDay()].slice(0, 3)}</small></span>
      <span className="wk-badge" style={{ background: c.look.color, color: inkOn(c.look.color) }}><Gym name={c.look.icon} size={18} /></span>
      <span className="ds-text"><b>{c.name}</b><small>{c.date === addDays(todayKey(), 1) ? "Tomorrow · " : ""}{c.sub}</small></span>
      <ChevronRight />
    </>
  );
  return c.href
    ? <Link href={c.href} className="wk-row">{inner}</Link>
    : <button className="wk-row" onClick={() => router.push(`/workout/${materialize(c.occ!)}`)}>{inner}</button>;
}

