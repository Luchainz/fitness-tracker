"use client";

// View all / one category (3.4, Dec 9): every ready-made workout, fitted to your level, with filters.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { CategoryCard, LibRow, levelWord } from "@/components/LibraryCards";
import { CATEGORIES, LIBRARY, NO_FILTER, category, defaultFit, matches, type Filter } from "@/lib/library";
import type { Data } from "@/lib/types";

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
  const [f, setF] = useState<Filter>(NO_FILTER);
  const fit = defaultFit(d);
  const list = LIBRARY.filter((w) => (!cat || w.cat === cat.key) && matches(w, f, fit));
  const chip = (on: boolean, label: string, fn: () => void) => (
    <button key={label} className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={fn}>{label}</button>
  );

  return (
    <>
      {cat ? (
        <>
          <CategoryCard c={cat} hero />
          <div style={{ position: "absolute", top: 14, left: 14, zIndex: 5 }}><BackButton href="/workout" /></div>
        </>
      ) : (
        <div className="row" style={{ gap: 8 }}>
          <BackButton href="/workout" />
          <h1 className="title">All workouts</h1>
        </div>
      )}

      {!cat && (
        <div className="chips nowrap">
          {chip(true, "All", () => {})}
          {CATEGORIES.map((c) => chip(false, c.name, () => router.push(`/workout/browse?c=${c.key}`)))}
        </div>
      )}

      <div className="chips nowrap">
        {chip(f.gear === "none", "No equipment", () => setF({ ...f, gear: f.gear === "none" ? "any" : "none" }))}
        {chip(f.gear === "home", "At home", () => setF({ ...f, gear: f.gear === "home" ? "any" : "home" }))}
        {chip(f.gear === "gym", "Full gym", () => setF({ ...f, gear: f.gear === "gym" ? "any" : "gym" }))}
        {chip(f.time === "short", "≤ 25 min", () => setF({ ...f, time: f.time === "short" ? "any" : "short" }))}
        {chip(f.time === "mid", "30–45 min", () => setF({ ...f, time: f.time === "mid" ? "any" : "mid" }))}
        {chip(f.time === "long", "45+ min", () => setF({ ...f, time: f.time === "long" ? "any" : "long" }))}
        {chip(f.low, "Low impact", () => setF({ ...f, low: !f.low }))}
      </div>

      <p className="small muted" style={{ margin: 0 }}>
        Fitted to you: <b style={{ color: "var(--text)" }}>{levelWord(fit)}</b>{fit.joints ? " · easy on joints" : ""}. Every workout
        changes its moves, sets and reps to your level. <Link className="link" href="/profile">Change level</Link>
      </p>

      <section>
        {list.map((w) => <LibRow key={w.key} d={d} w={w} fit={fit} showCat={!cat} />)}
        {list.length === 0 && <p className="muted small">Nothing matches those filters. <button className="link" onClick={() => setF(NO_FILTER)}>Clear filters</button></p>}
      </section>
    </>
  );
}
