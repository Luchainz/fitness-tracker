"use client";

import { myRoutines, newPlan } from "@/lib/mine";
import { partColor } from "@/lib/parts";
import { giddOn } from "@/lib/helpWith";
import { WorkoutsTabs } from "@/components/WorkoutsTabs";
import Link from "next/link";
import { PickField } from "@/components/FilterSheet";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Screen } from "@/components/Chrome";
import { CalendarIcon, SearchIcon } from "@/components/Icons";
import { LibRow } from "@/components/LibraryCards";
import { MoveRow } from "@/components/PartShelf";
import { RoutineRow, WorkoutRow, savedWorkoutRows } from "@/components/SavedRows";
import { PartShelfRow, PlanShelf, ShelfFor } from "@/components/Shelf";
import { GidAskRow } from "@/components/GidCoach";
import { PlanRow, RoutineSongRow, SentPlanRow } from "@/components/WorkoutsHub";
import { SentToYou } from "@/components/SentToYou";
import { keywordMatch } from "@/lib/queue";
import { allExercises } from "@/lib/workouts";
import { YourPlanCard, planState } from "@/components/PlanWeeks";
import { LIBRARY, category, defaultFit, libWorkout } from "@/lib/library";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { materialize, occurrences, routineParts, startRoutine } from "@/lib/routines";
import type { Data } from "@/lib/types";
import { update } from "@/lib/store";
import { getPlanFor, setPlanFor } from "@/lib/planFor";
import { sortedWorkouts } from "@/lib/workouts";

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
type Filter = "all" | "plan" | "saved" | "mine" | "sent";


function Body({ d }: { d: Data }) {
  const router = useRouter();
  const params = useSearchParams();
  const today = todayKey();
  const all = sortedWorkouts(d);
  const planned = all.filter((w) => w.status === "planned").sort((a, b) => (a.date < b.date ? -1 : 1));
  const upcoming = occurrences(d, today, addDays(today, 60));
  const completed = all.filter((w) => w.status === "completed" || w.status === "incomplete").reverse();
  const routines = myRoutines(d);
  const saved = d.saved.filter((k) => (k.startsWith("w:") ? d.workouts[k.slice(2)] : k.startsWith("p:") ? d.programs.find((p) => p.id === k.slice(2)) : k.startsWith("l:") ? libWorkout(k.slice(2)) : d.routines[k.slice(2)]));
  const fit = defaultFit(d);
  const myPlan = planState(d);

  const first = (params.get("tab") as Tile | null) ?? (planned.length || upcoming.length ? "scheduled" : completed.length ? "completed" : "scheduled");
  const [tile, setTile] = useState<Tile | null>(params.get("tab") ? first : null);
  const [sort, setSort] = useState<Sort>("recent");
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<"ex" | "w">("ex");
  const [filter, setFilter] = useState<Filter>(params.get("tab") === "sent" ? "sent" : params.get("tab") === "mine" ? "mine" : params.get("tab") === "saved" ? "saved" : params.get("tab") === "scheduled" ? "plan" : "all");
  const [searching, setSearching] = useState(false);
  const [shared, setShared] = useState("");
  useEffect(() => { if (params.get("by")) setTimeout(() => document.getElementById("browse")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); }, [params]);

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
      ? savedWorkoutRows(d, saved, fit, today, (id) => router.push(`/workout/${startRoutine(id)}`))
      : tile === "scheduled"
        ? [
          ...planned.map((w) => ({ date: w.date, node: <WorkoutRow key={w.id} d={d} w={w} today={today} /> })),
          ...upcoming.map((o) => ({
            date: o.date,
            node: (
              <div key={`${o.schedule.id}:${o.date}`} className="list-row">
                <span style={{ color: partColor(o.routine.blocks[0]?.part ?? "Full body") }}><CalendarIcon size={18} /></span>
                <div className="grow">
                  <b>{o.routine.name}</b>
                  <div className="small muted">
                    {shortDate(o.date)}{o.date === today ? " · Today" : ""} · from {o.routine.planDay ? (d.myPlans ?? []).find((x) => x.id === o.routine.planDay!.split(":")[0])?.name ?? "your plan" : "My workouts"}{o.schedule.repeat === "weekly" ? " · every week" : ""}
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

  const empty: Record<Tile, string> = {
    saved: "Nothing saved yet. Tap the bookmark on any workout to keep it here.",
    scheduled: "Nothing scheduled. Press + New and pick a day, or keep one of your workouts and put it on a date.",
    completed: "No finished workouts yet. Start one, check off your sets, and press Finish.",
    mine: "Nothing yet. Build a workout and press Keep as my workout, or keep one you finished.",
  };

  const sent = d.sentPlans ?? [];
  const planRows = tile === "scheduled" ? rows : [];
  return (
    <>
      <WorkoutsTabs d={d} searching={searching} onSearch={() => { setSearching(!searching); if (searching) setQ(""); }} />

      <PlanForBanner />

      {searching && (
        <label className="search-field">
          <SearchIcon size={18} />
          <input id="browse-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search workouts, exercises, dumbbells…" aria-label="Search workouts and exercises" enterKeyHint="search" autoFocus />
          {q && <button aria-label="Clear search" onClick={() => setQ("")}>✕</button>}
        </label>
      )}
      {text && (
        <div className="stack-sm">
          {/* Pick what you're searching for (owner, Dec 10): exercises (tap + to add) or ready-made workouts. */}
          <div className="seg search-scope" role="tablist" aria-label="Search in">
            <button role="tab" className={scope === "ex" ? "on" : ""} aria-selected={scope === "ex"} onClick={() => setScope("ex")}>Exercises <span className="num">{exHits.length}</span></button>
            <button role="tab" className={scope === "w" ? "on" : ""} aria-selected={scope === "w"} onClick={() => setScope("w")}>Workouts <span className="num">{wHits.length}</span></button>
          </div>
          {scope === "w" && wHits.map((w) => <LibRow key={w.key} d={d} w={w} fit={fit} />)}
          {scope === "ex" && exHits.map((e) => <MoveRow key={e.id} d={d} e={e} />)}
          {(scope === "ex" ? !exHits.length : !wHits.length) && (
            <span className="small muted">No {scope === "ex" ? "exercises" : "workouts"} for “{q.trim()}”.{(scope === "ex" ? wHits.length : exHits.length) ? ` See ${scope === "ex" ? "Workouts" : "Exercises"} above.` : " Try a body part, a move, or equipment like dumbbell."}</span>
          )}
        </div>
      )}

      {/* The All / My Plan / Made by me / Sent row was cut (owner, Dec 12): your plan is on Home and You, your own and
          sent workouts live in Saved. Those lists still open here from Saved, with a way back. */}
      {!text && filter !== "all" && <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => { setFilter("all"); setTile(null); router.replace("/workout"); }}>‹ All workouts</button>}
      {shared && <span className="small accent" role="status">{shared}</span>}

      {/* No "In progress" card here (owner, Dec 12: not redundant): the middle tab button is the way back. */}
      {!text && filter === "all" && <>
        <SentToYou />
        {/* Restructure (owner, Dec 12): one job here, find a workout at your level, then moves by body part. No
            Programs grid, Browse tab or category rows: anything else, you tell Giddit. Where you're starting is asked
            once (3 levels); after that the level chips switch the row. */}
        {/* Workouts (owner, Dec 12: "way too much going on"): 3 sections, each opens into more when tapped.
            1. Workouts Giddit would build for your experience. 2. Plans you can change. 3. Body parts & styles (each
            opens with Workouts | Exercises, the same moves reused). Then "Want something else? Tell Giddit". */}
        {/* The level switch sits at the top and sets everything below (owner, Dec 12). */}
        {!d.track ? <StartPick /> : <>
          <LevelChips d={d} />
          <ShelfFor k="level" d={d} fit={fit} limit={4} title="Workouts for you" line={LEVEL_LINE[trackLevel(d.track)]} />
        </>}
        <PlanShelf level={trackLevel(d.track)} />
        <PartShelfRow d={d} />
        {giddOn(d) && <GidAskRow title="Want something else?" line="Tell Giddit. He'll build a workout or a plan around you." />}
        <Link className="link small build-self" href="/workout/new">or build one yourself ›</Link>
      </>}

      {!text && filter === "plan" && <>
        {myPlan && <YourPlanCard d={d} />}
        <section className="card" style={{ gap: 0 }}>
          {planRows.length ? planRows : <span className="muted small">Nothing scheduled. Tap + on Home&apos;s week to plan a day.</span>}
        </section>
      </>}

      {!text && filter === "saved" && (
        <section className="card" style={{ gap: 0 }}>
          {rows.length ? rows : <span className="muted small">{empty.saved}</span>}
          <Link className="link small" style={{ paddingTop: 10 }} href="/saved">Saved exercises ›</Link>
        </section>
      )}

      {!text && filter === "mine" && (
        <section className="stack-sm">
          {/* Your plans and your workouts, all reusable (owner, Dec 12). */}
          <div className="between"><h2 className="shelf-title">My plans</h2><Link className="shelf-all" href="/programs/mine">{(d.myPlans ?? []).length > 3 ? "View all ›" : ""}</Link></div>
          {(d.myPlans ?? []).length > 0 && <div className="card song-list">{(d.myPlans ?? []).slice(0, 3).map((p) => <PlanRow key={p.id} p={p} />)}</div>}
          <button className="btn block" onClick={() => router.push(`/programs/mine?id=${newPlan()}`)}>+ New plan</button>
          <h2 className="shelf-title" style={{ marginTop: 10 }}>My workouts</h2>
          {routines.length > 1 && <PickField label="Sort" value={[sort]} options={[["recent", "Recent"], ["part", "Body part"], ["used", "Most used"], ["az", "A–Z"]]} onChange={(v) => v[0] && setSort(v[0] as typeof sort)} />}
          {routines.length ? <div className="card song-list">{sortedRoutines.map((r) => <RoutineSongRow key={r.id} d={d} r={r} onShared={setShared} />)}</div> : <span className="muted small">{empty.mine}</span>}
          {completed.length > 0 && <span className="between small"><span className="muted">{completed.length} workouts finished</span><Link className="link" href="/achievements">Achievements ›</Link></span>}
        </section>
      )}

      {!text && filter === "sent" && (
        <section className="stack-sm">
          {sent.length
            ? <div className="card song-list">{sent.map((p) => <SentPlanRow key={p.id} p={p} d={d} onShared={setShared} />)}</div>
            : <span className="muted small">Plans you build for friends or clients land here. Ask the assistant: “Build a 12-week plan for my client, 140 lb trying to reach 165 lb, no meat, healing hamstring.”</span>}
          <SentToYou />
        </section>
      )}

    </>
  );
}

/** Where are you starting? (owner, Dec 12): three levels in plain words, no labels about who you are. Each sets
 *  your level (Beginner / Intermediate / Advanced); change it any time with the chips or in Settings. */
export const STARTS: { t: "new" | "some" | "exp"; lv: 0 | 1 | 2; title: string; line: string }[] = [
  { t: "new", lv: 0, title: "I'm brand new", line: "Not sure what I'm doing yet. Show me the basics." },
  { t: "some", lv: 1, title: "I've got some experience", line: "I know a little. Still learning." },
  { t: "exp", lv: 2, title: "I know what I'm doing", line: "I got this. Give me real work." },
];
export const trackLevel = (t?: string) => (t === "new" ? 0 : t === "some" ? 1 : 2);
export function pickStart(t: "new" | "some" | "exp") {
  update((x) => { x.track = t; if (x.profile) x.profile.level = trackLevel(t) as 0 | 1 | 2; });
}

function StartPick() {
  return (
    <section className="card start-pick" aria-label="Where are you starting?">
      <b>Where are you starting?</b>
      <div className="start-opts three">
        {STARTS.map((o) => <button key={o.t} onClick={() => pickStart(o.t)}><b>{o.title}</b><span className="small muted">{o.line}</span></button>)}
      </div>
    </section>
  );
}

const LV_NAMES = ["Beginner", "Intermediate", "Advanced"];
const LEVEL_LINE = [
  "New here? Giddit built these for day one. Try one, or let Giddit make yours.",
  "Still learning? These build on the basics.",
  "You know your way around. These bring real work.",
];

function LevelChips({ d }: { d: Data }) {
  const lv = d.profile?.level ?? trackLevel(d.track);
  return (
    <div className="seg level-seg" role="tablist" aria-label="Level">
      {LV_NAMES.map((n, i) => <button key={n} role="tab" aria-selected={lv === i} className={lv === i ? "on" : ""} onClick={() => pickStart(STARTS[i].t)}>{n}</button>)}
    </div>
  );
}

/** "Picking a workout for Sat, Dec 12" after + Add → A ready-made workout on Home (owner, Dec 10). */
function PlanForBanner() {
  const [pf, setPf] = useState<string | null>(null);
  useEffect(() => { setPf(getPlanFor()); }, []);
  if (!pf) return null;
  return (
    <div className="planfor-banner" role="status">
      <span className="grow">Pick a workout for <b>{shortDate(pf)}</b>, then tap <b>Plan for</b>.</span>
      <button className="link small" onClick={() => { setPlanFor(null); setPf(null); }}>Cancel</button>
    </div>
  );
}
