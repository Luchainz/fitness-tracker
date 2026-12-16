"use client";

import { TourButton } from "@/components/Tour";

// Saved (owner, Dec 10): every workout and exercise you bookmarked, in one place: the bookmark in the app header (Dec 12). Saving never
// runs out: using a saved workout or adding a saved exercise to your workout keeps it here until you unsave it.
// Exercises have + like everywhere else (adds to the workout you're building), plus "Add all" to start a new one.
import { AppHeader } from "@/components/Brand";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CategoryIcon } from "@/components/CategoryIcons";
import { NoteBar, SavedItem, takeNote, type Note } from "@/components/SavedMenu";
import { ActionMenu, MI } from "@/components/ActionMenu";
import { exercisesPayload, shareLink, shareUrl } from "@/lib/share";
import { newPlan, planColor } from "@/lib/mine";
import { collectionRoutines, collectionsOf, looseRoutines, newCollection, tintOf } from "@/lib/collections";
import { Screen } from "@/components/Chrome";
import { SentToYou } from "@/components/SentToYou";
import { MoveRow } from "@/components/PartShelf";
import { savedWorkoutKeys } from "@/components/SavedRows";
import { update } from "@/lib/store";
import type { Data, Exercise } from "@/lib/types";
import { findExercise } from "@/lib/workouts";
import { wants } from "@/lib/helpWith";
import { MealsTab } from "@/components/food/SavedMeals";

export default function SavedPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  // Saved › Workouts = what others made that you kept (owner, Dec 15); what you built lives in Made by me.
  const keys = savedWorkoutKeys(d).filter((k) => !k.startsWith("r:"));
  const exercises = d.favourites.map((id) => findExercise(d, id)).filter((e): e is Exercise => !!e);
  const food = wants(d, "food");
  const [tab, setTab] = useState<"w" | "mine" | "ex" | "meals">(params.get("tab") === "mine" ? "mine" : params.get("tab") === "meals" && food ? "meals" : keys.length || !exercises.length ? "w" : "ex");
  const [note, setNote] = useState<Note | null>(() => takeNote());
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 6000); return () => clearTimeout(t); }, [note]);

  return (
    <>
      <AppHeader d={d} />
      <h1 className="title page-title">Saved <TourButton page="saved" /></h1>

      {/* Sent to me (owner, Dec 15): what friends sent you, with their first name, on top of Saved. */}
      <SentToYou />
      <div className={`seg search-scope ${food ? "four" : "three"}`} role="tablist" aria-label="Saved">
        <button role="tab" className={tab === "w" ? "on" : ""} aria-selected={tab === "w"} onClick={() => setTab("w")}>Workouts</button>
        <button role="tab" className={tab === "mine" ? "on" : ""} aria-selected={tab === "mine"} onClick={() => setTab("mine")}>Made by me</button>
        <button role="tab" className={tab === "ex" ? "on" : ""} aria-selected={tab === "ex"} onClick={() => setTab("ex")}>Exercises</button>
        {food && <button role="tab" className={tab === "meals" ? "on" : ""} aria-selected={tab === "meals"} onClick={() => setTab("meals")}>Meals</button>}
      </div>

      {tab === "meals" ? <MealsTab d={d} /> : tab === "w" ? (
        keys.length ? (
          <section className="stack-sm">
            {keys.map((k) => <SavedItem key={k} d={d} k={k} onNote={setNote} />)}
          </section>
        ) : (
          <div className="card" style={{ gap: 8 }}>
            <b>No saved workouts yet</b>
            <span className="small muted">Tap the bookmark on any workout to keep it here. It stays saved after you use it.</span>
            <Link className="btn small" href="/workout">Find a workout</Link>
          </div>
        )
      ) : tab === "mine" ? (
        <MadeByMe d={d} onNote={setNote} />
      ) : exercises.length ? (
        <SavedExercises d={d} exercises={exercises} />
      ) : (
        <div className="card" style={{ gap: 8 }}>
          <b>No saved exercises yet</b>
          <span className="small muted">On any exercise, tap ⋯ then Save (or the bookmark on its page).</span>
          <Link className="btn small" href="/exercises">Browse exercises</Link>
        </div>
      )}

      {/* Everything else that's yours, in one place (restructure, Dec 12). */}
      <section className="card song-list" aria-label="Also yours" style={{ gap: 0 }}>
        <Link className="set-row saved-link" href="/workout?tab=sent"><b>Sent by me</b><span className="grow" /><span aria-hidden>›</span></Link>
      </section>

      {note && <NoteBar note={note} onClose={() => setNote(null)} />}
    </>
  );
}

/** Made by me (owner, Dec 15): your collections as Curated-style cards, then your workouts that sit on their own. */
function MadeByMe({ d, onNote }: { d: Data; onNote: (n: Note) => void }) {
  const router = useRouter();
  const cols = collectionsOf(d);
  const loose = looseRoutines(d);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const make = () => { const id = newCollection(name); setNaming(false); setName(""); router.push(`/saved/collection?id=${id}`); };
  return (
    <section className="stack-sm">
      {/* One ⋯ for this section (owner, Dec 15): make a collection, a plan, or build a workout. */}
      <div className="between">
        <span className="small muted">{cols.length + loose.length + (d.myPlans ?? []).length} made</span>
        <ActionMenu label="Made by me" top={[
          { icon: MI.list, label: "Collection", close: true, onClick: () => setNaming(true) },
          { icon: MI.calendar, label: "Plan", close: true, onClick: () => router.push(`/programs/mine?id=${newPlan()}`) },
          { icon: MI.build, label: "Workout", close: true, onClick: () => router.push("/workout/categories") },
        ]} groups={[]} />
      </div>
      {cols.length > 0 && <div className="cur-grid">
        {cols.map((c) => {
          const n = collectionRoutines(d, c).length;
          return (
            <Link key={c.id} href={`/saved/collection?id=${c.id}`} className="cur-card col-card" style={{ "--from": tintOf(c).from, "--to": tintOf(c).to } as React.CSSProperties}>
              <span className="cur-ic" aria-hidden><CategoryIcon k="build" size={30} /></span>
              <b>{c.name}</b>
              <span className="small">{n} workout{n === 1 ? "" : "s"}</span>
            </Link>
          );
        })}
      </div>}
      {naming && (
        <div className="card" style={{ gap: 8 }}>
          <b>Name your collection</b>
          <input className="input" autoFocus value={name} placeholder="e.g. Summer cut" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && make()} aria-label="Collection name" />
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small grow" onClick={() => { setNaming(false); setName(""); }}>Cancel</button>
            <button className="btn small primary grow" onClick={make}>Make it</button>
          </div>
        </div>
      )}
      {(d.myPlans ?? []).length > 0 && <h2 className="shelf-title" style={{ marginTop: 6 }}>Plans</h2>}
      {(d.myPlans ?? []).map((p) => (
        <Link key={p.id} href={`/programs/mine?id=${p.id}`} className="list-item">
          <span className="li-art lg" aria-hidden style={{ "--from": planColor(p), "--to": "#111418" } as React.CSSProperties}><span className="min-art">{MI.calendar}</span></span>
          <span className="li-txt"><b>{p.name || "My plan"}</b><span className="num"><span className="mini-tag plan">Plan</span>{p.days.filter((x) => x.length).length} days a week</span></span>
          <span aria-hidden className="muted">›</span>
        </Link>
      ))}
      {loose.length > 0 && <h2 className="shelf-title" style={{ marginTop: 6 }}>{cols.length ? "On their own" : "Your workouts"}</h2>}
      {loose.map((r) => <SavedItem key={r.id} d={d} k={`r:${r.id}`} mine onNote={onNote} />)}
      {!loose.length && !cols.length && (
        <div className="card" style={{ gap: 8 }}>
          <b>Nothing made yet</b>
          <span className="small muted">Build a workout, then tap the bookmark to name it and keep it here.</span>
          <Link className="btn small" href="/workout/categories">Build my own</Link>
        </div>
      )}
    </section>
  );
}

/** Saved › Exercises (owner, Dec 15): tick a few, then Build with them or Share them as one link ("these go well
 *  together"). With nothing ticked, each row works like everywhere else. */
function SavedExercises({ d, exercises }: { d: Data; exercises: Exercise[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[] | null>(null);
  const [msg, setMsg] = useState("");
  const chosen = exercises.filter((e) => picked?.includes(e.id));
  const build = (list: Exercise[]) => { update((x) => { for (const e of list) if (!x.picks.includes(e.id)) x.picks.push(e.id); }); router.push("/workout/new"); };
  const share = async (list: Exercise[]) => setMsg(await shareLink(list.length === 1 ? list[0].name : `${list.length} exercises`, shareUrl(exercisesPayload(list.map((e) => [e.id, e.name]), d.profile?.firstName))));
  return (
    <section className="stack-sm">
      <div className="between">
        <span className="small muted">{picked ? `${chosen.length} picked` : `${exercises.length} saved`}</span>
        {picked ? <button className="btn small" onClick={() => setPicked(null)}>Done</button> : (
          <ActionMenu label="Saved exercises" top={[
            { icon: MI.list, label: "Pick some", close: true, onClick: () => setPicked([]) },
            { icon: MI.build, label: "Build with all", close: true, onClick: () => build(exercises) },
            { icon: MI.share, label: "Share all", close: true, onClick: () => share(exercises) },
          ]} groups={[]} />
        )}
      </div>
      {picked ? exercises.map((e) => {
        const on = picked.includes(e.id);
        return (
          <button key={e.id} className="card pick-row" aria-pressed={on} onClick={() => setPicked(on ? picked.filter((x) => x !== e.id) : [...picked, e.id])}>
            <span className={`nb-box ${on ? "on" : ""}`} aria-hidden>{on ? "✓" : ""}</span>
            <b className="grow">{e.name}</b>
            <span className="small muted">{e.body_part}</span>
          </button>
        );
      }) : exercises.map((e) => <MoveRow key={e.id} d={d} e={e} />)}
      {picked && chosen.length > 0 && (
        <div className="pick-bar">
          <button className="btn grow" onClick={() => share(chosen)}>Share {chosen.length}</button>
          <button className="btn primary grow" onClick={() => build(chosen)}>Build with {chosen.length}</button>
        </div>
      )}
      {msg && <span className="small accent" role="status">{msg}</span>}
    </section>
  );
}
