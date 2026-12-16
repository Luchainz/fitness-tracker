"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "../Icons";
import { Plates } from "./Plates";

/** Tap-to-jump number pad (Dec 16): tap the big weight or reps mid-workout, type the number, or bump it with the
 *  quick chips (−5 / +5 / +10 for weight). Barbell lifts show the plates per side. Done saves it; ✕ or tapping
 *  outside leaves it as it was. */
export function NumPad({ title, unit, value, steps, barbell, onDone, onClose }: {
  title: string;
  unit: string;
  value: number;
  steps: number[];
  /** Barbell: the plates for each side show under the number and change as you type (plate math, Dec 16). */
  barbell?: boolean;
  onDone: (v: number) => void;
  onClose: () => void;
}) {
  // What's typed so far. Starts as the current number, replaced by the first key you press.
  const [txt, setTxt] = useState(String(value));
  const [fresh, setFresh] = useState(true);
  const n = Number(txt) || 0;
  const key = (k: string) => {
    if (k === "⌫") { setFresh(false); setTxt((t) => (t.length > 1 ? t.slice(0, -1) : "0")); return; }
    if (k === "." && (txt.includes(".") && !fresh)) return;
    setTxt((t) => {
      const base = fresh ? (k === "." ? "0" : "") : t === "0" && k !== "." ? "" : t;
      const next = base + k;
      return next.length > 6 ? t : next;
    });
    setFresh(false);
  };
  const bump = (d: number) => { setFresh(false); setTxt(String(Math.max(0, Math.round((n + d) * 10) / 10))); };
  // On the page itself, not inside the exercise card, so it sits above the bottom bar.
  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet numpad" role="dialog" aria-modal="true" aria-label={title} onClick={(ev) => ev.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>{title}</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        <output className="np-val num" aria-live="polite">{txt}<small>{unit}</small></output>
        {barbell && n >= 45 && <Plates total={n} />}
        <div className="np-steps">
          {steps.map((s) => (
            <button key={s} className="chip" onClick={() => bump(s)} aria-label={`${s > 0 ? "Add" : "Take off"} ${Math.abs(s)} ${unit}`}>{s > 0 ? "+" : "−"}{Math.abs(s)}</button>
          ))}
        </div>
        <div className="np-keys">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", unit === "lb" ? "." : "", "0", "⌫"].map((k, i) => k
            ? <button key={k} className="np-key num" onClick={() => key(k)} aria-label={k === "⌫" ? "Delete" : k}>{k}</button>
            : <span key={`e${i}`} />)}
        </div>
        <button className="btn primary block" onClick={() => onDone(n)}>Done</button>
      </div>
    </div>,
    document.body,
  );
}
