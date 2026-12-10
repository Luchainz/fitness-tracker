"use client";

import { CalendarView } from "@/components/CalendarView";
import { weightRange } from "@/components/ExerciseControls";
import Link from "next/link";
import { useState } from "react";
import { Screen } from "@/components/Chrome";
import { ChevronDown, ChevronRight } from "@/components/Icons";
import { LineChart } from "@/components/LineChart";
import { fromKey, MONTHS, shortDate, todayKey } from "@/lib/dates";
import { exerciseSeries, loggedExercises, partHistory, records, setsPerPart, singular, type PartDay } from "@/lib/progress";
import type { BodyPart, Data } from "@/lib/types";
import { clock } from "@/lib/dates";
import { weightText } from "@/lib/workouts";
import { streaks } from "@/lib/achievements";
import { reportMonths } from "@/lib/report";
import { Thumb, Viewer } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import type { MediaMeta } from "@/lib/types";

// Progress (3.7): an exercise's chart (Est. 1RM / Top weight / Reps), sets per muscle this month with every
// workout for a muscle back to the first one, and new personal records. All from saved sets.
export default function Progress() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

type Metric = "est" | "top" | "reps";

function Body({ d }: { d: Data }) {
  const today = todayKey();
  const month = today.slice(0, 7);
  const logged = loggedExercises(d);
  const [exId, setExId] = useState(logged[0]?.id ?? "");
  const [metric, setMetric] = useState<Metric>("est");
  const parts = setsPerPart(d, month);
  const [open, setOpen] = useState<BodyPart | null>(parts.find((p) => p.part === "Legs")?.part ?? parts[0]?.part ?? null);
  const recs = records(d);
  const recsThisMonth = recs.filter((r) => r.date.startsWith(month)).reverse();

  const series = exerciseSeries(d, exId);
  const points = series
    .map((p) => ({ date: p.date, y: metric === "est" ? p.est : metric === "top" ? p.top : p.reps }))
    .filter((p): p is { date: string; y: number } => p.y !== null);
  const unit = metric === "reps" ? "reps" : "lb";
  const first = points[0], last = points[points.length - 1];
  const change = first && last && first.y > 0 && points.length > 1 ? ((last.y - first.y) / first.y) * 100 : null;
  const exName = logged.find((x) => x.id === exId)?.name ?? "";
  const max = Math.max(1, ...parts.map((p) => p.sets));

  if (logged.length === 0 && parts.length === 0) {
    return (
      <>
        <h1 className="title">Progress</h1>
        <CalendarView d={d} embedded />
        <Hub d={d} />
        <ProgressPhotos d={d} />
        <section className="card">
          <span className="card-title">Nothing to chart yet</span>
          <span className="muted small">Finish a workout with weights or reps checked off. Your charts, sets per muscle and records fill in from there.</span>
          <Link className="btn primary" href="/workout/new">Build a workout</Link>
        </section>
      </>
    );
  }

  return (
    <>
      <h1 className="title">Progress</h1>
      <CalendarView d={d} embedded />
      <Hub d={d} />
      <ProgressPhotos d={d} />

      {logged.length > 0 && (
        <>
          <select className="select" style={{ height: 48, fontWeight: 600 }} value={exId} onChange={(e) => setExId(e.target.value)} aria-label="Exercise">
            {logged.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <section className="card">
            <div className="seg" role="tablist" aria-label="Measure" style={{ alignSelf: "flex-start", background: "var(--surface-2)" }}>
              {([["est", "Est. 1RM"], ["top", "Top weight"], ["reps", "Reps"]] as const).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={metric === k} onClick={() => setMetric(k)}
                  style={metric === k ? { background: "var(--surface-3)", color: "#fff" } : undefined}>{l}</button>
              ))}
            </div>
            {points.length === 0 ? (
              <span className="small muted">{metric === "reps" ? "No reps logged." : `${exName} is logged without a weight (bodyweight or band). Try Reps.`}</span>
            ) : (
              <>
                <LineChart
                  series={[{ label: metric === "est" ? "est. 1RM" : metric === "top" ? "top weight" : "most reps", points }]}
                  unit={unit}
                  ariaLabel={`${exName}: ${metric === "est" ? "estimated one-rep max" : metric === "top" ? "top weight" : "reps"} over time, from ${Math.round(first.y)} to ${Math.round(last.y)} ${unit}`}
                />
                <div className="between small">
                  {change !== null ? (
                    <span style={{ color: change >= 0 ? "var(--up)" : "var(--warn)" }}>
                      {change >= 0 ? "↑" : "↓"} {Math.abs(change).toFixed(1)}% since {MONTHS[fromKey(first.date).getMonth()].slice(0, 3)}
                    </span>
                  ) : <span className="muted">One workout so far</span>}
                  <span className="muted">latest {Math.round(last.y)} {unit}</span>
                </div>
                {metric === "est" && <span className="small faint">Estimated 1-rep max = weight × (1 + reps ÷ 30), from your best set each day.</span>}
              </>
            )}
          </section>
        </>
      )}

      <section className="card">
        <div className="between">
          <span className="card-title">Sets per muscle · {MONTHS[Number(month.slice(5)) - 1]}</span>
          <span className="small muted">Tap one to see every workout</span>
        </div>
        {parts.length === 0 && <span className="small muted">No sets this month yet.</span>}
        {parts.map((p) => (
          <div key={p.part} className="stack-sm" style={{ gap: 0 }}>
            <button className="row" style={{ background: "none", border: 0, padding: "6px 0", width: "100%" }} aria-expanded={open === p.part} onClick={() => setOpen(open === p.part ? null : p.part)}>
              <span style={{ width: 74, textAlign: "left", fontWeight: 500 }}>{p.part}</span>
              <span className="grow" style={{ height: 10, background: "var(--surface-2)", borderRadius: 4 }}>
                <span style={{ display: "block", width: `${(p.sets / max) * 100}%`, height: "100%", background: "var(--accent)", borderRadius: 4 }} />
              </span>
              <span style={{ width: 26, textAlign: "right", fontWeight: 600 }}>{p.sets}</span>
              <span className="muted">{open === p.part ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>
            </button>
            {open === p.part && <PartHistory d={d} part={p.part} />}
          </div>
        ))}
      </section>

      <section className="card">
        <div className="between">
          <span className="card-title">New personal records</span>
          <span className="small accent">{recsThisMonth.length} this month</span>
        </div>
        {recsThisMonth.length === 0 && <span className="small muted">Lift more weight, or do more reps on a bodyweight move, than ever before and it shows here.</span>}
        {recsThisMonth.map((r) => (
          <Link key={r.workoutId + r.exerciseId} href={`/day/${r.workoutId}`} className="between list-row">
            <span>{r.name}<span className="small muted" style={{ display: "block" }}>{shortDate(r.date)}</span></span>
            <b>{r.text}</b>
          </Link>
        ))}
      </section>
    </>
  );
}

function PartHistory({ d, part }: { d: Data; part: BodyPart }) {
  const allDays = partHistory(d, part);
  const exercises = [...new Map(allDays.flatMap((x) => x.exercises).map((e) => [e.exerciseId, e.name])).entries()];
  const [ex, setEx] = useState("");
  const days = ex ? partHistory(d, part, ex) : allDays;
  const thisMonth = todayKey().slice(0, 7);
  const [openMonths, setOpenMonths] = useState<string[]>([thisMonth, days[0]?.workout.date.slice(0, 7) ?? thisMonth]);
  const name = singular(part);
  const firstDay = days[days.length - 1];

  // Months newest first, then weeks (Monday start), then workouts.
  const byMonth = new Map<string, PartDay[]>();
  for (const x of days) {
    const m = x.workout.date.slice(0, 7);
    byMonth.set(m, [...(byMonth.get(m) ?? []), x]);
  }
  const weekOf = (k: string) => {
    const t = fromKey(k);
    t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    return `${MONTHS[t.getMonth()].slice(0, 3).toUpperCase()} ${t.getDate()}`;
  };
  const summary = (e: PartDay["exercises"][number]) => {
    const done = e.sets.filter((s) => s.done);
    const t = e.kind === "timed" ? clock(done[0].target) : String(done[0].target);
    return `${e.name} ${done.length}×${t} · ${weightRange(done, e.equipment)}`;
  };

  return (
    <div className="panel" style={{ marginBottom: 6 }}>
      <b>{ex ? exercises.find(([id]) => id === ex)?.[1] : `Every ${name} workout`}</b>
      {firstDay && (
        <span className="small muted">
          {days.length} workout{days.length === 1 ? "" : "s"} since {shortDate(firstDay.workout.date)}, your first · tap a day to open it
        </span>
      )}
      {exercises.length > 1 && (
        <select className="select" style={{ height: 40 }} value={ex} onChange={(e) => setEx(e.target.value)} aria-label="Exercise">
          <option value="">All</option>
          {exercises.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
        </select>
      )}
      {[...byMonth.entries()].map(([m, list]) => {
        const isOpen = openMonths.includes(m);
        const label = `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
        const weeks = new Map<string, PartDay[]>();
        for (const x of list) weeks.set(weekOf(x.workout.date), [...(weeks.get(weekOf(x.workout.date)) ?? []), x]);
        return (
          <div key={m}>
            <button className="between" style={{ width: "100%", height: 38, background: "var(--surface)", border: 0, borderRadius: 10, padding: "0 12px" }}
              aria-expanded={isOpen} onClick={() => setOpenMonths(isOpen ? openMonths.filter((x) => x !== m) : [...openMonths, m])}>
              <span><b>{label}</b> <span className="muted small">· {list.length} workout{list.length === 1 ? "" : "s"}</span></span>
              <span className="muted">{isOpen ? "▴" : "▾"}</span>
            </button>
            {isOpen && [...weeks.entries()].map(([wk, ws]) => (
              <div key={wk} style={{ padding: "6px 2px 0" }}>
                <span className="label accent">Week of {wk}</span>
                {ws.map((x) => {
                  const t = fromKey(x.workout.date);
                  return (
                    <Link key={x.workout.id} href={`/day/${x.workout.id}`} className="row" style={{ padding: "8px 0", alignItems: "flex-start" }}>
                      <span style={{ width: 40, flex: "none", textAlign: "center", background: "var(--surface)", borderRadius: 8, padding: "3px 0", lineHeight: 1.1 }}>
                        <span className="faint" style={{ fontSize: 10, fontWeight: 700 }}>{["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"][t.getDay()]}</span><br />
                        <b>{t.getDate()}</b>
                      </span>
                      <span className="grow">
                        <span className="row wrap" style={{ gap: 6 }}>
                          <b>{x.workout.name}</b>
                          {x === firstDay && <span className="tag green">{ex ? "First time" : `First ${name} workout`}</span>}
                        </span>
                        <span className="small muted" style={{ display: "block" }}>{x.exercises.map(summary).join(" · ")}</span>
                      </span>
                      <span className="muted"><ChevronRight size={16} /></span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

/** Progress owns everything about "how am I doing" (owner, Dec 9): Goals, Badges, Monthly report, then the charts. */
function Hub({ d }: { d: Data }) {
  const today = todayKey();
  const streak = streaks(d, today).now;
  const goals = d.goals.length + (d.weightGoal ? 1 : 0);
  const lastMonth = reportMonths(d).filter((m) => m < today.slice(0, 7)).pop();
  const tiles = [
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
