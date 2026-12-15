"use client";

// Height, weight and age (owner, Dec 15), all optional. One row of small boxes, used at sign-up and in Settings.
export type BodyVals = { ft: string; inch: string; lb: string; age: string };

export const bodyVals = (heightIn?: number | null, lb?: number | null, age?: number | null): BodyVals => ({
  ft: heightIn ? String(Math.floor(heightIn / 12)) : "", inch: heightIn ? String(heightIn % 12) : "",
  lb: lb ? String(lb) : "", age: age ? String(age) : "",
});

/** Clean numbers out of the boxes; anything empty or out of range is left out. */
export function readBody(v: BodyVals): { heightIn?: number; lb?: number; age?: number } {
  const ft = Number(v.ft) || 0, inch = Number(v.inch) || 0, lb = Number(v.lb) || 0, age = Math.round(Number(v.age) || 0);
  const h = ft * 12 + inch;
  return { heightIn: h >= 36 && h <= 96 ? Math.round(h) : undefined, lb: lb >= 50 && lb <= 700 ? Math.round(lb * 10) / 10 : undefined, age: age >= 10 && age <= 110 ? age : undefined };
}

export const bodyEmpty = (v: BodyVals) => !v.ft && !v.inch && !v.lb && !v.age;

export function BodyFields({ v, onChange }: { v: BodyVals; onChange: (v: BodyVals) => void }) {
  const set = (k: keyof BodyVals) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...v, [k]: e.target.value.replace(/[^\d.]/g, "").slice(0, 5) });
  return (
    <div className="body-fields">
      <label className="bf-box"><span className="label">Height</span>
        <span className="bf-pair">
          <input className="input" inputMode="numeric" value={v.ft} onChange={set("ft")} placeholder="–" aria-label="Height, feet" /><i>ft</i>
          <input className="input" inputMode="numeric" value={v.inch} onChange={set("inch")} placeholder="–" aria-label="Height, inches" /><i>in</i>
        </span>
      </label>
      <label className="bf-box"><span className="label">Weight</span>
        <span className="bf-pair"><input className="input" inputMode="decimal" value={v.lb} onChange={set("lb")} placeholder="–" aria-label="Weight in pounds" /><i>lb</i></span>
      </label>
      <label className="bf-box"><span className="label">Age</span>
        <span className="bf-pair"><input className="input" inputMode="numeric" value={v.age} onChange={set("age")} placeholder="–" aria-label="Age" /></span>
      </label>
    </div>
  );
}
