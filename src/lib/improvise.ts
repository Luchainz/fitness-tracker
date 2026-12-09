// Changes made mid-workout (3.10 Improvise): swap, do it later, skip it. Used by the list and the focus screen.
import { convertWeight, swapOptions } from "./swap";
import { uid, update } from "./store";
import type { Data, Exercise, Workout, WorkoutExercise } from "./types";

function find(x: Workout, euid: string) {
  for (const b of x.blocks) {
    const i = b.exercises.findIndex((e) => e.uid === euid);
    if (i >= 0) return { b, i, e: b.exercises[i] };
  }
  return null;
}

/** Turn an exercise into another. Sets already done stay with the old one; the rest move to the new one. */
function swapped(e: WorkoutExercise, ex: Exercise): WorkoutExercise {
  return {
    ...e, uid: uid(), exerciseId: ex.id, name: ex.name, equipment: ex.equipment, perSide: undefined,
    sets: e.sets.filter((s) => !s.done).map((s) => ({ ...s, weight: convertWeight(s.weight, e.equipment, ex.equipment) })),
  };
}

export function swapExercise(wid: string, euid: string, ex: Exercise, scope: "once" | "always") {
  update((d) => {
    const x = d.workouts[wid];
    const hit = x && find(x, euid);
    if (!hit) return;
    const { b, i, e } = hit;
    const fresh = swapped(e, ex);
    if (e.sets.some((s) => s.done)) {
      b.exercises[i] = { ...e, superset: undefined, sets: e.sets.filter((s) => s.done) };
      b.exercises.splice(i + 1, 0, fresh);
    } else b.exercises[i] = { ...fresh, uid: e.uid };
    if (scope === "always") remember(d, x, e, ex);
  });
}

/** "Always in this workout": the routine it came from changes, or the ready-made workout remembers the swap. */
function remember(d: Data, x: Workout, from: WorkoutExercise, ex: Exercise) {
  if (x.routineId && d.routines[x.routineId]) {
    for (const b of d.routines[x.routineId].blocks) {
      const i = b.exercises.findIndex((e) => e.exerciseId === from.exerciseId);
      if (i >= 0) { b.exercises[i] = { ...swapped(b.exercises[i], ex), uid: b.exercises[i].uid, sets: b.exercises[i].sets.map((s) => ({ ...s, weight: convertWeight(s.weight, from.equipment, ex.equipment) })) }; break; }
    }
  }
  if (x.libraryId) {
    d.libSwaps ??= {};
    d.libSwaps[x.libraryId] = { ...(d.libSwaps[x.libraryId] ?? {}), [from.name]: ex.name };
  }
}

/** Move an exercise to the end of the workout (the machine is busy: come back to it). */
export function doLater(wid: string, euid: string) {
  update((d) => {
    const x = d.workouts[wid];
    const hit = x && find(x, euid);
    if (!hit) return;
    const { b, i, e } = hit;
    b.exercises.splice(i, 1);
    let end = x.blocks[x.blocks.length - 1];
    if (!end || end.from !== "Saved for later" || end.part !== b.part) {
      end = { uid: uid(), part: b.part, from: "Saved for later", exercises: [] };
      x.blocks.push(end);
    }
    end.exercises.push({ ...e, superset: undefined });
    x.blocks = x.blocks.filter((bb) => bb.exercises.length);
  });
}

/** Skip it today: sets not done are dropped (sets already done stay). */
export function skipExercise(wid: string, euid: string) {
  update((d) => {
    const x = d.workouts[wid];
    const hit = x && find(x, euid);
    if (!hit) return;
    const { b, i, e } = hit;
    const done = e.sets.filter((s) => s.done);
    if (done.length) b.exercises[i] = { ...e, sets: done };
    else b.exercises.splice(i, 1);
    x.blocks = x.blocks.filter((bb) => bb.exercises.length);
  });
}

/** Put a workout back the way it was (Undo). */
export function restoreWorkout(w: Workout) {
  update((d) => { d.workouts[w.id] = w; });
}

/** Switch → Shorter version: about a third fewer sets left on each exercise (at least one), the after list dropped. */
export function shortenWorkout(wid: string) {
  update((d) => {
    const x = d.workouts[wid];
    if (!x) return;
    for (const b of x.blocks) for (const e of b.exercises) {
      const left = e.sets.filter((s) => !s.done);
      const keep = Math.max(e.sets.some((s) => s.done) ? 0 : 1, Math.ceil(left.length * 0.6));
      let dropped = left.length - keep;
      for (let i = e.sets.length - 1; i >= 0 && dropped > 0; i--) if (!e.sets[i].done) { e.sets.splice(i, 1); dropped--; }
    }
    x.blocks = x.blocks.map((b) => ({ ...b, exercises: b.exercises.filter((e) => e.sets.length) })).filter((b) => b.exercises.length);
    x.extras = x.extras.filter((e) => e.where !== "after" || e.done);
  });
}

/** Switch → Same muscles, different equipment: every exercise not started yet is swapped (machines and cables avoided). */
export function swapRemaining(wid: string): number {
  let n = 0;
  update((d) => {
    const x = d.workouts[wid];
    if (!x) return;
    const ids = x.blocks.flatMap((b) => b.exercises.map((e) => e.exerciseId));
    for (const b of x.blocks) {
      b.exercises = b.exercises.map((e) => {
        if (e.sets.some((s) => s.done)) return e;
        const opt = swapOptions(d, e, "busy", ids)[0];
        if (!opt) return e;
        n++;
        ids.push(opt.ex.id);
        return { ...swapped(e, opt.ex), uid: e.uid };
      });
    }
  });
  return n;
}

/** Switch → Something else: keep the sets already done (saved as finished), or drop the workout if nothing was done. */
export function endForSwitch(wid: string) {
  update((d) => {
    const x = d.workouts[wid];
    if (!x) return;
    const any = x.blocks.some((b) => b.exercises.some((e) => e.sets.some((s) => s.done)));
    if (!any) { delete d.workouts[wid]; return; }
    for (const b of x.blocks) b.exercises = b.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length);
    x.blocks = x.blocks.filter((b) => b.exercises.length);
    if (x.runningSince) { x.elapsedMs += Date.now() - x.runningSince; x.runningSince = undefined; }
    x.status = "completed";
    x.finishedAt = Date.now();
    x.note = x.note || "Switched to another workout partway.";
  });
}
