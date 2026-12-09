"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { ExerciseThumb } from "@/components/ExerciseFigure";
import { CheckIcon, PlusIcon, StarIcon } from "@/components/Icons";
import { uid, update } from "@/lib/store";
import { BODY_PARTS, EQUIPMENT, type BodyPart, type Data, type Equipment } from "@/lib/types";
import { allExercises } from "@/lib/workouts";
import { FilterBar, useSavedPick, type Group, type Pick } from "@/components/FilterSheet";
import { placesOf } from "@/lib/library";

const SORTS = ["By body part", "A to Z", "Most used by me"];

// Exercise library (3.24).
export default function Library() {
  return (
    <Suspense>
      <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const [q, setQ] = useState(useSearchParams().get("q") ?? "");
  const [pick, setPick] = useSavedPick(d, "exercises", { sel: {}, sort: SORTS[0] });
  const [limit, setLimit] = useState(10);
  const [making, setMaking] = useState(false);
  const [own, setOwn] = useState({ name: "", part: "Chest" as BodyPart, equipment: "Bodyweight" as Equipment, notes: "" });

  const text = q.trim().toLowerCase();
  const groups: Group[] = [
    { key: "parts", title: "Body part", options: BODY_PARTS.map((p) => [p, p]) },
    { key: "eq", title: "Equipment", options: EQUIPMENT.map((x) => [x, x]) },
    { key: "place", title: "Fits my place", note: "Only moves you can do with what's there.", options: placesOf(d).map((p) => [p.id, `Fits ${p.name}`]) },
    { key: "more", title: "More", options: [["favs", "★ Favourites"], ["mine", "Made by me"]] },
  ];
  const filter = (pk: Pick) => {
    const sl = pk.sel, places = placesOf(d).filter((pl) => (sl.place ?? []).includes(pl.id));
    const used = (id: string) => Object.values(d.workouts).filter((w) => w.status === "completed" && w.blocks.some((b) => b.exercises.some((x) => x.exerciseId === id))).length;
    const out = allExercises(d).filter((e) =>
      (!sl.parts?.length || sl.parts.includes(e.body_part)) &&
      (!sl.eq?.length || sl.eq.includes(e.equipment)) &&
      (!places.length || places.some((pl) => e.equipment === "Bodyweight" || pl.equipment.includes(e.equipment))) &&
      (!sl.more?.includes("favs") || d.favourites.includes(e.id)) &&
      (!sl.more?.includes("mine") || !!e.mine) &&
      (!text || [e.name, e.body_part, e.equipment, e.target].some((f) => f.toLowerCase().includes(text))),
    );
    if (pk.sort === "A to Z") out.sort((a, b) => a.name.localeCompare(b.name));
    if (pk.sort === "Most used by me") out.sort((a, b) => used(b.id) - used(a.id));
    return out;
  };
  const list = filter(pick);
  const shown = list.slice(0, limit);
  const picks = d.picks;

  const togglePick = (id: string) => update((dd) => {
    dd.picks = dd.picks.includes(id) ? dd.picks.filter((x) => x !== id) : [...dd.picks, id];
  });
  const toggleFav = (id: string) => update((dd) => {
    dd.favourites = dd.favourites.includes(id) ? dd.favourites.filter((x) => x !== id) : [...dd.favourites, id];
  });
  const saveOwn = () => {
    const id = `c_${uid()}`;
    update((dd) => {
      dd.customExercises.push({
        id, name: own.name.trim(), body_part: own.part, equipment: own.equipment, target: "", secondary: [],
        steps: [], notes: own.notes.trim() || undefined, mine: true,
      });
    });
    setMaking(false);
    setQ(own.name.trim());
  };

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">Exercises</h1>
          <span className="small muted">{allExercises(d).length} in the list</span>
        </div>
      </div>
      <input className="input" type="search" placeholder="Search name, body part, equipment, muscle" value={q} onChange={(e) => { setQ(e.target.value); setLimit(10); }} aria-label="Search exercises" />
      <FilterBar pick={pick} groups={groups} sorts={SORTS} noun={["exercise", "exercises"]} count={(p) => filter(p).length} onChange={(p) => { setPick(p); setLimit(10); }} />

      <section className="card" style={{ gap: 0, paddingTop: 6, paddingBottom: 6 }}>
        {shown.length === 0 && <span className="muted small" style={{ padding: "10px 0" }}>No exercises match.</span>}
        {shown.map((e) => {
          const picked = picks.includes(e.id);
          const fav = d.favourites.includes(e.id);
          return (
            <div key={e.id} className="list-row">
              <ExerciseThumb id={e.id} equipment={e.equipment} bodyPart={e.body_part} />
              <Link href={`/exercises/${encodeURIComponent(e.id)}`} className="grow">
                <div style={{ fontWeight: 600 }}>
                  {e.name} {e.mine && <span className="tag green" style={{ marginLeft: 4 }}>MINE</span>}
                </div>
                <div className="small muted">{[e.body_part, e.equipment, e.target].filter(Boolean).join(" · ")}</div>
              </Link>
              <button className="icon-btn sm plain" style={{ color: fav ? "#ffd84d" : "var(--text-faint)" }} aria-pressed={fav} aria-label={`Favourite ${e.name}`} onClick={() => toggleFav(e.id)}>
                <StarIcon size={20} filled={fav} />
              </button>
              <button className="icon-btn sm" style={picked ? { background: "var(--accent)", color: "var(--on-accent)" } : { color: "var(--accent)" }} aria-pressed={picked} aria-label={`Add ${e.name} to my workout`} onClick={() => togglePick(e.id)}>
                {picked ? <CheckIcon size={16} /> : <PlusIcon size={18} />}
              </button>
            </div>
          );
        })}
        {list.length > limit && (
          <button className="link" style={{ padding: "10px 0", alignSelf: "flex-start" }} onClick={() => setLimit(limit + 10)}>Show more ({list.length - limit} left)</button>
        )}
      </section>

      {making ? (
        <section className="card">
          <span className="card-title">Make my own exercise</span>
          <input className="input" placeholder="Name" value={own.name} onChange={(e) => setOwn({ ...own, name: e.target.value })} aria-label="Name" autoFocus />
          <div className="row">
            <select className="select" value={own.part} onChange={(e) => setOwn({ ...own, part: e.target.value as BodyPart })} aria-label="Body part">
              {BODY_PARTS.map((p) => <option key={p}>{p}</option>)}
            </select>
            <select className="select" value={own.equipment} onChange={(e) => setOwn({ ...own, equipment: e.target.value as Equipment })} aria-label="Equipment">
              {EQUIPMENT.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <textarea className="textarea" placeholder="Notes and steps (optional)" value={own.notes} onChange={(e) => setOwn({ ...own, notes: e.target.value })} aria-label="Notes" />
          <span className="small muted">Only you see it. It&apos;s marked MINE in the list.</span>
          <div className="row">
            <button className="btn grow" onClick={() => setMaking(false)}>Cancel</button>
            <button className="btn primary grow" disabled={!own.name.trim()} onClick={saveOwn}>Save</button>
          </div>
        </section>
      ) : (
        <button className="btn dashed" onClick={() => { setOwn({ ...own, name: q.trim(), part: pick.sel.parts?.length === 1 ? (pick.sel.parts[0] as BodyPart) : own.part }); setMaking(true); }}>
          + Make my own exercise{q.trim() && list.length === 0 ? `: “${q.trim()}”` : ""}
        </button>
      )}

      {picks.length > 0 && (
        <div className="bottombar">
          <button className="btn primary block" onClick={() => router.push("/workout/new")}>
            Add {picks.length} to my workout ›
          </button>
        </div>
      )}
    </>
  );
}
