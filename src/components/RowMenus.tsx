"use client";

// One ⋯ menu everywhere (owner, Dec 15, from the music app; first built Dec 10). A move: Add · Save · Share, then
// Superset it / Build a workout, How-to steps / Watch on YouTube, Your history. A workout: Start · Save · Share, then
// Edit / Add to calendar / Extend, then Add its moves / See the moves. Earlier (Dec 10): Exercise: Add to queue · Favourite · Share, then Do it next / Build a
// workout with this, then How to do it / Your history / More like this. Ready-made workout: Start · Save · Share,
// then Add its moves to my queue / Plan it for a day, then See the plan / More like this.
import { muscleNote } from "@/lib/parts";
import { useRouter } from "next/navigation";
import { keepReadyMade } from "@/lib/mine";
import { ActionMenu, MI, type MenuTop } from "./ActionMenu";
import { matchExercise } from "@/lib/moves";
import { exercisesPayload, shareLink, shareUrl } from "@/lib/share";
import { getData, update } from "@/lib/store";
import { copyToDays } from "@/lib/repeat";
import { inQueue, lastLifted, toggleQueue } from "@/lib/queue";
import { defaultFit, toWorkout, type LibWorkout } from "@/lib/library";
import { pairMoves, pairTip } from "@/lib/pairs";
import { videoUrl } from "@/lib/content/howto";
import { ScheduleSheet } from "./ScheduleSheet";
import { useState } from "react";
import { isSaved, toggleSaved } from "@/lib/routines";
import { todayKey } from "@/lib/dates";
import type { Data, Exercise } from "@/lib/types";

/** Save + Share, the same two icons on every exercise's ⋯ (owner, Dec 15): browse lists, curated workouts, the
 *  builder and live. Save = bookmark to Saved › Exercises. Named moves (stretches, drills) have no page to save. */
export function saveShareTops(d: Data | null, name: string, exerciseId?: string): MenuTop[] {
  const id = exerciseId && !exerciseId.startsWith("move:") ? exerciseId : matchExercise(name).id;
  const page = id.startsWith("move:") ? `/moves?name=${encodeURIComponent(name)}` : `/exercises/${encodeURIComponent(id)}`;
  const fav = !!d?.favourites.includes(id);
  return [
    ...(id.startsWith("move:") ? [] : [{ icon: MI.bookmark(fav), label: fav ? "Saved" : "Save", on: fav, onClick: () => update((x) => { x.favourites = x.favourites.includes(id) ? x.favourites.filter((f) => f !== id) : [...x.favourites, id]; }) }]),
    // One Share on anything (owner, Dec 15): a link; whoever opens it can Save it or build with it.
    { icon: MI.share, label: "Share", onClick: () => shareLink(name, id.startsWith("move:") ? `${window.location.origin}${page}` : shareUrl(exercisesPayload([[id, name]], d?.profile?.firstName))) },
  ];
}

export function ExerciseMenu({ d, e }: { d: Data; e: Exercise }) {
  const router = useRouter();
  const queued = inQueue(d, e.id);
  const fav = d.favourites.includes(e.id);
  const last = lastLifted(d, e.id, e.equipment);
  const mate = pairTip(d, e)?.picks[0]?.ex;
  return (
    <ActionMenu
      label={e.name}
      top={[
        { icon: queued ? MI.added : MI.add, label: queued ? "Added" : "Add", on: queued, onClick: () => toggleQueue(e.id) },
        ...saveShareTops(d, e.name, e.id).slice(0, 1),
        ...saveShareTops(d, e.name, e.id).slice(1),
      ]}
      groups={[
        // Small menu (owner, Dec 15): 3 actions on top, at most 3 rows. Building happens from the bag after Add.
        [
          ...(mate ? [{ icon: MI.superset, label: "Superset it", sub: `With ${mate.name}`, onClick: () => { if (!inQueue(getData(), e.id)) toggleQueue(e.id); pairMoves(e.id, mate.id); return "Both added as a superset ✓"; } }] : []),
          { icon: MI.info, label: "How-to steps", href: `/exercises/${e.id}` },
          { icon: MI.history, label: "Your history", sub: last ? `Last: ${last}` : "Not done yet", href: `/exercises/${e.id}` },
        ],
      ]}
    />
  );
}

export function WorkoutMenu({ d, w }: { d: Data; w: LibWorkout }) {
  const router = useRouter();
  const saved = isSaved(d, `l:${w.key}`);
  const [sched, setSched] = useState(false);
  return (
    <>
      {/* Three separate jobs, same icons everywhere (owner, Dec 15): Calendar = one day, Extend = several days or
          weeks, Save = keep for later. Then start it, make it yours, or send it. */}
      <ActionMenu
        label={w.name}
        top={[
          { icon: MI.calendar, label: "Calendar", onClick: () => setSched(true), close: true },
          { icon: MI.bookmark(saved), label: saved ? "Saved" : "Save", on: saved, onClick: () => toggleSaved(`l:${w.key}`) },
        ]}
        groups={[[
          { icon: MI.play, label: "Start now", onClick: () => { const nw = toWorkout(w, defaultFit(getData()), todayKey(), "in_progress"); update((x) => { x.workouts[nw.id] = nw; }); router.push(`/workout/${nw.id}`); } },
          { icon: MI.edit, label: "Edit", onClick: () => { const id = keepReadyMade(w.key); if (id) router.push(`/workout/new?routine=${id}&edit=1`); } },
          { icon: MI.share, label: "Share", onClick: () => shareLink(w.name, `${window.location.origin}/workout/browse/${w.key}`) },
        ]]}
      />
      {sched && <ScheduleSheet name={w.name} onClose={() => setSched(false)} onPick={(day, more) => { const id = scheduleLib(w, day); if (more.length) update((x) => { copyToDays(x, id, more); }); setSched(false); }} />}
    </>
  );
}

/** A ready-made workout on ONE calendar day (owner, Dec 15). */
export function scheduleLib(w: LibWorkout, day: string): string {
  const nw = toWorkout(w, defaultFit(getData()), day, "planned");
  update((x) => { x.workouts[nw.id] = nw; });
  return nw.id;
}

/**
 * A section's ⋯ (owner, Dec 15: "the same menu everywhere, and the options make sense"): the same card on a ready-made
 * workout, a planned or live workout and the builder. Top row: Add a move, Watch, Swap. Then change it (moves, rounds,
 * superset), move it, take it out. Anything a page can't do is left out; on a ready-made workout the changes open
 * your own copy (`viaCopy`), since curated workouts stay as they are.
 */
export function SectionMenu({ label, rounds, viaCopy, onAddMove, onWatch, onSwap, onEdit, onRounds, onSuperset, onUp, onDown, upTo, downTo, onRemove, onAddToMine, inMine, live, skipped, onSkip }: {
  label: string; rounds?: number; viaCopy?: boolean;
  onAddMove?: () => unknown; onWatch?: () => unknown; onSwap?: () => unknown; onEdit?: () => unknown;
  onRounds?: (n: number) => unknown; onSuperset?: () => unknown; onUp?: () => unknown; onDown?: () => unknown; onRemove?: () => unknown;
  /** Where a move goes (owner, Dec 15: "it's clear where it's going"): the part it lands before / after. */
  upTo?: string; downTo?: string;
  onAddToMine?: () => unknown; inMine?: boolean;
  /** Mid-workout (owner, Dec 15): Switch and Skip sit up top, no Watch. */
  live?: boolean; skipped?: boolean; onSkip?: () => unknown;
}) {
  const next = rounds ? (rounds >= 5 ? 1 : rounds + 1) : 1;
  const top = [
    onAddMove && { icon: MI.add, label: "Add exercise", onClick: onAddMove, close: true },
    !live && onWatch && { icon: MI.play, label: "Watch", onClick: onWatch, close: true },
    onSwap && { icon: MI.swap, label: live ? "Switch" : "Swap", onClick: onSwap, close: true },
    live && onSkip && { icon: MI.skip, label: skipped ? "Undo skip" : "Skip", onClick: onSkip, close: true },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; onClick: () => unknown }[];
  const g = (xs: (false | undefined | { icon: React.ReactNode; label: string; sub?: string; onClick?: () => unknown })[]) => xs.filter(Boolean) as { icon: React.ReactNode; label: string; sub?: string; onClick?: () => unknown }[];
  // Move up / Move down one slot (owner, Dec 15): replaces dragging, and says where it lands.
  const moves = g([
    onUp && { icon: MI.up, label: "Move up", sub: upTo ? `Before ${upTo}` : undefined, onClick: onUp },
    onDown && { icon: MI.down, label: "Move down", sub: downTo ? `After ${downTo}` : undefined, onClick: onDown },
  ]);
  return (
    <ActionMenu label={label} top={top}
      groups={viaCopy ? [g([
        onAddToMine && { icon: inMine ? MI.added : MI.queue, label: inMine ? "In my workout ✓" : "Add this part to my workout", onClick: onAddToMine },
        onEdit && { icon: MI.edit, label: "Change it in my own copy", onClick: onEdit },
      ])] : [moves, g([
        !live && onRounds && { icon: MI.rounds, label: `Rounds: ${rounds ?? 1}`, onClick: () => { onRounds(next); return `Now ${next === 1 ? "1 round" : `${next} rounds`} ✓`; } },
        !live && onSuperset && { icon: MI.superset, label: "Superset", onClick: onSuperset },
        onRemove && { icon: MI.remove, label: "Remove part", onClick: onRemove },
      ])]} />
  );
}

/** The one edit row's name follows the move (owner, Dec 15): weight for weighted moves, time for timed ones
 *  (planks, carries, cardio), reps for bodyweight. The same panel changes sets, reps or time, weight and rest. */
export function editLabel(e?: { kind?: string; equipment?: string; secs?: number | null } | null): string {
  if (!e) return "Edit sets & weight";
  if (e.kind === "timed" || e.secs) return "Edit sets & time";
  if (!e.equipment || /^(bodyweight|none|body)$/i.test(e.equipment)) return "Edit sets & reps";
  return "Edit sets & weight";
}

/** An exercise's ⋯ inside a workout (owner, Dec 15: every exercise shares one menu): Swap, Save, Share on top; then
 *  Add to my workout, Edit sets…, Remove where the page allows. Tapping the name opens How-to + YouTube. */
export function MoveMenu({ d, name, exerciseId, onSwap, onEdit, onRemove, edit, onAddToMine, inMine }: { d: Data | null; name: string; exerciseId?: string; onSwap?: () => unknown; onHowto?: () => unknown; onEdit?: () => unknown; onRemove?: () => unknown; edit?: string; onAddToMine?: () => unknown; inMine?: boolean }) {
  return (
    <ActionMenu label={name}
      top={[
        ...(onSwap ? [{ icon: MI.swap, label: "Swap", onClick: onSwap, close: true }] : []),
        ...saveShareTops(d, name, exerciseId),
      ]}
      groups={[[
        // Borrow it (owner, Dec 15): any move can go into the workout you're building, grouped by body part there.
        ...(onAddToMine ? [{ icon: inMine ? MI.added : MI.queue, label: inMine ? "In my workout ✓" : "Add to my workout", onClick: onAddToMine }] : []),
        ...(onEdit ? [{ icon: MI.edit, label: edit ?? "Edit sets & weight", onClick: onEdit }] : []),
        ...(onRemove ? [{ icon: MI.remove, label: "Remove exercise", onClick: onRemove }] : []),
      ]]} />
  );
}
