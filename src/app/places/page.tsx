"use client";

// My equipment (owner, Dec 10; was Where I train with Home, Gym and Outdoors): just what you usually have to train
// with. Build a workout starts from this and lets you change it for the day (a home day, a run outside).
import { BackButton, Screen } from "@/components/Chrome";
import { GearPicker } from "@/components/GearPicker";
import { myGear } from "@/lib/places";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function PlacesPage() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const mine = myGear(d);
  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">My equipment</h1>
          <span className="small muted">What you usually have. Build a workout starts from this, and you can change it for any day.</span>
        </div>
      </div>
      {(mine.custom ?? []).length > 0 && (
        <div className="chips">
          {(mine.custom ?? []).map((c) => (
            <button key={c} className="chip" aria-label={`Remove ${c}`} onClick={() => update((dd) => { dd.gearCustom = (dd.gearCustom ?? mine.custom ?? []).filter((x) => x !== c); })}>{c} ✕</button>
          ))}
        </div>
      )}
      <GearPicker items={mine.items ?? []} onChange={(items) => update((dd) => { dd.gear = items; })} />
      <span className="small faint">Bodyweight moves always count. Saved as you tap.</span>
    </>
  );
}
