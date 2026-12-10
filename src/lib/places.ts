// Where you train (owner, Dec 9): Home, Gym and Outdoors, each with its own list of what's there. People's homes
// differ a lot (a bench and weights, or nothing at all, or ropes), gyms have different machines, and outdoors can be a
// path to run on, a park with space, stairs or a hill. The list is richer than the 8 equipment types the exercises use,
// so each item says which type it gives; machines also say which body parts they train.
import type { BodyPart, Data, Equipment, Exercise } from "./types";

export type GearItem = { id: string; name: string; group: string; eq?: Equipment; parts?: BodyPart[]; words?: string[] };

export const GEAR: GearItem[] = [
  // Free weights
  { id: "dumbbells", name: "Dumbbells", group: "Free weights", eq: "Dumbbells", words: ["dumbbell", "db"] },
  { id: "kettlebells", name: "Kettlebells", group: "Free weights", eq: "Kettlebell", words: ["kettlebell", "kb"] },
  { id: "barbell", name: "Barbell & plates", group: "Free weights", eq: "Barbell", words: ["barbell", "plates", "ez bar", "ez-bar", "squat rack", "rack"] },
  { id: "bench", name: "Weight bench", group: "Free weights", words: ["bench"] },
  { id: "medball", name: "Medicine ball", group: "Free weights", eq: "Other", words: ["medicine ball", "med ball", "slam ball", "wall ball"] },
  // Bands, ropes and small gear
  { id: "bands", name: "Resistance bands", group: "Bands, ropes & small gear", eq: "Bands", words: ["band", "tube", "tubing"] },
  { id: "minibands", name: "Mini bands", group: "Bands, ropes & small gear", eq: "Bands", words: ["mini band", "loop band", "booty band"] },
  { id: "jumprope", name: "Jump rope", group: "Bands, ropes & small gear", eq: "Other", words: ["jump rope", "skipping rope"] },
  { id: "battleropes", name: "Battle ropes", group: "Bands, ropes & small gear", eq: "Other", words: ["battle rope", "battling rope", "ropes"] },
  { id: "pullupbar", name: "Pull-up bar", group: "Bands, ropes & small gear", words: ["pull-up bar", "pull up bar", "chin-up bar", "doorway bar"] },
  { id: "mat", name: "Mat", group: "Bands, ropes & small gear", words: ["mat", "yoga mat"] },
  { id: "foamroller", name: "Foam roller", group: "Bands, ropes & small gear", words: ["foam roller", "roller"] },
  { id: "ball", name: "Stability ball", group: "Bands, ropes & small gear", eq: "Other", words: ["stability ball", "swiss ball", "exercise ball", "yoga ball"] },
  { id: "abwheel", name: "Ab wheel", group: "Bands, ropes & small gear", eq: "Other", words: ["ab wheel", "ab roller"] },
  { id: "box", name: "Box or step", group: "Bands, ropes & small gear", words: ["box", "step", "plyo"] },
  // Machines (by what they train)
  { id: "m-legs", name: "Leg machines", group: "Machines", eq: "Machine", parts: ["Legs", "Glutes"], words: ["leg press", "leg extension", "leg curl", "hip abduction", "hip adduction", "calf machine", "leg machine"] },
  { id: "m-chest", name: "Chest & shoulder machines", group: "Machines", eq: "Machine", parts: ["Chest", "Shoulders"], words: ["chest press", "shoulder press machine", "pec deck", "chest machine"] },
  { id: "m-back", name: "Back machines", group: "Machines", eq: "Machine", parts: ["Back"], words: ["row machine", "back machine", "assisted pull-up"] },
  { id: "m-arms", name: "Arm machines", group: "Machines", eq: "Machine", parts: ["Arms"], words: ["arm machine", "curl machine", "triceps machine"] },
  { id: "cable", name: "Cable machine", group: "Machines", eq: "Cable", words: ["cable", "functional trainer", "home gym", "pulley", "lat pulldown"] },
  // Cardio machines
  { id: "treadmill", name: "Treadmill", group: "Cardio", words: ["treadmill"] },
  { id: "bike", name: "Bike", group: "Cardio", words: ["bike", "cycle", "spin", "peloton"] },
  { id: "rower", name: "Rower", group: "Cardio", words: ["rower", "rowing"] },
  { id: "stairmaster", name: "StairMaster", group: "Cardio", words: ["stairmaster", "stair climber", "stepmill"] },
  { id: "sled", name: "Sled", group: "Cardio", words: ["sled", "prowler"] },
  { id: "bag", name: "Punching bag", group: "Cardio", words: ["punching bag", "heavy bag", "boxing bag", "bag"] },
  // Outdoors
  { id: "path", name: "Path or track to run", group: "Outdoors", words: ["track", "path", "trail", "road", "sidewalk", "running"] },
  { id: "space", name: "Open space (park, grass)", group: "Outdoors", words: ["park", "grass", "field", "yard", "open space"] },
  { id: "stairs", name: "Stairs or bleachers", group: "Outdoors", words: ["stairs", "bleachers", "steps"] },
  { id: "hill", name: "A hill", group: "Outdoors", words: ["hill"] },
];
export const GEAR_GROUPS = [...new Set(GEAR.map((g) => g.group))];
const byId = new Map(GEAR.map((g) => [g.id, g]));

export type Place = { id: string; name: string; equipment: Equipment[]; items?: string[]; custom?: string[] };

export const ALL_GYM = GEAR.filter((g) => g.group !== "Outdoors").map((g) => g.id);
export const DEFAULT_PLACES: Place[] = [
  { id: "home", name: "Home", items: ["dumbbells", "bands", "mat"], equipment: [] },
  { id: "gym", name: "Gym", items: ALL_GYM, equipment: [] },
  { id: "outdoors", name: "Outdoors", items: ["path", "space"], equipment: [] },
].map((p) => withEquipment(p as Place));

/** The equipment types a place gives the exercises (bodyweight always). */
export function withEquipment(p: Place): Place {
  const eq = new Set<Equipment>(["Bodyweight"]);
  for (const id of p.items ?? []) { const g = byId.get(id); if (g?.eq) eq.add(g.eq); }
  return { ...p, equipment: [...eq] };
}

/** Old saved places (from before items) and Travel → the three places, keeping what people ticked. */
export function normalizePlaces(saved: Place[] | undefined): Place[] {
  if (!saved?.length) return DEFAULT_PLACES;
  const fromEq = (eq: Equipment[]): string[] => GEAR.filter((g) => g.eq && eq.includes(g.eq) && g.id !== "minibands").map((g) => g.id);
  const get = (id: string) => saved.find((p) => p.id === id);
  return DEFAULT_PLACES.map((def) => {
    const s = get(def.id) ?? (def.id === "outdoors" ? undefined : undefined);
    if (!s) return def;
    return withEquipment({ ...def, ...s, name: def.name, items: s.items ?? fromEq(s.equipment), custom: s.custom });
  });
}

/** Can this exercise be done at this place, as written? Machines need one that trains that body part. */
export function placeFits(p: Place, e: Pick<Exercise, "id" | "equipment" | "body_part" | "name">): boolean {
  const items = new Set(p.items ?? []);
  if (e.equipment === "Bodyweight") return true;
  if (e.equipment === "Machine") {
    if (/run|treadmill/i.test(e.name)) return items.has("treadmill") || items.has("path");
    if (/bike/i.test(e.name)) return items.has("bike");
    return GEAR.some((g) => g.eq === "Machine" && items.has(g.id) && g.parts?.includes(e.body_part));
  }
  if (e.equipment === "Other") {
    if (/rope/i.test(e.name) && /battl/i.test(e.name)) return items.has("battleropes");
    if (/jump rope/i.test(e.name)) return items.has("jumprope");
    if (/wheel/i.test(e.name)) return items.has("abwheel");
    if (/ball/i.test(e.name)) return items.has("ball") || items.has("medball");
    return p.equipment.includes("Other");
  }
  return p.equipment.includes(e.equipment);
}

/** What someone typed ("I have a kettlebell") → the item it means, if any. */
export function matchGear(text: string): GearItem | undefined {
  const t = text.toLowerCase();
  return GEAR.find((g) => g.name.toLowerCase() === t)
    ?? GEAR.filter((g) => (g.words ?? []).some((w) => t.includes(w))).sort((a, b) => maxWord(b, t) - maxWord(a, t))[0];
}
const maxWord = (g: GearItem, t: string) => Math.max(0, ...(g.words ?? []).filter((w) => t.includes(w)).map((w) => w.length));

export const placeSummary = (p: Place) => {
  const names = (p.items ?? []).map((id) => byId.get(id)?.name).filter(Boolean) as string[];
  const all = [...names, ...(p.custom ?? [])];
  return all.length ? (all.length > 4 ? `${all.slice(0, 4).join(", ")} +${all.length - 4} more` : all.join(", ")) : "Bodyweight only";
};

/**
 * What I have (owner, Dec 10): no more Home / Gym / Outdoors to set up. One list of the equipment you usually have
 * (a full gym unless you change it), and Build a workout asks what you have today, so a home day or a run outside is
 * a few taps, not a setting. People who set up places before keep their gym's list.
 */
export function myGear(d: Data): Place {
  const old = d.places?.length ? normalizePlaces(d.places as Place[]).find((p) => p.id === "gym") : undefined;
  return withEquipment({ id: "mine", name: "What I have", items: d.gear ?? old?.items ?? ALL_GYM, custom: d.gearCustom ?? old?.custom, equipment: [] });
}
export const gearPlace = (items: string[], custom?: string[]): Place => withEquipment({ id: "mine", name: "What I have", items, custom, equipment: [] });

export const placesFrom = (d: Data) => [myGear(d)];
