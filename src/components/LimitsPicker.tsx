"use client";

// Injuries & limits (owner, Dec 12): tap what to work around. Used at sign-up and in Settings.
import { LIMITS } from "@/lib/limits";

export function LimitsPicker({ on, onChange }: { on: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="chips" role="group" aria-label="Injuries and limits">
      {LIMITS.map((l) => {
        const is = on.includes(l.k);
        return <button key={l.k} className={`chip ${is ? "on" : ""}`} aria-pressed={is} onClick={() => onChange(is ? on.filter((x) => x !== l.k) : [...on, l.k])}>{l.name}</button>;
      })}
    </div>
  );
}
