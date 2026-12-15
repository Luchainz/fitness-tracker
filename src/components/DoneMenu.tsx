"use client";

// A finished workout's ONE ⋯ (owner, Dec 15): Do again (start a fresh copy now), Repeat (the Once / More often
// calendar sheet) and Summary. Used on Home's Done today card and the week's finished rows.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionMenu, MI } from "./ActionMenu";
import { RepeatIt } from "./RepeatIt";
import { repeatWorkout } from "@/lib/repeat";
import { todayKey } from "@/lib/dates";
import { update } from "@/lib/store";
import type { Workout } from "@/lib/types";

export function DoneMenu({ w }: { w: Workout }) {
  const router = useRouter();
  const [repeating, setRepeating] = useState(false);
  const again = () => {
    let id = "";
    update((dd) => {
      id = repeatWorkout(dd, w, [todayKey()], "same")[0];
      const n = dd.workouts[id];
      if (n) { n.status = "in_progress"; n.startedAt = Date.now(); n.runningSince = Date.now(); }
    });
    if (id) router.push(`/workout/${id}`);
  };
  return (
    <>
      <ActionMenu label={w.name || "Workout"} top={[
        { icon: MI.play, label: "Do again", close: true, onClick: again },
        { icon: MI.calendar, label: "Repeat", close: true, onClick: () => setRepeating(true) },
        { icon: MI.list, label: "Summary", close: true, onClick: () => router.push(`/workout/${w.id}`) },
      ]} groups={[]} />
      {repeating && <RepeatIt w={w} many onClose={() => setRepeating(false)} />}
    </>
  );
}
