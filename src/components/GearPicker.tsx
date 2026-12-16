"use client";

import { useState } from "react";
import { ALL_GYM, GEAR } from "@/lib/places";
import { Li, gearIcon } from "./LineIcons";

// Equipment (owner, Dec 10): two choices. Full gym starts with everything ticked; untick what isn't there.
// Bodyweight only shows the few small things you might still have (bands, a mat…), or nothing at all.
export const BODYWEIGHT_EXTRAS = ["bands", "minibands", "mat", "jumprope", "pullupbar", "dipbars", "path"];

export function GearPicker({ items, onChange }: { items: string[]; onChange: (items: string[]) => void }) {
  const [mode, setMode] = useState<"gym" | "bw">(() => (items.every((x) => BODYWEIGHT_EXTRAS.includes(x)) ? "bw" : "gym"));
  const on = new Set(items);
  const toggle = (id: string) => onChange(on.has(id) ? items.filter((x) => x !== id) : [...items, id]);
  const pick = (m: "gym" | "bw") => { setMode(m); onChange(m === "gym" ? ALL_GYM : []); };
  const list = mode === "gym" ? GEAR.filter((g) => ALL_GYM.includes(g.id)) : GEAR.filter((g) => BODYWEIGHT_EXTRAS.includes(g.id));

  return (
    <div className="stack-sm" style={{ gap: 14 }}>
      <div className="seg st-seg" role="radiogroup" aria-label="Equipment">
        <button role="radio" aria-checked={mode === "gym"} className={mode === "gym" ? "on" : ""} onClick={() => pick("gym")}>Full gym</button>
        <button role="radio" aria-checked={mode === "bw"} className={mode === "bw" ? "on" : ""} onClick={() => pick("bw")}>Bodyweight only</button>
      </div>
      {/* One grid of chips (stone mockup, Dec 16): a green ✓ circle, an icon that looks like the thing, its name. */}
      <div className="gear-grid st-gear" role="group" aria-label="Your equipment">
        {list.map((g) => (
          <button key={g.id} className={`st-gchip ${on.has(g.id) ? "on" : ""}`} role="checkbox" aria-checked={on.has(g.id)} onClick={() => toggle(g.id)}>
            <span className="st-gcheck" aria-hidden>{on.has(g.id) && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}</span>
            <Li k={g.id === "path" ? "athlete" : gearIcon(g.id)} size={17} />
            <span className="st-gname">{g.id === "path" ? "Somewhere to run" : g.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
