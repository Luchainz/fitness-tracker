"use client";

// Show all (owner, Dec 12): every category and every body part on one screen, the same cards as the Workouts rows,
// laid out in a grid (2 across on a phone, 4 on a tablet or computer). Tap one to open its workouts.
import { BackButton, Screen } from "@/components/Chrome";
import { CategoryCard, PartCard } from "@/components/Shelf";
import { CATEGORIES } from "@/lib/library";
import { PARTS, partInfo } from "@/lib/parts";
import type { Data } from "@/lib/types";

const GROUPS: [string, string[]][] = [
  ["Train", ["strength", "hiit", "cardio", "cross", "athletic"]],
  ["Move & stretch", ["yoga", "pilates", "mobility"]],
  ["For every body", ["lowimpact", "adaptive"]],
];

export default function AllCategories() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  return (
    <>
      <div className="head">
        <BackButton href="/workout" label="Back to Workouts" />
        <div className="grow"><span className="label">Workouts</span><h1 className="title">Muscle groups, body parts &amp; styles</h1></div>
      </div>
      {/* Round 24 (owner): "by body and muscle groups": the big groups first, then each muscle. */}
      <section className="stack-sm" id="parts" style={{ scrollMarginTop: 16 }}>
        <h2 className="shelf-title">Muscle groups</h2>
        <div className="card-grid parts">{(["Upper body", "Lower body", "Full body"] as const).map((k) => partInfo(k)!).map((p) => <PartCard key={p.part} part={p.part} female={d.mapBody === "female"} color={p.color} to={p.to} />)}</div>
      </section>
      <section className="stack-sm">
        <h2 className="shelf-title">Body parts</h2>
        <div className="card-grid parts">{PARTS.filter((p) => p.part !== "Full body").map((p) => <PartCard key={p.part} part={p.part} female={d.mapBody === "female"} color={p.color} to={p.to} />)}</div>
      </section>
      {/* Styles in 3 plain groups (owner, Dec 12: something for everyone, found when you look, never pushed). */}
      {/* Owner, Dec 12: say exactly what's here. Styles get their own heading so nothing reads as a body part. */}
      <h2 className="shelf-title" style={{ fontSize: 24, marginTop: 8 }}>Workout styles</h2>
      {GROUPS.map(([title, keys]) => (
        <section key={title} className="stack-sm">
          <h3 className="shelf-sub-title">{title}</h3>
          <div className="card-grid">{keys.map((k) => CATEGORIES.find((c) => c.key === k)).filter((c): c is (typeof CATEGORIES)[number] => !!c).map((c) => <CategoryCard key={c.key} c={c} />)}</div>
        </section>
      ))}
    </>
  );
}
