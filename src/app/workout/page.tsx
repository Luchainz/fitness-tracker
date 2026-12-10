"use client";

import Link from "next/link";
import { PickField } from "@/components/FilterSheet";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Screen } from "@/components/Chrome";
import { YourWorkoutsGrid } from "@/components/YourWorkouts";
import { BodyTypePlans, ProgramTiles } from "@/components/ProgramCards";
import { CalendarIcon, ChevronRight, PlusIcon, SearchIcon } from "@/components/Icons";
import { BookmarkIcon, CATEGORIES, CategoryCard, LibRow } from "@/components/LibraryCards";
import { MoveRow, PartShelf } from "@/components/PartShelf";
import { QueueTray } from "@/components/QueueTray";
import { Shelf, ShelfCard, weekNumber } from "@/components/Shelf";
import { keywordMatch } from "@/lib/queue";
import { allExercises } from "@/lib/workouts";
import { PARTS } from "@/lib/parts";
import { YourPlanCard, planState } from "@/components/PlanWeeks";
import { LIBRARY, category, defaultFit, libWorkout, plan } from "@/lib/library";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { isSaved, materialize, occurrences, routineParts, startRoutine, toggleSaved } from "@/lib/routines";
import type { Data, Routine, Workout } from "@/lib/types";
import { update } from "@/lib/store";
import { STATUS_TEXT, countExercises, countSets, sortedWorkouts } from "@/lib/workouts";

// Workout tab (3.4, changed Dec 10): workouts first. Your plan if you have one (no Today's pick), View all, Browse by category (big cards), then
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

/** Big white line icon for the Your workouts tiles. */
function Art({ d, fill = false }: { d: string; fill?: boolean }) {
  return (
    <svg width="58" height="58" viewBox="0 0 24 24" fill={fill ? "rgba(255,255,255,.95)" : "none"} stroke="#fff" strokeWidth={fill ? 1.2 : 2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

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
  const [by, setBy] = useState<"cat" | "part" | "prog">(() => { const q = params.get("by"); if (q === "part" || q === "cat" || q === "prog") return q; try { return (localStorage.getItem("giddit:browseBy") as "cat" | "part" | "prog") || "cat"; } catch { return "cat"; } });
  const [openPart, setOpenPart] = useState<string | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => { if (params.get("by") === "part") setTimeout(() => document.getElementById("browse-by")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); }, [params]);
  useEffect(() => { try { localStorage.setItem("giddit:browseBy", by); } catch {} }, [by]);

  const sortedRoutines = [...routines].sort((a, b) =>
    sort === "az" ? a.name.localeCompare(b.name)
      : sort === "used" ? b.timesUsed - a.timesUsed
        : sort === "part" ? routineParts(a).localeCompare(routineParts(b))
          : (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt);

  // Shelves (owner, Dec 10): music-app style rows of big square cards.
  const wk = weekNumber();
  const fresh = Array.from({ length: 8 }, (_, i) => LIBRARY[(wk * 5 + i * 7) % LIBRARY.length]).filter((w, i, a) => a.indexOf(w) === i);
  const jumpBack = [...new Set(completed.map((w) => w.libraryId).filter((k): k is string => !!k))].map((k) => libWorkout(k)).filter((w): w is NonNullable<typeof w> => !!w).slice(0, 8);
  const quick = LIBRARY.filter((w) => plan(w, fit).minutes <= 20 && !fresh.includes(w)).slice(0, 8);
  const calm = LIBRARY.filter((w) => w.cat === "pilates" || w.cat === "yoga" || w.cat === "mobility").filter((w) => !fresh.includes(w)).slice(0, 8);
  // Search under Browse by: exercises by keyword (with +) and ready-made workouts by name, focus or kit.
  const text = q.trim().toLowerCase();
  const exHits = text ? allExercises(d).filter((e) => keywordMatch(e, text)).slice(0, 12) : [];
  const wHits = text ? LIBRARY.filter((w) => [w.name, w.focus, w.equipment, w.format, category(w.cat)?.name ?? ""].join(" ").toLowerCase().includes(text.replace(/s$/, ""))).slice(0, 6) : [];

  const scheduledCount = planned.length + upcoming.length;
  const plural = (n: number) => `${n} workout${n === 1 ? "" : "s"}`;
  const big: { name: string; sub: string; bg: string; art: React.ReactNode; k?: Tile; href?: string }[] = [
    { k: "saved", name: "Saved", sub: plural(saved.length), bg: "linear-gradient(140deg,#b7f43c,#2f7d1e)", art: <Art d="M6 3.5h12v17l-6-4.2-6 4.2z" fill /> },
    { href: "/workout/browse", name: "All workouts", sub: plural(LIBRARY.length), bg: "linear-gradient(140deg,#8a4fd8,#2f8cff)", art: <Art d="M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z" fill /> },
    { k: "scheduled", name: "Scheduled", sub: plural(scheduledCount), bg: "linear-gradient(140deg,#2f8cff,#18b6a4)", art: <Art d="M3.5 5h17v15h-17zM3.5 10h17M8 3v4M16 3v4" /> },
    { k: "completed", name: "Completed", sub: plural(completed.length), bg: "linear-gradient(140deg,#f0a830,#e8364a)", art: <Art d="M5 12.5l4.5 4.5L19 7.5" /> },
    { k: "mine", name: "Made by me", sub: plural(routines.length), bg: "linear-gradient(140deg,#e267b8,#8a4fd8)", art: <Art d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /> },
    { href: "/programs", name: "Programs", sub: "2–4 week plans", bg: "linear-gradient(140deg,#18b6a4,#7fae1f)", art: <Art d="M4 19h16M5 15l4-5 4 3 6-7" /> },
    { href: "/coach", name: "Build workout", sub: "Pick a body part, I do the rest", bg: "linear-gradient(140deg,#ff6a3d,#e267b8)", art: <Art d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z" fill /> },
    { href: "/workout/new", name: "Build your own", sub: "From scratch", bg: "linear-gradient(140deg,#5a6360,#242a26)", art: <Art d="M12 5v14M5 12h14" /> },
  ];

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
          <Link className="icon-btn" href="/exercises" aria-label="Search exercises"><SearchIcon /></Link>
          <button className="icon-btn" aria-label="Saved workouts" onClick={() => pick1("saved")}><BookmarkIcon on={tile === "saved"} size={20} /></button>
        </div>
      </div>

      {active.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="card featured">
          <span className="label accent">{STATUS_TEXT[w.status]}</span>
          <span className="between"><span className="card-title">{w.name}</span><span className="link">Continue ›</span></span>
        </Link>
      ))}

      <Link href="/coach" className="build-cta">
        <span className="add-big-plus" aria-hidden>+</span>
        <span className="grow">
          <b>Build a workout</b>
          <span className="small" style={{ display: "block", opacity: .8 }}>Pick what to work on. I&apos;ll pick the moves.</span>
        </span>
        <ChevronRight />
      </Link>

      {myPlan && <YourPlanCard d={d} />}

      <Shelf title="New this week" href="/workout/browse">
        {fresh.map((w) => <ShelfCard key={w.key} w={w} fit={fit} />)}
      </Shelf>
      {jumpBack.length > 0 && (
        <Shelf title="Jump back in" href="/workout?tab=completed">
          {jumpBack.map((w) => <ShelfCard key={w.key} w={w} fit={fit} sub="Done before · go again" />)}
        </Shelf>
      )}
      <Shelf title="Quick hits · 20 min or less" href="/workout/browse">
        {quick.map((w) => <ShelfCard key={w.key} w={w} fit={fit} />)}
      </Shelf>

      <Link href="/workout/browse" className="card" style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: "18px 16px" }}>
        <span className="grow">
          <span style={{ display: "block", fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 20 }}>View all</span>
          <span className="small muted">{LIBRARY.length} workouts · every one fits your level</span>
        </span>
        <ChevronRight />
      </Link>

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

      {calm.length > 0 && (
        <Shelf title="Pilates, yoga & stretch" href="/workout/browse?c=pilates">
          {calm.map((w) => <ShelfCard key={w.key} w={w} fit={fit} />)}
        </Shelf>
      )}

      <section className="stack" id="browse-by" style={{ scrollMarginTop: 12 }}>
        <div className="between">
          <h2 className="title" style={{ fontSize: 26 }}>Browse by</h2>
          <Link className="pill-btn" href="/places">🎒 My equipment</Link>
        </div>
        <div className="seg browse-seg" role="group" aria-label="Browse by">
          <button className={by === "cat" ? "on" : ""} aria-pressed={by === "cat"} onClick={() => setBy("cat")}>Category</button>
          <button className={by === "part" ? "on" : ""} aria-pressed={by === "part"} onClick={() => setBy("part")}>Body part</button>
          <button className={by === "prog" ? "on" : ""} aria-pressed={by === "prog"} onClick={() => setBy("prog")}>Programs</button>
        </div>
        <label className="search-field">
          <SearchIcon size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exercises, Pilates, dumbbells…" aria-label="Search exercises and workouts" enterKeyHint="search" />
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
        ) : by === "cat" ? CATEGORIES.map((c) => <CategoryCard key={c.key} c={c} />)
          : by === "part" ? PARTS.map((p) => (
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
