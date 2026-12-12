"use client";

import { keepWorkout, keptFrom } from "@/lib/mine";
import { update } from "@/lib/store";
import Link from "next/link";
import { useState } from "react";
import { RepeatSheet } from "@/components/RepeatSheet";
import { ExerciseMedia, MediaStrip } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import { useParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { RepeatIcon } from "@/components/Icons";
import { clock, duration, labelDate, timeOfDay } from "@/lib/dates";
import { Avatar } from "@/components/NeedAccount";
import { joinedLine, partnerSets } from "@/lib/together";
import type { Data, SetEntry, Workout, WorkoutExercise } from "@/lib/types";
import { countReps, countSets, elapsedSeconds, skippedSummary, weightText } from "@/lib/workouts";
import { blockTint } from "@/lib/parts";

// Past day (3.6): exactly what was done, with Repeat.
export default function PastDay() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

const FEELING = ["", "Rough", "Meh", "Okay", "Strong", "On fire"];

function Body({ d }: { d: Data }) {
  const { id } = useParams<{ id: string }>();
  const w = d.workouts[id];
  const [repeating, setRepeating] = useState(false);
  if (!w) {
    return (
      <div className="stack" style={{ paddingTop: 40 }}>
        <h1 className="title">Workout not found</h1>
        <Link className="btn primary" href="/progress">Back to calendar</Link>
      </div>
    );
  }
  return (
    <>
      <div className="head">
        <BackButton href="/progress" />
        <div className="grow stack-sm" style={{ gap: 4 }}>
          <span className="row wrap" style={{ gap: 8 }}>
            <span className="label">{labelDate(w.date)}{w.startedAt ? ` · ${timeOfDay(w.startedAt)}` : ""}</span>
            {w.kind && <span className="tag green">{w.kind}</span>}
            {w.status === "incomplete" && <span className="tag orange">Incomplete</span>}
          </span>
          <h1 className="title" style={{ fontSize: 24 }}>{w.name}</h1>
        </div>
        <button className="btn small" onClick={() => setRepeating(true)}><RepeatIcon size={16} /> Repeat</button>
      </div>
      {repeating && <RepeatSheet d={d} w={w} onClose={() => setRepeating(false)} />}

      <div className="stats">
        <div className="stat"><span className="label">Duration</span><span className="big-num">{duration(elapsedSeconds(w))}</span></div>
        <div className="stat"><span className="label">Sets</span><span className="big-num">{countSets(w, true)}</span></div>
        <div className="stat"><span className="label">Reps</span><span className="big-num">{countReps(w)}</span></div>
      </div>

      {skippedSummary(w) && <div className="skipped-note small"><b>Skipped</b> · {skippedSummary(w)}</div>}

      {w.blocks.map((b, bi) => {
        const sets = b.exercises.map((e) => ({ e, done: e.sets.filter((s) => s.done) })).filter((x) => x.done.length);
        const supers = new Set(b.exercises.map((e) => e.superset).filter(Boolean)).size;
        return (
          <div key={b.uid} className="piece" style={{ ["--c" as string]: blockTint(b), marginTop: 14 }}>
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
                <div key={e.uid} className="ex-row">
                  <div className="between" style={{ flexDirection: "row" }}>
                    <span>{e.name}</span>
                    <span className="small muted" style={{ textAlign: "right" }}>{text}</span>
                  </div>
                  <ExerciseMedia d={d} w={w} name={e.name} canAdd={false} />
                </div>
              );
            })}
          </div>
        );
      })}

      {(() => {
        const mine = mediaWhere(d, (m) => m.where === "workout" && m.workoutId === w.id);
        return mine.length ? (
          <section className="card" style={{ marginTop: 14 }}>
            <span className="card-title">📷 Photos &amp; videos</span>
            <MediaStrip items={mine} owner={{ where: "workout", workoutId: w.id, date: w.date }} size={84} />
          </section>
        ) : null;
      })()}

      <TogetherCard w={w} />

      {(w.note || w.feeling || w.effort) && (
        <section className="card journal">
          <span className="card-title">Workout notes</span>
          {w.effort ? <span className="tag" style={{ alignSelf: "flex-start" }}>{w.effort === "easy" ? "Felt easy" : w.effort === "tough" ? "Felt tough" : "Just right"}</span> : w.feeling ? <span className="tag" style={{ alignSelf: "flex-start" }}>Felt: {FEELING[w.feeling]}</span> : null}
          {w.note && <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{w.note}</p>}
        </section>
      )}

      <JournalThatDay d={d} date={w.date} />

      {/* Every workout you did can be kept and used again (owner, Dec 12). */}
      {keptFrom(d, w)
        ? <Link className="btn block" href="/workout?tab=mine">In My workouts ✓</Link>
        : <button className="btn block" onClick={() => { const id = keepWorkout(w); update((x) => { if (x.workouts[w.id]) x.workouts[w.id].routineId = id; }); }}>Keep as my workout</button>}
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

/** Together card (3.6 step 4): you and the friend side by side, per exercise. */
function TogetherCard({ w }: { w: Workout }) {
  const blocks = w.blocks.filter((b) => b.partner);
  if (!blocks.length) return null;
  const who = blocks[0].partner!;
  const sum = (e: WorkoutExercise, sets: SetEntry[]) => {
    const done = sets.filter((s) => s.done);
    if (!done.length) return { sr: "–", wt: "–" };
    const t = (n: number) => (e.kind === "timed" ? clock(n) : String(n));
    const same = done.every((s) => s.target === done[0].target);
    const top = done.map((s) => Number(s.weight)).filter((n) => n > 0);
    return {
      sr: same ? `${done.length} × ${t(done[0].target)}` : done.map((s) => t(s.target)).join(", "),
      wt: top.length ? `${Math.max(...top)} lb` : weightText(done[0].weight, e.equipment),
    };
  };
  const title = blocks.length === 1 ? `${blocks[0].part} together` : `${w.name} together`;
  return (
    <section className="card" style={{ border: "1px solid var(--friend-border)" }}>
      <div className="row" style={{ gap: 10 }}>
        <span className="row" style={{ gap: 0 }}>
          <span className="avatar" style={{ width: 34, height: 34, fontSize: 12 }} aria-hidden>You</span>
          <span style={{ marginLeft: -10, boxShadow: "0 0 0 2px var(--surface)", borderRadius: "50%", display: "inline-flex" }}><Avatar name={who.name} color={who.color} size={34} /></span>
        </span>
        <span className="grow"><b>{title}</b><span className="small muted" style={{ display: "block" }}>{w.together ? `${who.name} logged this with you` : joinedLine(w, who.name)}</span></span>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14.5 }}>
        <thead>
          <tr>
            <th className="label" style={{ textAlign: "left", fontWeight: 600, padding: "4px 0" }}>Exercise</th>
            <th className="label" style={{ textAlign: "right", color: "var(--accent)", padding: "4px 0" }}>You</th>
            <th className="label" style={{ textAlign: "right", color: "var(--friend-text)", padding: "4px 0 4px 10px" }}>{who.name.toUpperCase()}</th>
          </tr>
        </thead>
        <tbody>
          {blocks.flatMap((b) => b.exercises.map((e) => {
            const me = sum(e, e.sets), them = sum(e, partnerSets(b.partner!, e.uid, e.sets));
            return (
              <tr key={e.uid} style={{ borderTop: "1px solid var(--divider)" }}>
                <td style={{ padding: "8px 0" }}>{e.name}</td>
                <td style={{ textAlign: "right", padding: "8px 0" }}>{me.sr}<br /><span className="small muted">{me.wt}</span></td>
                <td style={{ textAlign: "right", padding: "8px 0 8px 10px" }}>{them.sr}<br /><span className="small muted">{them.wt}</span></td>
              </tr>
            );
          }))}
        </tbody>
      </table>
    </section>
  );
}
