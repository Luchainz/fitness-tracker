"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { RepeatIcon } from "@/components/Icons";
import { clock, duration, labelDate, timeOfDay } from "@/lib/dates";
import type { Data } from "@/lib/types";
import { blockColor, countReps, countSets, elapsedSeconds, weightText } from "@/lib/workouts";

// Past day (3.6): exactly what was done, with Repeat.
export default function PastDay() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

const FEELING = ["", "Rough", "Meh", "Okay", "Strong", "On fire"];

function Body({ d }: { d: Data }) {
  const { id } = useParams<{ id: string }>();
  const w = d.workouts[id];
  if (!w) {
    return (
      <div className="stack" style={{ paddingTop: 40 }}>
        <h1 className="title">Workout not found</h1>
        <Link className="btn primary" href="/calendar">Back to calendar</Link>
      </div>
    );
  }
  return (
    <>
      <div className="head">
        <BackButton href="/calendar" />
        <div className="grow stack-sm" style={{ gap: 4 }}>
          <span className="row wrap" style={{ gap: 8 }}>
            <span className="label">{labelDate(w.date)}{w.startedAt ? ` · ${timeOfDay(w.startedAt)}` : ""}</span>
            {w.kind && <span className="tag green">{w.kind}</span>}
            {w.status === "incomplete" && <span className="tag orange">Incomplete</span>}
          </span>
          <h1 className="title" style={{ fontSize: 24 }}>{w.name}</h1>
        </div>
        <Link className="btn small" href={`/workout/new?from=${w.id}`}><RepeatIcon size={16} /> Repeat</Link>
      </div>

      <div className="stats">
        <div className="stat"><span className="label">Duration</span><span className="big-num">{duration(elapsedSeconds(w))}</span></div>
        <div className="stat"><span className="label">Sets</span><span className="big-num">{countSets(w, true)}</span></div>
        <div className="stat"><span className="label">Reps</span><span className="big-num">{countReps(w)}</span></div>
      </div>

      {w.blocks.map((b, bi) => {
        const sets = b.exercises.map((e) => ({ e, done: e.sets.filter((s) => s.done) })).filter((x) => x.done.length);
        const supers = new Set(b.exercises.map((e) => e.superset).filter(Boolean)).size;
        return (
          <div key={b.uid} className="piece" style={{ ["--c" as string]: blockColor(bi), marginTop: 14 }}>
            <span className="piece-top" />
            <div className="between">
              <span className="card-title">{b.part}</span>
              {supers > 0 && <span className="tag blue">Superset ×{supers}</span>}
            </div>
            {sets.length === 0 && <span className="small muted">Skipped</span>}
            {sets.map(({ e, done }) => {
              const sameTarget = done.every((s) => s.target === done[0].target && s.weight === done[0].weight);
              const t = (n: number) => (e.kind === "timed" ? clock(n) : String(n));
              const text = sameTarget
                ? `${done.length} × ${t(done[0].target)} · ${weightText(done[0].weight, e.equipment)}`
                : done.map((s) => `${t(s.target)} · ${weightText(s.weight, e.equipment)}`).join(", ");
              return (
                <div key={e.uid} className="between ex-row" style={{ flexDirection: "row" }}>
                  <span>{e.name}</span>
                  <span className="small muted" style={{ textAlign: "right" }}>{text}</span>
                </div>
              );
            })}
          </div>
        );
      })}

      {(w.note || w.feeling) && (
        <section className="card journal">
          <span className="card-title">Workout notes</span>
          {w.feeling ? <span className="tag" style={{ alignSelf: "flex-start" }}>Felt: {FEELING[w.feeling]}</span> : null}
          {w.note && <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{w.note}</p>}
        </section>
      )}

      <JournalThatDay d={d} date={w.date} />

      <Link className="btn block" href={`/workout/${w.id}`}>Open and edit this workout</Link>
    </>
  );
}

const WAKE = ["", "Drained", "Tired", "Okay", "Good", "Great"];

/** Journal that day (3.6 step 6): pills and Open. */
function JournalThatDay({ d, date }: { d: Data; date: string }) {
  const e = d.journal[date];
  const pills = e ? [
    e.sleepMin ? `Sleep ${Math.floor(e.sleepMin / 60)}h ${String(e.sleepMin % 60).padStart(2, "0")}m` : "",
    e.wake ? `Woke up: ${WAKE[e.wake]}` : "",
    e.meals.filter((m) => m.text.trim()).length ? `${e.meals.filter((m) => m.text.trim()).length} meals` : "",
  ].filter(Boolean) : [];
  return (
    <section className="card">
      <div className="between">
        <span className="card-title">Journal that day</span>
        <Link className="link" href={`/journal?date=${date}`}>Open</Link>
      </div>
      {pills.length ? (
        <div className="chips" style={{ gap: 6 }}>{pills.map((p) => <span key={p} className="tag">{p}</span>)}</div>
      ) : <span className="small muted">Nothing written for this day yet.</span>}
    </section>
  );
}
