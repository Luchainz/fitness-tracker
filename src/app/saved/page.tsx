"use client";

// Saved (owner, Dec 10): every workout and exercise you bookmarked, in one place under More. Saving never
// runs out: using a saved workout or adding a saved exercise to your workout keeps it here until you unsave it.
// Exercises have + like everywhere else (adds to the workout you're building), plus "Add all" to start a new one.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { MoveRow } from "@/components/PartShelf";
import { QueueTray } from "@/components/QueueTray";
import { savedWorkoutKeys, savedWorkoutRows } from "@/components/SavedRows";
import { todayKey } from "@/lib/dates";
import { defaultFit } from "@/lib/library";
import { inQueue } from "@/lib/queue";
import { startRoutine } from "@/lib/routines";
import { update } from "@/lib/store";
import type { Data, Exercise } from "@/lib/types";
import { findExercise } from "@/lib/workouts";

export default function SavedPage() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const keys = savedWorkoutKeys(d);
  const exercises = d.favourites.map((id) => findExercise(d, id)).filter((e): e is Exercise => !!e);
  const [tab, setTab] = useState<"w" | "ex">(keys.length || !exercises.length ? "w" : "ex");
  const notQueued = exercises.filter((e) => !inQueue(d, e.id));
  const addAll = () => update((x) => { x.picks = [...x.picks, ...notQueued.map((e) => e.id).filter((id) => !x.picks.includes(id))]; });

  return (
    <>
      <div className="row" style={{ gap: 8 }}>
        <BackButton href="/more" />
        <h1 className="title">Saved</h1>
      </div>
      <span className="small muted" style={{ marginTop: -8 }}>Tap the bookmark on any workout or exercise to keep it here. It stays saved after you use it.</span>

      <div className="seg search-scope" role="tablist" aria-label="Saved">
        <button role="tab" className={tab === "w" ? "on" : ""} aria-selected={tab === "w"} onClick={() => setTab("w")}>Workouts <span className="num">{keys.length}</span></button>
        <button role="tab" className={tab === "ex" ? "on" : ""} aria-selected={tab === "ex"} onClick={() => setTab("ex")}>Exercises <span className="num">{exercises.length}</span></button>
      </div>

      {tab === "w" ? (
        keys.length ? (
          <section className="card" style={{ gap: 0 }}>
            {savedWorkoutRows(d, keys, defaultFit(d), todayKey(), (id) => router.push(`/workout/${startRoutine(id)}`))}
          </section>
        ) : (
          <div className="card" style={{ gap: 8 }}>
            <b>No saved workouts yet</b>
            <span className="small muted">Open any ready-made workout and tap Save, or the bookmark on one of your own.</span>
            <Link className="btn small" href="/workout">Find a workout</Link>
          </div>
        )
      ) : exercises.length ? (
        <section className="stack-sm">
          {notQueued.length > 0 && (
            <button className="btn primary block" onClick={addAll}>
              Add {notQueued.length === exercises.length ? `all ${exercises.length}` : `the other ${notQueued.length}`} to my workout
            </button>
          )}
          <span className="small muted">Tap + to add one. They go into the workout you&apos;re building and stay saved here.</span>
          {exercises.map((e) => <MoveRow key={e.id} d={d} e={e} />)}
        </section>
      ) : (
        <div className="card" style={{ gap: 8 }}>
          <b>No saved exercises yet</b>
          <span className="small muted">On any exercise, tap ⋯ then Save (or the bookmark on its page).</span>
          <Link className="btn small" href="/exercises">Browse exercises</Link>
        </div>
      )}

      <QueueTray d={d} />
    </>
  );
}
