"use client";

import { ALL_GYM, GEAR, GEAR_GROUPS } from "@/lib/places";

// Tap what you have (owner, Dec 10): one list of equipment, no places. Quick buttons for a full gym or nothing at
// all; everything else is a tap. Bodyweight moves always count.
export function GearPicker({ items, onChange, usual }: {
  items: string[];
  onChange: (items: string[]) => void;
  usual?: string[]; // "My usual" quick button (Build a workout)
}) {
  const on = new Set(items);
  const toggle = (id: string) => onChange(on.has(id) ? items.filter((x) => x !== id) : [...items, id]);
  const same = (a: string[]) => a.length === items.length && a.every((x) => on.has(x));
  const quick: [string, string[]][] = [
    ...(usual ? [["My usual", usual] as [string, string[]]] : []),
    ["Full gym", ALL_GYM],
    ["Run & outdoors", ["path", "space", "stairs", "hill", "mat"]],
    ["Bodyweight only", []],
  ];
  return (
    <div className="stack-sm" style={{ gap: 14 }}>
      <div className="chips">
        {quick.map(([label, ids]) => (
          <button key={label} className={`chip ${same(ids) ? "on" : ""}`} aria-pressed={same(ids)} onClick={() => onChange(ids)}>{label}</button>
        ))}
      </div>
      {GEAR_GROUPS.map((group) => (
        <div key={group} className="stack-sm" role="group" aria-label={group}>
          <span className="label">{group}</span>
          <div className="gear-grid">
            {GEAR.filter((g) => g.group === group).map((g) => (
              <button key={g.id} className={`gear-box ${on.has(g.id) ? "on" : ""}`} role="checkbox" aria-checked={on.has(g.id)} onClick={() => toggle(g.id)}>
                <span className="check-box" aria-hidden>{on.has(g.id) ? "✓" : ""}</span>
                <span>{g.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
