"use client";

// BodyPair (owner, Dec 15, "one layout" plan): front and back side by side, same size, on a pale panel. The body is
// shaded grey; worked muscles fill in their GROUP colour (upper red-orange, core gold, lower blue, full body lime).
// A muscle worked a lot is full colour, a little is lighter. One drawing for exercise pages, area cards, Activity's
// body graph, Muscles worked and (if picked) list rows, where `crop` zooms to the worked region.
import { useId } from "react";
import { BACK, BODY, FRONT, warp } from "@/lib/bodymap";
import { TONES, type Tone } from "./BodyFigure";

const MIRROR = "matrix(-1 0 0 1 200 0)";
const CORE = new Set(["abs", "obliques"]);
const LOWER = new Set(["quads", "adductors", "calves", "hamstrings", "glutes"]);
/** The group a drawn muscle belongs to. */
export const toneOfGroup = (g: string): Tone => (CORE.has(g) ? "core" : LOWER.has(g) ? "lower" : "upper");

// Where each drawn muscle sits, top to bottom (in the 0–420 drawing), for crops.
const SPAN: Record<string, [number, number]> = {
  traps: [55, 120], shoulders: [70, 120], chest: [75, 125], biceps: [110, 175], triceps: [105, 175], forearms: [160, 235],
  abs: [118, 215], obliques: [118, 205], lats: [95, 185], lowerback: [145, 210], glutes: [195, 250],
  quads: [200, 305], adductors: [220, 290], hamstrings: [240, 305], calves: [300, 395],
};

export type Lit = Record<string, number>; // drawn muscle id → how much it worked, 0–1

function Side({ list, lit, female, tone, uid, view, box }: { list: [string, string, string][]; lit: Lit; female: boolean; tone?: Tone; uid: string; view: "front" | "back"; box: string }) {
  return (
    <svg viewBox={box} className="bp-fig" aria-hidden preserveAspectRatio="xMidYMin meet">
      {[undefined, MIRROR].map((tf) => <path key={tf ?? "r"} d={warp(BODY, female)} transform={tf} fill={`url(#${uid}b)`} stroke="#6A6F69" strokeWidth="1" />)}
      <ellipse cx="100" cy="32" rx={female ? 15 : 17} ry={female ? 21 : 23} fill={`url(#${uid}i)`} stroke="#6A6F69" strokeWidth="1" />
      {list.map(([g, d, f]) => {
        const lv = lit[g] ?? 0;
        const t = tone ?? toneOfGroup(g);
        return [undefined, MIRROR].map((tf) => (
          <g key={view + g + (tf ?? "")} transform={tf}>
            <path d={warp(d, female)} fill={lv >= 1 ? `url(#${uid}${t})` : lv ? TONES[t].hi : g === "knee" ? "#BFC2BE" : `url(#${uid}i)`} fillOpacity={lv >= 1 || !lv ? 1 : 0.3 + 0.55 * lv}
              stroke={lv ? TONES[t].edge : "#7A7F79"} strokeWidth=".8" />
            {f && <path d={warp(f, female)} fill="none" stroke={lv ? "rgba(0,0,0,.28)" : "rgba(60,64,60,.32)"} strokeWidth=".6" strokeLinecap="round" />}
          </g>
        ));
      })}
    </svg>
  );
}

export function BodyPair({ lit, female = false, tone, crop = false, size = "md", label }: {
  lit: Lit; female?: boolean; tone?: Tone; crop?: boolean; size?: "xs" | "sm" | "md" | "lg"; label?: string;
}) {
  const uid = useId().replace(/:/g, "");
  // Crop to the worked region (with a little room), or the whole person.
  const on = Object.keys(lit).filter((g) => lit[g] > 0 && SPAN[g]);
  let box = "0 0 200 420";
  if (crop && on.length) {
    const top = Math.max(0, Math.min(...on.map((g) => SPAN[g][0])) - 18), bot = Math.min(420, Math.max(...on.map((g) => SPAN[g][1])) + 18);
    const h = Math.max(bot - top, 190), mid = (top + bot) / 2, y = Math.max(0, Math.min(420 - h, mid - h / 2));
    const w = 200; // the full width, so neither body is ever cut at the sides
    box = `${(100 - w / 2).toFixed(0)} ${y.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}`;
  }
  const front = FRONT.some(([g]) => lit[g]), back = BACK.some(([g]) => lit[g]);
  return (
    <span className={`bodypair ${size} ${crop ? "crop" : ""}`} {...(label === "" ? { "aria-hidden": true } : { role: "img", "aria-label": label ?? `Body from the front and back${on.length ? `, worked: ${on.join(", ")}` : ""}` })}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
        <defs>
          <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#A4A8A3" /><stop offset=".5" stopColor="#D6D9D4" /><stop offset="1" stopColor="#A4A8A3" /></linearGradient>
          <linearGradient id={`${uid}i`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E6E8E4" /><stop offset="1" stopColor="#B3B7B1" /></linearGradient>
          {(Object.keys(TONES) as Tone[]).map((t) => (
            <linearGradient key={t} id={`${uid}${t}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={TONES[t].hi} /><stop offset="1" stopColor={TONES[t].lo} /></linearGradient>
          ))}
        </defs>
      </svg>
      {/* In a crop, show only the side(s) that work; the whole pair otherwise. */}
      {(!crop || front || !back) && <Side list={FRONT} lit={lit} female={female} tone={tone} uid={uid} view="front" box={box} />}
      {(!crop || back) && <Side list={BACK} lit={lit} female={female} tone={tone} uid={uid} view="back" box={box} />}
    </span>
  );
}
