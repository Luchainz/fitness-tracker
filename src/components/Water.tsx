"use client";

import { useEffect, useState } from "react";
import { nowHM, todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";
import { blankEntry } from "@/lib/journal";
import { uid, update } from "@/lib/store";
import { waterOz } from "./DayLog";
import { XIcon } from "./Icons";

/** Set today's water to an exact number, keeping the log of when you drank (trims the newest first). */
export function setWaterTo(date: string, to: number) {
  update((x) => {
    const j = (x.journal[date] ??= blankEntry(date));
    let log = [...(j.waterLog ?? [])];
    let diff = Math.max(0, to) - waterOz(j);
    while (diff < 0 && log.length) { const last = log[log.length - 1]; if (last.oz <= -diff) { diff += last.oz; log = log.slice(0, -1); } else { log[log.length - 1] = { ...last, oz: last.oz + diff }; diff = 0; } }
    if (diff > 0) log = [...log, { uid: uid(), oz: diff, time: nowHM() }];
    j.waterOz = Math.max(0, to); j.waterLog = log; j.updatedAt = Date.now();
  });
}

/** +8 oz (or any amount), logged with the time. */
export function addWater(date: string, oz = 8) {
  update((x) => {
    const j = (x.journal[date] ??= blankEntry(date));
    j.waterOz = waterOz(j) + oz;
    j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz, time: nowHM() }];
    j.updatedAt = Date.now();
  });
}

export function CountSheet({ title, value, step, unit, onChange, onClose }: { title: string; value: number; step: number; unit: string; onChange: (v: number) => void; onClose: () => void }) {
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(ev) => ev.stopPropagation()}>
        <div className="between"><h2 className="h2" style={{ margin: 0 }}>{title}</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></div>
        <div className="count-row">
          <button className="count-btn" aria-label={`${step} ${unit} less`} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - step))}>−</button>
          <b className="num count-val">{value} <small>{unit}</small></b>
          <button className="count-btn" aria-label={`${step} ${unit} more`} onClick={() => onChange(value + step)}>+</button>
        </div>
        <button className="btn primary block" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

/** Water (stone mockup, Dec 16): one small card. "Water: 48 / 64 oz", a "+ 8 oz" pill (Undo) and a green bar. Tap the
 *  numbers to fix the total. */
export function WaterCard({ d, date = todayKey() }: { d: Data; date?: string }) {
  const oz = waterOz(d.journal[date]);
  const goal = d.waterGoal ?? 64;
  const [fix, setFix] = useState(false);
  const [undo, setUndo] = useState<number | null>(null);
  useEffect(() => { if (undo === null) return; const t = setTimeout(() => setUndo(null), 4000); return () => clearTimeout(t); }, [undo]);
  return (
    <section className="card water-card" aria-label="Water">
      <div className="wc-row">
        <button className="wc-txt num" onClick={() => setFix(true)} aria-label={`Water: ${oz} of ${goal} ounces. Tap to fix it`}>Water: {oz} / {goal} oz</button>
        <button className="pill-btn sm" onClick={() => { setUndo(oz); addWater(date, 8); }} aria-label="Add 8 ounces of water">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg> 8 oz
        </button>
      </div>
      <span className="wc-bar" aria-hidden><i style={{ width: `${Math.min(100, (oz / Math.max(1, goal)) * 100)}%` }} /></span>
      {undo !== null && (
        <div className="undo-bar" role="status"><span className="grow">+8 oz water · {oz} oz today</span>
          <button className="link" onClick={() => { setWaterTo(date, undo); setUndo(null); }}>Undo</button></div>
      )}
      {fix && <CountSheet title="Water today" value={oz} step={8} unit="oz" onChange={(v) => setWaterTo(date, v)} onClose={() => setFix(false)} />}
    </section>
  );
}
