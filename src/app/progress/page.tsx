"use client";

import { Em } from "@/components/LineIcons";
import { wants } from "@/lib/helpWith";

import { gidRead } from "@/lib/gid";
import { FoodCard } from "@/components/FoodCard";

import { CalendarView } from "@/components/CalendarView";
import Link from "next/link";
import { useState } from "react";
import { Fold, useSections } from "@/components/FoldSection";
import { latestLb } from "@/lib/nutrition";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { ProgramTimeline, UnifiedMetrics } from "@/components/ProgramTimeline";
import { WeighStrip } from "@/components/HomeToday";
import { StrengthSnapshot } from "@/components/ProgressCards";
import { BodyPair } from "@/components/BodyPair";
import { MoveRow, StatCard, StatGrid } from "@/components/Blocks";
import { TONES } from "@/components/BodyFigure";
import { AREA_GROUPS, AREA_LIT, bigOf, mainMoves, setsByArea, weeklyByArea } from "@/lib/activity";
import { addDays } from "@/lib/dates";
import { shortDate, todayKey } from "@/lib/dates";
import { loggedExercises, records, setsPerPart } from "@/lib/progress";
import type { Data } from "@/lib/types";
import { streaks } from "@/lib/achievements";
import { reportMonths } from "@/lib/report";
import { Thumb, Viewer } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import type { MediaMeta } from "@/lib/types";

// Progress (owner, Dec 12: back as a tab, in Nutrition's place): your plan, this week, food & water, then folding
// sections (Lifts & muscles, Body, History, Goals & badges). You and More moved to /you.
export default function Progress() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const { open, toggle } = useSections("giddit:you-open");
  const today = todayKey();
  const month = today.slice(0, 7);
  const logged = loggedExercises(d);
  const recs = records(d);
  const recsThisMonth = recs.filter((r) => r.date.startsWith(month)).reverse();
  const anything = logged.length > 0 || setsPerPart(d, month).length > 0 || Object.values(d.workouts).some((w) => w.status === "completed");
  const lb = latestLb(d);
  const doneThisMonth = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date.startsWith(month)).length;
  const streak = streaks(d, today).now;
  return (
    <>
      <AppHeader d={d} />
      <h1 className="title">Activity</h1>
      {/* Activity = the calm Journey view (Dec 16): the big picture first (how consistent you've been, what you
          worked this week), then everything else folded: strength PRs, food & water, body. Home stays about today. */}
      <Consistency d={d} done={doneThisMonth} streak={streak} />
      <BodyWeek d={d} />
      <div className="act-folds">
      <Fold id="lifts" icon="💪" title="Strength PRs" open={!!open.lifts} onToggle={() => toggle("lifts")}
        summary={anything ? `${logged.length} lift${logged.length === 1 ? "" : "s"} tracked · ${recsThisMonth.length} record${recsThisMonth.length === 1 ? "" : "s"} this month` : "Fills in after your first workout"}>
        {anything ? (
          <>
            <UnifiedMetrics d={d} />
            <StrengthSnapshot d={d} />
            <MuscleGroups d={d} />
            <MainMoves d={d} />
            <section className="card">
              <div className="between"><span className="card-title">New personal records</span><span className="small accent">{recsThisMonth.length} this month</span></div>
              {recsThisMonth.length === 0 && <span className="small muted">Lift more weight, or do more reps on a bodyweight exercise, than ever before and it shows here.</span>}
              {recsThisMonth.map((r) => (
                <Link key={r.workoutId + r.exerciseId} href={`/day/${r.workoutId}`} className="between list-row">
                  <span>{r.name}<span className="small muted" style={{ display: "block" }}>{shortDate(r.date)}</span></span>
                  <b>{r.text}</b>
                </Link>
              ))}
            </section>
          </>
        ) : (
          <span className="small muted">Finish a workout with weights or reps checked off. Your lifts, muscles and records fill in from there.</span>
        )}
      </Fold>

      {wants(d, "food") && <FoodCard d={d} open={!!open.food} onToggle={() => toggle("food")} />}

      <Fold id="body" icon="⚖️" title="Body" open={!!open.body} onToggle={() => toggle("body")} summary={lb ? `${lb} lb${d.weightGoal ? ` · goal ${d.weightGoal.targetLb} lb` : ""}` : "Weight and progress photos"}>
        <WeighStrip d={d} href="/goals/weight" label="Weight goal ›" />
        <ProgressPhotos d={d} />
      </Fold>
      </div>
      <ProgramTimeline d={d} />
      <GidRead d={d} />
      {/* What the old title ⋯ held (mockup has no ⋯ up top, Dec 16): one quiet list at the bottom. */}
      <nav className="card act-more" aria-label="More">
        {([["/calendar", "Calendar"], ["/goals", "Goals"], ["/achievements", "Badges"], ["/journey", "Journey"], ["/report", "Monthly report"]] as const).map(([h, n]) => (
          <Link key={h} href={h} className="am-row">{n}<span aria-hidden>›</span></Link>
        ))}
      </nav>



    </>
  );
}

function Hub({ d }: { d: Data }) {
  const today = todayKey();
  const streak = streaks(d, today).now;
  const goals = d.goals.length + (d.weightGoal ? 1 : 0);
  const lastMonth = reportMonths(d).filter((m) => m < today.slice(0, 7)).pop();
  const tiles = [
    { href: "/journey", name: "Journey", sub: "Your story so far", emoji: "🗺️" },
    { href: "/goals", name: "Goals", sub: goals ? `${goals} set` : "Set one", emoji: "🎯" },
    { href: "/achievements", name: "Badges", sub: streak ? `${streak}-day streak` : "Streaks", emoji: "🏅" },
    { href: lastMonth ? `/report?m=${lastMonth}` : "/report", name: "Report", sub: "Your month", emoji: "📊" },
  ];
  return (
    <div className="hub-tiles">
      {tiles.map((t) => (
        <Link key={t.name} href={t.href} className="hub-tile">
          <span aria-hidden><Em e={t.emoji} size={24} /></span>
          <b>{t.name}</b>
          <span className="small muted">{t.sub}</span>
        </Link>
      ))}
    </div>
  );
}

/** Progress photos and videos, newest first. Only shows once someone has added any: it's optional. */
function ProgressPhotos({ d }: { d: Data }) {
  const all = mediaWhere(d, (m) => m.where === "workout" && m.kind !== "file").reverse();
  const [open, setOpen] = useState<MediaMeta | null>(null);
  if (!all.length) return null;
  return (
    <section className="card">
      <div className="between">
        <span className="card-title">Photos &amp; videos</span>
        <span className="small muted">{all.length} · on this phone</span>
      </div>
      <div className="m-grid">{all.slice(0, 12).map((m) => <Thumb key={m.id} m={m} onOpen={() => setOpen(m)} />)}</div>
      {open && <Viewer m={open} onClose={() => setOpen(null)} />}
    </section>
  );
}


function GidRead({ d }: { d: Data }) {
  const r = gidRead(d, todayKey());
  return (
    <section className="card gid-card" aria-label="How you're doing">
      <p className="gid-say">{r.say}</p>
      {r.nudge && <span className="small" style={{ lineHeight: 1.45 }}>{r.nudge}</span>}
      {r.go && <Link className="btn small primary" style={{ alignSelf: "flex-start" }} href={r.go.href}>{r.go.label} ›</Link>}
    </section>
  );
}

/** Consistency (Dec 16): workouts this month and your streak, with the month as a little grid of days. */
function Consistency({ d, done, streak }: { d: Data; done: number; streak: number }) {
  const today = todayKey();
  const first = `${today.slice(0, 8)}01`;
  const n = new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0).getDate();
  const trained = new Set(Object.values(d.workouts).filter((w) => w.status === "completed" && w.date.startsWith(today.slice(0, 7))).map((w) => w.date));
  return (
    <section className="card consist" aria-label="Consistency">
      <div className="grow">
        <span className="card-title">Consistency</span>
        <span className="small muted cs-line">{done} workout{done === 1 ? "" : "s"} this month{streak ? <> ·<br />{streak}-day streak <svg className="cs-flame" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 01-10 0c0-2.2 1.2-3.6 2.4-4.6.2 1.6 1 2.6 2.1 2.6 0-3 .5-5.6.5-8z" /></svg></> : ""}</span>
      </div>
      <div className="cs-grid" role="img" aria-label={`${trained.size} of ${n} days trained this month`}>
        {Array.from({ length: n }, (_, i) => addDays(first, i)).map((k) => <i key={k} className={trained.has(k) ? "on" : k === today ? "today" : k > today ? "later" : ""}>{trained.has(k) && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}</i>)}
      </div>
    </section>
  );
}

/** Weekly muscle heat-map (Dec 16): sets per muscle over the last 7 days on the front-and-back body, in three
 *  strengths of the brand teal (a little, a good amount, a lot). */
function BodyWeek({ d }: { d: Data }) {
  const today = todayKey();
  const from = addDays(today, -6);
  const m = setsByArea(d, from, today);
  const max = Math.max(1, ...m.values());
  const lit: Record<string, number> = {};
  // Three steps, so it's easy to read at a glance.
  const lvl = (n: number) => (n / max > 0.66 ? 1 : n / max > 0.33 ? 0.6 : 0.25);
  for (const [a, n] of m) for (const g of AREA_LIT[a] ?? []) lit[g] = Math.max(lit[g] ?? 0, lvl(n));
  const total = [...m.values()].reduce((a, b) => a + b, 0);
  const top = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a]) => a);
  return (
    <section className="card act-body" aria-label="Weekly muscle heat-map">
      <div className="stack-sm" style={{ gap: 2, alignSelf: "stretch" }}>
        <span className="card-title">Weekly Muscle Heat-Map</span>
        <span className="small muted">{total ? `Targeted: ${top.join(", ")}` : "Nothing in the last 7 days yet. Your next workout lights it up."}</span>
      </div>
      <BodyPair lit={lit} tone="heat" size="md" label={total ? `Worked in the last 7 days: ${[...m.keys()].join(", ")}` : "Nothing worked in the last 7 days yet"} />
    </section>
  );
}

/** Muscle groups: each area as a StatCard, sets per week for the last 7 weeks, grouped Upper / Core / Lower. */
function MuscleGroups({ d }: { d: Data }) {
  const weeks = weeklyByArea(d, 7);
  return (
    <section className="stack" aria-label="Muscle groups">
      <h2 className="h2">Muscle groups <span className="small muted" style={{ fontWeight: 500 }}>· sets per week</span></h2>
      {AREA_GROUPS.map((g) => {
        const areas = g.areas.filter((a) => weeks.some((w) => w.sets.get(a)));
        if (!areas.length) return null;
        return (
          <div key={g.name} className="stack-sm">
            <span className="grp-h" style={{ color: TONES[g.tone].text }}>{g.name}</span>
            <StatGrid>
              {areas.map((a) => (
                <StatCard key={a} name={a === "Core" ? "Abs & core" : a} color={TONES[g.tone].lo}
                  bars={weeks.map((w) => w.sets.get(a) ?? 0)} {...bigOf(weeks, a)}
                  href={`/progress/muscle?a=${encodeURIComponent(a)}`} />
              ))}
            </StatGrid>
          </div>
        );
      })}
    </section>
  );
}

/** Your main exercises, one row each. */
function MainMoves({ d }: { d: Data }) {
  const top = mainMoves(d, 5);
  if (!top.length) return null;
  return (
    <section className="card" style={{ gap: 0 }} aria-label="Main exercises">
      <span className="card-title" style={{ paddingBottom: 4 }}>Main exercises</span>
      {top.map((m) => (
        <MoveRow key={m.id} id={m.id} name={m.name} bodyPart={m.ex?.body_part} href={`/exercises/${m.id}`}
          line={`${m.times} time${m.times === 1 ? "" : "s"} · last ${shortDate(m.last)}`} />
      ))}
    </section>
  );
}
