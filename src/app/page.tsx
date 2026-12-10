"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo, Screen } from "@/components/Chrome";
import { GoalCard } from "@/components/GoalCard";
import { ChevronRight, PlusIcon, RepeatIcon } from "@/components/Icons";
import { LibThumb } from "@/components/LibraryCards";
import { RepeatSheet } from "@/components/RepeatSheet";
import { AccountLink, SentToYou } from "@/components/SentToYou";
import { WeekStrip } from "@/components/MonthGrid";
import { DayList } from "@/components/DayList";
import { YourWorkoutsGrid } from "@/components/YourWorkouts";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { category, defaultFit, pickWhy, plan, todaysPick, toWorkout } from "@/lib/library";
import { materialize, occurrences } from "@/lib/routines";
import { update } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { PATH } from "@/lib/content/learn";
import { countExercises, countSets, elapsedSeconds, estimateSeconds, sortedWorkouts } from "@/lib/workouts";

// Home (3.1, changed Dec 10 by the owner): the week's 7 days at the top (tap to drop down what's coming up, or tap a
// day to see it), then the one focal card, "what am I doing today?", then Your workouts as a tile grid. A workout in progress → Continue. One planned
// today → Start. Done today → Done ✓ and Do this again. Nothing yet → Today's pick with Start, plus Build your own,
// Repeat your last workout and Plan another day.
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

  const [weekOpen, setWeekOpen] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  // Coming up: planned workouts and scheduled routines in the next 7 days.
  const coming = [
    ...all.filter((w) => w.status === "planned" && w.date > today).map((w) => ({ key: w.id, date: w.date, name: w.name || "Workout", sub: `${countExercises(w)} exercises · about ${duration(estimateSeconds(w.blocks, w.extras))}`, href: `/workout/${w.id}` as string | null, occ: null as null | ReturnType<typeof occurrences>[number] })),
    ...occurrences(d, addDays(today, 1), addDays(today, 7)).map((o) => ({ key: `${o.schedule.id}-${o.date}`, date: o.date, name: o.routine.name, sub: "My routine", href: null, occ: o })),
  ].filter((c) => c.date <= addDays(today, 7)).sort((a, b) => a.date.localeCompare(b.date));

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
        <button className="week-toggle" onClick={() => { setWeekOpen(!weekOpen); setDay(null); }} aria-expanded={weekOpen}>
          <span>{coming.length ? <><b>{coming.length} coming up</b> in the next 7 days</> : "Nothing planned in the next 7 days"}</span>
          <span aria-hidden style={{ transform: weekOpen ? "rotate(180deg)" : undefined, transition: "transform .15s" }}>▾</span>
        </button>
        {weekOpen && (day ? <DayList d={d} date={day} /> : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {coming.map((c) => <ComingRow key={c.key} c={c} />)}
            <div className="between" style={{ paddingTop: 10 }}>
              <Link className="link small" href="/workout/new">+ Plan a workout</Link>
              <Link className="link small" href="/calendar">Full calendar ›</Link>
            </div>
          </div>
        ))}
      </section>

      <TodayCard d={d} all={all} today={today} />

      <YourWorkoutsGrid d={d} />

      {d.profile?.goals.includes("Learn the basics") && PATH.some((id) => !d.learn.read.includes(id)) && (
        <Link href="/learn" className="card row" style={{ gap: 12, color: "inherit", borderLeft: "4px solid var(--accent)" }}>
          <span aria-hidden style={{ fontSize: 26 }}>📚</span>
          <span className="grow"><b style={{ display: "block" }}>New here? Start with the basics</b><span className="small muted">{PATH.filter((id) => d.learn.read.includes(id)).length} of {PATH.length} short lessons read · about 2 min each</span></span>
          <ChevronRight />
        </Link>
      )}

      <SentToYou />

      <section className="stack-sm" aria-label="My goals">
        <div className="between">
          <span className="label">My goals</span>
          <span className="small"><Link className="link" href="/goals">+ New goal</Link> <span className="muted">·</span> <Link className="link" href="/goals">See all</Link></span>
        </div>
        {d.weightGoal && (
          <Link href="/goals/weight" className="card">
            <span className="label">Weight</span>
            <span className="between"><b>{d.weightGoal.startLb} → {d.weightGoal.targetLb} lb</b><span className="link">Open ›</span></span>
          </Link>
        )}
        {d.goals.filter((g) => g.type === "strength").slice(0, 1).map((g) => <GoalCard key={g.id} d={d} g={g} compact />)}
        {!d.weightGoal && d.goals.length === 0 && (
          <Link href="/goals" className="card" style={{ border: "2px dashed var(--surface-3)", background: "transparent" }}>
            <span className="small muted">Set a strength, weight or fitness goal, and track it here.</span>
          </Link>
        )}
      </section>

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

/** The one big card at the top of Home. */
function TodayCard({ d, all, today }: { d: Data; all: Workout[]; today: string }) {
  const router = useRouter();
  const [repeating, setRepeating] = useState<Workout | null>(null);
  const active = all.find((w) => w.status === "in_progress" || w.status === "paused");
  const plannedToday = all.filter((w) => w.date === today && w.status === "planned");
  const routinesToday = occurrences(d, today, today);
  const doneToday = all.filter((w) => w.date === today && (w.status === "completed" || w.status === "incomplete"));
  const last = [...all].reverse().find((w) => w.status === "completed");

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
      <section className="today-card">
        <span className="label accent">Today&apos;s workout</span>
        <h2 className="today-name">{next.name || "Workout"}</h2>
        <span className="muted">{countExercises(next)} exercises · about {duration(estimateSeconds(next.blocks, next.extras))}{next.kind ? ` · ${next.kind}` : ""}</span>
        {names.length > 0 && <span className="small faint">{names.slice(0, 3).join(" · ")}{names.length > 3 ? ` · +${names.length - 3} more` : ""}</span>}
        <div className="row" style={{ gap: 10 }}>
          <Link href={`/workout/${next.id}`} className="btn grow">View &amp; edit</Link>
          <button className="btn primary grow big" onClick={() => startPlanned(next)}>Start</button>
        </div>
        {more > 0 && <Link className="link small" href="/calendar">+{more} more planned today ›</Link>}
      </section>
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

  // 4. Nothing yet: Today's pick, plus the other ways in.
  const fit = defaultFit(d);
  const pick = todaysPick(d, today);
  const mins = plan(pick, fit).minutes;
  const startPick = () => {
    const nw = toWorkout(pick, fit, today, "in_progress");
    update((dd) => { dd.workouts[nw.id] = nw; });
    router.push(`/workout/${nw.id}`);
  };
  return (
    <section className="today-card">
      <span className="label">Nothing planned today</span>
      <Link href={`/workout/browse/${pick.key}`} className="row" style={{ gap: 14, alignItems: "center", color: "inherit" }}>
        <LibThumb w={pick} size={84} />
        <span className="grow" style={{ minWidth: 0 }}>
          <span className="label accent">Today&apos;s pick</span>
          <span className="today-name" style={{ display: "block", fontSize: 22 }}>{pick.name}</span>
          <span className="small muted">{mins} min · {category(pick.cat)!.name}</span>
          <span className="small" style={{ display: "block", color: "var(--accent)" }}>{pickWhy(d, today, pick)}</span>
        </span>
      </Link>
      <div className="row" style={{ gap: 10 }}>
        <Link href={`/workout/browse/${pick.key}`} className="btn grow">See it</Link>
        <button className="btn primary grow big" onClick={startPick}>Start · {mins} min</button>
      </div>
      <div className="today-ways">
        <Link href="/coach"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z" /></svg><span>Help me pick</span></Link>
        <Link href="/workout/new"><PlusIcon size={20} /><span>Build your own</span></Link>
        {last && <Link href={`/workout/new?from=${last.id}`}><RepeatIcon size={20} /><span>Repeat {last.name.length > 14 ? "last workout" : last.name}</span></Link>}
        <Link href="/workout/browse"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z" /></svg><span>All workouts</span></Link>
      </div>
      <Link className="link small" href="/calendar" style={{ alignSelf: "center" }}>Plan another day ›</Link>
    </section>
  );
}
