"use client";

// Show all (owner, Dec 12): every category and every body part on one screen, the same cards as the Workouts rows,
// laid out in a grid (2 across on a phone, 4 on a tablet or computer). Tap one to open its workouts.
import { BackButton, Screen } from "@/components/Chrome";
import { CategoryCard, PartCard } from "@/components/Shelf";
import { CATEGORIES } from "@/lib/library";
import { PARTS } from "@/lib/parts";
import type { Data } from "@/lib/types";

export default function AllCategories() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  return (
    <>
      <div className="head">
        <BackButton href="/workout" label="Back to Workouts" />
        <div className="grow"><span className="label">Workouts</span><h1 className="title">Body parts &amp; styles</h1></div>
      </div>
      <section className="stack-sm" id="parts" style={{ scrollMarginTop: 16 }}>
        <h2 className="shelf-title">Body parts</h2>
        <div className="card-grid parts">{PARTS.map((p) => <PartCard key={p.part} part={p.part} female={d.mapBody === "female"} color={p.color} to={p.to} />)}</div>
      </section>
      <section className="stack-sm">
        <h2 className="shelf-title">Styles</h2>
        <div className="card-grid">{CATEGORIES.map((c) => <CategoryCard key={c.key} c={c} />)}</div>
      </section>
    </>
  );
}
