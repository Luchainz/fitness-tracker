"use client";

// View all / one category / one body part (3.4, Dec 9): every ready-made workout, fitted to your level, with filters
// (goal, equipment, time, low impact).
import { WorkoutsTabs } from "@/components/WorkoutsTabs";
import Link from "next/link";
import { CATEGORY_ABOUT, PART_ABOUT, READ, WHY, type About } from "@/lib/content/about";
import { LESSONS } from "@/lib/content/learn";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { OpenClose } from "@/components/Icons";
import { BackButton, Screen } from "@/components/Chrome";
import { CategoryCard, LibRow, PartCard } from "@/components/LibraryCards";
import { MoveBook, PartExercises } from "@/components/PartShelf";
import { WHO, movesIn, otherMovesIn, whoOf } from "@/lib/book";
import type { CSSProperties } from "react";
import { CategoryIcon } from "@/components/CategoryIcons";
import { allExercises } from "@/lib/workouts";
import { AREA_TO_PART, PARTS, partInfo, partsIn, workoutsFor } from "@/lib/parts";
import { CATEGORIES, LIBRARY, SHOWN_CATEGORIES, category, defaultFit, fitsCategory, inCategory } from "@/lib/library";
import { fitsFirst } from "@/lib/limits";
import type { Data } from "@/lib/types";
import { FilterBar, useSavedPick, type Pick as FPick } from "@/components/FilterSheet";
import { WORKOUT_SORTS, filterWorkouts, workoutGroups } from "@/lib/browse";
import { REHAB } from "@/lib/content/library-rehab";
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
  // Women's focus and other collections that aren't one category (owner, Dec 12).
  const who = !cat && !pt ? whoOf(params.get("who")) : null;
  const shelfKey = params.get("shelf") as ShelfKey | null;
  const shelf = shelfKey && SHELVES[shelfKey] ? SHELVES[shelfKey] : null;
  // The old everything-library (Filter & sort) is gone (owner, Dec 15 cleanup): Workouts' find box and Curated cards
  // cover it. Only a category, body part, group or shelf opens here now.
  const router = useRouter();
  const bare = !cat && !pt && !who && !shelf && !params.get("q");
  useEffect(() => { if (bare) router.replace("/workout"); }, [bare, router]);
  const [shelfPick, setShelfPick] = useState<FPick>({ sel: {}, sort: WORKOUT_SORTS[0] });
  const fit = shelf ? shelfFit(shelf.key, defaultFit(d)) : defaultFit(d);
  const base = shelf ? shelfList(shelf.key, d, defaultFit(d)) : who ? WHO[who].list() : (pt ? workoutsFor(pt.part, fit).filter((w) => !cat || fitsCategory(w, cat.key)) : cat ? inCategory(cat.key) : LIBRARY);
  const hide = [...(cat ? ["cats" as const] : []), ...(pt ? ["parts" as const] : [])];
  const groups = workoutGroups(d, hide);
  const goalParam = params.get("goal");
  const [remembered, setRemembered] = useSavedPick(d, `workouts:${cat ? `c:${cat.key}` : pt ? `p:${pt.part}` : who ? `w:${who}` : "all"}`, { sel: {}, sort: WORKOUT_SORTS[0] });
  const saved = shelf ? shelfPick : remembered;
  const setSaved = shelf ? setShelfPick : setRemembered;
  const pick = goalParam && !saved.sel.goals?.length ? { ...saved, sel: { ...saved.sel, goals: [goalParam] } } : saved;
  // Search inside this category / body part / shelf (owner, Dec 10: open a category, then type to narrow it).
  const q = "";
  const qt = q.trim().toLowerCase().replace(/s$/, "");
  // Injuries & limits (owner, Dec 12): what fits you first; the rest stays below for anyone looking.
  const list = fitsFirst(d, filterWorkouts(base, pick, fit, d)).filter((w) => !qt || [w.name, w.focus, w.equipment, w.format, category(w.cat)?.name ?? ""].join(" ").toLowerCase().includes(qt));
  // Workouts | Exercises side by side (owner, Dec 11): one tap to switch instead of scrolling to the bottom.
  const [tab, setTab] = useState<"workouts" | "exercises">(() => (typeof window !== "undefined" && window.location.hash === "#part-exercises" ? "exercises" : "workouts"));
  // Every category is a book (owner, Dec 12): ready-made workouts, then every move in them, one tap apart.
  const book = !!(pt || cat || who);
  const bookMoves = !pt && book ? movesIn(base, d) : [];
  const bookNamed = !pt && book ? otherMovesIn(base) : [];
  const nEx = pt ? allExercises(d).filter((e) => pt.part === "Full body" || (partsIn(pt.part) as readonly string[]).includes(e.body_part)).length : bookMoves.length + bookNamed.length;
  const where = pt ? `${pt.part.toLowerCase()} workouts` : cat ? `${cat.name.toLowerCase()} workouts` : shelf ? "these workouts" : "all workouts";

  return (
    <>
      {pt ? (
        <>
          <PartCard p={pt} fit={fit} hero female={d.mapBody === "female"} />
          <div className="float-top"><BackButton href="/workout" /></div>
          <AboutCard a={PART_ABOUT[pt.part]} title={pt.part} why={WHY[pt.part]} read={READ[pt.part]} />
        </>
      ) : cat ? (
        <>
          <CategoryCard c={cat} hero />
          <div className="float-top"><BackButton href="/workout" /></div>
          <AboutCard a={CATEGORY_ABOUT[cat.key]} title={cat.name} why={WHY[cat.key]} read={READ[cat.key]} />
        </>
      ) : who ? (
        <>
          <div className="cat-card cat-hero cat-look" style={{ "--c": WHO[who].color, background: `radial-gradient(120% 90% at 20% 0%, ${WHO[who].from}55, transparent 60%), linear-gradient(160deg, #15181b, ${WHO[who].to})` } as CSSProperties}>
            <span className="cat-emblem"><CategoryIcon k={who} size={96} /></span>
            <span className="txt"><span className="name">{WHO[who].name}</span><span className="sub">{WHO[who].line}</span></span>
          </div>
          <div className="float-top"><BackButton href="/workout" /></div>
          <AboutCard title={WHO[who].name} why={WHY[who]} read={READ[who]} />
        </>
      ) : shelf ? (
        <div className="stack-sm" style={{ gap: 4 }}>
          <div className="row pin-room" style={{ gap: 8 }}>
            <BackButton />
            <h1 className="title" style={{ fontSize: 24 }}>{shelf.title}</h1>
          </div>
          <span className="small muted">{shelf.line}</span>
        </div>
      ) : (
        <WorkoutsTabs d={d} />
      )}

      {(cat?.key === "lowimpact" || cat?.key === "mobility") && (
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
      {(!book || tab === "workouts") ? (
        <FilterBar pick={pick} groups={groups} sorts={WORKOUT_SORTS} noun={["workout", "workouts"]} count={(p) => filterWorkouts(base, p, fit, d).length} onChange={setSaved}
          tabs={book ? <PartTabs tab={tab} setTab={setTab} workouts={list.length} exercises={nEx} /> : undefined} />
      ) : (
        <div className="filter-bar"><PartTabs tab={tab} setTab={setTab} workouts={list.length} exercises={nEx} /></div>
      )}
      {!cat && !pt && !shelf && !who && <QuickPick pick={pick} onChange={setSaved} />}

      {(!book || tab === "workouts") && <>
      {/* A few to start, then Giddit (owner, Dec 12): in a body part he builds around it and offers to add more. */}
      <section>
        {(pt ? list.slice(0, 4) : list).map((w) => <LibRow key={w.key} d={d} w={w} fit={fit} showCat={!cat} />)}
      </section>
      <section>
        {pt && list.slice(4).map((w) => <LibRow key={w.key} d={d} w={w} fit={fit} showCat={!cat} />)}
        {list.length === 0 && qt && <p className="muted small">No {where} match “{q.trim()}”.</p>}
        {list.length === 0 && !qt && <p className="muted small">Nothing matches those filters. <button className="link" onClick={() => setSaved({ sel: {}, sort: WORKOUT_SORTS[0] })}>Clear filters</button></p>}
      </section>
      </>}

      {book && !pt && tab === "exercises" && (
        <section className="stack-sm" id="part-exercises">
          <span className="small muted">Every exercise from these workouts. Tap + to add it to your workout. Tap again to take it out.</span>
          <MoveBook d={d} pool={bookMoves} named={bookNamed} label={cat?.name ?? (who ? WHO[who].name : "")} />
        </section>
      )}

      {pt && tab === "exercises" && (
        <section className="stack-sm" id="part-exercises">
          <span className="small muted">Tap + to add it to your workout. Tap again to take it out.</span>
          <PartExercises d={d} p={pt} workouts={list.length} onPage />
        </section>
      )}
    </>
  );
}

/** Workouts | Exercises for a body part (owner, Dec 11): equal halves, count on each, one tap to switch. */
function PartTabs({ tab, setTab, workouts, exercises }: { tab: "workouts" | "exercises"; setTab: (t: "workouts" | "exercises") => void; workouts: number; exercises: number }) {
  return (
    <div className="seg browse-seg view-tabs" role="tablist" aria-label="Show">
      <button role="tab" className={tab === "workouts" ? "on" : ""} aria-selected={tab === "workouts"} onClick={() => setTab("workouts")}>Workouts</button>
      <button role="tab" className={tab === "exercises" ? "on" : ""} aria-selected={tab === "exercises"} onClick={() => setTab("exercises")}>Exercises</button>
    </div>
  );
}

/** Category or Body part, one tap (owner, Dec 10): the two filters people use most, right under Filter & sort.
 * Same selection as the sheet, so they stay in step. Tap as many as you like; tap one again to take it off, All clears
 * (owner, Dec 10: filters work like a sorter, not one-at-a-time). */
function QuickPick({ pick, onChange }: { pick: FPick; onChange: (p: FPick) => void }) {
  const [by, setBy] = useState<"cats" | "parts">(() => (pick.sel.parts?.length ? "parts" : "cats"));
  const opts: [string, string][] = by === "cats" ? SHOWN_CATEGORIES().map((c) => [c.key, c.name]) : PARTS.map((p) => [p.part, p.part]);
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
function AboutCard({ a, title, why, read }: { a?: About; title: string; why?: string; read?: string[] }) {
  // Starts folded (owner, Dec 11). Round 24 (owner): lead with WHY this part or style matters (health, mood, a long
  // active life), not "what is arms". The details sit underneath when opened.
  const [open, setOpen] = useState(false);
  if (!a && !why) return null;
  const reads = (read ?? []).map((id) => LESSONS.find((l) => l.id === id)).filter((l): l is (typeof LESSONS)[number] => !!l);
  return (
    <section className="card about-card" aria-label={`Why train ${title}`}>
      <button className="between about-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <b>Why it matters</b><OpenClose open={open} />
      </button>
      {why && <p className="about-what">{open ? why : `${why.split(/(?<=\.)\s/)[0]}`}</p>}
      {open && a && (
        <dl className="about-dl">
          <dt>What it works</dt><dd>{a.what}</dd>
          <dt>What you&apos;ll do</dt><dd>{a.session}</dd>
          <dt>Good for</dt><dd>{a.good}</dd>
        </dl>
      )}
      {open && reads.map((l) => <Link key={l.id} className="link small" href={`/learn?open=${l.id}`}>Read: {l.title} ›</Link>)}
    </section>
  );
}
