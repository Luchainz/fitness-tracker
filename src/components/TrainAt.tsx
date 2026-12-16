"use client";

// Where are you training today? (owner, Dec 15): one switch at the top of Workouts instead of a filter sheet. Gym,
// Home with some equipment (tick what you have, once), or Home with no equipment. Every workout then shows the version
// that fits: moves you can't do there are swapped for ones you can.
import { useState } from "react";
import { GEAR } from "@/lib/places";
import { HOME_GEAR_START } from "@/lib/library";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";
import { XIcon } from "./Icons";

/** What people usually have at home, in the order they'd think of it. */
export const HOME_LIST = ["dumbbells", "kettlebells", "bench", "dipbars", "pullupbar", "bands", "minibands", "jumprope", "mat", "strap", "foamroller", "box", "barbell", "medball"];

export function TrainAtSwitch({ d, compact }: { d: Data; compact?: boolean }) {
  const [gear, setGear] = useState(false);
  const at = d.trainAt ?? "gym"; // Gym shows as picked until you choose (owner, Dec 15): moves as written are gym moves
  const pick = (k: "gym" | "home" | "none") => {
    update((x) => { x.trainAt = k; });
    if (k === "home" && !d.homeGear) setGear(true);
  };
  const names = (d.homeGear ?? HOME_GEAR_START).map((id) => GEAR.find((g) => g.id === id)?.name).filter(Boolean) as string[];
  return (
    <section className="train-at" aria-label="Where are you training today?">
      {!compact && <span className="label">Where are you training today?</span>}
      {/* Gym | Home (mockup, Dec 16): two choices. Home uses what you ticked; tick nothing = no equipment. */}
      <div className="seg train-seg mk-seg" role="radiogroup" aria-label="Where are you training?">
        <button role="radio" aria-checked={at === "gym"} className={at === "gym" ? "on" : ""} onClick={() => pick("gym")}>Gym</button>
        <button role="radio" aria-checked={at !== "gym"} className={at !== "gym" ? "on" : ""} onClick={() => (at === "gym" ? pick(d.homeGear && !d.homeGear.length ? "none" : "home") : setGear(true))}>Home</button>
      </div>
      {at !== "gym" && (
        <button className="link small train-gear" onClick={() => setGear(true)}>
          {at === "none" ? "No equipment" : names.length ? `You have: ${names.length > 4 ? `${names.slice(0, 4).join(", ")} +${names.length - 4}` : names.join(", ")}` : "Nothing ticked yet"} · Change ›
        </button>
      )}
      {gear && <HomeGearSheet d={d} onClose={() => setGear(false)} />}
    </section>
  );
}

export function HomeGearSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const [on, setOn] = useState<string[]>(d.homeGear ?? HOME_GEAR_START);
  const toggle = (id: string) => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
  const done = () => { update((x) => { x.homeGear = on; x.trainAt = on.length ? "home" : "none"; }); onClose(); };
  return (
    <div className="sheet-back" onClick={done}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="What do you have at home?" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>What do you have at home?</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={done}><XIcon size={18} /></button>
        </div>
        <span className="small muted">Tick what you have. Workouts use only these and swap the rest. Tick nothing for no equipment.</span>
        <div className="gear-grid">
          {HOME_LIST.map((id) => GEAR.find((g) => g.id === id)!).filter(Boolean).map((g) => (
            <button key={g.id} className={`gear-box ${on.includes(g.id) ? "on" : ""}`} role="checkbox" aria-checked={on.includes(g.id)} onClick={() => toggle(g.id)}>
              <span className="check-box" aria-hidden>{on.includes(g.id) ? "✓" : ""}</span>
              <span>{g.name}</span>
            </button>
          ))}
        </div>
        <button className="btn primary" onClick={done}>Done</button>
      </div>
    </div>
  );
}
