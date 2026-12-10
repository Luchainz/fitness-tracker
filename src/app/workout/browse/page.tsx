"use client";

// View all / one category / one body part (3.4, Dec 9): every ready-made workout, fitted to your level, with filters
// (goal, equipment, time, low impact).
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { CategoryCard, LibRow, PartCard, levelWord } from "@/components/LibraryCards";
import { ExercisePicker } from "@/components/ExercisePicker";
import { AREA_TO_PART, PARTS, partInfo, workoutsFor } from "@/lib/parts";
import { getData, update } from "@/lib/store";
import { CATEGORIES, LIBRARY, category, defaultFit } from "@/lib/library";
import type { BodyPart, Data } from "@/lib/types";
import { FilterBar, useSavedPick, type Pick as FPick } from "@/components/FilterSheet";
import { WORKOUT_SORTS, filterWorkouts, workoutGroups } from "@/lib/browse";
import { REHAB } from "@/lib/content/library-rehab";
import { FOCUSES, focusOf } from "@/lib/coach";
import { STARTER } from "@/lib/workouts";

export default function Browse() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const router = useRouter();
  const cat = category(params.get("c") ?? "");
  // Browse by body part (owner, Dec 9): same page as a category: big card, ready-made workouts, then its exercises.
  const pt = partInfo(params.get("part") ?? AREA_TO_PART[params.get("area") ?? ""] ?? "");
  const [picks, setPicks] = useState<string[]>([]);
  const fit = defaultFit(d);
  const base = (pt ? workoutsFor(pt.part, fit) : LIBRARY).filter((w) => !cat || w.cat === cat.key);
  const hide = [...(cat ? ["cats" as const] : []), ...(pt ? ["parts" as const] : [])];
  const groups = workoutGroups(d, hide);
  const goalParam = params.get("goal");
  const [saved, setSaved] = useSavedPick(d, `workouts:${cat ? `c:${cat.key}` : pt ? `p:${pt.part}` : "all"}`, { sel: {}, sort: WORKOUT_SORTS[0] });
  const pick = goalParam && !saved.sel.goals?.length ? { ...saved, sel: { ...saved.sel, goals: [goalParam] } } : saved;
  const list = filterWorkouts(base, pick, fit, d);

  return (
    <>
      {pt ? (
        <>
          <PartCard p={pt} fit={fit} hero female={d.mapBody === "female"} />
          <div className="float-top"><BackButton href="/workout" /></div>
        </>
      ) : cat ? (
        <>
          <CategoryCard c={cat} hero />
          <div className="float-top"><BackButton href="/workout" /></div>
        </>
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
      {!cat && !pt && <QuickPick pick={pick} onChange={setSaved} />}

      <p className="small muted" style={{ margin: 0 }}>
        Fitted to you: <b style={{ color: "var(--text)" }}>{levelWord(fit)}</b>{fit.joints ? " · easy on joints" : ""}. Every workout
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
        <section className="stack-sm" style={{ paddingBottom: picks.length ? 90 : 0 }}>
          <h2 className="title" style={{ fontSize: 22, margin: "10px 0 0" }}>{pt.part} exercises</h2>
          <span className="small muted">Tap + on any to build your own {pt.part.toLowerCase()} workout. Tap again to take it out.</span>
          <ExercisePicker d={d} part={pt.part} autoFocus={false} doneLabel={null} picked={picks} onClose={() => {}}
            onPick={(x) => setPicks((cur) => (cur.includes(x.id) ? cur.filter((y) => y !== x.id) : [...cur, x.id]))} />
        </section>
      )}
      {pt && picks.length > 0 && (
        <div className="bottombar above-tabs">
          <div className="row">
            <span className="piece-dot" style={{ background: pt.color }} aria-hidden />
            <span className="grow small"><b>{picks.length} {pt.part.toLowerCase()} exercise{picks.length === 1 ? "" : "s"}</b><span className="muted"> · {balanceLine(pt.part, picks) ?? "opens in a new workout"}</span></span>
            <button className="btn primary" onClick={() => { update((dd) => { dd.picks = [...getData().picks.filter((x) => !picks.includes(x)), ...picks]; }); router.push("/workout/new"); }}>Build with these →</button>
          </div>
        </div>
      )}
    </>
  );
}

/** Category or Body part, one tap (owner, Dec 10): the two filters people use most, right under Filter & sort.
 * Same selection as the sheet, so they stay in step; tap a chip again (or All) to clear it. */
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
        <button className={`chip ${!cur.length ? "on" : ""}`} aria-pressed={!cur.length} onClick={() => set([])}>All</button>
        {opts.map(([k, label]) => {
          const on = cur.includes(k);
          return <button key={k} className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => set(on ? [] : [k])}>{label}</button>;
        })}
      </div>
    </div>
  );
}

/** "2 biceps, no triceps yet" while picking from a body part page (owner, Dec 9). */
function balanceLine(part: BodyPart, picks: string[]): string | null {
  const exs = picks.map((id) => STARTER.find((e) => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e && e.body_part === part);
  if (exs.length < 2) return null;
  const n: Record<string, number> = {};
  for (const e of exs) n[focusOf(e)] = (n[focusOf(e)] ?? 0) + 1;
  const missing = FOCUSES[part].filter((f) => !n[f]);
  const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  if (!missing.length || top[1] < 2) return null;
  return top[1] === exs.length ? `all ${top[0].toLowerCase()}` : `${top[1]} ${top[0].toLowerCase()}, no ${missing.map((m) => m.toLowerCase()).join(" or ")} yet`;
}
