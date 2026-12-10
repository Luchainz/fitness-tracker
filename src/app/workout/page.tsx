"use client";

import Link from "next/link";
import { PickField } from "@/components/FilterSheet";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Screen } from "@/components/Chrome";
import { YourWorkoutsGrid } from "@/components/YourWorkouts";
import { BodyTypePlans, ProgramTiles } from "@/components/ProgramCards";
import { CalendarIcon, SearchIcon } from "@/components/Icons";
import { BookmarkIcon, LibRow } from "@/components/LibraryCards";
import { MoveRow, PartShelf } from "@/components/PartShelf";
import { QueueTray } from "@/components/QueueTray";
import { CategoryShelf, ShelfFor } from "@/components/Shelf";
import { keywordMatch } from "@/lib/queue";
import { allExercises } from "@/lib/workouts";
import { PARTS } from "@/lib/parts";
import { YourPlanCard, planState } from "@/components/PlanWeeks";
import { LIBRARY, category, defaultFit, libWorkout } from "@/lib/library";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { isSaved, materialize, occurrences, routineParts, startRoutine, toggleSaved } from "@/lib/routines";
import type { Data, Routine, Workout } from "@/lib/types";
import { update } from "@/lib/store";
import { STATUS_TEXT, countExercises, countSets, sortedWorkouts } from "@/lib/workouts";

// Workout tab (3.4, changed Dec 10): browsing. Your plan if you have one, the shelves (Categories first), Your workouts, then
// Browse by Body part / Programs with one search. Building happens in one place (/workout/new); + here adds to it. Earlier:
// Your workouts as a 2-column tile grid (Saved / Scheduled / Completed / Made by me open their list here).
export default function WorkoutTab() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

type Tile = "saved" | "scheduled" | "completed" | "mine";
type Sort = "recent" | "part" | "used" | "az";


function Body({ d }: { d: Data }) {
  const router = useRouter();
  const params = useSearchParams();
  const today = todayKey();
  const all = sortedWorkouts(d);
  const active = all.filter((w) => w.status === "in_progress" || w.status === "paused");
  const planned = all.filter((w) => w.status === "planned").sort((a, b) => (a.date < b.date ? -1 : 1));
  const upcoming = occurrences(d, today, addDays(today, 60));
  const completed = all.filter((w) => w.status === "completed" || w.status === "incomplete").reverse();
  const routines = Object.values(d.routines);
  const saved = d.saved.filter((k) => (k.startsWith("w:") ? d.workouts[k.slice(2)] : k.startsWith("p:") ? d.programs.find((p) => p.id === k.slice(2)) : k.startsWith("l:") ? libWorkout(k.slice(2)) : d.routines[k.slice(2)]));
  const fit = defaultFit(d);
  const myPlan = planState(d);

  const first = (params.get("tab") as Tile | null) ?? (planned.length || upcoming.length ? "scheduled" : completed.length ? "completed" : "scheduled");
  const [tile, setTile] = useState<Tile | null>(params.get("tab") ? first : null);
  const [showAll, setShowAll] = useState(false);
  const [sort, setSort] = useState<Sort>("recent");
  // Browse by Body part or Programs (owner, Dec 10): categories are the Categories row above, so no Category tab.
  const [by, setBy] = useState<"part" | "prog">(() => { const q = params.get("by"); if (q === "part" || q === "prog") return q; try { return localStorage.getItem("giddit:browseBy") === "prog" ? "prog" : "part"; } catch { return "part"; } });
  const [openPart, setOpenPart] = useState<string | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => { if (params.get("by")) setTimeout(() => document.getElementById("browse-by")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); }, [params]);
  useEffect(() => { try { localStorage.setItem("giddit:browseBy", by); } catch {} }, [by]);

  const sortedRoutines = [...routines].sort((a, b) =>
    sort === "az" ? a.name.localeCompare(b.name)
      : sort === "used" ? b.timesUsed - a.timesUsed
        : sort === "part" ? routineParts(a).localeCompare(routineParts(b))
          : (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt);

  // Search under Browse by: exercises by keyword (with +) and ready-made workouts by name, focus or kit.
  const text = q.trim().toLowerCase();
  const exHits = text ? allExercises(d).filter((e) => keywordMatch(e, text)).slice(0, 12) : [];
  const wHits = text ? LIBRARY.filter((w) => [w.name, w.focus, w.equipment, w.format, category(w.cat)?.name ?? ""].join(" ").toLowerCase().includes(text.replace(/s$/, ""))).slice(0, 6) : [];


  const rows: React.ReactNode[] =
    tile === "saved"
      ? saved.map((k) => (k.startsWith("l:")
        ? <LibRow key={k} d={d} w={libWorkout(k.slice(2))!} fit={fit} />
        : k.startsWith("w:")
        ? <WorkoutRow key={k} d={d} w={d.workouts[k.slice(2)]} today={today} />
        : k.startsWith("p:")
          ? <ProgramRow key={k} name={d.programs.find((p) => p.id === k.slice(2))!.name} onRemove={() => toggleSaved(k)} />
        : <RoutineRow key={k} d={d} r={d.routines[k.slice(2)]} onStart={(id) => router.push(`/workout/${startRoutine(id)}`)} />))
      : tile === "scheduled"
        ? [
          ...planned.map((w) => ({ date: w.date, node: <WorkoutRow key={w.id} d={d} w={w} today={today} /> })),
          ...upcoming.map((o) => ({
            date: o.date,
            node: (
              <div key={`${o.schedule.id}:${o.date}`} className="list-row">
                <span className="muted"><CalendarIcon size={18} /></span>
                <div className="grow">
                  <b>{o.routine.name}</b>
                  <div className="small muted">
                    {shortDate(o.date)}{o.date === today ? " · Today" : ""} · from My routines{o.schedule.repeat === "weekly" ? " · every week" : ""}
                  </div>
                </div>
                <button className="btn tiny primary" onClick={() => router.push(`/workout/${materialize(o)}`)}>{o.date === today ? "Start" : "Open"}</button>
              </div>
            ),
          })),
        ].sort((a, b) => (a.date < b.date ? -1 : 1)).map((x) => x.node)
        : tile === "completed"
          ? completed.map((w) => <WorkoutRow key={w.id} d={d} w={w} today={today} />)
          : tile === "mine" ? sortedRoutines.map((r) => <RoutineRow key={r.id} d={d} r={r} onStart={(id) => router.push(`/workout/${startRoutine(id)}`)} />) : [];
  const shown = showAll ? rows : rows.slice(0, 3);

  const empty: Record<Tile, string> = {
    saved: "Nothing saved yet. Tap the bookmark on any workout to keep it here.",
    scheduled: "Nothing scheduled. Press + New and pick a day, or save a routine to a date.",
    completed: "No finished workouts yet. Start one, check off your sets, and press Finish.",
    mine: "No routines yet. Build a workout and press Save as routine.",
  };

  const pick1 = (t: Tile) => {
    const opening = tile !== t;
    setTile(opening ? t : null);
    setShowAll(false);
    // Bring the list into view so the tap clearly did something.
    if (opening) setTimeout(() => document.getElementById("your-list")?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
  };

  return (
    <>
      <div className="between">
        <h1 className="title">Workouts</h1>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" aria-label="Search workouts and exercises" onClick={() => { const el = document.getElementById("browse-search") as HTMLInputElement | null; el?.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => el?.focus(), 300); }}><SearchIcon /></button>
          <button className="icon-btn" aria-label="Saved workouts" onClick={() => pick1("saved")}><BookmarkIcon on={tile === "saved"} size={20} /></button>
        </div>
      </div>

      {active.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="card featured">
          <span className="label accent">{STATUS_TEXT[w.status]}</span>
          <span className="between"><span className="card-title">{w.name}</span><span className="link">Continue ›</span></span>
        </Link>
      ))}

      {myPlan && <YourPlanCard d={d} />}

      <CategoryShelf />
      <ShelfFor k="again" d={d} fit={fit} sub="Done before · go again" />
      <ShelfFor k="quick" d={d} fit={fit} />

      <YourWorkoutsGrid d={d} onPick={pick1} open={tile} />

      {tile && (
        <section id="your-list" className="card" style={{ gap: 0, scrollMarginBottom: 100 }}>
          {tile === "mine" && routines.length > 1 && (
            <div style={{ paddingBottom: 8 }}>
              <PickField label="Sort" value={[sort]} options={[["recent", "Recent"], ["part", "Body part"], ["used", "Most used"], ["az", "A–Z"]]} onChange={(v) => v[0] && setSort(v[0] as typeof sort)} />
            </div>
          )}
          {tile === "completed" && completed.length > 0 && (
            <span className="between small" style={{ paddingBottom: 4 }}><span className="muted">{completed.length} total</span><Link className="link" href="/achievements">Achievements ›</Link></span>
          )}
          {rows.length === 0 && <span className="muted small">{empty[tile]}</span>}
          {shown}
          {rows.length > 3 && !showAll && (
            <button className="link" style={{ paddingTop: 10, alignSelf: "flex-start" }} onClick={() => setShowAll(true)}>Show all {rows.length}</button>
          )}
        </section>
      )}

      <ShelfFor k="calm" d={d} fit={fit} />

      <section className="stack" id="browse-by" style={{ scrollMarginTop: 12 }}>
        <div className="between">
          <h2 className="title" style={{ fontSize: 26 }}>Browse by</h2>
          <Link className="pill-btn" href="/places">🎒 My equipment</Link>
        </div>
        <div className="seg browse-seg" role="group" aria-label="Browse by">
          <button className={by === "part" ? "on" : ""} aria-pressed={by === "part"} onClick={() => setBy("part")}>Body part</button>
          <button className={by === "prog" ? "on" : ""} aria-pressed={by === "prog"} onClick={() => setBy("prog")}>Programs</button>
        </div>
        <label className="search-field">
          <SearchIcon size={18} />
          <input id="browse-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exercises, Pilates, dumbbells…" aria-label="Search exercises and workouts" enterKeyHint="search" />
          {q && <button aria-label="Clear search" onClick={() => setQ("")}>✕</button>}
        </label>
        {text ? (
          <div className="stack-sm">
            {wHits.length > 0 && <span className="label">Workouts</span>}
            {wHits.map((w) => <LibRow key={w.key} d={d} w={w} fit={fit} />)}
            {exHits.length > 0 && <span className="label" style={{ marginTop: 6 }}>Exercises · tap + to queue</span>}
            {exHits.map((e) => <MoveRow key={e.id} d={d} e={e} />)}
            {!wHits.length && !exHits.length && <span className="small muted">Nothing for “{q}”. Try a body part, a move, or equipment like dumbbell or kettlebell.</span>}
          </div>
        ) : by === "part" ? PARTS.map((p) => (
            <PartShelf key={p.part} d={d} p={p} fit={fit} open={openPart === p.part}
              onToggle={() => {
                const next = openPart === p.part ? null : p.part;
                setOpenPart(next);
                if (next) setTimeout(() => document.getElementById(`part-${p.part.replace(/\s/g, "-")}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
              }} />
          ))
          : (
            <>
              <span className="label">Ready to go</span>
              <ProgramTiles />
              <BodyTypePlans />
              <Link className="btn block" href="/programs">Set up your own program ›</Link>
            </>
          )}
      </section>

      <QueueTray d={d} />
    </>
  );
}

function Bookmark({ d, k, name }: { d: Data; k: string; name: string }) {
  const on = isSaved(d, k);
  return (
    <button className="icon-btn sm plain" style={{ color: on ? "var(--accent)" : "var(--text-faint)" }} aria-pressed={on} aria-label={`${on ? "Unsave" : "Save"} ${name}`} onClick={() => toggleSaved(k)}>
      <BookmarkIcon on={on} />
    </button>
  );
}

function WorkoutRow({ d, w, today }: { d: Data; w: Workout; today: string }) {
  const sub = `${shortDate(w.date)}${w.date === today ? " · Today" : ""} · ${countExercises(w)} ex · ${countSets(w)} sets`;
  const done = w.status === "completed" || w.status === "incomplete";
  return (
    <div className="list-row">
      <div className="grow">
        <Link href={done ? `/day/${w.id}` : `/workout/${w.id}`} style={{ fontWeight: 600 }}>{w.name}</Link>
        <div className="small muted">{sub}{w.status === "incomplete" ? " · Incomplete" : ""}{w.routineId && d.routines[w.routineId] ? " · My routine" : ""}</div>
      </div>
      <Bookmark d={d} k={`w:${w.id}`} name={w.name} />
      {done ? (
        <Link className="btn tiny" href={`/workout/new?from=${w.id}`}>Do again</Link>
      ) : (
        <Link className="btn tiny primary" href={`/workout/${w.id}`}>{w.status === "planned" ? (w.date === today ? "Start" : "Open") : "Resume"}</Link>
      )}
    </div>
  );
}

function RoutineRow({ d, r, onStart }: { d: Data; r: Routine; onStart: (id: string) => void }) {
  const n = r.blocks.reduce((t, b) => t + b.exercises.length, 0);
  return (
    <div className="list-row" style={{ flexWrap: "wrap" }}>
      <div className="grow">
        <b>{r.name}</b>
        <div className="small muted">
          {routineParts(r)} · {n} ex · {r.timesUsed ? `used ${r.timesUsed}×${r.lastUsed ? `, last ${shortDate(r.lastUsed)}` : ""}` : "not used yet"}
        </div>
      </div>
      <Bookmark d={d} k={`r:${r.id}`} name={r.name} />
      <Link className="btn tiny" href={`/workout/new?routine=${r.id}`}>Use as base</Link>
      <button className="btn tiny primary" onClick={() => onStart(r.id)}>Start</button>
    </div>
  );
}

function ProgramRow({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <div className="list-row">
      <div className="grow"><b>{name}</b><div className="small muted">Program · saved for later</div></div>
      <button className="icon-btn sm plain" style={{ color: "var(--accent)" }} aria-label={`Unsave ${name}`} onClick={onRemove}><BookmarkIcon on /></button>
      <Link className="btn tiny primary" href="/programs">Open</Link>
    </div>
  );
}
