"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Screen } from "@/components/Chrome";
import { CalendarIcon, CheckIcon, PlusIcon, SearchIcon, TimerIcon } from "@/components/Icons";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { isSaved, materialize, occurrences, routineParts, startRoutine, toggleSaved } from "@/lib/routines";
import type { Data, Routine, Workout } from "@/lib/types";
import { STATUS_TEXT, countExercises, countSets, sortedWorkouts } from "@/lib/workouts";

// Workout tab (3.4). Stage 2: Your workouts: Saved / Scheduled / Completed / Made by me, each card with a bookmark.
// Programs and Browse by kind come in stage 4.
export default function WorkoutTab() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

type Tile = "saved" | "scheduled" | "completed" | "mine";
type Sort = "recent" | "part" | "used" | "az";

const BookmarkIcon = ({ on }: { on: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
    <path d="M6 3.5h12v17l-6-4.2-6 4.2z" />
  </svg>
);
const PencilIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" />
  </svg>
);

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
  const saved = d.saved.filter((k) => (k.startsWith("w:") ? d.workouts[k.slice(2)] : k.startsWith("p:") ? d.programs.find((p) => p.id === k.slice(2)) : d.routines[k.slice(2)]));

  const first = (params.get("tab") as Tile | null) ?? (planned.length || upcoming.length ? "scheduled" : completed.length ? "completed" : "scheduled");
  const [tile, setTile] = useState<Tile>(first);
  const [showAll, setShowAll] = useState(false);
  const [sort, setSort] = useState<Sort>("recent");

  const sortedRoutines = [...routines].sort((a, b) =>
    sort === "az" ? a.name.localeCompare(b.name)
      : sort === "used" ? b.timesUsed - a.timesUsed
        : sort === "part" ? routineParts(a).localeCompare(routineParts(b))
          : (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt);

  const scheduledCount = planned.length + upcoming.length;
  const tiles = [
    { k: "saved" as const, name: "Saved", n: saved.length, icon: <BookmarkIcon on={false} /> },
    { k: "scheduled" as const, name: "Scheduled", n: scheduledCount, icon: <TimerIcon size={20} /> },
    { k: "completed" as const, name: "Completed", n: completed.length, icon: <CheckIcon size={20} /> },
    { k: "mine" as const, name: "Made by me", n: routines.length, icon: <PencilIcon /> },
  ];

  const rows: React.ReactNode[] =
    tile === "saved"
      ? saved.map((k) => (k.startsWith("w:")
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
          : sortedRoutines.map((r) => <RoutineRow key={r.id} d={d} r={r} onStart={(id) => router.push(`/workout/${startRoutine(id)}`)} />);
  const shown = showAll ? rows : rows.slice(0, 3);

  const empty: Record<Tile, string> = {
    saved: "Nothing saved yet. Tap the bookmark on any workout or routine to keep it here.",
    scheduled: "Nothing scheduled. Press + New and pick a day, or save a routine to a date.",
    completed: "No finished workouts yet. Start one, check off your sets, and press Finish.",
    mine: "No routines yet. Build a workout and press Save as routine.",
  };

  return (
    <>
      <div className="between">
        <h1 className="title">Workout</h1>
        <div className="row">
          <Link className="icon-btn" href="/exercises" aria-label="Search exercises"><SearchIcon /></Link>
          <Link className="btn primary small" href="/workout/new"><PlusIcon size={18} /> New</Link>
        </div>
      </div>

      {active.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="card featured">
          <span className="label accent">{STATUS_TEXT[w.status]}</span>
          <span className="between"><span className="card-title">{w.name}</span><span className="link">Continue ›</span></span>
        </Link>
      ))}

      <Link href="/programs" className="card" style={{ background: "linear-gradient(150deg, var(--accent-soft-bg), var(--surface) 70%)", border: "1px solid var(--accent-border)", flexDirection: "row", alignItems: "center", gap: 12 }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 19h16" /><path d="M5 15l4-5 4 3 6-7" /></svg>
        <span className="grow"><b>Programs</b><span className="small muted" style={{ display: "block" }}>2–4 week plans that level up: beginner → advanced</span></span>
        <span className="link">›</span>
      </Link>

      <section className="stack-sm">
        <span className="label">Your workouts</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
          {tiles.map((t) => (
            <button
              key={t.k}
              className="card"
              style={{ padding: "12px 8px", alignItems: "center", gap: 4, border: tile === t.k ? "1px solid var(--accent)" : "1px solid transparent", textAlign: "center" }}
              aria-pressed={tile === t.k}
              onClick={() => { setTile(t.k); setShowAll(false); }}
            >
              <span className={tile === t.k ? "accent" : "muted"}>{t.icon}</span>
              <span style={{ fontWeight: 600, fontSize: 12.5, lineHeight: 1.2 }}>{t.name}</span>
              <span className="small muted">{t.n}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card" style={{ gap: 0 }}>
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

      <Link href="/exercises" className="card">
        <span className="between"><span className="card-title">Exercise library</span><span className="link">Open ›</span></span>
        <span className="small muted">87 starter exercises with a 3D how-to. Pick some and add them to a new workout.</span>
      </Link>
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
