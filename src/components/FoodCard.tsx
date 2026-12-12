"use client";

// Food & water on Activity (owner, Dec 12: Nutrition left the tab bar, kept whole). Folded small; open for today's
// numbers and a quick +8 oz, then Nutrition for everything (logging, scan, meal plan, goals).
import Link from "next/link";
import type { Data } from "@/lib/types";
import { totals } from "@/lib/food";
import { targets } from "@/lib/nutrition";
import { todayKey, nowHM } from "@/lib/dates";
import { blankEntry } from "@/lib/journal";
import { uid, update } from "@/lib/store";
import { Fold } from "./FoldSection";

export function FoodCard({ d, open, onToggle }: { d: Data; open: boolean; onToggle: () => void }) {
  const k = todayKey();
  const e = d.journal[k];
  const t = totals(e?.meals ?? []);
  const g = targets(d);
  const oz = e?.waterOz ?? Math.round((e?.water ?? 0) * 8);
  const water = d.waterGoal ?? 100;
  const add = () => update((x) => { const j = (x.journal[k] ??= blankEntry(k)); j.waterOz = (j.waterOz ?? Math.round((j.water ?? 0) * 8)) + 8; j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz: 8, time: nowHM() }]; j.updatedAt = Date.now(); });
  return (
    <Fold id="food" icon="🍽" title="Food & water" open={open} onToggle={onToggle} summary={`${Math.max(0, g.kcal - t.kcal).toLocaleString()} cal left · ${oz} / ${water} oz`}>
      <div className="food-mini">
        <span><b className="num">{t.kcal.toLocaleString()}</b><small>cal eaten</small></span>
        <span><b className="num">{Math.round(t.protein)}g</b><small>protein</small></span>
        <span><b className="num">{oz}</b><small>oz water</small></span>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn small grow" onClick={add}>💧 +8 oz</button>
        <Link className="btn small primary grow" href="/food">Open Nutrition ›</Link>
      </div>
    </Fold>
  );
}
