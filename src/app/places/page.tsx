"use client";

// My equipment (owner, Dec 10; was Where I train with Home, Gym and Outdoors): Full gym or Bodyweight only, tick
// what's there, then Save. Build a workout starts from this and can change it for any day.
import Link from "next/link";
import { useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { GearPicker } from "@/components/GearPicker";
import { myGear } from "@/lib/places";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function PlacesPage() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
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
        </div>
        <Link href="/search" className="hdr-btn" aria-label="Search"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></Link>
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
