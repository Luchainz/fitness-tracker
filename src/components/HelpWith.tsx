"use client";

// "What do you want help with?" (owner, Dec 12): one switch each. Used at sign-up and in Settings.
import { Em } from "@/components/LineIcons";
import { HELP, type Help } from "@/lib/helpWith";

export function HelpWithPicker({ on, onChange }: { on: Help[]; onChange: (v: Help[]) => void }) {
  return (
    <div className="help-list" role="group" aria-label="What do you want help with?">
      {HELP.map((h) => {
        const is = on.includes(h.k);
        return (
          <button key={h.k} className={`help-row ${is ? "on" : ""}`} role="switch" aria-checked={is}
            onClick={() => onChange(is ? on.filter((x) => x !== h.k) : [...on, h.k])}>
            <span className="help-ic" aria-hidden><Em e={h.ic} /></span>
            <span className="grow" style={{ minWidth: 0, textAlign: "left" }}><b style={{ display: "block" }}>{h.name}</b><span className="small muted">{h.sub}</span></span>
            <span className="help-sw" aria-hidden><span /></span>
          </button>
        );
      })}
    </div>
  );
}
