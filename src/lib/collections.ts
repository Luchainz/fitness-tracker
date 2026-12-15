// Made by me (owner, Dec 15): "my own named sections containing my named workouts", shown like Curated cards and
// shareable by link. A workout can sit in a collection or on its own. Shaped (author, name, visibility) so a later
// "Made by members" shelf could show what people choose to publish; nothing is published today.
import { myRoutines } from "./mine";
import { getData, uid, update } from "./store";
import type { Collection, Data, Routine } from "./types";

/** Card colours, same feel as the Curated cards. */
export const TINTS: { from: string; to: string }[] = [
  { from: "#7c4dff", to: "#1f1147" },
  { from: "#e8590c", to: "#3a1503" },
  { from: "#0ca678", to: "#03291e" },
  { from: "#1c7ed6", to: "#061f38" },
  { from: "#d6336c", to: "#3a0918" },
  { from: "#e8b80c", to: "#3d2e02" },
];
export const tintOf = (c: Pick<Collection, "tint">) => TINTS[((c.tint % TINTS.length) + TINTS.length) % TINTS.length];

export const collectionsOf = (d: Data): Collection[] => d.collections ?? [];
export const collection = (d: Data, id: string) => collectionsOf(d).find((c) => c.id === id);

/** The workouts in a collection that still exist, in the order you added them. */
export function collectionRoutines(d: Data, c: Collection): Routine[] {
  return c.routineIds.map((id) => d.routines[id]).filter((r): r is Routine => !!r && !r.planDay);
}

/** Your workouts that aren't in any collection. */
export function looseRoutines(d: Data): Routine[] {
  const inside = new Set(collectionsOf(d).flatMap((c) => c.routineIds));
  return myRoutines(d).filter((r) => !inside.has(r.id)).sort((a, b) => b.createdAt - a.createdAt);
}

export function newCollection(name: string, routineIds: string[] = []): string {
  const id = uid();
  update((d) => {
    const list = (d.collections ??= []);
    list.push({ id, name: name.trim() || "My collection", tint: list.length % TINTS.length, routineIds, createdAt: Date.now(), author: d.profile?.firstName || undefined, visibility: "private" });
  });
  return id;
}

export function editCollection(id: string, f: (c: Collection) => void) {
  update((d) => { const c = d.collections?.find((x) => x.id === id); if (c) f(c); });
}

/** Put a workout in a collection, or take it out. */
export function setInCollection(id: string, routineId: string, on: boolean) {
  editCollection(id, (c) => {
    c.routineIds = c.routineIds.filter((r) => r !== routineId);
    if (on) c.routineIds.push(routineId);
  });
}

/** Snapshot the parts of your data a Remove touches, so Undo can put them back exactly. */
export function snapshot() {
  const d = structuredClone(getData());
  return () => update((x) => {
    x.routines = d.routines; x.schedules = d.schedules; x.saved = d.saved; x.myPlans = d.myPlans; x.collections = d.collections;
  });
}
