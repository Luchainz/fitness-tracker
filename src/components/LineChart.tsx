"use client";

import { useRef, useState } from "react";
import { fromKey, MONTHS, shortDate } from "@/lib/dates";

// A small time chart (3.7 Progress, 3.11 Weight). One y-axis; a recessive dashed grid with the top and bottom
// values labelled; months along the bottom; 2px lines, 8px dots; a crosshair + tooltip on hover or tap.
// An optional second series is drawn dashed and neutral (a plan to compare against) and gets a legend.
export type Series = { label: string; points: { date: string; y: number }[]; dashed?: boolean; color?: string };

const W = 340, H = 170, L = 38, R = 12, T = 14, B = 26;
const day = (k: string) => fromKey(k).getTime() / 864e5;

export function LineChart({ series, unit, format = (n) => `${Math.round(n)}`, ariaLabel }: {
  series: Series[];
  unit: string;
  format?: (n: number) => string;
  ariaLabel: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null); // x in data days
  const all = series.flatMap((s) => s.points);
  if (all.length === 0) return null;
  let x0 = Math.min(...all.map((p) => day(p.date))), x1 = Math.max(...all.map((p) => day(p.date)));
  if (x1 - x0 < 6) { x0 -= 3; x1 += 3; }
  let y0 = Math.min(...all.map((p) => p.y)), y1 = Math.max(...all.map((p) => p.y));
  const pad = Math.max((y1 - y0) * 0.12, 1);
  y0 -= pad; y1 += pad;
  const sx = (d: number) => L + ((d - x0) / (x1 - x0)) * (W - L - R);
  const sy = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);

  // Month ticks: the 1st of each month in range (at most 6 labels).
  const ticks: { x: number; label: string }[] = [];
  const start = new Date(fromKey(all.reduce((a, p) => (p.date < a ? p.date : a), all[0].date)));
  start.setDate(1);
  for (let t = new Date(start); day(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-01`) <= x1; t.setMonth(t.getMonth() + 1)) {
    const k = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-01`;
    if (day(k) >= x0) ticks.push({ x: sx(day(k)), label: MONTHS[t.getMonth()].slice(0, 3) });
  }
  if (ticks.length === 0) ticks.push({ x: sx(x0), label: MONTHS[fromKey(all[0].date).getMonth()].slice(0, 3) });
  const step = Math.ceil(ticks.length / 6);

  // Hover: the nearest point of the main (first) series, plus the other series' value at that x.
  const main = series[0];
  const near = hover === null || main.points.length === 0 ? null
    : main.points.reduce((a, p) => (Math.abs(day(p.date) - hover) < Math.abs(day(a.date) - hover) ? p : a), main.points[0]);
  const valueAt = (s: Series, d: number) => {
    const pts = s.points;
    if (!pts.length) return null;
    if (d <= day(pts[0].date)) return pts[0].y;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (d <= day(b.date)) return a.y + ((b.y - a.y) * (d - day(a.date))) / (day(b.date) - day(a.date));
    }
    return pts[pts.length - 1].y;
  };
  const move = (clientX: number) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((clientX - r.left) / r.width) * W;
    setHover(x0 + ((Math.min(Math.max(px, L), W - R) - L) / (W - L - R)) * (x1 - x0));
  };

  const path = (s: Series) => s.points.map((p, i) => `${i ? "L" : "M"}${sx(day(p.date)).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
  const hx = near ? sx(day(near.date)) : 0;

  return (
    <div style={{ position: "relative" }}>
      {series.length > 1 && (
        <div className="legend" style={{ marginBottom: 6 }}>
          {series.map((s) => (
            <span key={s.label}>
              <svg width="18" height="8" aria-hidden style={{ marginRight: 6, verticalAlign: 1 }}>
                <line x1="0" y1="4" x2="18" y2="4" stroke={s.color ?? "var(--accent)"} strokeWidth="2" strokeDasharray={s.dashed ? "4 3" : undefined} />
              </svg>
              {s.label}
            </span>
          ))}
        </div>
      )}
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", touchAction: "pan-y" }}
        role="img" aria-label={ariaLabel}
        onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)} onPointerLeave={() => setHover(null)}>
        {[y0 + pad, y1 - pad].map((v, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="#2A312A" strokeDasharray="3 4" />
            <text x={L - 6} y={sy(v) + 4} textAnchor="end" fontSize="10" fill="var(--text-faint)">{format(v)}</text>
          </g>
        ))}
        {ticks.filter((_, i) => i % step === 0).map((t) => (
          <text key={t.label + t.x} x={t.x} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--text-faint)">{t.label}</text>
        ))}
        {series.slice(1).map((s) => (
          <path key={s.label} d={path(s)} fill="none" stroke={s.color ?? "#9AA396"} strokeWidth="2" strokeDasharray={s.dashed ? "5 4" : undefined} strokeLinejoin="round" />
        ))}
        <path d={path(main)} fill="none" stroke={main.color ?? "var(--accent)"} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {main.points.map((p) => (
          <circle key={p.date + p.y} cx={sx(day(p.date))} cy={sy(p.y)} r="4" fill={main.color ?? "var(--accent)"} stroke="var(--surface)" strokeWidth="2" />
        ))}
        {near && (
          <g pointerEvents="none">
            <line x1={hx} x2={hx} y1={T} y2={H - B} stroke="var(--text-faint)" strokeWidth="1" />
            <circle cx={hx} cy={sy(near.y)} r="5.5" fill={main.color ?? "var(--accent)"} stroke="var(--surface)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {near && (
        <div role="status" className="small" style={{
          position: "absolute", top: series.length > 1 ? 26 : 0, left: `${(hx / W) * 100}%`, transform: `translateX(${hx > W / 2 ? "-105%" : "5%"})`,
          background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: "6px 9px", pointerEvents: "none", whiteSpace: "nowrap",
        }}>
          <div className="muted">{shortDate(near.date)}</div>
          {series.map((s, i) => {
            const v = i === 0 ? near.y : valueAt(s, day(near.date));
            return v === null ? null : (
              <div key={s.label}><b>{format(v)} {unit}</b> <span className="muted">{s.label}</span></div>
            );
          })}
        </div>
      )}
    </div>
  );
}
