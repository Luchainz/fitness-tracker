"use client";

// Switch (Phase 6): changed your mind about the whole workout? Two choices (owner, Dec 10: equipment is set when you build it; one move at a time uses ⇄ Swap). Sets already done are kept.
import type { LibWorkout } from "@/lib/library";
import { category } from "@/lib/library";
import { LibThumb } from "../LibraryCards";
import { XIcon } from "../Icons";

export function SwitchSheet({
  options, started, onShorter, onPick, onClose,
}: {
  options: LibWorkout[];
  started: boolean;
  onShorter: () => void;
  onPick: (w: LibWorkout) => void;
  onClose: () => void;
}) {
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Switch workout" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>Switch it up</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        {started && <span className="small muted">Sets you&apos;ve already done are kept either way.</span>}
        <button className="pick-row" onClick={onShorter}>
          <span><b style={{ display: "block" }}>1 · Shorter version</b><span className="small muted">Same workout, fewer sets{started ? " left" : ""}</span></span><span className="link">›</span>
        </button>
        <div className="stack-sm">
          <b>2 · Something else</b>
          {options.map((w) => (
            <button key={w.key} className="swap-row" onClick={() => onPick(w)}>
              <LibThumb w={w} size={56} />
              <span className="grow" style={{ textAlign: "left" }}>
                <b style={{ display: "block" }}>{w.name}</b>
                <span className="small muted">{category(w.cat)!.name} · {w.equipment}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
