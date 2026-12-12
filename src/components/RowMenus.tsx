"use client";

// What's in each ⋯ menu (owner, Dec 10). Exercise: Add to queue · Favourite · Share, then Do it next / Build a
// workout with this, then How to do it / Your history / More like this. Ready-made workout: Start · Save · Share,
// then Add its moves to my queue / Plan it for a day, then See the plan / More like this.
import { muscleNote } from "@/lib/parts";
import { useRouter } from "next/navigation";
import { ActionMenu, MI } from "./ActionMenu";
import { shareLink } from "@/lib/share";
import { getData, update } from "@/lib/store";
import { inQueue, lastLifted, toggleQueue } from "@/lib/queue";
import { category, defaultFit, toWorkout, type LibWorkout } from "@/lib/library";
import { isSaved, toggleSaved } from "@/lib/routines";
import { findExercise } from "@/lib/workouts";
import { todayKey } from "@/lib/dates";
import type { Data, Exercise } from "@/lib/types";

export function ExerciseMenu({ d, e }: { d: Data; e: Exercise }) {
  const router = useRouter();
  const queued = inQueue(d, e.id);
  const fav = d.favourites.includes(e.id);
  const last = lastLifted(d, e.id, e.equipment);
  return (
    <ActionMenu
      label={e.name}
      top={[
        { icon: queued ? MI.added : MI.add, label: queued ? "Queued" : "Add", on: queued, onClick: () => toggleQueue(e.id) },
        { icon: MI.bookmark(fav), label: fav ? "Saved" : "Save", on: fav, onClick: () => update((x) => { x.favourites = x.favourites.includes(e.id) ? x.favourites.filter((f) => f !== e.id) : [...x.favourites, e.id]; }) },
        { icon: MI.share, label: "Share", onClick: () => shareLink(e.name, `${window.location.origin}/exercises/${e.id}`) },
      ]}
      groups={[
        [
          { icon: MI.next, label: "Do it next", sub: "First in your workout", onClick: () => update((x) => { x.picks = [e.id, ...x.picks.filter((p) => p !== e.id)]; }) },
          { icon: MI.build, label: "Build a workout with this", onClick: () => { if (!inQueue(getData(), e.id)) toggleQueue(e.id); router.push("/workout/new"); } },
        ],
        [
          { icon: MI.info, label: "How to do it", sub: `Works ${muscleNote(e.body_part, e.target) || e.body_part.toLowerCase()}`, href: `/exercises/${e.id}` },
          { icon: MI.history, label: "Your history", sub: last ? `Last: ${last}` : "Not done yet", href: `/exercises/${e.id}` },
          { icon: MI.similar, label: "More like this", sub: `${e.body_part} · ${e.target || e.equipment}`, href: `/exercises?q=${encodeURIComponent(e.target || e.body_part)}` },
        ],
      ]}
    />
  );
}

export function WorkoutMenu({ d, w }: { d: Data; w: LibWorkout }) {
  const router = useRouter();
  const saved = isSaved(d, `l:${w.key}`);
  const c = category(w.cat);
  const moveIds = () => {
    const ids = toWorkout(w, defaultFit(getData()), todayKey(), "planned").blocks.flatMap((b) => b.exercises.map((x) => x.exerciseId));
    return [...new Set(ids)].filter((id) => findExercise(getData(), id));
  };
  return (
    <ActionMenu
      label={w.name}
      top={[
        { icon: MI.play, label: "Start", onClick: () => { const nw = toWorkout(w, defaultFit(getData()), todayKey(), "in_progress"); update((x) => { x.workouts[nw.id] = nw; }); router.push(`/workout/${nw.id}`); } },
        { icon: MI.bookmark(saved), label: saved ? "Saved" : "Save", on: saved, onClick: () => toggleSaved(`l:${w.key}`) },
        { icon: MI.share, label: "Share", onClick: () => shareLink(w.name, `${window.location.origin}/workout/browse/${w.key}`) },
      ]}
      groups={[
        [
          { icon: MI.queue, label: "Add its moves to my workout", sub: "Mix them with your own", onClick: () => {
            const ids = moveIds();
            update((x) => { x.picks = [...x.picks, ...ids.filter((id) => !x.picks.includes(id))]; });
            return ids.length ? `${ids.length} move${ids.length === 1 ? "" : "s"} added to your workout ✓` : "No moves to add from this one";
          } },
          { icon: MI.calendar, label: "Plan it for a day", href: `/workout/browse/${w.key}?plan=1` },
        ],
        [
          { icon: MI.list, label: "See the plan", sub: w.format, href: `/workout/browse/${w.key}` },
          { icon: MI.similar, label: "More like this", sub: c?.name, href: `/workout/browse?c=${w.cat}` },
        ],
      ]}
    />
  );
}
