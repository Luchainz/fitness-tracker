"use client";

// Before you start: a water nudge only (owner, Dec 12: we don't ask how you feel or make a workout easier for it;
// if someone wants less, they ask Giddit). Low on water today? One line and +16 oz.
import { update, uid } from "@/lib/store";
import { blankEntry } from "@/lib/journal";
import { todayKey } from "@/lib/dates";
import { waterOzOf } from "@/lib/gid";
import type { Data, Workout } from "@/lib/types";

export function WaterNudge({ d, w }: { d: Data; w: Workout }) {
  const today = todayKey();
  if (w.date !== today || w.status !== "planned") return null;
  const water = waterOzOf(d, today);
  if (water >= 16) return null;
  const drink = () => update((x) => {
    const j = (x.journal[today] ??= blankEntry(today));
    j.waterOz = (j.waterOz ?? Math.round((j.water ?? 0) * 8)) + 16;
    const t = new Date();
    j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz: 16, time: `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}` }];
    j.updatedAt = Date.now();
  });
  return (
    <div className="water-nudge" role="note">
      <span className="small grow">💧 {water ? `Only ${water} oz of water so far.` : "No water logged yet."} Drink some before you start.</span>
      <button className="btn tiny primary" onClick={drink}>+16 oz</button>
    </div>
  );
}
