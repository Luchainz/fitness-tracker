"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Screen } from "@/components/Chrome";
import { CalendarIcon, ChevronRight, PlusIcon, SearchIcon } from "@/components/Icons";
import { BookmarkIcon, CATEGORIES, CategoryCard, LibRow, LibThumb, PartCard } from "@/components/LibraryCards";
import { PARTS } from "@/lib/parts";
import { YourPlanCard, planState } from "@/components/PlanWeeks";
import { LIBRARY, category, defaultFit, libWorkout, pickWhy, plan, todaysPick } from "@/lib/library";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { isSaved, materialize, occurrences, routineParts, startRoutine, toggleSaved } from "@/lib/routines";
import type { Data, Routine, Workout } from "@/lib/types";
import { update } from "@/lib/store";
import { STATUS_TEXT, countExercises, countSets, sortedWorkouts } from "@/lib/workouts";

// Workout tab (3.4, changed Dec 9): workouts first. Today's pick, View all, Browse by category (big cards), then
// Your workouts: Saved / Scheduled / Completed / Made by me, plus Programs and Build your own.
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
  const pick = todaysPick(d, today);
  const myPlan = planState(d);
  const pickCat = category(pick.cat)!;

  const first = (params.get("tab") as Tile | null) ?? (planned.length || upcoming.length ? "scheduled" : completed.length ? "completed" : "scheduled");
  const [tile, setTile] = useState<Tile | null>(params.get("tab") ? first : null);
  const [showAll, setShowAll] = useState(false);
  const [sort, setSort] = useState<Sort>("recent");
  const [by, setBy] = useState<"cat" | "part">(() => { try { return (localStorage.getItem("giddit:browseBy") as "cat" | "part") || "cat"; } catch { return "cat"; } });
  useEffect(() => { try { localStorage.setItem("giddit:browseBy", by); } catch {} }, [by]);

  const sortedRoutines = [...routines].sort((a, b) =>
    sort === "az" ? a.name.localeCompare(b.name)
      : sort === "used" ? b.timesUsed - a.timesUsed
        : sort === "part" ? routineParts(a).localeCompare(routineParts(b))
          : (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt);

  const scheduledCount = planned.length + upcoming.length;
  const plural = (n: number) => `${n} workout${n === 1 ? "" : "s"}`;
  const big: { name: string; sub: string; bg: string; art: React.ReactNode; k?: Tile; href?: string }[] = [
    { k: "saved", name: "Saved", sub: plural(saved.length), bg: "linear-gradient(140deg,#b7f43c,#2f7d1e)", art: <Art d="M6 3.5h12v17l-6-4.2-6 4.2z" fill /> },
    { href: "/workout/browse", name: "All workouts", sub: plural(LIBRARY.length), bg: "linear-gradient(140deg,#8a4fd8,#2f8cff)", art: <Art d="M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z" fill /> },
    { k: "scheduled", name: "Scheduled", sub: plural(scheduledCount), bg: "linear-gradient(140deg,#2f8cff,#18b6a4)", art: <Art d="M3.5 5h17v15h-17zM3.5 10h17M8 3v4M16 3v4" /> },
    { k: "completed", name: "Completed", sub: plural(completed.length), bg: "linear-gradient(140deg,#f0a830,#e8364a)", art: <Art d="M5 12.5l4.5 4.5L19 7.5" /> },
    { k: "mine", name: "Made by me", sub: plural(routines.length), bg: "linear-gradient(140deg,#e267b8,#8a4fd8)", art: <Art d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /> },
    { href: "/programs", name: "Programs", sub: "2–4 week plans", bg: "linear-gradient(140deg,#18b6a4,#7fae1f)", art: <Art d="M4 19h16M5 15l4-5 4 3 6-7" /> },
    { href: "/coach", name: "Help me build it", sub: "Pick a body part, I do the rest", bg: "linear-gradient(140deg,#ff6a3d,#e267b8)", art: <Art d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z" fill /> },
    { href: "/workout/new", name: "Build your own", sub: "From scratch", bg: "linear-gradient(140deg,#5a6360,#242a26)", art: <Art d="M12 5v14M5 12h14" /> },
    { href: "/plan", name: "Build my week", sub: "5 quick questions", bg: "linear-gradient(140deg,#f0a830,#7fae1f)", art: <Art d="M3.5 5h17v15h-17zM3.5 10h17M8 14h3M13 14h3M8 17h3" /> },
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

  const pickPlan = plan(pick, fit);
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
          <Link className="icon-btn" href="/workout/new" aria-label="Build your own workout"><PlusIcon /></Link>
        </div>
      </div>

      {active.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="card featured">
          <span className="label accent">{STATUS_TEXT[w.status]}</span>
          <span className="between"><span className="card-title">{w.name}</span><span className="link">Continue ›</span></span>
        </Link>
      ))}

      {myPlan ? <YourPlanCard d={d} /> : (
      <Link href={`/workout/browse/${pick.key}`} className="card" style={{ flexDirection: "row", gap: 14, alignItems: "center", border: "1px solid var(--accent-border)" }}>
        <LibThumb w={pick} size={88} />
        <span className="grow">
          <span className="label accent">Today&apos;s pick for you</span>
          <span style={{ display: "block", fontWeight: 700, fontSize: 17, margin: "3px 0" }}>{pick.name}</span>
          <span className="small muted">{pickPlan.minutes} min · {pickCat.name} · {["Beginner", "Intermediate", "Advanced"][fit.level]}</span>
          <span className="small" style={{ display: "block", marginTop: 4, color: "var(--accent)" }}>{pickWhy(d, today, pick)}</span>
        </span>
        <ChevronRight />
      </Link>
      )}

      <Link href="/workout/browse" className="card" style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: "18px 16px" }}>
        <span className="grow">
          <span style={{ display: "block", fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 20 }}>View all</span>
          <span className="small muted">{LIBRARY.length} workouts · every one fits your level</span>
        </span>
        <ChevronRight />
      </Link>

      <section className="stack">
        <div className="between" style={{ alignItems: "center" }}>
          <h2 className="title" style={{ fontSize: 22 }}>Browse by</h2>
          <div className="seg" role="group" aria-label="Browse by">
            <button className={by === "cat" ? "on" : ""} aria-pressed={by === "cat"} onClick={() => setBy("cat")}>Category</button>
            <button className={by === "part" ? "on" : ""} aria-pressed={by === "part"} onClick={() => setBy("part")}>Body part</button>
          </div>
        </div>
        {by === "part" && (
          <div className="seg" role="group" aria-label="Body shape" style={{ alignSelf: "flex-end", marginTop: -6 }}>
            {(["male", "female"] as const).map((x) => (
              <button key={x} className={(d.mapBody ?? "male") === x ? "on" : ""} aria-pressed={(d.mapBody ?? "male") === x} onClick={() => update((dd) => { dd.mapBody = x; })}>{x === "male" ? "Man" : "Woman"}</button>
            ))}
          </div>
        )}
        {by === "cat" ? CATEGORIES.map((c) => <CategoryCard key={c.key} c={c} />) : PARTS.map((p) => <PartCard key={p.part} p={p} fit={fit} female={d.mapBody === "female"} />)}
      </section>

      <section className="stack">
        <h2 className="title" style={{ fontSize: 22 }}>Your workouts</h2>
        <div className="hscroll big-tiles">
          {big.map((t) => {
            const inner = (
              <>
                <span className="art" style={{ background: t.bg }}>{t.art}</span>
                <b>{t.name}</b>
                <span className="cnt">{t.sub}</span>
              </>
            );
            return t.href
              ? <Link key={t.name} href={t.href} className="big-tile">{inner}</Link>
              : <button key={t.name} className="big-tile" aria-pressed={tile === t.k} onClick={() => pick1(t.k!)}>{inner}</button>;
          })}
        </div>
      </section>

      {tile && (
        <section id="your-list" className="card" style={{ gap: 0, scrollMarginBottom: 100 }}>
          {tile === "mine" && routines.length > 1 && (
            <div className="chips" style={{ paddingBottom: 8 }}>
              {([["recent", "Recent"], ["part", "Body part"], ["used", "Most used"], ["az", "A–Z"]] as const).map(([k, l]) => (
                <button key={k} className={`chip ${sort === k ? "on" : ""}`} style={{ height: 30 }} aria-pressed={sort === k} onClick={() => setSort(k)}>{l}</button>
              ))}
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
