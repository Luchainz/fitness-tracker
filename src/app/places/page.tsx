"use client";

// My equipment (owner, Dec 10; was Where I train with Home, Gym and Outdoors): Full gym or Bodyweight only, tick
// what's there, then Save. Build a workout starts from this and can change it for any day.
import { useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { GearPicker } from "@/components/GearPicker";
import { myGear } from "@/lib/places";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function PlacesPage() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const saved = myGear(d).items ?? [];
  const [items, setItems] = useState(saved);
  const [done, setDone] = useState(false);
  const changed = items.length !== saved.length || items.some((x) => !saved.includes(x));
  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">Equipment</h1>
          <span className="small muted">What you usually have. You can change it for any workout.</span>
        </div>
      </div>
      <GearPicker items={items} onChange={(x) => { setItems(x); setDone(false); }} />
      <div className="bottombar">
        <button className="btn primary block" disabled={!changed && !done} onClick={() => { update((dd) => { dd.gear = items; }); setDone(true); }}>
          {done && !changed ? "Saved ✓" : "Save"}
        </button>
      </div>
    </>
  );
}
