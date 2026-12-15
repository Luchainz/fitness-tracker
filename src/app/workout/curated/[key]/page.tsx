"use client";

// A Curated by Giddit category (owner, Dec 15): its groups as chips, and exactly 3 one-day workouts for the group you
// pick. No Exercises tab: the moves are inside each workout. Every workout can be extended from its page.
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { CSSProperties } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { CategoryIcon } from "@/components/CategoryIcons";
import { LibRow, SaveButton } from "@/components/LibraryCards";
import { TrainAtSwitch } from "@/components/TrainAt";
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
        <div className="grow"><span className="label">Curated by Giddit</span><h1 className="title">{c.name}</h1></div>
      </div>
      <div className="cur-hero cat-look" style={{ "--from": c.from, "--to": c.to, "--c": c.color } as CSSProperties}>
        <span className="cur-hero-ic" aria-hidden><CategoryIcon k={c.icon} size={44} /></span>
        <span className="cur-hero-line">{c.line}</span>
      </div>
      {c.flavor === "rehab" && <p className="small muted" style={{ margin: 0 }}>Get the okay from your doctor or physical therapist first. Stop if anything hurts sharply.</p>}
      <div className="cur-subs" role="tablist" aria-label={`${c.name} groups`}>
        {c.subs.map((x) => (
          <Link key={x.key} role="tab" aria-selected={x.key === s.key} replace scroll={false} href={`/workout/curated/${c.key}?s=${x.key}`} className={`chip sm ${x.key === s.key ? "on" : ""}`}>{x.name}</Link>
        ))}
      </div>
      <section className="stack-sm">
        {/* Save the whole group (owner, Dec 15): it lands in Saved › Workouts as a Curated plan. */}
        <div className="between"><h2 className="shelf-title">{s.name}</h2><SaveButton d={d} k={`c:${c.key}/${s.key}`} name={s.name} /></div>
        <span className="small muted">{s.line}</span>
        <div className="stack-sm">{subWorkouts(s).map((w) => <LibRow key={w.key} d={d} w={w} fit={fit} showCat={false} />)}</div>
      </section>
      <TrainAtSwitch d={d} compact />
    </>
  );
}
