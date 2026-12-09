"use client";

import { useId, useState } from "react";
import { BACK, BODY, FRONT, GROUPS_FOR, NAMES, warp } from "@/lib/bodymap";
import { update } from "@/lib/store";

// Muscles worked card (3.3): front and back figures, main muscle red with a glow, helpers orange, the rest grey.
// Male / Female swaps the shape and is remembered. Tap a legend chip to light up only that muscle.
const MIRROR = "matrix(-1 0 0 1 200 0)";

export function MuscleMap({
  main, helpers, equipment, body,
}: {
  main: string | null; // tidy muscle names (src/lib/muscles.ts)
  helpers: string[];
  equipment: string;
  body: "male" | "female";
}) {
  const [focus, setFocus] = useState<string | null>(null);
  const uid = useId().replace(/:/g, "");
  const fem = body === "female";
  const mainShown = main && (!focus || focus === main) ? GROUPS_FOR[main] ?? [] : [];
  const helpShown = helpers.filter((h) => !focus || focus === h).flatMap((h) => GROUPS_FOR[h] ?? []);
  const legend = [...(main ? [{ name: main, isMain: true }] : []), ...helpers.map((h) => ({ name: h, isMain: false }))]
    .filter((l) => GROUPS_FOR[l.name]);

  const look = (g: string) =>
    mainShown.includes(g)
      ? { fill: `url(#${uid}m)`, stroke: "#8E1E0E", filter: `url(#${uid}g)`, fs: "rgba(120,20,5,.45)" }
      : helpShown.includes(g)
        ? { fill: `url(#${uid}s)`, stroke: "#B0603A", filter: undefined, fs: "rgba(140,60,20,.35)" }
        : g === "knee"
          ? { fill: "#B5B9B4", stroke: "#6A6F69", filter: undefined, fs: "none" }
          : { fill: `url(#${uid}i)`, stroke: "#6A6F69", filter: undefined, fs: "rgba(60,64,60,.35)" };

  const lit = (list: [string, string, string][]) =>
    [...new Set(list.map(([g]) => g).filter((g) => mainShown.includes(g) || helpShown.includes(g)).map((g) => NAMES[g]?.toLowerCase()))].filter(Boolean);

  const figure = (list: [string, string, string][], view: "front" | "back", extra: string) => {
    const names = lit(list);
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flex: 1, minWidth: 0 }}>
        <svg viewBox="0 0 200 420" style={{ width: "100%", maxWidth: 148, height: "auto" }} role="img"
          aria-label={`${fem ? "Female" : "Male"} body from the ${view}${names.length ? `, ${names.join(", ")} highlighted` : ", nothing highlighted on this side"}`}>
          {view === "front" && (
            <defs>
              <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8E928D" /><stop offset=".5" stopColor="#C9CCC7" /><stop offset="1" stopColor="#8E928D" /></linearGradient>
              <linearGradient id={`${uid}i`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#DDE0DB" /><stop offset="1" stopColor="#A3A7A1" /></linearGradient>
              <linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FF8A5C" /><stop offset="1" stopColor="#D42E17" /></linearGradient>
              <linearGradient id={`${uid}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFD0B0" /><stop offset="1" stopColor="#F08A5C" /></linearGradient>
              <filter id={`${uid}g`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            </defs>
          )}
          <path d={warp(BODY, fem)} fill={`url(#${uid}b)`} stroke="#555A54" strokeWidth="1" />
          <path d={warp(BODY, fem)} transform={MIRROR} fill={`url(#${uid}b)`} stroke="#555A54" strokeWidth="1" />
          <ellipse cx="100" cy="32" rx={fem ? 15 : 17} ry={fem ? 21 : 23} fill={`url(#${uid}i)`} stroke="#555A54" strokeWidth="1" />
          {list.map(([g, d, f]) => {
            const l = look(g);
            const wd = warp(d, fem);
            const wf = f ? warp(f, fem) : "";
            return [undefined, MIRROR].map((tf) => (
              <g key={`${g}${tf ?? ""}`} transform={tf}>
                <path d={wd} fill={l.fill} stroke={l.stroke} strokeWidth=".8" filter={l.filter} />
                {wf && <path d={wf} fill="none" stroke={l.fs} strokeWidth=".6" strokeLinecap="round" />}
              </g>
            ));
          })}
          <path d={extra} fill="none" stroke="#6A6F69" strokeWidth=".8" />
        </svg>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".08em", color: "#B9BDB8" }}>{view.toUpperCase()}</span>
      </div>
    );
  };

  return (
    <section className="card">
      <div className="between">
        <span className="card-title">Muscles worked</span>
        <div className="seg" role="group" aria-label="Body shape" style={{ background: "var(--surface-2)" }}>
          {(["male", "female"] as const).map((b) => (
            <button key={b} className={body === b ? "on" : ""} aria-pressed={body === b} onClick={() => update((d) => { d.mapBody = b; })}>
              {b === "male" ? "Male" : "Female"}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", gap: 4, borderRadius: 16, padding: "12px 6px 8px", background: "radial-gradient(ellipse at 50% 35%, #4E534E 0%, #2E322E 70%, #252825 100%)" }}>
        {figure(FRONT, "front", "M100,80 L100,120")}
        {figure(BACK, "back", "M100,142 L100,214")}
      </div>
      {legend.length > 0 && (
        <div className="chips" style={{ gap: 6 }}>
          {legend.map((l) => (
            <button key={l.name} className="chip" style={{ height: 32, padding: "0 10px", borderColor: focus === l.name ? "var(--text)" : undefined, background: focus === l.name ? "var(--border)" : "transparent", color: "var(--text)" }}
              aria-pressed={focus === l.name} onClick={() => setFocus(focus === l.name ? null : l.name)}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: l.isMain ? "#E8482A" : "#F5A57A" }} />
              {l.name}{l.isMain ? " (main)" : ""}
            </button>
          ))}
        </div>
      )}
      <span className="small muted">
        {focus ? `Showing only ${focus.toLowerCase()}. Tap it again to see all.` : "Red = main muscle, orange = helpers. Tap a name to see just that one."} Equipment: {equipment.toLowerCase()}.
      </span>
    </section>
  );
}
