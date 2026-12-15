"use client";

// Giddit Trainer on or off (owner, Dec 12). One switch, used on Meet Giddit, in Settings and at sign-up.
import Link from "next/link";
import { Sparkle } from "@/components/Assistant";

export function GiddSwitch({ on, onChange, more = true }: { on: boolean; onChange: (v: boolean) => void; more?: boolean }) {
  return (
    <div className="stack-sm" style={{ gap: 4 }}>
      <button className={`help-row ${on ? "on" : ""}`} role="switch" aria-checked={on} onClick={() => onChange(!on)} style={{ borderBottom: 0 }}>
        <span className="help-ic gidd-ic" aria-hidden><Sparkle size={18} /></span>
        <span className="grow" style={{ minWidth: 0, textAlign: "left" }}>
          <b style={{ display: "block" }}>Giddit, your trainer</b>
          <span className="small muted">{on ? "On. He builds, plans and adjusts for you." : "Off. You find, build and plan it yourself."}</span>
        </span>
        <span className="help-sw" aria-hidden><span /></span>
      </button>
      {more && <Link className="link small" href="/gidd" style={{ alignSelf: "flex-start" }}>What does Giddit do? ›</Link>}
    </div>
  );
}
