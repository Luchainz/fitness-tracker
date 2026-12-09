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
  const [part, setPart] = useState<"All" | BodyPart>("All");
  const [equipment, setEquipment] = useState<"" | Equipment>("");
  const [favs, setFavs] = useState(false);
  const [limit, setLimit] = useState(10);
  const [making, setMaking] = useState(false);
  const [own, setOwn] = useState({ name: "", part: "Chest" as BodyPart, equipment: "Bodyweight" as Equipment, notes: "" });

  const text = q.trim().toLowerCase();
  const list = allExercises(d).filter((e) =>
    (part === "All" || e.body_part === part) &&
    (!equipment || e.equipment === equipment) &&
    (!favs || d.favourites.includes(e.id)) &&
    (!text || [e.name, e.body_part, e.equipment, e.target].some((f) => f.toLowerCase().includes(text))),
  );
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
      <div className="chips" style={{ flexWrap: "nowrap", overflowX: "auto", paddingBottom: 2 }}>
        {(["All", ...BODY_PARTS] as const).map((p) => (
          <button key={p} className={`chip ${part === p ? "on" : ""}`} style={{ flex: "none" }} aria-pressed={part === p} onClick={() => { setPart(p); setLimit(10); }}>{p}</button>
        ))}
      </div>
      <div className="row">
        <select className="select grow" value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment | "")} aria-label="Equipment">
          <option value="">Any equipment</option>
          {EQUIPMENT.map((x) => <option key={x}>{x}</option>)}
        </select>
        <button className={`chip ${favs ? "on" : ""}`} aria-pressed={favs} onClick={() => setFavs(!favs)}><StarIcon size={16} filled={favs} /> Favourites</button>
      </div>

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
        <button className="btn dashed" onClick={() => { setOwn({ ...own, name: q.trim(), part: part === "All" ? own.part : part }); setMaking(true); }}>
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
