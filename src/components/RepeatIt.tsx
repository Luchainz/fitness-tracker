"use client";

// ONE way to repeat a workout (owner, Dec 15: "one way to do things"): the calendar sheet, as Once or More often,
// with Giddit's step up preselected when there is one. Used by the workout page, Home's today card and the day page.
import { ScheduleSheet } from "./ScheduleSheet";
import { heavierPlan, repeatWorkout } from "@/lib/repeat";
import { update } from "@/lib/store";
import { shortDate } from "@/lib/dates";
import type { Workout } from "@/lib/types";

export function RepeatIt({ w, many, onClose, onDone }: { w: Workout; many?: boolean; onClose: () => void; onDone?: (note: string) => void }) {
  const ups = heavierPlan(w);
  const sum = ups.slice(0, 2).map((u) => `${u.name} ${u.from} → ${u.to}${u.unit === "lb" ? " lb" : u.unit === "s" ? " s" : " reps"}`).join(" · ") + (ups.length > 2 ? ` · +${ups.length - 2}` : "");
  return (
    <ScheduleSheet name={w.name} repeat={w.date} startMany={many} stepUp={ups.length ? sum : undefined} onClose={onClose}
      onPick={(day, more, step) => {
        const all = [day, ...more];
        update((dd) => { repeatWorkout(dd, w, all, step && ups.length ? "heavier" : "same"); });
        onClose();
        onDone?.(`On your calendar: ${all.length === 1 ? shortDate(day) : `${all.length} days`} ✓`);
      }} />
  );
}
