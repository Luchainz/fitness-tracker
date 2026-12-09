// Muscle map (3.3): our own drawing, ported from docs/design/Exercise.dc.html. Right half of the body as absolute
// "x,y" pairs (centre line x = 100), mirrored for the left; viewBox 0 0 200 420.
export const BODY = 'M100,58 L110,58 C112,64 118,69 130,71 C146,73 155,80 157,94 C159,112 157,132 153,150 C151,160 153,170 151,180 C149,200 147,214 143,228 C148,236 150,250 145,262 C141,268 134,265 133,256 L135,232 C135,216 137,200 137,186 C137,172 139,160 139,150 C139,136 135,122 133,114 C131,140 129,160 129,176 C133,190 135,200 135,214 C135,242 133,270 129,298 C127,312 129,330 127,350 C125,370 121,386 119,398 C121,406 123,413 116,415 L103,415 C103,405 106,396 106,388 C104,370 102,350 104,330 C104,316 106,306 104,298 C104,270 104,245 102,226 L100,224 Z';
const DELT = 'M131,73 C146,73 156,81 157,95 C157,108 153,118 149,124 C145,114 141,104 139,93 C137,85 134,78 131,73 Z';
const DELT_F = 'M136,78 C144,88 147,104 148,118 M141,76 C149,86 152,100 152,112';
const FORE = 'M141,172 C150,176 152,190 149,208 C147,218 143,226 141,228 C138,214 137,198 138,184 Z';
const FORE_F = 'M144,180 C146,196 145,210 142,222';
// [group, path, fibre lines]
export const FRONT: [string, string, string][] = [
  ['traps', 'M106,60 C112,66 120,70 130,72 C120,76 112,77 104,75 Z', ''],
  ['shoulders', DELT, DELT_F],
  ['chest', 'M102,80 C114,76 130,78 139,86 C143,94 142,104 138,111 C128,121 112,123 102,119 Z', 'M103,86 L137,92 M103,94 L138,99 M103,102 L136,105 M103,110 L130,112'],
  ['biceps', 'M139,117 C146,120 150,132 150,148 C150,158 147,166 143,169 C139,160 138,146 138,132 Z', 'M144,124 C146,140 146,154 144,164'],
  ['triceps', 'M151,112 C156,124 157,142 154,160 C153,165 152,168 150,170 C151,156 152,138 149,122 Z', ''],
  ['forearms', FORE, FORE_F],
  ['abs', 'M102,124 L114,124 C116,126 116,138 114,140 L102,140 Z M102,143 L115,143 C117,146 117,156 115,158 L102,158 Z M102,161 L115,161 C117,164 117,174 115,176 L102,176 Z M102,179 L114,179 C116,186 114,200 108,210 L102,214 Z', ''],
  ['obliques', 'M118,124 C126,128 130,140 129,160 C129,176 130,188 132,198 C126,201 120,197 118,191 C119,170 119,148 118,124 Z', 'M120,132 L128,140 M120,146 L129,154 M120,160 L129,168 M120,174 L130,182'],
  ['quads', 'M110,214 C122,205 134,214 134,236 C134,262 130,284 124,298 C118,302 112,300 110,294 C106,270 106,236 110,214 Z', 'M118,212 C120,240 120,270 118,298 M126,220 C128,246 126,272 122,296'],
  ['adductors', 'M102,226 C106,228 109,238 108,258 C107,270 105,278 104,282 C103,264 102,242 102,226 Z', ''],
  ['knee', 'M116,298 C121,298 122,312 116,312 C110,312 111,298 116,298 Z', ''],
  ['calves', 'M114,314 C122,316 126,332 124,350 C122,368 118,380 116,388 C112,378 110,360 110,342 C110,328 111,318 114,314 Z', 'M117,320 C118,340 118,362 116,384'],
];
export const BACK: [string, string, string][] = [
  ['traps', 'M100,58 L110,58 C114,64 122,70 138,75 C126,82 114,94 108,118 L100,142 Z', 'M102,70 L132,76 M102,86 L122,82 M102,104 L112,96'],
  ['shoulders', DELT, DELT_F],
  ['lats', 'M108,104 C120,98 134,100 136,112 C134,140 130,160 129,176 C120,181 110,179 104,170 C104,150 106,126 108,104 Z', 'M110,112 L132,108 M108,128 L133,124 M106,146 L131,142 M106,162 L129,160'],
  ['triceps', 'M139,112 C149,114 156,130 154,150 C152,162 148,168 144,171 C140,160 138,140 138,124 Z', 'M146,118 C150,134 150,152 146,166'],
  ['forearms', FORE, FORE_F],
  ['lowerback', 'M101,148 C106,148 110,160 110,176 C110,190 108,200 104,204 L101,204 Z', 'M104,156 L104,200'],
  ['glutes', 'M102,202 C116,193 134,200 135,216 C135,233 125,243 111,243 C104,241 102,235 102,227 Z', 'M104,212 L132,210 M104,224 L132,226'],
  ['hamstrings', 'M106,247 C118,245 132,252 132,270 C130,286 124,298 116,300 C110,296 106,284 106,268 Z', 'M118,248 C120,266 120,284 116,298'],
  ['calves', 'M108,306 C120,304 128,318 126,340 C124,356 118,366 114,370 C110,362 106,348 106,332 C106,320 106,312 108,306 Z', 'M116,308 C117,330 117,350 114,368'],
];
export const NAMES: Record<string, string> = { chest: 'Chest', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Obliques', quads: 'Quads', adductors: 'Inner thighs', calves: 'Calves', traps: 'Traps', lats: 'Lats', lowerback: 'Lower back', glutes: 'Glutes', hamstrings: 'Hamstrings' };
// Female shape: narrower shoulders and waist, wider hips (x scaled toward the centre line by height)
const SHAPE = [[0, 0.92], [60, 0.9], [90, 0.84], [130, 0.86], [170, 0.82], [210, 1.1], [245, 1.08], [300, 1.0], [420, 0.95]];
const kAt = (y: number) => { for (let i = 1; i < SHAPE.length; i++) if (y <= SHAPE[i][0]) { const [y0, k0] = SHAPE[i - 1], [y1, k1] = SHAPE[i]; return k0 + (k1 - k0) * (y - y0) / (y1 - y0); } return 1; };
export const warp = (d: string, female: boolean) => (female ? d.replace(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g, (_: string, x: string, y: string) => (100 + (+x - 100) * kAt(+y)).toFixed(1) + ',' + y) : d);

// Tidy muscle names (src/lib/muscles.ts) → map groups.
export const GROUPS_FOR: Record<string, string[]> = {
  Chest: ["chest"], Shoulders: ["shoulders"], Traps: ["traps"], Lats: ["lats"], "Upper back": ["traps"],
  "Lower back": ["lowerback"], Biceps: ["biceps"], Triceps: ["triceps"], Forearms: ["forearms"], Abs: ["abs"],
  Obliques: ["obliques"], Quads: ["quads"], Hamstrings: ["hamstrings"], Glutes: ["glutes"], "Hip abductors": ["glutes"],
  Calves: ["calves"], "Hip flexors": ["quads"],
};
