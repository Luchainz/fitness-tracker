"use client";

import { giddOn } from "@/lib/helpWith";
import { TourButton } from "@/components/Tour";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { DayReceipt, FuelCard, FutureDay, MealPlanCard, QuickRow, TodayHero, WeighStrip } from "@/components/HomeToday";
import { GoalsCard, HomeEditSheet, JournalCard, LearnCard, RecordsCard, RunsCard, SavedCard, TryPlanCard, homeCards } from "@/components/HomeEdit";
import { GidCoachCard, isNewcomer } from "@/components/GidCoach";
import { ProgramTimeline } from "@/components/ProgramTimeline";
import { CalendarIcon, ChevronRight } from "@/components/Icons";
import { WeekStrip, weekDays } from "@/components/MonthGrid";
import { AddToDay } from "@/components/AddToDay";
import { WeekGoal } from "@/components/WeekGoal";
import { Gym } from "@/components/GymIcons";
import { streaks } from "@/lib/achievements";
import { todaysPick } from "@/lib/library";
import { dayLooks, inkOn, lookOf } from "@/lib/weekLook";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { materialize, occurrences } from "@/lib/routines";
import type { Data, Workout } from "@/lib/types";
import { DoneMenu } from "@/components/DoneMenu";
import { ActionMenu, MI } from "@/components/ActionMenu";
import { update } from "@/lib/store";
import { countExercises, elapsedSeconds, estimateSeconds, sortedWorkouts } from "@/lib/workouts";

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
  const first = d.profile?.firstName?.trim();
  const streak = streaks(d).now;
  const all = sortedWorkouts(d);

  const [day, setDay] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [goalEdit, setGoalEdit] = useState(0);
  const router = useRouter();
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
    ...occurrences(d, addDays(today, 1), addDays(today, 7)).map((o) => ({ key: `${o.schedule.id}-${o.date}`, date: o.date, name: o.routine.name, look: lookOf(o.routine.blocks, o.routine.kind, o.routine.name), sub: o.routine.planDay ? "From my plan" : "One of yours", href: null, occ: o })),
  ].filter((c) => c.date <= addDays(today, 7)).sort((a, b) => a.date.localeCompare(b.date));
  const doneWeek = all.filter((w) => w.status === "completed" && w.date >= days[0] && w.date < today).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const view = !day || day === today ? "today" : day < today ? "past" : "future";
  const ahead = days.filter((k) => k >= today);
  const emptyAhead = wk === 0 ? coming.length === 0 : ahead.length > 0 && ahead.every((k) => dayLooks(d, k).length === 0);
  const cards = homeCards(d);
  const newcomer = isNewcomer(d);
  // Home never looks empty (owner, Dec 12): with no plan yet, the goals card and a plan to try show even if you
  // switched everything off.
  const hasPlan = d.programs.some((r) => r.status === "active");
  const show = (k: string) => (k === "goals" ? !hasPlan && cards.includes(k) : cards.includes(k));
  return (
    <>
      <AppHeader d={d} />

      <div className="row" style={{ gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <h1 className="title" style={{ fontSize: 26 }}>{greeting()}{first ? `, ${first}` : ""}</h1>
        <TourButton page="home" />
        {streak > 0 && (
          // Streak flame (owner, Dec 10): grows at 7, 14 and 30 days.
          <Link href="/achievements" className={`streak-flame s${streak >= 30 ? 3 : streak >= 14 ? 2 : streak >= 7 ? 1 : 0}`} aria-label={`${streak}-day streak`}><Gym name="flame" size={18} /><b className="num">{streak}</b></Link>
        )}
      </div>

      {/* New here: Giddit first, introducing himself. Back again (owner, Dec 12): your week on top, a smaller Giddit under it. */}
      {/* Picked from your sign-up answers (owner, Dec 12), so Home has a real first workout right away. */}
      {wk === 0 && !day && newcomer && <FirstPick d={d} />}
      {wk === 0 && !day && newcomer && <GidCoachCard d={d} />}

      {/* Time-machine week (Master UI, Dec 12): tap a past day for its receipt, a future day for its plan. */}
      {show("week") && <section className="card week-card" aria-label="Your week">
        <div className="week-nav">
          <button className="week-arrow" aria-label="Last week" onClick={() => go(-1)}>‹</button>
          <span className="week-name" aria-live="polite">{weekName}{wk !== 0 && Math.abs(wk) === 1 ? <span className="muted"> · {range}</span> : null}</span>
          {wk !== 0 && <button className="week-today" onClick={() => go(0)}>Today</button>}
          {/* One ⋯ for the week (owner, Dec 15): calendar, add a workout, set a goal, edit Home. */}
          <ActionMenu label="Your week" top={[
            { icon: MI.calendar, label: "Calendar", close: true, onClick: () => router.push("/calendar") },
            { icon: MI.add, label: "Add workout", close: true, onClick: () => setAdding(day && day >= today ? day : days[0] > today ? days[0] : today) },
            { icon: MI.star(!!d.weekGoal), label: "Goal", close: true, onClick: () => { setWk(0); setDay(null); setGoalEdit((n) => n + 1); } },
          ]} groups={[[{ icon: MI.edit, label: "Edit Home", sub: "Pick what shows here", onClick: () => setEditing(true) }]]} />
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
          <WeekStrip d={d} offset={wk} selected={day ?? (wk === 0 ? today : null)} onSelect={(k) => setDay(k === today ? null : day === k ? null : k)} />
        </div>
        {/* Done this week (owner, Dec 15): each finished workout with a ✓ in its colour; tap = summary, ⋯ = Do again / Repeat. */}
        {view === "today" && wk === 0 && doneWeek.length > 0 && (
          <div className="ds-rows">
            {doneWeek.map((w) => <DoneRow key={w.id} w={w} />)}
          </div>
        )}
        {view === "today" && wk === 0 && coming.length > 0 && (
          <div className="ds-rows">
            {coming.slice(0, 3).map((c) => <ComingRow key={c.key} c={c} />)}
          </div>
        )}
        {/* Empty week (owner, Dec 15): a clear way to put something on the calendar, this week or any week ahead. */}
        {view === "today" && emptyAhead && (
          <button className="week-empty" onClick={() => setAdding(days[0] > today ? days[0] : today)}>
            <span className="we-plus" aria-hidden>+</span>
            <span><b>Add something to your calendar</b></span>
          </button>
        )}
        {/* Nothing on the calendar: get a goal (owner, Dec 15). Once set, its progress stays here every week. */}
        {view === "today" && wk === 0 && (emptyAhead || d.weekGoal || goalEdit > 0) && <WeekGoal key={goalEdit} d={d} weekStart={days[0]} editing={goalEdit > 0} />}
      </section>}
      {/* Calm Home (owner, Dec 15): no recap, Giddit card or goals card here any more. Home is what's going on,
          what's coming up (or that nothing is), and one way in: find a workout or build your own. */}
      {adding && <AddToDay date={adding} onClose={() => setAdding(null)} />}

      {view === "today" && (
        <>
          {show("today") && <TodayHero d={d} />}
          {/* Shortcuts (owner, Dec 15): their own card, 3 at most; hold it to edit. Journal, Water, Build to start. */}
          {!newcomer && <QuickRow d={d} />}
          {/* No big Find / Build buttons (owner, Dec 15): the Build icon goes straight to the builder, and Workouts
              has Find a workout and Build your own. */}
          {show("goals") && (giddOn(d) ? <GoalsCard /> : <TryPlanCard d={d} />)}
          {show("try") && <TryPlanCard d={d} />}
          {show("program") && <ProgramTimeline d={d} />}
          {show("fuel") && <FuelCard d={d} />}
          {show("meals") && <MealPlanCard d={d} />}
          {show("weight") && <WeighStrip d={d} href="/goals/weight" label="Weight goal ›" />}
          {show("runs") && <RunsCard d={d} />}
          {show("journal") && <JournalCard d={d} today={today} />}
          {show("records") && <RecordsCard d={d} />}
          {show("saved") && <SavedCard d={d} />}
          {show("learn") && <LearnCard />}
        </>
      )}
      {view === "past" && day && <DayReceipt d={d} date={day} onToday={() => go(0)} />}
      {view === "future" && day && <FutureDay d={d} date={day} onToday={() => go(0)} />}
      {editing && <HomeEditSheet d={d} onClose={() => setEditing(false)} />}
    </>
  );
}

/** New here? Start here (owner, Dec 12, round 24): three plain steps for a first-timer, each optional, and Skip
 *  hides it. Picked from the sign-up answers, so there's a real first workout right away. */
function FirstPick({ d }: { d: Data }) {
  const w = todaysPick(d, todayKey());
  if (d.hints?.["start:skip"]) return null;
  const toured = !!d.hints?.["tour:seen"];
  const trained = Object.values(d.workouts).some((x) => x.status === "completed");
  const why = [...(d.profile?.goals ?? []), ...(d.profile?.enjoys ?? [])].filter((x) => x !== "Not sure yet").slice(0, 2).join(" · ");
  const skip = () => update((x) => { (x.hints ??= {})["start:skip"] = todayKey(); });
  return (
    <section className="card start-here" aria-label="Start here">
      <div className="between"><span className="sec-label">New here? Start here</span><button className="link small" onClick={skip}>Skip</button></div>
      <Link href="/tour" className={`sh-row ${toured ? "done" : ""}`}>
        <span className="sh-n">{toured ? "✓" : "1"}</span>
        <span className="grow"><b>Look around</b><small>A quick picture tour of every screen. Optional.</small></span>
        <ChevronRight />
      </Link>
      {w && (
        <Link href={`/workout/browse/${w.key}`} className={`sh-row ${trained ? "done" : ""}`}>
          <span className="sh-n">{trained ? "✓" : "2"}</span>
          <span className="grow"><b>Your first workout: {w.name}</b><small>{why ? `Picked for you · ${why}` : w.focus}</small></span>
          <ChevronRight />
        </Link>
      )}
      <Link href="/workout" className="sh-row">
        <span className="sh-n">3</span>
        <span className="grow"><b>Explore</b><small>10 styles, every body part, complete plans you can tailor. Nothing is locked.</small></span>
        <ChevronRight />
      </Link>
    </section>
  );
}

type Coming = { key: string; date: string; name: string; look: ReturnType<typeof lookOf>; sub: string; href: string | null; occ: null | ReturnType<typeof occurrences>[number] };
function DoneRow({ w }: { w: Workout }) {
  const day = new Date(`${w.date}T12:00:00`);
  const look = lookOf(w.blocks, w.kind, w.name);
  return (
    <div className="wk-row done-row">
      <Link href={`/workout/${w.id}`} className="dr-link">
        <span className="wk-date"><b className="num">{day.getDate()}</b><small>{WEEKDAY[day.getDay()].slice(0, 3)}</small></span>
        <span className="wk-badge" style={{ background: look.color, color: inkOn(look.color) }}>✓</span>
        <span className="ds-text"><b>{w.name || "Workout"}</b><small>Done · {duration(elapsedSeconds(w))}</small></span>
      </Link>
      <DoneMenu w={w} />
    </div>
  );
}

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

