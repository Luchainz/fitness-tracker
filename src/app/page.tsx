"use client";

import { Em } from "@/components/LineIcons";
import { giddOn, wants } from "@/lib/helpWith";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { WaterCard } from "@/components/Water";
import { DayReceipt, FuelCard, FutureDay, QuickRow, quickShow, TodayHero, WeighStrip } from "@/components/HomeToday";
import { GoalsCard, HomeEditSheet, JournalCard, LearnCard, RecordsCard, RunsCard, SavedCard, TryPlanCard, homeCards } from "@/components/HomeEdit";
import { isNewcomer } from "@/components/GidCoach";
import { TodayFood } from "@/components/food/TodayFood";
import { ProgramTimeline } from "@/components/ProgramTimeline";
import { CalendarIcon, ChevronRight } from "@/components/Icons";
import { WeekStrip, weekDays } from "@/components/MonthGrid";
import { AddToDay } from "@/components/AddToDay";
import { WeekGoal } from "@/components/WeekGoal";
import { Gym } from "@/components/GymIcons";
import { streaks } from "@/lib/achievements";
import { dayLooks, inkOn, lookOf } from "@/lib/weekLook";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { materialize, occurrences } from "@/lib/routines";
import type { Data, Workout } from "@/lib/types";
import { DoneMenu } from "@/components/DoneMenu";
import { busyWeek, hideWhisper, swapToQuick } from "@/lib/whisper";
import { XIcon } from "@/components/Icons";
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
  const view = !day || day === today ? "today" : day < today ? "past" : "future";
  const ahead = days.filter((k) => k >= today);
  const emptyAhead = wk === 0 ? coming.length === 0 : ahead.length > 0 && ahead.every((k) => dayLooks(d, k).length === 0);
  const cards = homeCards(d);
  const newcomer = isNewcomer(d);
  // Home never looks empty (owner, Dec 12): with no plan yet, the goals card and a plan to try show even if you
  // switched everything off.
  const hasPlan = d.programs.some((r) => r.status === "active");
  const show = (k: string) => (newcomer && k !== "today" && k !== "week" ? false : k === "goals" ? !hasPlan && cards.includes(k) : cards.includes(k));
  return (
    <>
      <AppHeader d={d} />

      {/* "Today" and the date on one line (Luchainz's stone mockup, Dec 16). */}
      <div className="home-title">
        <h1 className="title" aria-label={`${greeting()}${first ? `, ${first}` : ""}. Today`}>Today</h1>
        <span className="ht-date">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</span>
      </div>

      {/* New here (owner, Dec 15): nothing but the calendar, Shortcuts, one way to put a workout on it and one
          optional meal plan. No Giddit card or "Start here" list: he's in the middle button when they want him. */}

      {/* Time-machine week (Master UI, Dec 12): tap a past day for its receipt, a future day for its plan. */}
      {show("week") && <section className={`week-card mk-week ${wk !== 0 ? "away" : ""}`} aria-label="Your week">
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
        {/* Done and coming-up rows left the week (mockup, Dec 16): the circles show done days, "Coming Up" sits below. */}
        {/* Empty week (owner, Dec 15): a clear way to put something on the calendar, this week or any week ahead. */}
        {view === "today" && emptyAhead && !newcomer && (
          <button className="week-empty" onClick={() => setAdding(days[0] > today ? days[0] : today)}>
            <span className="we-plus" aria-hidden>+</span>
            <span><b>Add something to your calendar</b></span>
          </button>
        )}
        {/* Nothing on the calendar: get a goal (owner, Dec 15). Once set, its progress stays here every week. */}
        {view === "today" && wk === 0 && !newcomer && (emptyAhead || d.weekGoal || goalEdit > 0) && <WeekGoal key={goalEdit} d={d} weekStart={days[0]} editing={goalEdit > 0} />}
      </section>}
      {/* Calm Home (owner, Dec 15): no recap, Giddit card or goals card here any more. Home is what's going on,
          what's coming up (or that nothing is), and one way in: find a workout or build your own. */}
      {adding && <AddToDay date={adding} onClose={() => setAdding(null)} />}

      {view === "today" && (
        <>
          {/* Shortcuts (owner, Dec 15; a pill strip under the week, Dec 16): a fixed set, only things not already one
              tap away. Water drops out when it's docked in Today's food. Optional: Edit Home shows 6, 3 or none. */}
          {show("today") && <TodayHero d={d} />}
          {quickShow(d) > 0 && <QuickRow d={d} />}
          <BusyWeek d={d} />
          {newcomer && <StartCards d={d} planned={!emptyAhead || all.some((w) => w.date === today && w.status !== "completed")} />}
          {/* No big Find / Build buttons (owner, Dec 15): the Build icon goes straight to the builder, and Workouts
              has Find a workout and Build your own. */}
          {show("goals") && (giddOn(d) ? <GoalsCard /> : <TryPlanCard d={d} />)}
          {show("try") && <TryPlanCard d={d} />}
          {show("program") && <ProgramTimeline d={d} />}
          {show("fuel") && <FuelCard d={d} />}
          {/* Today's food (owner, Dec 15): eaten ✓ and planned ○, macros, micros behind a tap; your meal plan's meals too. */}
          {show("meals") && <TodayFood d={d} />}
          {/* Water (mockup, Dec 16): its own small card under Today's food, a line of oz and a green bar. */}
          {wants(d, "water") && <WaterCard d={d} />}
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

/** New here (owner, Dec 15): one suggestion to put a workout on the calendar (gone once there is one), and one
 *  optional meal plan (food on, no plan yet; × hides it). That's all. */
function StartCards({ d, planned }: { d: Data; planned: boolean }) {
  const meal = wants(d, "food") && !d.mealPlan && !d.hints?.["start:meal"];
  if (planned && !meal) return null;
  const hide = () => update((x) => { (x.hints ??= {})["start:meal"] = todayKey(); });
  return (
    <section className="start-cards" aria-label="Get started">
      {!planned && (
        <Link href="/workout" className="card start-card">
          <span className="sc-ic" aria-hidden>+</span>
          <span className="grow"><b>Add a workout to your week</b><small>Pick one or build your own, then put it on a day.</small></span>
          <ChevronRight />
        </Link>
      )}
      {meal && (
        <div className="card start-card soft">
          <Link href="/food?plan=1" className="sc-main">
            <span className="sc-ic food" aria-hidden><Em e="🍽" /></span>
            <span className="grow"><b>Make a meal plan</b><small>Optional. Takes a minute.</small></span>
          </Link>
          <button className="icon-btn sm" aria-label="Not now" onClick={hide}>✕</button>
        </div>
      )}
    </section>
  );
}

/** "Busy week? Swap" (Luchainz, Dec 16): one quiet line when 2+ planned days slipped. Swap = a short Quick Workout
 *  for the same area on the same day (Undo for a few seconds); × hides it until next week. */
function BusyWeek({ d }: { d: Data }) {
  const today = todayKey();
  const w = busyWeek(d, today);
  const [undo, setUndo] = useState<null | (() => void)>(null);
  if (undo) return (
    <div className="whisper done" role="status">
      <span className="grow">Swapped. A shorter one is on your week.</span>
      <button className="link" onClick={() => { undo(); setUndo(null); }}>Undo</button>
    </div>
  );
  if (!w) return null;
  const day = w.target.date === today ? "" : w.target.date === addDays(today, 1) ? " tomorrow" : ` on ${WEEKDAY[new Date(`${w.target.date}T12:00:00`).getDay()]}`;
  return (
    <section className="whisper" aria-label="Busy week?">
      <span className="grow">Busy week? Swap{day} to a {w.mins}-min {w.area}</span>
      <button className="pill-btn solid" onClick={() => { const back = swapToQuick(d, w); setUndo(() => back); setTimeout(() => setUndo(null), 6000); }} aria-label={`Swap ${w.target.name} for ${w.name}`}>Swap</button>
      <button className="wh-x" aria-label="Not this week" onClick={() => hideWhisper(w.key, today)}><XIcon size={16} /></button>
    </section>
  );
}
