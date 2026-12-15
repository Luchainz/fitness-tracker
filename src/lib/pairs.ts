// Giddit recommends a partner (owner, Dec 15): when you add a move in Build my own, 1 or 2 moves that superset well
// with it, dropped into the same slot so they run back to back. A partner already in your workout comes first
// ("it goes well with the things I already had"), then new ones with the same gear, done where you train today.
import { muscle } from "./parts";
import { placeFits } from "./places";
import { trainAtPlace } from "./library";
import { update } from "./store";
import { swapOptions } from "./swap";
import type { Data, Exercise } from "./types";
import { allExercises, findExercise } from "./workouts";

const REAR = /rear delt|face pull|reverse fly|pull-apart/i;
/** The area a move belongs to: a muscle area (Biceps, Quads…), rear delts, or its body part. */
export function areaOf(e: Exercise): string {
  if (e.body_part === "Shoulders" && REAR.test(e.name)) return "Rear delts";
  for (const m of ["Biceps", "Triceps", "Forearms", "Quads", "Hamstrings", "Calves", "Glutes"]) if (muscle(m)!.has(e)) return m;
  return e.body_part;
}
const inArea = (area: string) => (e: Exercise) => (area === "Rear delts" ? e.body_part === "Shoulders" && REAR.test(e.name) : area === "Shoulders" ? e.body_part === "Shoulders" && !REAR.test(e.name) : muscle(area) ? muscle(area)!.has(e) : e.body_part === area);

// Opposite sides first (they rest each other), the way a trainer pairs a superset.
const PARTNER: Record<string, { to: string; why: string }> = {
  Biceps: { to: "Triceps", why: "Front and back of the arm: each side rests while the other works." },
  Triceps: { to: "Biceps", why: "Back and front of the arm: a full arm in the same time." },
  Forearms: { to: "Triceps", why: "Grip works while your triceps rest, then swap." },
  Chest: { to: "Back", why: "Push then pull keeps your shoulders healthy and your posture tall." },
  Back: { to: "Chest", why: "Pull then push: opposite muscles, no waiting around." },
  Shoulders: { to: "Rear delts", why: "The back of the shoulder gets skipped most. This balances it." },
  "Rear delts": { to: "Shoulders", why: "Front and back of the shoulder, back to back." },
  Quads: { to: "Hamstrings", why: "Front and back of the thigh: balanced legs protect your knees." },
  Hamstrings: { to: "Quads", why: "Back and front of the thigh, one after the other." },
  Glutes: { to: "Core", why: "A strong core lets your glutes push harder and guards your lower back." },
  Calves: { to: "Core", why: "Calves recover fast: a core exercise fills the rest." },
  Core: { to: "Glutes", why: "Core and glutes hold your hips steady together." },
};

export type PairPick = { ex: Exercise; inBag: boolean };
export type PairTip = { why: string; to: string; picks: PairPick[] };

/** Partner ids → the move they were paired with (d.pickPairs). */
export const pairedTo = (d: Data, id: string) => d.pickPairs?.[id];
export const hasPartner = (d: Data, id: string) => Object.values(d.pickPairs ?? {}).includes(id);

/** 1 or 2 moves to superset with `ex`, or null when nothing fits. */
export function pairTip(d: Data, ex: Exercise): PairTip | null {
  const p = PARTNER[areaOf(ex)];
  if (!p) return null;
  const fits = inArea(p.to);
  const taken = new Set([...d.picks, ...(d.draft?.blocks.flatMap((b) => b.exercises.map((e) => e.exerciseId)) ?? [])]);
  const paired = new Set([...Object.keys(d.pickPairs ?? {}), ...Object.values(d.pickPairs ?? {})]);
  const bag = d.picks.filter((id) => id !== ex.id && !paired.has(id)).map((id) => findExercise(d, id)).filter((e): e is Exercise => !!e && fits(e));
  const place = trainAtPlace(d);
  const score = (e: Exercise) => (e.equipment === ex.equipment ? 0 : e.equipment === "Bodyweight" || e.equipment === "Dumbbells" ? 1 : 2);
  const fresh = allExercises(d).filter((e) => fits(e) && !taken.has(e.id) && !e.mine && (!place || placeFits(place, e))).sort((a, b) => score(a) - score(b));
  const picks: PairPick[] = [...bag.slice(0, 1).map((e) => ({ ex: e, inBag: true })), ...fresh.map((e) => ({ ex: e, inBag: false }))].slice(0, 2);
  return picks.length ? { why: p.why, to: p.to, picks } : null;
}

/** Add `partner` (if needed) and pair it with `anchor`: the builder puts them in one slot as a superset. */
export function pairMoves(anchor: string, partner: string) {
  update((d) => {
    if (!d.picks.includes(partner)) d.picks = [...d.picks, partner];
    d.pickPairs = { ...(d.pickPairs ?? {}), [partner]: anchor };
  });
}

// Giddit recommends, everywhere (owner, Dec 15): "whenever somebody is swapping an exercise or even looking to add
// another exercise, always give a recommendation… depending on the rest of the workout and their needs, 2
// recommendations." Each pick says why in one line. Built on the same partner table as above.
const PART_AREAS: Record<string, string[]> = {
  Arms: ["Biceps", "Triceps", "Forearms"], Legs: ["Quads", "Hamstrings", "Calves"], Shoulders: ["Shoulders", "Rear delts"],
  Glutes: ["Glutes", "Hamstrings"], Chest: ["Chest"], Back: ["Back"], Core: ["Core"],
};
const GEAR_WORD: Record<string, string> = { Bodyweight: "no equipment", Dumbbells: "dumbbells", Barbell: "a barbell", Kettlebell: "a kettlebell", Bands: "a band", Cable: "the cable", Machine: "a machine" };
// The partner reason in a few words, for one-line recommendations.
const SHORT: Record<string, string> = {
  Biceps: "front and back of the arm", Triceps: "a full arm in the same time", Forearms: "grip works while your triceps rest",
  Chest: "push then pull keeps your shoulders healthy", Back: "pull then push, no waiting around", Shoulders: "it balances the back of the shoulder",
  "Rear delts": "front and back of the shoulder", Quads: "balanced legs protect your knees", Hamstrings: "back and front of the thigh",
  Glutes: "a strong core guards your lower back", Calves: "a core exercise fills the rest", Core: "core and glutes hold your hips steady",
};

export type Rec = { ex: Exercise; why: string };

/** Two moves that go well with this workout. `swap` = the move being replaced; otherwise `part` is where one is
 *  being added. `moves` = what's already there (last = the move just added). */
export function recsFor(d: Data, { swap, moves, part, have }: { swap?: Exercise; moves: Exercise[]; part?: string; have?: string[] }): Rec[] {
  const place = trainAtPlace(d);
  const taken = new Set([...moves.map((m) => m.id), ...(swap ? [swap.id] : [])]);
  const ok = (e: Exercise) => !taken.has(e.id) && !e.mine && (!have || have.includes(e.equipment)) && (!place || placeFits(place, e));
  const pool = allExercises(d).filter(ok);
  // Gear the rest of the workout already uses: staying on it saves walking around the gym.
  const gearCount = new Map<string, number>();
  for (const m of moves) gearCount.set(m.equipment, (gearCount.get(m.equipment) ?? 0) + 1);
  const mainGear = [...gearCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const byGear = (g?: string) => (a: Exercise, b: Exercise) => (a.equipment === g ? 0 : 1) - (b.equipment === g ? 0 : 1);
  const out: Rec[] = [];
  const push = (e: Exercise | undefined, why: string) => { if (e && !out.some((r) => r.ex.id === e.id)) out.push({ ex: e, why }); };

  if (swap) {
    const area = areaOf(swap);
    // Start from the closest swaps (same movement first), then lean on what the rest of the workout uses.
    const close = swapOptions(d, { exerciseId: swap.id, name: swap.name, equipment: swap.equipment } as never, null, [...taken], have as never)
      .map((o) => o.ex).filter((e) => ok(e) && inArea(area)(e)).slice(0, 6);
    const same = close.length ? close : pool.filter(inArea(area));
    const p = PARTNER[area];
    const partner = p && moves.find((m) => m.id !== swap.id && areaOf(m) === p.to);
    const gear = partner?.equipment ?? mainGear;
    const first = same.find((e) => e.equipment === gear && e.equipment !== swap.equipment) ?? same[0];
    if (partner) push(first, `Same muscle, and it supersets with ${partner.name}: ${SHORT[area] ?? "opposite muscles"}.`);
    else push(first, gear && first?.equipment === gear ? `Same muscle, with ${GEAR_WORD[gear] ?? gear.toLowerCase()} like the rest of your workout.` : "Same muscle, works it the same way.");
    const second = same.find((e) => e.id !== first?.id && e.equipment !== first?.equipment);
    push(second, `Same muscle from a new angle, with ${second ? GEAR_WORD[second.equipment] ?? second.equipment.toLowerCase() : ""}.`);
    return out.slice(0, 2);
  }

  // Adding: 1) a superset partner for the last move, 2) whatever this part hasn't hit yet.
  const last = moves[moves.length - 1];
  const p = last && PARTNER[areaOf(last)];
  if (last && p) push(pool.filter(inArea(p.to)).sort(byGear(last.equipment))[0], `Supersets with ${last.name}: ${SHORT[areaOf(last)] ?? "opposite muscles"}.`);
  const covered = new Set([...moves.map(areaOf), ...out.map((r) => areaOf(r.ex))]);
  const missing = (PART_AREAS[part ?? ""] ?? []).find((a) => !covered.has(a));
  if (missing) push(pool.filter(inArea(missing)).sort(byGear(mainGear))[0], `No ${missing.toLowerCase()} exercise in your ${String(part).toLowerCase()} yet. This rounds it out.`);
  const inPart = pool.filter((e) => e.body_part === part).sort(byGear(mainGear));
  if (out.length < 2) push(inPart.find((e) => !out.some((r) => r.ex.id === e.id)), mainGear ? `Fits this part, with ${GEAR_WORD[mainGear] ?? mainGear.toLowerCase()} like the rest of your workout.` : "A solid main exercise to build this part on.");
  if (out.length < 2) push(inPart.find((e) => !out.some((r) => r.ex.id === e.id) && e.equipment !== out[0]?.ex.equipment), "Same part, different gear, so it hits it a new way.");
  return out.slice(0, 2);
}
