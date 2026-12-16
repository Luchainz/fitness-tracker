"use client";

// A Curated by Giddit category (owner, Dec 15): its groups as chips, and exactly 3 one-day workouts for the group you
// pick. No Exercises tab: the moves are inside each workout. Every workout can be extended from its page.
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { SearchIcon } from "@/components/Icons";
import { SaveButton, StoneRow } from "@/components/LibraryCards";
import { curated, subOf, subWorkouts } from "@/lib/curated";
import { defaultFit } from "@/lib/library";
import type { Data } from "@/lib/types";

export default function CuratedPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const { key } = useParams<{ key: string }>();
  const params = useSearchParams();
  const c = curated(key);
  if (!c) return <p className="muted">That category isn&apos;t here. <Link className="link" href="/workout">Back to Workouts</Link></p>;
  const s = subOf(c, params.get("s") ?? "") ?? c.subs[0];
  const fit = defaultFit(d);
  return (
    <>
      <div className="head">
        <BackButton href="/workout" label="Back to Workouts" />
        <div className="grow"><h1 className="title">{c.name}</h1></div>
        <div className="row" style={{ gap: 6 }}>
          <Link href="/search" className="icon-btn" aria-label="Search"><SearchIcon size={20} /></Link>
          <SaveButton d={d} k={`c:${c.key}/${s.key}`} name={s.name} />
        </div>
      </div>
      <p className="st-tagline">{c.line}</p>
      {c.flavor === "rehab" && <p className="small muted" style={{ margin: 0 }}>Get the okay from your doctor or physical therapist first. Stop if anything hurts sharply.</p>}
      <div className="cur-subs st-chips" role="tablist" aria-label={`${c.name} groups`}>
        {c.subs.map((x) => (
          <Link key={x.key} role="tab" aria-selected={x.key === s.key} replace scroll={false} href={`/workout/curated/${c.key}?s=${x.key}`} className={`chip sm ${x.key === s.key ? "on" : ""}`}>{x.name}</Link>
        ))}
      </div>
      <section className="stack-sm">
        <div className="stack-sm">{subWorkouts(s).map((w) => <StoneRow key={w.key} d={d} w={w} fit={fit} />)}</div>
      </section>
      {/* No second Gym / Home switch here (owner, Dec 15 cleanup): the one on Workouts sets it for every page. */}
    </>
  );
}
