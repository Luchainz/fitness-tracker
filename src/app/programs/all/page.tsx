"use client";

// Every ready-made plan (owner, Dec 12, round 24: "give a view all where you can click and see all the categories on
// their own screen"). Grouped by style, same cards as the Workouts row. Tap one to set your days and start.
import Link from "next/link";
import { BackButton, Screen } from "@/components/Chrome";
import { PlanCard, planGroups } from "@/components/Shelf";

export default function AllPlans() {
  return <Screen>{() => <Body />}</Screen>;
}

function Body() {
  return (
    <>
      <div className="head">
        <BackButton href="/workout" label="Back to Workouts" />
        <div className="grow"><span className="label">Workouts</span><h1 className="title">Complete plans</h1></div>
      </div>
      <span className="small muted">Every plan is complete: do it as it is, or use it as a starting point. Swap, add or remove any exercise, on any day. It&apos;s your plan.</span>
      <Link className="card own-plan-link" href="/programs/mine"><b>Make your own plan</b><span className="small muted">Put your own workouts on the days you pick, name it, and send it.</span></Link>
      {planGroups().map(({ c, ids }) => (
        <section key={c.key} className="stack-sm">
          <h2 className="shelf-title">{c.name}</h2>
          <div className="card-grid">{ids.map((i) => <PlanCard key={i} i={i} />)}</div>
        </section>
      ))}
    </>
  );
}
