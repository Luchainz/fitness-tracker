"use client";

import { wants } from "@/lib/helpWith";
import { TourButton } from "@/components/Tour";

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
import { MuscleHeat, StrengthSnapshot, WeekCard } from "@/components/ProgressCards";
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
  const goals = d.goals.length + (d.weightGoal ? 1 : 0);
  const streak = streaks(d, today).now;
  return (
    <>
      <AppHeader d={d} />
      <div className="stack-sm" style={{ gap: 2 }}>
        <h1 className="title">Activity <TourButton page="activity" /></h1>
      </div>
      {/* Activity (owner, Dec 12): 1) Giddit's read on how you're doing, 2) your week and plan, 3) the details, folded.
          Then "want more? ask Giddit". */}
      <GidRead d={d} />
      <WeekCard d={d} />
      <ProgramTimeline d={d} />

      {wants(d, "food") && <FoodCard d={d} open={!!open.food} onToggle={() => toggle("food")} />}

      <Fold id="lifts" icon="💪" title="Lifts & muscles" open={!!open.lifts} onToggle={() => toggle("lifts")}
        summary={anything ? `${logged.length} lift${logged.length === 1 ? "" : "s"} tracked · ${recsThisMonth.length} record${recsThisMonth.length === 1 ? "" : "s"} this month` : "Fills in after your first workout"}>
        {anything ? (
          <>
            <UnifiedMetrics d={d} />
            <StrengthSnapshot d={d} />
            <MuscleHeat d={d} />
            <section className="card">
              <div className="between"><span className="card-title">New personal records</span><span className="small accent">{recsThisMonth.length} this month</span></div>
              {recsThisMonth.length === 0 && <span className="small muted">Lift more weight, or do more reps on a bodyweight move, than ever before and it shows here.</span>}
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

      <Fold id="body" icon="⚖️" title="Body" open={!!open.body} onToggle={() => toggle("body")} summary={lb ? `${lb} lb${d.weightGoal ? ` · goal ${d.weightGoal.targetLb} lb` : ""}` : "Weight and progress photos"}>
        <WeighStrip d={d} href="/goals/weight" label="Weight goal ›" />
        <ProgressPhotos d={d} />
      </Fold>

      <Fold id="history" icon="📅" title="History" open={!!open.history} onToggle={() => toggle("history")} summary={`${doneThisMonth} workout${doneThisMonth === 1 ? "" : "s"} this month`}>
        <CalendarView d={d} embedded />
      </Fold>

      <Fold id="goals" icon="🎯" title="Goals, badges & report" open={!!open.goals} onToggle={() => toggle("goals")} summary={[goals ? `${goals} goal${goals === 1 ? "" : "s"}` : "No goals yet", streak ? `${streak}-day streak` : ""].filter(Boolean).join(" · ")}>
        <Hub d={d} />
      </Fold>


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
          <span aria-hidden style={{ fontSize: 24 }}>{t.emoji}</span>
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
        <span className="card-title">📷 Photos &amp; videos</span>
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
