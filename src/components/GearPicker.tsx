"use client";

import { useState } from "react";
import { ALL_GYM, GEAR } from "@/lib/places";

// Equipment (owner, Dec 10): two choices. Full gym starts with everything ticked; untick what isn't there.
// Bodyweight only shows the few small things you might still have (bands, a mat…), or nothing at all.
export const BODYWEIGHT_EXTRAS = ["bands", "minibands", "mat", "jumprope", "pullupbar", "dipbars", "path"];

export function GearPicker({ items, onChange }: { items: string[]; onChange: (items: string[]) => void }) {
  const [mode, setMode] = useState<"gym" | "bw">(() => (items.every((x) => BODYWEIGHT_EXTRAS.includes(x)) ? "bw" : "gym"));
  const on = new Set(items);
  const toggle = (id: string) => onChange(on.has(id) ? items.filter((x) => x !== id) : [...items, id]);
  const pick = (m: "gym" | "bw") => { setMode(m); onChange(m === "gym" ? ALL_GYM : []); };
  const list = mode === "gym" ? GEAR.filter((g) => ALL_GYM.includes(g.id)) : GEAR.filter((g) => BODYWEIGHT_EXTRAS.includes(g.id));
  const groups = [...new Set(list.map((g) => g.group))];

  return (
    <div className="stack-sm" style={{ gap: 14 }}>
      <div className="seg browse-seg" role="radiogroup" aria-label="Equipment">
        <button role="radio" aria-checked={mode === "gym"} className={mode === "gym" ? "on" : ""} onClick={() => pick("gym")}>Full gym</button>
        <button role="radio" aria-checked={mode === "bw"} className={mode === "bw" ? "on" : ""} onClick={() => pick("bw")}>Bodyweight only</button>
      </div>
      <span className="small muted">
        {mode === "gym" ? "Untick anything that isn't there." : items.length ? "Plus what's ticked below." : "Nothing at all, or tick what you have below."}
      </span>
      {(mode === "gym" ? groups : [null]).map((group) => (
        <div key={group ?? "bw"} className="stack-sm" role="group" aria-label={group ?? "Small equipment"}>
          {group && <span className="label">{group}</span>}
          <div className="gear-grid">
            {list.filter((g) => !group || g.group === group).map((g) => (
              <button key={g.id} className={`gear-box ${on.has(g.id) ? "on" : ""}`} role="checkbox" aria-checked={on.has(g.id)} onClick={() => toggle(g.id)}>
                <span className="check-box" aria-hidden>{on.has(g.id) ? "✓" : ""}</span>
                <span>{g.id === "path" ? "Somewhere to run" : g.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
