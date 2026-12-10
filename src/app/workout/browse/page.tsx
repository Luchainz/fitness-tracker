"use client";

// View all / one category / one body part (3.4, Dec 9): every ready-made workout, fitted to your level, with filters
// (goal, equipment, time, low impact).
import Link from "next/link";
import { CATEGORY_ABOUT, PART_ABOUT, type About } from "@/lib/content/about";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { CategoryCard, LibRow, PartCard, levelWord } from "@/components/LibraryCards";
import { PartExercises } from "@/components/PartShelf";
import { AREA_TO_PART, PARTS, partInfo, workoutsFor } from "@/lib/parts";
import { QueueTray } from "@/components/QueueTray";
import { CATEGORIES, LIBRARY, category, defaultFit } from "@/lib/library";
import type { Data } from "@/lib/types";
import { FilterBar, useSavedPick, type Pick as FPick } from "@/components/FilterSheet";
import { WORKOUT_SORTS, filterWorkouts, workoutGroups } from "@/lib/browse";
import { REHAB } from "@/lib/content/library-rehab";
import { FOCUSES } from "@/lib/coach";
import { SHELVES, shelfFit, shelfList, type ShelfKey } from "@/lib/shelves";

export default function Browse() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const cat = category(params.get("c") ?? "");
  // Browse by body part (owner, Dec 9): same page as a category: big card, ready-made workouts, then its exercises.
  const pt = partInfo(params.get("part") ?? AREA_TO_PART[params.get("area") ?? ""] ?? "");
  // A shelf's "›" (owner, Dec 10): exactly that shelf's list, its own title, no filters carried over from other visits.
  const shelfKey = params.get("shelf") as ShelfKey | null;
  const shelf = shelfKey && SHELVES[shelfKey] ? SHELVES[shelfKey] : null;
  const [shelfPick, setShelfPick] = useState<FPick>({ sel: {}, sort: WORKOUT_SORTS[0] });
  const fit = shelf ? shelfFit(shelf.key, defaultFit(d)) : defaultFit(d);
  const base = shelf ? shelfList(shelf.key, d, defaultFit(d)) : (pt ? workoutsFor(pt.part, fit) : LIBRARY).filter((w) => !cat || w.cat === cat.key);
  const hide = [...(cat ? ["cats" as const] : []), ...(pt ? ["parts" as const] : [])];
  const groups = workoutGroups(d, hide);
  const goalParam = params.get("goal");
  const [remembered, setRemembered] = useSavedPick(d, `workouts:${cat ? `c:${cat.key}` : pt ? `p:${pt.part}` : "all"}`, { sel: {}, sort: WORKOUT_SORTS[0] });
  const saved = shelf ? shelfPick : remembered;
  const setSaved = shelf ? setShelfPick : setRemembered;
  const pick = goalParam && !saved.sel.goals?.length ? { ...saved, sel: { ...saved.sel, goals: [goalParam] } } : saved;
  const list = filterWorkouts(base, pick, fit, d);

  return (
    <>
      {pt ? (
        <>
          <PartCard p={pt} fit={fit} hero female={d.mapBody === "female"} />
          <div className="float-top"><BackButton href="/workout" /></div>
          <AboutCard a={PART_ABOUT[pt.part]} title={pt.part} />
        </>
      ) : cat ? (
        <>
          <CategoryCard c={cat} hero />
          <div className="float-top"><BackButton href="/workout" /></div>
          <AboutCard a={CATEGORY_ABOUT[cat.key]} title={cat.name} />
        </>
      ) : shelf ? (
        <div className="stack-sm" style={{ gap: 4 }}>
          <div className="row" style={{ gap: 8 }}>
            <BackButton />
            <h1 className="title" style={{ fontSize: 24 }}>{shelf.title}</h1>
          </div>
          <span className="small muted">{shelf.line}</span>
        </div>
      ) : (
        <div className="row" style={{ gap: 8 }}>
          <BackButton href="/workout" />
          <h1 className="title">All workouts</h1>
        </div>
      )}

      {cat?.key === "mobility" && (
        <section id="rebuild" className="card" style={{ gap: 10, borderLeft: "4px solid #FF7A7A", scrollMarginTop: 16 }}>
          <b>Hurt something? Rebuild it</b>
          <span className="small muted">Physio-style comeback plans in 3 phases: pick yours with the Level button on the workout. Check with a doctor or physio first for a new or serious injury.</span>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {REHAB.map((w) => (
              <Link key={w.key} href={`/workout/browse/${w.key}`} className="btn small" style={{ justifyContent: "flex-start", height: "auto", minHeight: 44, whiteSpace: "normal", textAlign: "left" }}>{w.name.replace("Rebuild: ", "")}</Link>
            ))}
          </div>
          <Link className="link small" href="/learn?topic=rehab">Read: the 3 phases, pain rules, old injuries that keep coming back ›</Link>
        </section>
      )}

      {/* One Filter & sort button (owner, Dec 9) instead of rows of small chips to scroll sideways. */}
      <FilterBar pick={pick} groups={groups} sorts={WORKOUT_SORTS} noun={["workout", "workouts"]} count={(p) => filterWorkouts(base, p, fit, d).length} onChange={setSaved} />
      {!cat && !pt && !shelf && <QuickPick pick={pick} onChange={setSaved} />}

      <p className="small muted" style={{ margin: 0 }}>
        {shelf?.beginner ? "Shown at " : "Fitted to you: "}<b style={{ color: "var(--text)" }}>{levelWord(fit)}</b>{fit.joints ? " · easy on joints" : ""}. Every workout
        changes its moves, sets and reps to your level. <Link className="link" href="/profile">Change level</Link>
      </p>

      {pt && (
        <Link href={`/coach?part=${encodeURIComponent(pt.part)}`} className="card" style={{ borderLeft: `5px solid ${pt.color}`, gap: 2, color: "inherit" }}>
          <b>Not sure what to pick? Build me a {pt.part.toLowerCase()} workout ›</b>
          <span className="small muted">Tell me how long and where; I&apos;ll pick balanced moves ({FOCUSES[pt.part].join(", ").toLowerCase()}).</span>
        </Link>
      )}
      {pt && <h2 className="title" style={{ fontSize: 22, margin: "6px 0 0" }}>Ready-made {pt.part.toLowerCase()} workouts</h2>}
      <section>
        {list.map((w) => <LibRow key={w.key} d={d} w={w} fit={fit} showCat={!cat} />)}
        {list.length === 0 && <p className="muted small">Nothing matches those filters. <button className="link" onClick={() => setSaved({ sel: {}, sort: WORKOUT_SORTS[0] })}>Clear filters</button></p>}
      </section>

      {pt && (
        <section className="stack-sm" id="part-exercises">
          <h2 className="title" style={{ fontSize: 22, margin: "10px 0 0" }}>{pt.part} exercises</h2>
          <span className="small muted">Tap + to add it to your workout. Tap again to take it out.</span>
          <PartExercises d={d} p={pt} workouts={list.length} onPage />
        </section>
      )}
      <QueueTray d={d} />
    </>
  );
}

/** Category or Body part, one tap (owner, Dec 10): the two filters people use most, right under Filter & sort.
 * Same selection as the sheet, so they stay in step. Tap as many as you like; tap one again to take it off, All clears
 * (owner, Dec 10: filters work like a sorter, not one-at-a-time). */
function QuickPick({ pick, onChange }: { pick: FPick; onChange: (p: FPick) => void }) {
  const [by, setBy] = useState<"cats" | "parts">(() => (pick.sel.parts?.length ? "parts" : "cats"));
  const opts: [string, string][] = by === "cats" ? CATEGORIES.map((c) => [c.key, c.name]) : PARTS.map((p) => [p.part, p.part]);
  const cur = pick.sel[by] ?? [];
  const set = (v: string[]) => onChange({ ...pick, sel: { ...pick.sel, cats: by === "cats" ? v : [], parts: by === "parts" ? v : [] } });
  return (
    <div className="stack-sm" style={{ gap: 10 }}>
      <div className="seg browse-seg" role="group" aria-label="Browse by">
        <button className={by === "cats" ? "on" : ""} aria-pressed={by === "cats"} onClick={() => setBy("cats")}>Category</button>
        <button className={by === "parts" ? "on" : ""} aria-pressed={by === "parts"} onClick={() => setBy("parts")}>Body part</button>
      </div>
      <div className="chips" role="group" aria-label={by === "cats" ? "Categories" : "Body parts"}>
        <button className={`chip sq ${!cur.length ? "on" : ""}`} aria-pressed={!cur.length} onClick={() => set([])}>All</button>
        {opts.map(([k, label]) => {
          const on = cur.includes(k);
          return <button key={k} className={`chip sq ${on ? "on" : ""}`} aria-pressed={on} onClick={() => set(on ? cur.filter((x) => x !== k) : [...cur, k])}>{on && <span aria-hidden>✓</span>}{label}</button>;
        })}
      </div>
    </div>
  );
}

/** What this category or body part is, what a session looks like, who it's for (owner, Dec 10). */
function AboutCard({ a, title }: { a?: About; title: string }) {
  const [open, setOpen] = useState(true);
  if (!a) return null;
  return (
    <section className="card about-card" aria-label={`About ${title}`}>
      <button className="between about-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <b>What is {title}?</b><span className="link small">{open ? "Hide" : "Show"}</span>
      </button>
      <p className="about-what">{a.what}</p>
      {open && (
        <dl className="about-dl">
          <dt>A session</dt><dd>{a.session}</dd>
          <dt>Good for</dt><dd>{a.good}</dd>
        </dl>
      )}
    </section>
  );
}
