"use client";

import { giddOn } from "@/lib/helpWith";
import { TourButton } from "@/components/Tour";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { DayReceipt, FuelCard, FutureDay, MealPlanCard, TodayHero, WeighStrip } from "@/components/HomeToday";
import { GoalsCard, HomeEditSheet, JournalCard, LearnCard, RecordsCard, RunsCard, SavedCard, TryPlanCard, homeCards } from "@/components/HomeEdit";
import { GidCoachCard, isNewcomer } from "@/components/GidCoach";
import { RepeatLast, WeekRecapCard } from "@/components/Alive";
import { ProgramTimeline } from "@/components/ProgramTimeline";
import { CalendarIcon, ChevronRight } from "@/components/Icons";
import { WeekStrip, weekDays } from "@/components/MonthGrid";
import { AddToDay } from "@/components/AddToDay";
import { Gym } from "@/components/GymIcons";
import { streaks } from "@/lib/achievements";
import { todaysPick } from "@/lib/library";
import { inkOn, lookOf } from "@/lib/weekLook";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { materialize, occurrences } from "@/lib/routines";
import type { Data } from "@/lib/types";
import { update } from "@/lib/store";
import { countExercises, estimateSeconds, sortedWorkouts } from "@/lib/workouts";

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
  const cards = homeCards(d);
  const newcomer = isNewcomer(d);
  // Home never looks empty (owner, Dec 12): with no plan yet, the goals card and a plan to try show even if you
  // switched everything off.
  const hasPlan = d.programs.some((r) => r.status === "active");
  const bare = !cards.some((k) => ["week", "today", "fuel", "meals", "program", "weight", "runs", "journal", "records", "saved", "learn"].includes(k));
  const show = (k: string) => (k === "goals" ? !hasPlan && (cards.includes(k) || bare) : cards.includes(k));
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
          <Link className="wk-btn icon" href="/progress#calendar" aria-label="Full calendar"><CalendarIcon size={18} /></Link>
          <button className="wk-btn icon add" onClick={() => setAdding(day && day >= today ? day : days[0] > today ? days[0] : today)} aria-label={day ? `Add a workout on ${shortDate(day)}` : "Add a workout"}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg></button>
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
        {view === "today" && coming.length > 0 && (
          <div className="ds-rows">
            {coming.slice(0, 3).map((c) => <ComingRow key={c.key} c={c} />)}
          </div>
        )}
      </section>}
      {wk === 0 && !day && !newcomer && <WeekRecapCard d={d} />}
      {wk === 0 && !day && !newcomer && <GidCoachCard d={d} />}
      {wk === 0 && !day && !newcomer && <RepeatLast d={d} />}
      {adding && <AddToDay date={adding} onClose={() => setAdding(null)} />}

      {view === "today" && (
        <>
          {show("today") && <TodayHero d={d} />}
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
      <button className="btn ghost small edit-home" onClick={() => setEditing(true)}>✎ Edit Home</button>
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

