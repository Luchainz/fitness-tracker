"use client";
import { WeekCompare } from "@/components/Blocks";
import { lastSessions } from "@/lib/activity";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Screen } from "@/components/Chrome";
import { BookmarkIcon } from "@/components/LibraryCards";
import { clock, shortDate } from "@/lib/dates";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";
import { MuscleMap } from "@/components/MuscleMap";
import { helperMuscles, mainMuscle } from "@/lib/muscles";
import { alsoWorksWith } from "@/lib/swap";
import { findExercise, sortedWorkouts, weightText } from "@/lib/workouts";
import { videoUrl } from "@/lib/content/howto";
import { ExerciseDetail } from "@/components/ExerciseDetail";
import { moveType } from "@/lib/moves";

// Exercise how-to (3.3), stage 1: muscles worked, steps, and your history. The animated demo and the muscle map
// come later (handoff section 7, items 2 and 7).
export default function ExercisePage() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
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

  return (
    <ExerciseDetail
      name={e.name} part={e.body_part} video={videoUrl(e.name)} also={alsoWorksWith(d, e)}
      facts={[{ v: mainMuscle(e) ?? e.body_part, k: "Main muscle" }, { v: e.equipment, k: "Equipment" }, { v: moveType(e.name), k: "Type" }]}
      save={<button className="icon-btn" style={{ color: fav ? "var(--accent)" : "var(--text-faint)" }} aria-pressed={fav} aria-label={fav ? "Saved: tap to unsave" : "Save this exercise"}
        onClick={() => update((dd) => { dd.favourites = fav ? dd.favourites.filter((x) => x !== e.id) : [...dd.favourites, e.id]; })}><BookmarkIcon on={fav} size={20} /></button>}
      steps={e.steps} notes={e.notes}
    >
      {mainMuscle(e) || helperMuscles(e).length ? (
        <MuscleMap main={mainMuscle(e)} helpers={helperMuscles(e)} equipment={e.equipment} body={d.mapBody ?? "male"} />
      ) : null}

      {/* "Other ways to work …" left this page (owner, Dec 15): swapping a move lives on the workout itself. */}

      <section className="card">
        <span className="card-title">Your history</span>
        {history.length === 0 && <span className="small muted">Not logged yet. Its sets show here after you finish a workout with it.</span>}
        {/* Side by side (one layout, Dec 15): your last few times, set by set, with how hard it felt. */}
        <WeekCompare sessions={lastSessions(d, e.id, 4)} />
        {history.slice(0, 5).map(({ w, x }) => (
          <Link key={x.uid} href={`/day/${w.id}`} className="between list-row">
            <span>{shortDate(w.date)}</span>
            <span className="small muted">
              {x.sets.filter((s) => s.done).map((s) => `${x.kind === "timed" ? clock(s.target) : s.target} · ${weightText(s.weight, x.equipment)}`).join(", ")}
            </span>
          </Link>
        ))}
      </section>
    </ExerciseDetail>
  );
}
