"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { ExerciseDemo, ExerciseThumb } from "@/components/ExercisePhoto";
import { StarIcon } from "@/components/Icons";
import { clock, shortDate } from "@/lib/dates";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";
import { mainMuscle, swapsFor } from "@/lib/muscles";
import { allExercises, findExercise, sortedWorkouts, weightText } from "@/lib/workouts";

// Exercise how-to (3.3), stage 1: muscles worked, steps, and your history. The animated demo and the muscle map
// come later (handoff section 7, items 2 and 7).
export default function ExercisePage() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

function cap(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function Body({ d }: { d: Data }) {
  const { id: raw } = useParams<{ id: string }>();
  const id = decodeURIComponent(raw);
  const e = findExercise(d, id);
  if (!e) {
    return (
      <div className="stack" style={{ paddingTop: 40 }}>
        <h1 className="title">Exercise not found</h1>
        <Link className="btn primary" href="/exercises">Exercise library</Link>
      </div>
    );
  }
  const fav = d.favourites.includes(e.id);
  const history = sortedWorkouts(d)
    .filter((w) => w.status === "completed" || w.status === "incomplete")
    .reverse()
    .flatMap((w) => w.blocks.flatMap((b) => b.exercises.filter((x) => x.exerciseId === e.id && x.sets.some((s) => s.done)).map((x) => ({ w, x }))))
    .slice(0, 6);

  const swaps = swapsFor(allExercises(d), e);

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow stack-sm" style={{ gap: 4 }}>
          <span className="label">Exercise · {e.body_part}</span>
          <h1 className="title" style={{ fontSize: 24 }}>{e.name}</h1>
        </div>
        <button
          className="icon-btn"
          style={{ color: fav ? "#ffd84d" : "var(--text-faint)" }}
          aria-pressed={fav}
          aria-label="Favourite"
          onClick={() => update((dd) => { dd.favourites = fav ? dd.favourites.filter((x) => x !== e.id) : [...dd.favourites, e.id]; })}
        >
          <StarIcon filled={fav} />
        </button>
      </div>

      <ExerciseDemo id={e.id} name={e.name} />

      {(e.target || e.secondary.length > 0) && (
        <section className="card">
          <span className="card-title">Muscles worked</span>
          <div className="chips">
            {e.target && <span className="tag" style={{ background: "#3a1512", color: "#ff8a5c", fontSize: 12.5, padding: "5px 10px" }}>● {cap(e.target)} · main</span>}
            {e.secondary.map((m) => (
              <span key={m} className="tag" style={{ background: "#3a2410", color: "#ffd0b0", fontSize: 12.5, padding: "5px 10px" }}>● {cap(m)}</span>
            ))}
          </div>
          <span className="small muted">Equipment: {e.equipment.toLowerCase()}</span>
        </section>
      )}

      {(e.steps.length > 0 || e.notes) && (
        <section className="card">
          <span className="card-title">How to do it</span>
          {e.steps.map((s, i) => (
            <div key={i} className="row" style={{ alignItems: "flex-start" }}>
              <span style={{ flex: "none", width: 24, height: 24, borderRadius: "50%", background: "var(--accent)", color: "var(--on-accent)", fontWeight: 700, fontSize: 12, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
              <span style={{ color: "var(--text-2)" }}>{s}</span>
            </div>
          ))}
          {e.notes && <p style={{ margin: 0, whiteSpace: "pre-wrap", color: "var(--text-2)" }}>{e.notes}</p>}
        </section>
      )}

      {swaps.muscle && (swaps.main.length > 0 || swaps.also.length > 0) && (
        <section className="card">
          <span className="card-title">Other ways to work {swaps.muscle.toLowerCase()}</span>
          <span className="small muted">Busy machine, or different equipment? These hit the same main muscle.</span>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {swaps.main.map((x) => (
              <Link key={x.id} href={`/exercises/${encodeURIComponent(x.id)}`} className="list-row">
                <ExerciseThumb id={x.id} size={48} />
                <span className="grow">{x.name}</span><span className="small muted">{x.equipment}</span>
              </Link>
            ))}
          </div>
          {swaps.also.length > 0 && (
            <>
              <span className="label" style={{ color: "#ffd0b0" }}>Also hits it</span>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {swaps.also.map((x) => (
                  <Link key={x.id} href={`/exercises/${encodeURIComponent(x.id)}`} className="list-row">
                    <ExerciseThumb id={x.id} size={48} />
                    <span className="grow">{x.name}</span><span className="small muted">Main: {mainMuscle(x)} · {x.equipment}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      <section className="card">
        <span className="card-title">Your history</span>
        {history.length === 0 && <span className="small muted">Not logged yet. Its sets show here after you finish a workout with it.</span>}
        {history.map(({ w, x }) => (
          <Link key={x.uid} href={`/day/${w.id}`} className="between list-row">
            <span>{shortDate(w.date)}</span>
            <span className="small muted">
              {x.sets.filter((s) => s.done).map((s) => `${x.kind === "timed" ? clock(s.target) : s.target} · ${weightText(s.weight, x.equipment)}`).join(", ")}
            </span>
          </Link>
        ))}
      </section>
    </>
  );
}
