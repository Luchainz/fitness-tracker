// Runs (owner, Dec 12): record a run outside with GPS (miles, pace, splits; no map) or on a treadmill (stopwatch,
// laps, speed). A run in progress lives under its own key so a refresh or a locked phone doesn't lose it; a finished
// run is saved to Data.runs and gets its own summary page (/run/<id>).
import type { Data, Run, RunPoint } from "./types";

const LIVE_KEY = "giddit:run-live";

export type LiveRun = {
  kind: "outdoor" | "treadmill";
  startedAt: number;
  elapsedMs: number; // counted time before the current stretch
  runningSince?: number; // set while the clock runs
  points: RunPoint[]; // outdoor: GPS fixes [lat, lng, ms since start, altitude?]
  laps: { ms: number; miles: number }[]; // where each lap ended (time and distance so far)
  tmMiles: number; // treadmill: distance from the speed setting, up to the last change
  tmSince?: number; // treadmill: elapsed ms when tmMiles was last brought up to date
  mph: number; // treadmill speed
  incline: number; // treadmill incline %
};

export function loadLive(): LiveRun | null {
  try { const s = localStorage.getItem(LIVE_KEY); return s ? (JSON.parse(s) as LiveRun) : null; } catch { return null; }
}
export function saveLive(r: LiveRun | null) {
  try { if (r) localStorage.setItem(LIVE_KEY, JSON.stringify(r)); else localStorage.removeItem(LIVE_KEY); } catch { /* full or private mode */ }
}
export function newLive(kind: LiveRun["kind"]): LiveRun {
  return { kind, startedAt: Date.now(), elapsedMs: 0, runningSince: Date.now(), points: [], laps: [], tmMiles: 0, tmSince: 0, mph: 6, incline: 1 };
}

export const elapsed = (r: LiveRun, now = Date.now()) => r.elapsedMs + (r.runningSince ? now - r.runningSince : 0);

/** Miles between two points (haversine). */
export function hav(a: [number, number], b: [number, number]) {
  const R = 3958.8, rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function pathMiles(p: RunPoint[]) {
  let m = 0;
  for (let i = 1; i < p.length; i++) m += hav([p[i - 1][0], p[i - 1][1]], [p[i][0], p[i][1]]);
  return m;
}

/** Keep a GPS fix only if it's accurate enough and actually moved (stops the line wobbling while you stand still). */
export function acceptFix(r: LiveRun, lat: number, lng: number, acc: number) {
  if (acc > 35) return false;
  const last = r.points[r.points.length - 1];
  if (!last) return true;
  const d = hav([last[0], last[1]], [lat, lng]) * 1609.34; // metres
  return d >= Math.max(4, acc / 3) && d < 200; // a 200 m jump between fixes is a GPS glitch, not a sprint
}

export function treadmillMiles(r: LiveRun, now = Date.now()) {
  const e = elapsed(r, now);
  return r.tmMiles + (r.mph * Math.max(0, e - (r.tmSince ?? 0))) / 3600000;
}

export const liveMiles = (r: LiveRun, now = Date.now()) => (r.kind === "outdoor" ? pathMiles(r.points) : treadmillMiles(r, now));

export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`;
}

/** Minutes per mile as 8'21". */
export function pace(ms: number, miles: number) {
  if (miles < 0.02 || ms <= 0) return "–'––\"";
  const secs = Math.round(ms / 1000 / miles);
  if (secs > 60 * 60) return "–'––\"";
  return `${Math.floor(secs / 60)}'${String(secs % 60).padStart(2, "0")}"`;
}

/** About 0.63 kcal per pound per mile running (a common rule of thumb). */
export const runKcal = (miles: number, lb: number | null) => Math.round(miles * 0.63 * (lb ?? 170));

export function elevationGainFt(p: RunPoint[]) {
  let gain = 0, last: number | null = null;
  for (const x of p) {
    const a = x[3];
    if (a === undefined || a === null) continue;
    if (last !== null && a - last > 1) gain += a - last; // ignore sub-metre noise
    if (last === null || Math.abs(a - last) > 1) last = a;
  }
  return Math.round(gain * 3.281);
}

/** Time for each whole mile (and the last part), from the GPS path or the laps. */
export function splits(run: Run): { label: string; ms: number; miles: number }[] {
  const out: { label: string; ms: number; miles: number }[] = [];
  const p = run.points ?? [];
  if (p.length > 1) {
    let dist = 0, next = 1, lastT = 0;
    for (let i = 1; i < p.length; i++) {
      const seg = hav([p[i - 1][0], p[i - 1][1]], [p[i][0], p[i][1]]);
      while (dist + seg >= next && seg > 0) {
        const f = (next - dist) / seg;
        const t = p[i - 1][2] + (p[i][2] - p[i - 1][2]) * f;
        out.push({ label: `Mile ${next}`, ms: t - lastT, miles: 1 });
        lastT = t; next++;
      }
      dist += seg;
    }
    const rest = dist - (next - 1);
    if (rest > 0.05) out.push({ label: `${rest.toFixed(2)} mi`, ms: run.ms - lastT, miles: rest });
    return out;
  }
  // Treadmill: split evenly by the average pace (no GPS), whole miles then the rest.
  const per = run.miles > 0 ? run.ms / run.miles : 0;
  for (let i = 1; i <= Math.floor(run.miles); i++) out.push({ label: `Mile ${i}`, ms: per, miles: 1 });
  const rest = run.miles - Math.floor(run.miles);
  if (rest > 0.05) out.push({ label: `${rest.toFixed(2)} mi`, ms: per * rest, miles: rest });
  return out;
}

export function runName(at: number, kind: Run["kind"]) {
  const d = new Date(at);
  const day = d.toLocaleDateString(undefined, { weekday: "long" });
  const h = d.getHours();
  const part = h < 5 ? "Night" : h < 12 ? "Morning" : h < 17 ? "Afternoon" : h < 21 ? "Evening" : "Night";
  return `${day} ${part} ${kind === "treadmill" ? "Treadmill Run" : "Run"}`;
}

export function finishLive(r: LiveRun, lb: number | null, id: string, milesOverride?: number): Run {
  const now = Date.now();
  const ms = elapsed(r, now);
  const miles = milesOverride ?? liveMiles(r, now);
  return {
    id, kind: r.kind, startedAt: r.startedAt, ms, miles: Math.round(miles * 100) / 100,
    kcal: runKcal(miles, lb), name: runName(r.startedAt, r.kind),
    laps: r.laps, points: r.kind === "outdoor" ? r.points : undefined,
    elevFt: r.kind === "outdoor" ? elevationGainFt(r.points) : undefined,
    mph: r.kind === "treadmill" ? r.mph : undefined, incline: r.kind === "treadmill" ? r.incline : undefined,
  };
}

export const runsOf = (d: Data) => [...(d.runs ?? [])].sort((a, b) => b.startedAt - a.startedAt);

export function weekMiles(d: Data, now = new Date()) {
  const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // Monday
  return (d.runs ?? []).filter((r) => r.startedAt >= start.getTime()).reduce((s, r) => s + r.miles, 0);
}
