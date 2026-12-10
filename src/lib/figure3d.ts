// GIDDIT 3D exercise figure (spec 3.3): our own drawing, no photos of real people.
// A jointed body made of rounded shapes. Each move is a few key poses drawn in a side plane (x forward, y down,
// floor at y = 108, about 1 unit = 1.4 cm); arms and legs reach their hand and foot targets by 2-bone IK.
// The main muscle glows red, helpers orange (the body map's colours). Works with any `THREE` passed in.
/* eslint-disable @typescript-eslint/no-explicit-any */

type V = [number, number];
export type Pose = {
  hip: V; t: number; tl?: number;
  hand?: V; handAt?: V; handF?: V; handFAt?: V; ab?: number;
  foot?: V; footAt?: V; footF?: V; footFAt?: V; lb?: number; lbF?: number; abF?: number;
  rope?: number;
};
export type Gear =
  | "db" | "db1" | "bb" | "kb" | "goblet" | "cable" | "band" | "wheel" | "footplate" | "anklepad" | "rope" | "battle" | "handles";
export type Prop =
  | { k: "bench"; x1: number; x2: number; y: number }
  | { k: "incline"; a: V; b: V }
  | { k: "seat"; x: number; y: number; back?: V }
  | { k: "bar"; x: number; y: number }
  | { k: "dip"; x: number; y: number }
  | { k: "tread" } | { k: "bike"; x: number }
  | { k: "column"; x: number; y: number };
export type Move = { frames: Pose[]; dur: number[]; gear: Gear[]; anchor?: V; props?: Prop[]; thumb?: number };

// ---------- the move library ----------
const ST: Pose = { hip: [80, 56], t: 0, hand: [2, 37], footAt: [83, 107], footFAt: [78, 107] };
const P = (o: Partial<Pose>): Pose => ({ ...ST, ...o });
const SEAT = (x = 74, y = 84): Partial<Pose> => ({ hip: [x, y], footAt: [x + 30, 107], footFAt: [x + 26, 107] });

export const MOVES: Record<string, (eq: Gear[]) => Move> = {
  // ---------- Holds and stretches (owner, Dec 9): a gentle breath in and out of each pose ----------
  childpose: (g) => ({ frames: [
    { hip: [62, 94], t: 104, handAt: [124, 106], footAt: [60, 106], footFAt: [58, 106], lb: 1, ab: -1 },
    { hip: [60, 95], t: 108, handAt: [124, 106], footAt: [60, 106], footFAt: [58, 106], lb: 1, ab: -1 },
  ], dur: [2, 2], gear: g }),
  downdog: (g) => ({ frames: [
    { hip: [68, 60], t: 130, handAt: [124, 106], footAt: [46, 106], footFAt: [46, 106], lb: 1, ab: -1 },
    { hip: [67, 58], t: 128, handAt: [124, 106], footAt: [46, 104], footFAt: [46, 106], lb: 1, ab: -1 },
  ], dur: [1.8, 1.8], gear: g }),
  cobra: (g) => ({ frames: [
    { hip: [70, 102], t: 84, handAt: [102, 106], footAt: [20, 106], footFAt: [20, 106], lb: 1, ab: -1 },
    { hip: [70, 102], t: 58, handAt: [96, 106], footAt: [20, 106], footFAt: [20, 106], lb: 1, ab: -1 },
  ], dur: [1.6, 1.6], gear: g }),
  allfours: (g) => ({ frames: [
    { hip: [66, 80], t: 72, handAt: [100, 106], footAt: [42, 106], footFAt: [40, 106], lb: -1 },
    { hip: [66, 80], t: 72, hand: [37, -2], handFAt: [100, 106], foot: [-50, 4], footFAt: [40, 106], lb: -1, lbF: -1 },
  ], dur: [1.5, 1.5], gear: g }),
  catcow: (g) => ({ frames: [
    { hip: [66, 80], t: 66, tl: 38, handAt: [100, 106], footAt: [42, 106], footFAt: [40, 106], lb: -1 },
    { hip: [66, 78], t: 80, tl: 34, handAt: [100, 106], footAt: [42, 106], footFAt: [40, 106], lb: -1 },
  ], dur: [1.8, 1.8], gear: g }),
  hydrant: (g) => ({ frames: [
    { hip: [66, 80], t: 72, handAt: [100, 106], footAt: [42, 106], footFAt: [40, 106], lb: -1 },
    { hip: [66, 80], t: 72, handAt: [100, 106], foot: [-22, -14], footFAt: [40, 106], lb: -1, lbF: -1 },
  ], dur: [1, 1], gear: g }),
  standfold: (g) => ({ frames: [
    P({ hip: [72, 58], t: 150, hand: [0, 30], footAt: [86, 107], footFAt: [82, 107] }),
    P({ hip: [72, 58], t: 158, hand: [0, 34], footAt: [86, 107], footFAt: [82, 107] }),
  ], dur: [2, 2], gear: g }),
  seatfold: (g) => ({ frames: [
    { hip: [66, 102], t: 30, hand: [28, 22], footAt: [118, 104], footFAt: [116, 104], lb: -1 },
    { hip: [66, 102], t: 74, hand: [30, 14], footAt: [118, 104], footFAt: [116, 104], lb: -1 },
  ], dur: [2, 2], gear: g }),
  lying: (g) => ({ frames: [
    { hip: [80, 102], t: -90, handAt: [70, 106], footAt: [130, 104], footFAt: [128, 104], lb: -1 },
    { hip: [80, 102], t: -90, tl: 37, handAt: [70, 106], footAt: [130, 104], footFAt: [128, 104], lb: -1 },
  ], dur: [2.5, 2.5], gear: g }),
  kneehug: (g) => ({ frames: [
    { hip: [80, 102], t: -90, hand: [30, -2], foot: [14, -18], footFAt: [130, 104], lb: -1 },
    { hip: [80, 102], t: -90, hand: [26, -6], foot: [8, -22], footFAt: [130, 104], lb: -1 },
  ], dur: [2, 2], gear: g }),
  legsup: (g) => ({ frames: [
    { hip: [96, 102], t: -90, handAt: [70, 106], foot: [4, -50], footF: [2, -50], lb: -1 },
    { hip: [96, 102], t: -90, handAt: [70, 106], foot: [6, -49], footF: [4, -49], lb: -1 },
  ], dur: [2.5, 2.5], gear: g, props: [{ k: "column", x: 104, y: 40 }] }),
  hamlying: (g) => ({ frames: [
    { hip: [80, 102], t: -90, hand: [24, -24], foot: [14, -46], footFAt: [130, 104], lb: -1 },
    { hip: [80, 102], t: -90, hand: [20, -28], foot: [8, -49], footFAt: [130, 104], lb: -1 },
  ], dur: [2, 2], gear: g }),
  boat: (g) => ({ frames: [
    { hip: [80, 102], t: -32, hand: [32, 14], foot: [30, -12], footF: [30, -12], lb: -1, lbF: -1 },
    { hip: [80, 102], t: -38, hand: [34, 10], foot: [44, -20], footF: [44, -20], lb: -1, lbF: -1 },
  ], dur: [1.6, 1.6], gear: g }),
  tree: (g) => ({ frames: [
    P({ hand: [4, -36], footAt: [80, 107], foot: [16, 34], lb: -1 }),
    P({ hand: [4, -37], footAt: [80, 107], foot: [16, 34], lb: -1, hip: [80, 55] }),
  ], dur: [2, 2], gear: g }),
  quadstretch: (g) => ({ frames: [
    P({ hand: [-14, 30], handF: [20, 10], footFAt: [80, 107], foot: [-16, 10], lb: 1 }),
    P({ hand: [-16, 28], handF: [20, 8], footFAt: [80, 107], foot: [-18, 8], lb: 1 }),
  ], dur: [2, 2], gear: g }),
  calfstretch: (g) => ({ frames: [
    P({ hip: [80, 58], t: 24, handAt: [118, 36], footAt: [96, 107], footFAt: [52, 107], lb: -1 }),
    P({ hip: [84, 60], t: 28, handAt: [118, 36], footAt: [96, 107], footFAt: [52, 107], lb: -1 }),
  ], dur: [2, 2], gear: g, props: [{ k: "column", x: 122, y: 10 }] }),
  wallsit: (g) => ({ frames: [
    { hip: [70, 82], t: 0, hand: [14, 24], footAt: [96, 107], footFAt: [92, 107], lb: -1 },
    { hip: [70, 83], t: 0, hand: [14, 25], footAt: [96, 107], footFAt: [92, 107], lb: -1 },
  ], dur: [2, 2], gear: g, props: [{ k: "column", x: 62, y: 20 }] }),
  deepsquat: (g) => ({ frames: [
    P({ hip: [74, 94], t: 22, hand: [24, 14], footAt: [90, 107], footFAt: [86, 107] }),
    P({ hip: [74, 96], t: 24, hand: [24, 14], footAt: [90, 107], footFAt: [86, 107] }),
  ], dur: [2, 2], gear: g }),
  chairpose: (g) => ({ frames: [
    P({ hip: [72, 74], t: 30, hand: [20, -34], footAt: [90, 107], footFAt: [86, 107] }),
    P({ hip: [72, 76], t: 32, hand: [22, -34], footAt: [90, 107], footFAt: [86, 107] }),
  ], dur: [2, 2], gear: g }),
  curl: (g) => ({ frames: [P({ hand: [3, 36] }), P({ hand: [13, 3] })], dur: [1.1, 0.9], gear: g }),
  altcurl: (g) => ({ frames: [P({ hand: [3, 36], handF: [13, 3] }), P({ hand: [13, 3], handF: [3, 36] })], dur: [1, 1], gear: g }),
  press: (g) => ({ frames: [P({ hand: [8, -1] }), P({ hand: [2, -37] })], dur: [1, 1], gear: g }),
  seatpress: (g) => ({ frames: [P({ ...SEAT(76, 84), hand: [8, -1] }), P({ ...SEAT(76, 84), hand: [2, -37] })], dur: [1, 1], gear: g, props: [{ k: "seat", x: 70, y: 86, back: [68, 40] }] }),
  frontraise: (g) => ({ frames: [P({ hand: [4, 36] }), P({ hand: [37, -2] })], dur: [1, 1], gear: g }),
  lateral: (g) => ({ frames: [P({ hand: [2, 36], ab: 1 }), P({ hand: [12, 4], ab: -1 })], dur: [1, 1], gear: g }),
  reardelt: (g) => ({ frames: [P({ hip: [72, 60], t: 70, hand: [2, 37] }), P({ hip: [72, 60], t: 70, hand: [-14, 26], ab: -1 })], dur: [1, 1], gear: g }),
  shrug: (g) => ({ frames: [P({}), P({ tl: 39.5 })], dur: [0.8, 0.8], gear: g }),
  bench: (g) => ({
    frames: [
      { hip: [98, 76], t: -90, hand: [0, -36], footAt: [122, 107], footFAt: [118, 107], lb: -1 },
      { hip: [98, 76], t: -90, hand: [3, -11], footAt: [122, 107], footFAt: [118, 107], lb: -1 },
    ], dur: [1.3, 0.9], gear: g, props: [{ k: "bench", x1: 46, x2: 104, y: 80 }],
  }),
  incline: (g) => ({
    frames: [
      { hip: [96, 80], t: -55, hand: [4, -36], footAt: [122, 107], footFAt: [118, 107], lb: -1 },
      { hip: [96, 80], t: -55, hand: [6, -11], footAt: [122, 107], footFAt: [118, 107], lb: -1 },
    ], dur: [1.3, 0.9], gear: g, props: [{ k: "incline", a: [100, 86], b: [62, 58] }, { k: "bench", x1: 86, x2: 110, y: 86 }],
  }),
  fly: (g) => ({
    frames: [
      { hip: [98, 76], t: -90, hand: [0, -37], footAt: [122, 107], footFAt: [118, 107], lb: -1 },
      { hip: [98, 76], t: -90, hand: [-4, 4], ab: -1, footAt: [122, 107], footFAt: [118, 107], lb: -1 },
    ], dur: [1.3, 1], gear: g, props: [{ k: "bench", x1: 46, x2: 104, y: 80 }],
  }),
  cablefly: (g) => ({ frames: [P({ t: 12, hand: [-12, 14], ab: -1 }), P({ t: 12, hand: [34, 10] })], dur: [1.1, 1], gear: g, anchor: [44, 18] }),
  chestmachine: (g) => ({
    frames: [P({ ...SEAT(66, 84), t: -8, hand: [10, 3] }), P({ ...SEAT(66, 84), t: -8, hand: [37, 1] })], dur: [1, 1], gear: g,
    props: [{ k: "seat", x: 62, y: 86, back: [56, 40] }, { k: "column", x: 112, y: 30 }],
  }),
  row1: (g) => ({
    frames: [
      P({ hip: [72, 62], t: 75, hand: [0, 36], handFAt: [124, 80], footAt: [72, 107], footFAt: [62, 107] }),
      P({ hip: [72, 62], t: 75, hand: [-12, 10], handFAt: [124, 80], footAt: [72, 107], footFAt: [62, 107] }),
    ], dur: [1, 1], gear: g, props: [{ k: "bench", x1: 104, x2: 146, y: 80 }],
  }),
  bbrow: (g) => ({ frames: [P({ hip: [72, 62], t: 62, hand: [2, 36] }), P({ hip: [72, 62], t: 62, hand: [-6, 13] })], dur: [1, 1], gear: g }),
  standrow: (g) => ({ frames: [P({ t: 18, hand: [30, 22] }), P({ t: 18, hand: [-6, 22] })], dur: [1, 1], gear: g, anchor: [150, 92] }),
  seatrow: (g) => ({
    frames: [
      { hip: [56, 96], t: -2, hand: [38, 6], footAt: [104, 98], footFAt: [100, 98], lb: -1 },
      { hip: [56, 96], t: -12, hand: [8, 12], footAt: [104, 98], footFAt: [100, 98], lb: -1 },
    ], dur: [1, 1], gear: g, anchor: [134, 96], props: [{ k: "bench", x1: 30, x2: 74, y: 98 }],
  }),
  pulldown: (g) => ({
    frames: [P({ ...SEAT(80, 86), t: -10, hand: [6, -36] }), P({ ...SEAT(80, 86), t: -14, hand: [9, -4] })], dur: [1, 1], gear: g, anchor: [84, 0],
    props: [{ k: "seat", x: 76, y: 88 }],
  }),
  pullup: (g) => ({
    frames: [
      { hip: [80, 84], t: 4, handAt: [84, 10], foot: [-4, 48], lb: 1 },
      { hip: [80, 62], t: 6, handAt: [84, 10], foot: [-6, 46], lb: 1 },
    ], dur: [1.2, 1], gear: g, props: [{ k: "bar", x: 84, y: 9 }],
  }),
  invrow: (g) => ({
    frames: [
      { hip: [64, 96], t: 72, handAt: [112, 62], footAt: [30, 106], footFAt: [30, 106], lb: 1 },
      { hip: [68, 82], t: 66, handAt: [112, 62], footAt: [30, 106], footFAt: [30, 106], lb: 1 },
    ], dur: [1, 1], gear: g, props: [{ k: "bar", x: 112, y: 61 }],
  }),
  pushdown: (g) => ({ frames: [P({ t: 8, hand: [15, 12] }), P({ t: 8, hand: [5, 37] })], dur: [0.9, 1], gear: g, anchor: [100, 0] }),
  ohext: (g) => ({
    frames: [P({ ...SEAT(78, 84), hand: [-9, -9] }), P({ ...SEAT(78, 84), hand: [1, -38] })], dur: [1, 1], gear: g,
    props: [{ k: "seat", x: 72, y: 86 }],
  }),
  sideext: (g) => ({ frames: [P({ hand: [-9, -9] }), P({ hand: [1, -38] })], dur: [1, 1], gear: g, anchor: [80, 107] }),
  dip: (g) => ({
    frames: [
      { hip: [79, 54], t: 4, handAt: [84, 52], foot: [-10, 44], lb: 1 },
      { hip: [77, 70], t: 16, handAt: [84, 52], foot: [-14, 40], lb: 1 },
    ], dur: [1.1, 1], gear: g, props: [{ k: "dip", x: 84, y: 53 }],
  }),
  benchdip: (g) => ({
    frames: [
      { hip: [76, 84], t: -12, handAt: [62, 80], footAt: [124, 107], footFAt: [120, 107], lb: -1 },
      { hip: [77, 98], t: -14, handAt: [62, 80], footAt: [124, 107], footFAt: [120, 107], lb: -1 },
    ], dur: [1, 1], gear: g, props: [{ k: "bench", x1: 36, x2: 66, y: 80 }],
  }),
  pushup: (g) => ({
    frames: [
      { hip: [66, 83], t: 63, handAt: [98, 106], footAt: [20, 106], footFAt: [20, 106], lb: 1 },
      { hip: [70, 98], t: 81, handAt: [98, 106], footAt: [20, 106], footFAt: [20, 106], lb: 1 },
    ], dur: [1.2, 0.9], gear: g, thumb: 0,
  }),
  inclinepush: (g) => ({
    frames: [
      { hip: [75, 76], t: 53, handAt: [126, 84], footAt: [34, 106], footFAt: [34, 106], lb: 1 },
      { hip: [80, 84], t: 65, handAt: [126, 84], footAt: [34, 106], footFAt: [34, 106], lb: 1 },
    ], dur: [1.2, 0.9], gear: g, props: [{ k: "bench", x1: 100, x2: 140, y: 84 }],
  }),
  squat: (g) => ({ frames: [P({ hand: [-4, 3], ab: -1 }), P({ hip: [68, 84], t: 34, hand: [-4, 3], ab: -1 })], dur: [1.2, 1], gear: g }),
  gobletsquat: (g) => ({ frames: [P({ hand: [13, 12] }), P({ hip: [68, 84], t: 30, hand: [13, 12] })], dur: [1.2, 1], gear: g }),
  bandsquat: (g) => ({ frames: [P({ hand: [6, 2] }), P({ hip: [68, 84], t: 34, hand: [6, 2] })], dur: [1.2, 1], gear: g, anchor: [82, 107] }),
  legpress: (g) => ({
    frames: [
      { hip: [64, 88], t: -62, handAt: [68, 92], footAt: [94, 56], footFAt: [90, 56], lb: -1 },
      { hip: [64, 88], t: -62, handAt: [68, 92], footAt: [110, 42], footFAt: [106, 42], lb: -1 },
    ], dur: [1.2, 1], gear: g, props: [{ k: "incline", a: [70, 94], b: [32, 72] }],
  }),
  legext: (g) => ({
    frames: [
      { hip: [72, 82], t: -6, handAt: [76, 86], foot: [24, 25], footF: [24, 25], lb: -1 },
      { hip: [72, 82], t: -6, handAt: [76, 86], foot: [50, -4], footF: [50, -4], lb: -1 },
    ], dur: [1, 1], gear: g, props: [{ k: "seat", x: 68, y: 86, back: [60, 46] }],
  }),
  legcurl: (g) => ({
    frames: [
      { hip: [72, 74], t: 90, handAt: [116, 80], foot: [-50, 1], footF: [-50, 1], lb: 1 },
      { hip: [72, 74], t: 90, handAt: [116, 80], foot: [-28, -22], footF: [-28, -22], lb: 1 },
    ], dur: [1, 1], gear: g, props: [{ k: "bench", x1: 40, x2: 124, y: 79 }],
  }),
  lunge: (g) => ({
    frames: [
      P({ hip: [80, 60], footAt: [104, 107], footFAt: [56, 104] }),
      P({ hip: [80, 82], t: 4, footAt: [104, 107], footFAt: [56, 104], lbF: -1 }),
    ], dur: [1.1, 1], gear: g,
  }),
  hinge: (g) => ({ frames: [P({ hand: [2, 36] }), P({ hip: [70, 62], t: 72, hand: [0, 36] })], dur: [1.2, 1], gear: g }),
  deadlift: (g) => ({ frames: [P({ hip: [66, 76], t: 56, hand: [0, 36] }), P({ hand: [2, 36] })], dur: [1.2, 1.2], gear: g, thumb: 0 }),
  calf: (g) => ({ frames: [P({}), P({ hip: [80, 50], footAt: [83, 101], footFAt: [78, 101] })], dur: [0.8, 0.8], gear: g }),
  seatcalf: (g) => ({
    frames: [P({ ...SEAT(70, 84), handAt: [96, 80] }), P({ ...SEAT(70, 84), handAt: [96, 76], footAt: [100, 102], footFAt: [96, 102] })], dur: [0.8, 0.8], gear: g,
    props: [{ k: "seat", x: 66, y: 86 }],
  }),
  bridge: (g) => ({
    frames: [
      { hip: [80, 100], t: -90, handAt: [64, 106], footAt: [104, 106], footFAt: [100, 106], lb: -1 },
      { hip: [80, 84], t: -112, handAt: [64, 106], footAt: [104, 106], footFAt: [100, 106], lb: -1 },
    ], dur: [1, 1], gear: g,
  }),
  hipthrust: (g) => ({
    frames: [
      { hip: [78, 98], t: -70, hand: [12, 4], footAt: [106, 107], footFAt: [102, 107], lb: -1 },
      { hip: [80, 82], t: -92, hand: [12, 2], footAt: [106, 107], footFAt: [102, 107], lb: -1 },
    ], dur: [1, 1], gear: g, props: [{ k: "bench", x1: 20, x2: 50, y: 82 }],
  }),
  kneelthrust: (g) => ({
    frames: [
      { hip: [62, 92], t: 14, hand: [8, 30], foot: [16, 14], footF: [16, 14], lb: -1 },
      { hip: [76, 76], t: 0, hand: [6, 34], footAt: [52, 106], footFAt: [52, 106], lb: -1 },
    ], dur: [1, 1], gear: g, anchor: [60, 107],
  }),
  kickback: (g) => ({ frames: [P({ t: 22, hand: [24, 20], foot: [2, 50] }), P({ t: 22, hand: [24, 20], foot: [-36, 32], lb: 1 })], dur: [1, 1], gear: g, anchor: [40, 104] }),
  swing: (g) => ({ frames: [P({ hip: [70, 62], t: 62, hand: [-10, 30], ab: -1 }), P({ hand: [36, 2] })], dur: [0.8, 0.8], gear: g }),
  pullthrough: (g) => ({ frames: [P({ hip: [70, 62], t: 66, hand: [-8, 30], ab: -1 }), P({ hand: [4, 37] })], dur: [1, 1], gear: g, anchor: [22, 104] }),
  abduct: (g) => ({
    frames: [P({ ...SEAT(72, 84), handAt: [70, 88] }), P({ ...SEAT(72, 84), handAt: [70, 88], footFAt: [100, 107], footAt: [104, 104] })], dur: [1, 1], gear: g,
    props: [{ k: "seat", x: 68, y: 86, back: [62, 46] }],
  }),
  crunch: (g) => ({
    frames: [
      { hip: [90, 100], t: -90, hand: [-4, -6], footAt: [112, 106], footFAt: [108, 106], lb: -1 },
      { hip: [90, 100], t: -62, hand: [-4, -6], footAt: [112, 106], footFAt: [108, 106], lb: -1 },
    ], dur: [0.9, 0.9], gear: g,
  }),
  cablecrunch: (g) => ({
    frames: [
      { hip: [76, 76], t: 8, hand: [4, -6], footAt: [52, 106], footFAt: [52, 106], lb: 1 },
      { hip: [78, 78], t: 70, hand: [4, -6], footAt: [52, 106], footFAt: [52, 106], lb: 1 },
    ], dur: [1, 1], gear: g, anchor: [96, 0],
  }),
  bicycle: (g) => ({
    frames: [
      { hip: [90, 100], t: -70, hand: [-4, -6], foot: [16, -26], footF: [46, -10], lb: -1, lbF: -1 },
      { hip: [90, 100], t: -70, hand: [-4, -6], foot: [46, -10], footF: [16, -26], lb: -1, lbF: -1 },
    ], dur: [0.8, 0.8], gear: g,
  }),
  deadbug: (g) => ({
    frames: [
      { hip: [92, 100], t: -90, hand: [0, -36], foot: [20, -26], footF: [20, -26], lb: -1, lbF: -1 },
      { hip: [92, 100], t: -90, hand: [-32, -12], handF: [0, -36], foot: [48, -6], footF: [20, -26], lb: -1, lbF: -1 },
    ], dur: [1.1, 1.1], gear: g,
  }),
  legraise: (g) => ({
    frames: [{ hip: [80, 84], t: 2, handAt: [82, 10], foot: [2, 50], lb: -1 }, { hip: [82, 84], t: -4, handAt: [82, 10], foot: [50, -6], lb: -1 }],
    dur: [1.1, 1], gear: g, props: [{ k: "bar", x: 82, y: 9 }],
  }),
  twist: (g) => ({
    frames: [
      { hip: [78, 100], t: -36, hand: [24, 8], footAt: [114, 92], footFAt: [110, 92], lb: -1 },
      { hip: [78, 100], t: -36, hand: [8, 22], footAt: [114, 92], footFAt: [110, 92], lb: -1 },
    ], dur: [0.7, 0.7], gear: g,
  }),
  climber: (g) => ({
    frames: [
      { hip: [76, 80], t: 77, handAt: [112, 107], footAt: [28, 106], foot: undefined, footF: [28, 14], footFAt: undefined, lb: 1, lbF: -1 },
      { hip: [76, 80], t: 77, handAt: [112, 107], foot: [28, 14], footAt: undefined, footFAt: [28, 106], lb: -1, lbF: 1 },
    ], dur: [0.45, 0.45], gear: g,
  }),
  plank: (g) => ({
    frames: [
      { hip: [70, 94], t: 77, handAt: [124, 106], footAt: [20, 106], footFAt: [20, 106], lb: 1, ab: -1 },
      { hip: [70, 93], t: 77, handAt: [124, 106], footAt: [20, 106], footFAt: [20, 106], lb: 1, ab: -1 },
    ], dur: [1.6, 1.6], gear: g,
  }),
  rollout: (g) => ({
    frames: [
      { hip: [66, 82], t: 26, handAt: [86, 104], footAt: [40, 106], footFAt: [40, 106], lb: 1 },
      { hip: [74, 92], t: 76, handAt: [120, 104], footAt: [40, 106], footFAt: [40, 106], lb: 1 },
    ], dur: [1.3, 1.1], gear: g,
  }),
  pallof: (g) => ({ frames: [P({ hand: [10, 12] }), P({ hand: [36, 10] })], dur: [1, 1], gear: g, anchor: [150, 30] }),
  facepull: (g) => ({ frames: [P({ hand: [36, 2] }), P({ hand: [8, -6], ab: -1 })], dur: [1, 1], gear: g, anchor: [150, 18] }),
  revfly: (g) => ({ frames: [P({ hand: [34, 2] }), P({ hand: [-8, 6], ab: -1 })], dur: [1, 1], gear: g }),
  pulldownband: (g) => ({ frames: [P({ hand: [6, -36] }), P({ hand: [9, -4] })], dur: [1, 1], gear: g, anchor: [84, 0] }),
  burpee: (g) => ({
    frames: [
      P({ hand: [2, 36] }),
      P({ hip: [70, 86], t: 60, handAt: [104, 107], lb: -1 }),
      { hip: [76, 78], t: 77, handAt: [112, 107], footAt: [28, 106], footFAt: [28, 106], lb: 1 },
      P({ hip: [70, 86], t: 60, handAt: [104, 107], lb: -1 }),
      P({ hip: [80, 50], hand: [2, -38], footAt: [83, 101], footFAt: [78, 101] }),
    ], dur: [0.5, 0.4, 0.4, 0.5, 0.5], gear: g, thumb: 2,
  }),
  jumprope: (g) => ({
    frames: [P({ hand: [10, 30], rope: 112 }), P({ hip: [80, 50], hand: [10, 30], footAt: [83, 101], footFAt: [78, 101], rope: -14 })], dur: [0.3, 0.3], gear: g,
  }),
  thruster: (g) => ({ frames: [P({ hip: [68, 84], t: 30, hand: [8, -1] }), P({ hand: [2, -37] })], dur: [1, 1], gear: g }),
  run: (g) => ({
    frames: [
      P({ t: 10, hand: [16, 22], handF: [-14, 26], foot: [16, 46], footF: [-22, 36], footAt: undefined, footFAt: undefined, lbF: 1, lb: -1 }),
      P({ t: 10, hand: [-14, 26], handF: [16, 22], foot: [-22, 36], footF: [16, 46], footAt: undefined, footFAt: undefined, lb: 1, lbF: -1 }),
    ], dur: [0.38, 0.38], gear: g, props: [{ k: "tread" }],
  }),
  bike: (g) => ({
    frames: [
      { hip: [70, 66], t: 30, handAt: [104, 52], footAt: [92, 82], footFAt: [78, 98], lb: -1, lbF: -1 },
      { hip: [70, 66], t: 30, handAt: [104, 52], footAt: [78, 98], footFAt: [92, 82], lb: -1, lbF: -1 },
    ], dur: [0.55, 0.55], gear: g, props: [{ k: "bike", x: 84 }],
  }),
  ropes: (g) => ({ frames: [P({ hip: [74, 70], t: 22, hand: [26, 2] }), P({ hip: [74, 70], t: 22, hand: [26, 24] })], dur: [0.3, 0.3], gear: g, anchor: [156, 104] }),
  jacks: (g) => ({ frames: [P({ hand: [2, 36] }), P({ hip: [80, 52], hand: [4, -37], footAt: [83, 103], footFAt: [78, 103] })], dur: [0.4, 0.4], gear: g }),
};

// Starter exercise id → [move, gear]. Gear: db dumbbells, bb barbell, kb kettlebell, cable, band.
export const EXERCISE_MOVES: Record<string, [string, Gear[]]> = {
  "0662": ["pushup", []], "0493": ["inclinepush", []], "0289": ["bench", ["db"]], "0314": ["incline", ["db"]],
  "0308": ["fly", ["db"]], "0025": ["bench", ["bb"]], "0576": ["chestmachine", ["handles"]], "0188": ["cablefly", ["cable"]],
  "1254": ["bench", ["band"]], "0652": ["pullup", []], "1326": ["pullup", []], "0292": ["row1", ["db1"]],
  "0027": ["bbrow", ["bb"]], "0861": ["seatrow", ["cable"]], "0150": ["pulldown", ["cable", "handles"]], "0499": ["invrow", []],
  "0541": ["row1", ["kb"]], "0988": ["standrow", ["band"]], "0974": ["pulldownband", ["band"]], "0405": ["seatpress", ["db"]],
  "0426": ["press", ["db"]], "0334": ["lateral", ["db"]], "0310": ["frontraise", ["db"]], "2292": ["reardelt", ["db"]],
  "0091": ["seatpress", ["bb"]], "0603": ["seatpress", ["handles"]], "0523": ["press", ["kb"]], "0997": ["press", ["band"]],
  "0993": ["revfly", ["band"]], "0406": ["shrug", ["db"]], "0294": ["curl", ["db"]], "0313": ["curl", ["db"]],
  "0031": ["curl", ["bb"]], "0447": ["curl", ["bb"]], "0868": ["curl", ["cable"]], "0968": ["altcurl", ["band"]],
  "0200": ["pushdown", ["cable"]], "2188": ["ohext", ["db"]], "0814": ["dip", []], "1399": ["benchdip", []],
  "0998": ["sideext", ["band"]], "0259": ["pushup", []], "0043": ["squat", ["bb"]], "1760": ["gobletsquat", ["goblet"]],
  "0534": ["gobletsquat", ["goblet"]], "1463": ["legpress", ["footplate"]], "0585": ["legext", ["anklepad"]],
  "0586": ["legcurl", ["anklepad"]], "0336": ["lunge", ["db"]], "1460": ["lunge", []], "2368": ["lunge", []],
  "0085": ["hinge", ["bb"]], "1459": ["hinge", ["db"]], "0032": ["deadlift", ["bb"]], "1004": ["bandsquat", ["band"]],
  "0594": ["seatcalf", []], "0417": ["calf", ["db"]], "1409": ["hipthrust", ["bb"]], "3013": ["bridge", []],
  "0860": ["kickback", ["cable"]], "0549": ["swing", ["goblet"]], "0597": ["abduct", []], "3236": ["kneelthrust", ["band"]],
  "0196": ["pullthrough", ["cable"]], "0274": ["crunch", []], "0276": ["deadbug", []], "0472": ["legraise", []],
  "0687": ["twist", []], "0972": ["bicycle", []], "0175": ["cablecrunch", ["cable"]], "0630": ["climber", []],
  "3544": ["plank", []], "0857": ["rollout", ["wheel"]], "0979": ["pallof", ["band"]], "1160": ["burpee", []],
  "2612": ["jumprope", ["rope"]], "0550": ["thruster", ["goblet"]], "3305": ["thruster", ["bb"]], "0685": ["run", []],
  "0798": ["bike", []], "0128": ["ropes", ["battle"]], "custom-plank": ["plank", []],
  "custom-cable-face-pull": ["facepull", ["cable"]], "custom-band-face-pull": ["facepull", ["band"]],
  "custom-band-triceps-pushdown": ["pushdown", ["band"]], "custom-barbell-hip-thrust": ["hipthrust", ["bb"]],
  "custom-jumping-jacks": ["jacks", []],
  "custom-dumbbell-leg-curl": ["legcurl", []], "custom-ball-leg-curl": ["bridge", []], "custom-sliding-leg-curl": ["bridge", []],
  "custom-nordic-curl": ["kneelthrust", []],
  "custom-dumbbell-reverse-curl": ["curl", ["db"]], "custom-barbell-reverse-curl": ["curl", ["bb"]], "custom-cable-reverse-curl": ["curl", ["cable"]],
  // Bodycraft Exercise Guide moves (owner, Dec 9)
"bc-cable-chest-press": ["chestmachine", ["cable"]],
  "bc-converging-chest-press": ["chestmachine", ["handles"]],
  "bc-incline-chest-press": ["incline", ["handles"]],
  "bc-cable-incline-press": ["incline", ["cable"]],
  "bc-decline-chest-press": ["chestmachine", ["handles"]],
  "bc-cable-decline-press": ["chestmachine", ["cable"]],
  "bc-standing-cable-press": ["chestmachine", ["cable"]],
  "bc-cable-incline-fly": ["cablefly", ["cable"]],
  "bc-cable-low-fly": ["cablefly", ["cable"]],
  "bc-cable-shoulder-press": ["seatpress", ["cable"]],
  "bc-converging-shoulder-press": ["seatpress", ["handles"]],
  "bc-cable-lateral-raise": ["lateral", ["cable"]],
  "bc-cable-front-raise": ["frontraise", ["cable"]],
  "bc-cable-upright-row": ["shrug", ["cable"]],
  "bc-cable-shrug": ["shrug", ["cable"]],
  "bc-cable-external-rotation": ["facepull", ["cable"]],
  "bc-cable-internal-rotation": ["facepull", ["cable"]],
  "bc-cable-mid-row": ["seatrow", ["cable"]],
  "bc-cable-one-arm-row": ["standrow", ["cable"]],
  "bc-straight-arm-pulldown": ["pulldown", ["cable"]],
  "bc-standing-cable-row": ["standrow", ["cable"]],
  "bc-overhead-cable-curl": ["curl", ["cable"]],
  "bc-cable-overhead-triceps": ["ohext", ["cable"]],
  "bc-cable-triceps-kickback": ["pushdown", ["cable"]],
  "bc-cable-woodchop": ["pallof", ["cable"]],
  "bc-cable-oblique-twist": ["pallof", ["cable"]],
  "bc-cable-side-bend": ["pallof", ["cable"]],
  "bc-seated-knee-raise": ["legraise", []],
  "bc-standing-leg-curl": ["legcurl", ["anklepad"]],
  "bc-seated-leg-curl": ["legcurl", ["anklepad"]],
  "bc-hip-adduction": ["abduct", []],
};

// HIIT moves without a starter entry (src/lib/workouts.ts HIIT_MOVES).
const EXTRA: Record<string, [string, Gear[]]> = {
  "move:jump-squat": ["squat", []], "move:high-knees": ["run", []], "move:skater-jumps": ["lunge", []],
  "move:plank-jacks": ["plank", []], "move:tuck-jump": ["jacks", []], "move:dumbbell-thruster": ["thruster", ["db"]],
  "move:box-jump": ["squat", []], "move:sprint-treadmill-": ["run", []], "move:bike-sprint": ["bike", []],
  "move:rowing-sprint": ["seatrow", ["cable"]],
};

// Named moves in ready-made workouts (warm-ups, stretches, yoga, running…): the closest movement pattern we draw,
// by keyword. Order matters (first match wins). Moves with no honest match (child's pose, breathing, punches) get none.
const CLOSE: [RegExp, string, Gear[]][] = [
  [/child-s-pose|child-pose/, "childpose", []],
  [/heel-dig|isometric-bridge|adductor-squeeze/, "bridge", []],
  [/extender|heel-slides|quad-sets|straight-leg-raise/, "hamlying", []],
  [/glider|step-down/, "lunge", []],
  [/diver/, "hinge", []],
  [/spanish-squat/, "wallsit", []],
  [/terminal-knee/, "squat", []],
  [/mcgill/, "crunch", []],
  [/copenhagen/, "plank", []],
  [/wall-slides|isometric-shoulder|scapular-squeeze|side-lying-external/, "facepull", []],
  [/eccentric-wrist|hammer-rotation|grip-squeeze/, "curl", ["db"]],
  [/down-dog/, "downdog", []],
  [/cobra|sphinx|locust|swimming/, "cobra", []],
  [/bird-dog|donkey/, "allfours", []],
  [/cat-cow/, "catcow", []],
  [/fire-hydrant/, "hydrant", []],
  [/seated-forward-fold|spine-stretch|butterfly-fold/, "seatfold", []],
  [/forward-fold|roll-down/, "standfold", []],
  [/corpse|breathing-lying|deep-breathing,?-lying|supported-bridge/, "lying", []],
  [/knee-to-chest|happy-baby|supine-twist/, "kneehug", []],
  [/legs-up-the-wall/, "legsup", []],
  [/reclined-hamstring|hamstring-stretch/, "hamlying", []],
  [/boat|v-up/, "boat", []],
  [/tree-pose|single-leg-balance/, "tree", []],
  [/quad-stretch/, "quadstretch", []],
  [/calf-stretch|knee-to-wall/, "calfstretch", []],
  [/wall-sit/, "wallsit", []],
  [/deep-squat|goddess|goblet-squat-hold/, "deepsquat", []],
  [/chair-pose/, "chairpose", []],
  [/breath|corpse|child|forward-fold|fold|neck-roll|ankle-circle|hamstring-stretch|quad-stretch|calf-stretch|chest-stretch|shoulder-stretch|chest-opener|lat-stretch|figure-4|knee-to-chest|legs-up|shadow|punch|jab|bag|kick|knee-strike|sprawl|med-ball|seated|hang/, "", []],
  [/farmer/, "shrug", ["db"]],
  [/leg-swing/, "kickback", []],
  [/run|walk|jog|march|skip|high-knee|hill|shuffle|sprint|knee-drive/, "run", []],
  [/bike|rower|row-easy|easy-row/, "bike", []],
  [/rdl|deadlift|hinge|good-morning/, "hinge", ["db"]],
  [/step-up/, "lunge", []],
  [/squat|chair-pose|wall-sit/, "squat", []],
  [/lunge|warrior|pigeon|hip-flexor|couch|lizard|greatest|90-90|hip-opener|hip-switch/, "lunge", []],
  [/bridge|pelvic-tilt/, "bridge", []],
  [/climber/, "climber", []],
  [/jack|skater|step-touch/, "jacks", []],
  [/push-up|chaturanga|pilates-push/, "pushup", []],
  [/dead-bug|hundred|roll-up|roll-back|roll-down|teaser|leg-stretch|criss-cross|boat|spine-stretch/, "deadbug", []],
  [/plank|bird-dog|down-dog|inchworm|thread|cat-cow|swimming|crow|sun-salutation/, "plank", []],
  [/twist|torso/, "twist", []],
  [/calf/, "calf", []],
  [/curl/, "curl", ["db"]],
  [/arm-circle|wall-angel|halo|band-pull|face-pull/, "lateral", []],
  [/clamshell|leg-lift|side-kick|leg-slide|leg-circle|side-lying|tree-pose/, "abduct", []],
];

/** "exact" = the move's own figure, "close" = the nearest movement pattern, null = no figure yet. */
export function figureKind(exerciseId: string): "exact" | "close" | null {
  if (EXERCISE_MOVES[exerciseId] || EXTRA[exerciseId]) return "exact";
  if (!exerciseId.startsWith("move:")) return null;
  const hit = CLOSE.find(([re]) => re.test(exerciseId.slice(5)));
  return hit && hit[1] ? "close" : null;
}

export function moveFor(exerciseId: string, equipment?: string, bodyPart?: string): Move | null {
  const hit = EXERCISE_MOVES[exerciseId] ?? EXTRA[exerciseId];
  if (hit) return MOVES[hit[0]](hit[1]);
  if (exerciseId.startsWith("move:")) {
    const close = CLOSE.find(([re]) => re.test(exerciseId.slice(5)));
    if (close) return close[1] ? MOVES[close[1]](close[2]) : null;
  }
  // Own exercises: a sensible stand-in by body part and equipment.
  const gear: Gear[] = equipment === "Dumbbells" ? ["db"] : equipment === "Barbell" ? ["bb"] : equipment === "Kettlebell" ? ["goblet"]
    : equipment === "Cable" ? ["cable"] : equipment === "Bands" ? ["band"] : [];
  const byPart: Record<string, string> = { Chest: "pushup", Back: "bbrow", Shoulders: "press", Arms: "curl", Legs: "squat", Glutes: "bridge", Core: "crunch", "Full body": "burpee" };
  const k = bodyPart ? byPart[bodyPart] : undefined;
  return k ? MOVES[k](gear) : null;
}

// ---------- solving a pose ----------
type Solved = {
  hip: V; S: V; head: V; dir: V;
  elbowN: V; handN: V; elbowF: V; handF: V;
  kneeN: V; ankleN: V; toeN: V; kneeF: V; ankleF: V; toeF: V; rope: number;
};
const L = { ua: 20, fa: 19, th: 26, sh: 25 };
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k];
const len = (a: V) => Math.hypot(a[0], a[1]);

function ik(A: V, P: V, l1: number, l2: number, b: number): [V, V] {
  let d = sub(P, A);
  let dist = len(d);
  if (dist < 1e-6) d = [0, 1], dist = 1e-6;
  const reach = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const u = mul(d, 1 / dist);
  const end = add(A, mul(u, reach));
  const a = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const perp: V = [-u[1], u[0]];
  return [add(add(A, mul(u, a)), mul(perp, b * h)), end];
}

/** Two-bone IK that only bends the way the joint really bends: `sign` is the required sign of
 * cross(first bone, second bone): -1 for elbows, +1 for knees. */
function joint(A: V, P: V, l1: number, l2: number, sign: 1 | -1): [V, V] {
  for (const b of [1, -1]) {
    const [mid, end] = ik(A, P, l1, l2, b);
    const u = sub(mid, A), w = sub(end, mid);
    if ((u[0] * w[1] - u[1] * w[0]) * sign >= 0) return [mid, end];
  }
  return ik(A, P, l1, l2, 1);
}

function resolve(p: Pose) {
  const tl = p.tl ?? 36;
  const r = (p.t * Math.PI) / 180;
  const dir: V = [Math.sin(r), -Math.cos(r)];
  const S = add(p.hip, mul(dir, tl));
  const handN = p.handAt ?? add(S, p.hand ?? [2, 37]);
  const handF = p.handFAt ?? (p.handF ? add(S, p.handF) : p.handAt ?? handN);
  const footN = p.footAt ?? (p.foot ? add(p.hip, p.foot) : [p.hip[0] + 3, 107] as V);
  const footF = p.footFAt ?? (p.footF ? add(p.hip, p.footF) : p.footAt ? [p.footAt[0] - 4, p.footAt[1]] as V : p.foot ? add(p.hip, p.foot) : [p.hip[0] - 2, 107] as V);
  return { hip: p.hip, t: p.t, tl, handN, handF, footN, footF, ab: p.ab ?? 1, abF: p.abF ?? p.ab ?? 1, lb: p.lb ?? -1, lbF: p.lbF ?? p.lb ?? -1, rope: p.rope ?? 0 };
}
type R = ReturnType<typeof resolve>;
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x);
const lerpV = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

function blend(a: R, b: R, k: number): R {
  const n = (x: number, y: number) => x + (y - x) * k;
  return {
    hip: lerpV(a.hip, b.hip, k), t: n(a.t, b.t), tl: n(a.tl, b.tl), handN: lerpV(a.handN, b.handN, k), handF: lerpV(a.handF, b.handF, k),
    footN: lerpV(a.footN, b.footN, k), footF: lerpV(a.footF, b.footF, k), ab: k < 0.5 ? a.ab : b.ab, abF: k < 0.5 ? a.abF : b.abF,
    lb: k < 0.5 ? a.lb : b.lb, lbF: k < 0.5 ? a.lbF : b.lbF, rope: n(a.rope, b.rope),
  };
}

function solve(r: R): Solved {
  const rad = (r.t * Math.PI) / 180;
  const dir: V = [Math.sin(rad), -Math.cos(rad)];
  const S = add(r.hip, mul(dir, r.tl));
  const head = add(S, mul(dir, 11));
  // Real joints (owner, Dec 9): an elbow only folds the forearm toward the front of the upper arm (the elbow points
  // back), and a knee only folds the shin behind the thigh (the kneecap points forward). The body is only ever
  // rotated, never mirrored, so in this y-down plane that is a fixed sign of the cross product for every pose.
  const [elbowN, handN] = joint(S, r.handN, L.ua, L.fa, -1);
  const [elbowF, handF] = joint(S, r.handF, L.ua, L.fa, -1);
  const [kneeN, ankleN] = joint(r.hip, r.footN, L.th, L.sh, 1);
  const [kneeF, ankleF] = joint(r.hip, r.footF, L.th, L.sh, 1);
  const toe = (knee: V, ankle: V): V => {
    if (ankle[1] > 96 && ankle[1] < 106.5) return [ankle[0] + 8, 108]; // on tiptoe
    const d = sub(ankle, knee);
    const u = mul(d, 1 / (len(d) || 1));
    return add(ankle, mul([u[1], -u[0]], 9));
  };
  return { hip: r.hip, S, head, dir, elbowN, handN, elbowF, handF, kneeN, ankleN, toeN: toe(kneeN, ankleN), kneeF, ankleF, toeF: toe(kneeF, ankleF), rope: r.rope };
}

/** The solved body `seconds` into the loop. */
export function poseAt(m: Move, seconds: number): Solved {
  const rs = m.frames.map(resolve);
  const total = m.dur.reduce((a, b) => a + b, 0);
  let t = ((seconds % total) + total) % total;
  let i = 0;
  while (t > m.dur[i]) { t -= m.dur[i]; i++; }
  return solve(blend(rs[i], rs[(i + 1) % rs.length], ease(t / m.dur[i])));
}
export function stillPose(m: Move): Solved {
  return solve(resolve(m.frames[m.thumb ?? Math.min(1, m.frames.length - 1)]));
}

// ---------- 3D: an anatomical figure in our own drawing ----------
// Every bone is a group placed at its start joint: local Y runs along the bone, Z is the body's side-to-side axis,
// and X = Y × Z. For limbs the front of the body is −X, for the torso and head it is +X. Muscles are rounded shapes
// fixed to their bone, so only the bones move each frame.
const S3 = 0.0145;
const to3 = (p: V, z = 0, T?: any) => new T.Vector3((p[0] - 80) * S3, (108 - p[1]) * S3, z);
const ZN = 0.17, ZF = -0.17;

// Tidy muscle names → the shapes that light up.
const LIGHTS: Record<string, string[]> = {
  Chest: ["chest"], Shoulders: ["delt"], Traps: ["traps"], Lats: ["lats"], "Upper back": ["lats", "traps"], "Lower back": ["lowback"],
  Biceps: ["biceps"], Triceps: ["triceps"], Forearms: ["fore"], Abs: ["abs"], Obliques: ["obliques"], Quads: ["quads"], Hamstrings: ["hams"],
  Glutes: ["glutes"], "Hip abductors": ["glutes"], "Inner thighs": ["quads"], Calves: ["calves"], "Hip flexors": ["quads"],
};

export type Figure = { group: any; update: (s: Solved, time: number) => void; dispose: () => void };

const LEN = { ua: 20 * S3, fa: 19 * S3, th: 26 * S3, sh: 25 * S3 };

/** female (owner, Dec 10): the body type picked at sign-up. Narrower shoulders and waist, wider hips, a sports top,
 * slimmer arms and a ponytail; same joints and moves, so every exercise works for both. */
export function buildFigure(THREE: any, m: Move, main: string | null, helpers: string[], female = false): Figure {
  const group = new THREE.Group();
  const owned: any[] = [];
  const own = <X,>(x: X) => (owned.push(x), x);
  const mainSet = new Set(main ? LIGHTS[main] ?? [] : []);
  const helpSet = new Set(helpers.flatMap((h) => LIGHTS[h] ?? []));

  const std = (color: number, rough = 0.62, metal = 0) => own(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  const skin = std(0xd8dbd9, 0.58);
  const base = std(0xcdd1cf, 0.62);
  const red = std(0xe0442a, 0.55);
  const orange = std(0xf4a06e, 0.58);
  const shorts = std(0x2c2e2d, 0.85);
  const hair = std(0x3b3936, 0.9);
  const chrome = std(0xb5b9bb, 0.25, 0.85);
  const plateM = std(0x1d1e1e, 0.55, 0.2);
  const padM = std(0x222424, 0.75);
  const frameM = std(0xd3d6d6, 0.35, 0.6);
  const mus = (key: string) => (mainSet.has(key) ? red : helpSet.has(key) ? orange : skin);

  const sphere = own(new THREE.SphereGeometry(1, 28, 20));
  const cast = (o: any) => { o.castShadow = true; return o; };

  /** A smooth limb or torso: a lathe from [radius, fraction of length] pairs, elliptical by (sx, sz). */
  const lathe = (prof: [number, number][], L: number, mat: any, sx = 1, sz = 1, y0 = 0) => {
    const pts = prof.map(([r, t]) => new THREE.Vector2(Math.max(r, 0.0005), y0 + t * L));
    const geo = own(new THREE.LatheGeometry(pts, 28));
    const mesh = cast(new THREE.Mesh(geo, mat));
    mesh.scale.set(sx, 1, sz);
    return mesh;
  };
  /** A muscle belly on a bone: centre (x front/back, y along, z side) and radii. */
  const ell = (parent: any, mat: any, c: [number, number, number], r: [number, number, number], rot?: [number, number, number]) => {
    const mesh = cast(new THREE.Mesh(sphere, mat));
    mesh.position.set(...c);
    mesh.scale.set(...r);
    if (rot) mesh.rotation.set(...rot);
    parent.add(mesh);
    return mesh;
  };
  const bone = () => { const g = new THREE.Group(); group.add(g); return g; };

  // ----- torso (front = +X) -----
  const TL = 36 * S3;
  const torso = bone();
  const F = female;
  torso.add(lathe(F
    ? [[0.03, -0.12], [0.106, -0.08], [0.13, 0.02], [0.124, 0.16], [0.092, 0.38], [0.098, 0.55], [0.112, 0.72], [0.115, 0.84], [0.1, 0.95], [0.055, 1.0], [0.02, 1.01]]
    : [[0.03, -0.12], [0.1, -0.08], [0.118, 0.02], [0.112, 0.16], [0.1, 0.36], [0.112, 0.55], [0.128, 0.72], [0.13, 0.84], [0.112, 0.95], [0.06, 1.0], [0.02, 1.01]], TL, base, 0.72, 1.38));
  const pants = lathe(F
    ? [[0.03, -0.14], [0.114, -0.1], [0.136, 0.0], [0.13, 0.14], [0.118, 0.2], [0.02, 0.21]]
    : [[0.03, -0.14], [0.108, -0.1], [0.124, 0.0], [0.12, 0.14], [0.112, 0.2], [0.02, 0.21]], TL, shorts, 0.76, 1.42);
  torso.add(pants);
  if (F) torso.add(lathe([[0.02, 0.6], [0.1, 0.62], [0.112, 0.72], [0.116, 0.84], [0.11, 0.9], [0.02, 0.91]], TL, shorts, 0.76, 1.4)); // sports top
  for (const s of [-1, 1]) {
    if (F) ell(torso, mus("chest") === skin ? shorts : mus("chest"), [0.062, 0.77 * TL, s * 0.056], [0.05, 0.056, 0.058]);
    else ell(torso, mus("chest"), [0.05, 0.79 * TL, s * 0.066], [0.04, 0.062, 0.078], [0, 0, 0.12]);
    ell(torso, mus("obliques"), [0.03, 0.4 * TL, s * 0.1], [0.04, 0.09, 0.034]);
    ell(torso, mus("lats"), [-0.035, 0.6 * TL, s * 0.105], [0.045, 0.14, 0.048], [s * 0.18, 0, 0]);
    ell(torso, mus("lowback"), [-0.062, 0.26 * TL, s * 0.03], [0.026, 0.1, 0.03]);
    ell(torso, mus("glutes") === skin ? shorts : mus("glutes"), [-0.06, 0.02 * TL, s * 0.058], [0.07, 0.085, 0.068]);
    for (const y of [0.3, 0.43, 0.56]) ell(torso, mus("abs"), [0.058, y * TL, s * 0.026], [0.022, 0.034, 0.026]);
  }
  ell(torso, mus("traps"), [-0.035, 0.93 * TL, 0], [0.038, 0.075, 0.12]);

  // ----- head and neck (front = +X) -----
  const head = bone();
  head.add(lathe([[0.042, 0], [0.04, 0.5], [0.036, 1]], 0.1, skin));
  ell(head, skin, [0.005, 0.16, 0], [0.085, 0.105, 0.08]);
  ell(head, skin, [0.035, 0.115, 0], F ? [0.052, 0.044, 0.054] : [0.06, 0.05, 0.062]); // jaw
  ell(head, skin, [0.085, 0.15, 0], [0.014, 0.022, 0.012]); // nose
  ell(head, hair, [-0.022, 0.2, 0], F ? [0.084, 0.074, 0.086] : [0.078, 0.068, 0.082]);
  if (F) { ell(head, hair, [-0.1, 0.2, 0], [0.034, 0.034, 0.034]); ell(head, hair, [-0.12, 0.12, 0], [0.026, 0.07, 0.026], [0, 0, -0.35]); } // ponytail
  for (const s of [-1, 1]) ell(head, skin, [-0.005, 0.155, s * 0.078], [0.012, 0.022, 0.008]);

  // ----- limbs (front = −X) -----
  const k = F ? 0.86 : 1; // arm thickness
  const kr = (prof: [number, number][]) => prof.map(([r, t]) => [r * k, t] as [number, number]);
  const limb = (side: 1 | -1) => {
    const ua = bone(), fa = bone(), th = bone(), sh = bone(), ft = bone();
    ua.add(lathe(kr([[0.045, -0.02], [0.05, 0.12], [0.046, 0.5], [0.037, 0.9], [0.033, 1]]), LEN.ua, base));
    ell(ua, mus("delt"), [0.0, 0.03, side * 0.012], F ? [0.052, 0.07, 0.05] : [0.062, 0.08, 0.06]);
    ell(ua, mus("biceps"), [-0.022, 0.56 * LEN.ua, 0], [0.032, 0.095, 0.035]);
    ell(ua, mus("triceps"), [0.022, 0.42 * LEN.ua, 0], [0.034, 0.12, 0.038]);
    fa.add(lathe(kr([[0.034, -0.02], [0.042, 0.18], [0.034, 0.6], [0.024, 0.97], [0.02, 1]]), LEN.fa, base));
    ell(fa, mus("fore"), [-0.012, 0.26 * LEN.fa, side * 0.008], [0.03, 0.09, 0.032]);
    ell(fa, skin, [0, LEN.fa + 0.045, 0], [0.026, 0.05, 0.04]); // hand
    th.add(lathe([[0.07, -0.03], [0.08, 0.15], [0.07, 0.6], [0.05, 0.95], [0.046, 1]], LEN.th, base));
    th.add(lathe([[0.084, -0.04], [0.086, 0.15], [0.083, 0.36], [0.02, 0.37]], LEN.th, shorts));
    ell(th, mus("quads"), [-0.03, 0.55 * LEN.th, 0], [0.045, 0.15, 0.05]);
    ell(th, mus("quads"), [-0.018, 0.6 * LEN.th, side * 0.035], [0.04, 0.14, 0.035]);
    ell(th, mus("quads"), [-0.035, 0.86 * LEN.th, -side * 0.025], [0.032, 0.06, 0.03]);
    ell(th, mus("hams"), [0.03, 0.58 * LEN.th, 0], [0.045, 0.14, 0.05]);
    ell(th, skin, [-0.045, LEN.th, 0], [0.022, 0.03, 0.028]); // kneecap
    sh.add(lathe([[0.045, -0.02], [0.05, 0.22], [0.04, 0.6], [0.026, 0.95], [0.028, 1]], LEN.sh, base));
    for (const z of [-0.016, 0.016]) ell(sh, mus("calves"), [0.03, 0.32 * LEN.sh, z], [0.03, 0.11, 0.03]);
    ell(ft, skin, [0, 0.055, 0], [0.026, 0.07, 0.036]);
    ell(ft, skin, [0.012, 0.0, 0], [0.03, 0.03, 0.03]); // heel
    return { side, ua, fa, th, sh, ft };
  };
  const near = limb(1), far = limb(-1);

  // ----- equipment -----
  const gearObjs: Record<string, any> = {};
  const add3 = (o: any) => (group.add(o), o);
  const cyl = (r: number, h: number, mat: any, seg = 24) => cast(new THREE.Mesh(own(new THREE.CylinderGeometry(r, r, h, seg)), mat));
  const dumbbell = () => {
    const g = new THREE.Group();
    const bar = cyl(0.013, 0.2, chrome, 12); bar.rotation.x = Math.PI / 2; g.add(bar);
    for (const s of [-1, 1]) for (const [r, z] of [[0.058, 0.07], [0.05, 0.1]] as const) {
      const pl = cyl(r, 0.03, plateM, 8); pl.rotation.x = Math.PI / 2; pl.position.z = s * z; g.add(pl);
    }
    return add3(g);
  };
  const gear = new Set(m.gear);
  if (gear.has("db")) { gearObjs.dbN = dumbbell(); gearObjs.dbF = dumbbell(); }
  if (gear.has("db1")) gearObjs.dbN = dumbbell();
  if (gear.has("bb")) {
    const g = new THREE.Group();
    const bar = cyl(0.013, 1.45, chrome, 12); bar.rotation.x = Math.PI / 2; g.add(bar);
    for (const s of [-1, 1]) {
      for (const [r, z] of [[0.17, 0.5], [0.17, 0.545], [0.03, 0.465]] as const) {
        const pl = cyl(r, 0.035, plateM, 36); pl.rotation.x = Math.PI / 2; pl.position.z = s * z; g.add(pl);
      }
    }
    gearObjs.bb = add3(g);
  }
  if (gear.has("kb") || gear.has("goblet")) {
    const g = new THREE.Group();
    const bell = cast(new THREE.Mesh(sphere, plateM)); bell.scale.set(0.075, 0.07, 0.075); bell.position.y = -0.09; g.add(bell);
    const handle = cast(new THREE.Mesh(own(new THREE.TorusGeometry(0.042, 0.012, 10, 24, Math.PI * 1.2)), plateM));
    handle.rotation.set(0, Math.PI / 2, -0.1 * Math.PI); handle.position.y = -0.03; g.add(handle);
    gearObjs.kb = add3(g);
  }
  if (gear.has("handles")) { const h = cyl(0.018, 0.52, chrome, 12); h.rotation.x = Math.PI / 2; gearObjs.handles = add3(h); }
  if (gear.has("wheel")) {
    const g = new THREE.Group();
    const w = cyl(0.075, 0.05, plateM, 32); w.rotation.x = Math.PI / 2; g.add(w);
    const ax = cyl(0.012, 0.36, chrome, 10); ax.rotation.x = Math.PI / 2; g.add(ax);
    gearObjs.wheel = add3(g);
  }
  if (gear.has("footplate")) gearObjs.plate = add3(cast(new THREE.Mesh(own(new THREE.BoxGeometry(0.03, 0.42, 0.55)), frameM)));
  if (gear.has("anklepad")) { const p = cyl(0.045, 0.5, padM, 18); p.rotation.x = Math.PI / 2; gearObjs.pad = add3(p); }
  const lineTo = (color: number, n = 2) => {
    const geo = own(new THREE.BufferGeometry().setFromPoints(Array.from({ length: n }, () => new THREE.Vector3())));
    return add3(new THREE.Line(geo, own(new THREE.LineBasicMaterial({ color }))));
  };
  if (gear.has("cable")) { gearObjs.cableN = lineTo(0x45494b); gearObjs.cableF = lineTo(0x45494b); }
  if (gear.has("band")) { gearObjs.bandN = lineTo(0x7c5cff); gearObjs.bandF = lineTo(0x7c5cff); }
  if (gear.has("rope")) gearObjs.rope = lineTo(0x333333, 24);
  if (gear.has("battle")) { gearObjs.ropeN = lineTo(0x333333, 24); gearObjs.ropeF = lineTo(0x333333, 24); }
  if (m.anchor && (gear.has("cable") || gear.has("band"))) {
    const pul = cast(new THREE.Mesh(sphere, chrome)); pul.scale.setScalar(0.035);
    pul.position.copy(to3(m.anchor, 0, THREE)); group.add(pul);
    if (gear.has("cable")) {
      const a = to3(m.anchor, 0, THREE);
      const col = cast(new THREE.Mesh(own(new THREE.BoxGeometry(0.1, Math.max(a.y, 0.6) + 0.2, 0.18)), frameM));
      col.position.set(a.x + (a.x > 0 ? 0.08 : -0.08), (Math.max(a.y, 0.6) + 0.2) / 2, -0.35);
      group.add(col);
    }
  }

  // ----- static props -----
  const box = (w: number, h: number, d: number, mat: any, x: number, y: number, z = 0, rotZ = 0) => {
    const b = cast(new THREE.Mesh(own(new THREE.BoxGeometry(w, h, d)), mat));
    b.position.set(x, y, z); b.rotation.z = rotZ; b.receiveShadow = true; group.add(b); return b;
  };
  const W = (x: number) => (x - 80) * S3;
  const H = (y: number) => (108 - y) * S3;
  const legs = (x: number, top: number) => { box(0.04, top, 0.04, frameM, x, top / 2, 0); box(0.04, 0.02, 0.34, frameM, x, 0.01, 0); };
  for (const p of m.props ?? []) {
    if (p.k === "bench") {
      box(W(p.x2) - W(p.x1), 0.06, 0.3, padM, (W(p.x1) + W(p.x2)) / 2, H(p.y) - 0.03);
      for (const x of [p.x1 + 5, p.x2 - 5]) legs(W(x), H(p.y) - 0.06);
    } else if (p.k === "incline") {
      const a = to3(p.a, 0, THREE), b = to3(p.b, 0, THREE);
      const d = new THREE.Vector3().subVectors(b, a);
      box(d.length(), 0.06, 0.3, padM, (a.x + b.x) / 2, (a.y + b.y) / 2 - 0.06, 0, Math.atan2(d.y, d.x));
      legs(a.x, Math.max(a.y - 0.08, 0.05));
    } else if (p.k === "seat") {
      box(0.36, 0.07, 0.34, padM, W(p.x) + 0.03, H(p.y) - 0.035);
      box(0.05, H(p.y) - 0.07, 0.05, frameM, W(p.x), (H(p.y) - 0.07) / 2);
      box(0.4, 0.03, 0.34, frameM, W(p.x), 0.015);
      if (p.back) {
        const a = to3([p.x - 8, p.y] as V, 0, THREE), b = to3(p.back, 0, THREE);
        const d = new THREE.Vector3().subVectors(b, a);
        box(0.07, d.length(), 0.32, padM, (a.x + b.x) / 2 - 0.045, (a.y + b.y) / 2, 0, -Math.atan2(d.x, d.y));
      }
    } else if (p.k === "bar") {
      const b = cyl(0.016, 1.0, chrome, 12); b.rotation.x = Math.PI / 2; b.position.set(W(p.x), H(p.y), 0); group.add(b);
      for (const z of [-0.5, 0.5]) box(0.05, H(p.y) + 0.05, 0.05, frameM, W(p.x) - 0.12, (H(p.y) + 0.05) / 2, z);
    } else if (p.k === "dip") {
      for (const z of [ZN + 0.07, ZF - 0.07]) {
        box(0.5, 0.035, 0.035, frameM, W(p.x) + 0.05, H(p.y), z);
        box(0.04, H(p.y), 0.04, frameM, W(p.x) + 0.27, H(p.y) / 2, z);
      }
    } else if (p.k === "tread") {
      box(1.5, 0.09, 0.6, padM, 0, 0.045);
      for (const z of [0.28, -0.28]) box(0.05, 1.0, 0.05, frameM, 0.72, 0.5, z, -0.15);
      box(0.12, 0.08, 0.62, frameM, 0.8, 1.0);
    } else if (p.k === "bike") {
      box(0.06, 0.62, 0.06, frameM, W(p.x) - 0.25, 0.31, 0, 0.35);
      box(0.06, 0.66, 0.06, frameM, W(p.x) + 0.2, 0.36, 0, -0.2);
      box(0.7, 0.05, 0.3, frameM, W(p.x), 0.025);
      box(0.2, 0.05, 0.16, padM, W(p.x) - 0.36, H(62));
      const fly = cyl(0.17, 0.05, plateM, 32); fly.rotation.x = Math.PI / 2; fly.position.set(W(p.x) + 0.08, H(90), -0.06); group.add(fly);
    } else if (p.k === "column") {
      box(0.1, H(p.y), 0.2, frameM, W(p.x), H(p.y) / 2, -0.3);
    }
  }

  // ----- each frame -----
  const Z = new THREE.Vector3(0, 0, 1);
  const mtx = new THREE.Matrix4();
  const setBone = (g: any, a: any, b: any) => {
    const y = new THREE.Vector3().subVectors(b, a).normalize();
    const x = new THREE.Vector3().crossVectors(y, Z).normalize();
    mtx.makeBasis(x, y, Z);
    g.position.copy(a);
    g.quaternion.setFromRotationMatrix(mtx);
  };
  const v = (p: V, z: number) => to3(p, z, THREE);
  const setLine = (line: any, pts: any[]) => {
    const pos = line.geometry.attributes.position;
    pts.forEach((p, i) => pos.setXYZ(i, p.x, p.y, p.z));
    pos.needsUpdate = true;
    line.geometry.computeBoundingSphere();
  };

  const update = (s: Solved, time: number) => {
    const hip = v(s.hip, 0), S = v(s.S, 0);
    setBone(torso, hip, S);
    // Torso's local X must point to the body's front (+x when upright): flip if the basis gives the back.
    const up = new THREE.Vector3().subVectors(S, hip).normalize();
    const H0 = v(s.head, 0);
    setBone(head, S.clone().add(up.clone().multiplyScalar(-0.03)), H0.clone().add(up.clone().multiplyScalar(0.05)));
    for (const L2 of [far, near]) {
      const z = L2.side * 0.165;
      const isN = L2 === near;
      const elbow = isN ? s.elbowN : s.elbowF, hand = isN ? s.handN : s.handF;
      const knee = isN ? s.kneeN : s.kneeF, ankle = isN ? s.ankleN : s.ankleF, toe = isN ? s.toeN : s.toeF;
      const sh = v(s.S, z).add(up.clone().multiplyScalar(-0.05));
      const el = v(elbow, z * 1.05), ha = v(hand, z * 1.05);
      const hp = v(s.hip, z * 0.55), kn = v(knee, z * 0.58), an = v(ankle, z * 0.58), to = v(toe, z * 0.58);
      setBone(L2.ua, sh, el); setBone(L2.fa, el, ha);
      setBone(L2.th, hp, kn); setBone(L2.sh, kn, an); setBone(L2.ft, an, to);
    }

    const hN = v(s.handN, ZN * 1.05), hF = v(s.handF, ZF * 1.05);
    const grip = (p: any, from: any) => p.clone().add(new THREE.Vector3().subVectors(p, from).normalize().multiplyScalar(0.045));
    const gN = grip(hN, v(s.elbowN, ZN * 1.05)), gF = grip(hF, v(s.elbowF, ZF * 1.05));
    if (gearObjs.dbN) gearObjs.dbN.position.copy(gN);
    if (gearObjs.dbF) gearObjs.dbF.position.copy(gF);
    if (gearObjs.bb) gearObjs.bb.position.set(gN.x, gN.y, 0);
    if (gearObjs.handles) gearObjs.handles.position.set(gN.x, gN.y, 0);
    if (gearObjs.wheel) gearObjs.wheel.position.set(gN.x, Math.max(gN.y - 0.02, 0.075), 0);
    if (gearObjs.kb) gearObjs.kb.position.copy(gear.has("goblet") ? gN.clone().lerp(gF, 0.5).setZ(0) : gN);
    if (gearObjs.plate) {
      const a = v(s.ankleN, 0);
      gearObjs.plate.position.set(a.x + 0.06, a.y + 0.03, 0);
      gearObjs.plate.rotation.z = 0.55;
    }
    if (gearObjs.pad) gearObjs.pad.position.copy(v(s.ankleN, 0)).add(new THREE.Vector3(0, 0.055, 0));
    const anc = m.anchor ? v(m.anchor, 0) : null;
    if (anc && gearObjs.cableN) { setLine(gearObjs.cableN, [gN, anc]); setLine(gearObjs.cableF, [gF, anc]); }
    if (anc && gearObjs.bandN) { setLine(gearObjs.bandN, [gN, anc]); setLine(gearObjs.bandF, [gF, anc]); }
    if (gearObjs.rope) {
      const y = H(s.rope || 112);
      setLine(gearObjs.rope, Array.from({ length: 24 }, (_, i) => {
        const k = i / 23, a = gN.clone().lerp(gF, k), sag = Math.sin(Math.PI * k);
        return new THREE.Vector3(a.x + 0.05 * sag, a.y + (y - a.y) * sag, a.z * (1 + 0.6 * sag));
      }));
    }
    if (anc && gearObjs.ropeN) {
      for (const [line, h] of [[gearObjs.ropeN, gN], [gearObjs.ropeF, gF]] as const) {
        setLine(line, Array.from({ length: 24 }, (_, i) => {
          const k = i / 23;
          const p = h.clone().lerp(new THREE.Vector3(anc.x, 0.02, h.z), k);
          p.y += Math.sin(k * 10 - time * 12) * 0.05 * (1 - k * 0.6) * Math.min(1, k * 4);
          return p;
        }));
      }
    }
  };

  return { group, update, dispose: () => owned.forEach((d) => d.dispose?.()) };
}

/** Light studio like an anatomy chart: white backdrop, soft floor shadow, key + fill + rim light. */
export function buildStage(THREE: any) {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  g.add(new THREE.HemisphereLight(0xffffff, 0xb9bdbb, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(1.8, 3.2, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -1.6; key.shadow.camera.right = 1.6; key.shadow.camera.top = 2.2; key.shadow.camera.bottom = -0.4;
  key.shadow.radius = 4;
  key.shadow.bias = -0.0008;
  g.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.55);
  fill.position.set(-2.2, 1.2, 1.5);
  g.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.7);
  rim.position.set(-1, 2.5, -2.5);
  g.add(rim);
  return g;
}
