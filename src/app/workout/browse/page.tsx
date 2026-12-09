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
import { LIBRARY, category, defaultFit } from "@/lib/library";
import type { BodyPart, Data } from "@/lib/types";
import { FilterSheet, NO_SEL, applySel, selCount, selLabels, type Sel } from "@/components/FilterSheet";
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
  const [sel, setSel] = useState<Sel>(() => ({ ...NO_SEL, goals: params.get("goal") ? [params.get("goal")!] : [] }));
  const [filtering, setFiltering] = useState(false);
  const fit = defaultFit(d);
  const base = (pt ? workoutsFor(pt.part, fit) : LIBRARY).filter((w) => !cat || w.cat === cat.key);
  const list = applySel(base, sel, fit);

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

      {/* One Filter button (owner, Dec 9) instead of rows of small chips to scroll sideways. */}
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className={`btn ${selCount(sel) ? "primary" : ""}`} style={{ height: 46, padding: "0 18px", fontSize: 16 }} onClick={() => setFiltering(true)} aria-haspopup="dialog">
          ☰ Filter{selCount(sel) ? ` · ${selCount(sel)}` : ""}
        </button>
        <span className="small muted grow">{list.length} workout{list.length === 1 ? "" : "s"}</span>
        {selCount(sel) > 0 && <button className="link" onClick={() => setSel(NO_SEL)}>Clear all</button>}
      </div>
      {selCount(sel) > 0 && (
        <div className="chips">
          {selLabels(sel).map((x) => (
            <button key={x.label} className="chip on" onClick={() => setSel(x.remove(sel))} aria-label={`Remove ${x.label}`}>{x.label} ✕</button>
          ))}
        </div>
      )}
      {filtering && <FilterSheet sel={sel} base={base} fit={fit} hide={[...(cat ? ["cats" as const] : []), ...(pt ? ["parts" as const] : [])]} onClose={() => setFiltering(false)} onApply={(x) => { setSel(x); setFiltering(false); }} />}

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
        {list.length === 0 && <p className="muted small">Nothing matches those filters. <button className="link" onClick={() => setSel(NO_SEL)}>Clear filters</button></p>}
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
            <span className="grow small"><b>{picks.length} {pt.part.toLowerCase()} exercise{picks.length === 1 ? "" : "s"}</b><span className="muted"> · {balanceLine(pt.part, picks) ?? "opens in Build your own"}</span></span>
            <button className="btn primary" onClick={() => { update((dd) => { dd.picks = [...getData().picks.filter((x) => !picks.includes(x)), ...picks]; }); router.push("/workout/new"); }}>Build with these →</button>
          </div>
        </div>
      )}
    </>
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
