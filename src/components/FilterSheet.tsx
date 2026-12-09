"use client";

// Filter workouts (owner, Dec 9): one Filter button instead of rows of small chips you have to scroll sideways.
// A sheet of big checkboxes in groups (Category, Body part, Goal, Time, Equipment, Low impact), each with
// Select all / Clear, plus Clear all and "Show N workouts". Inside a group a workout needs any ticked box;
// across groups it needs every group.
import { useState } from "react";
import { CATEGORIES, GOAL_FILTERS, plan, type CategoryKey, type Fit, type LibWorkout } from "@/lib/library";
import { PARTS, workoutsFor } from "@/lib/parts";
import type { BodyPart } from "@/lib/types";

export type Sel = {
  cats: CategoryKey[]; parts: BodyPart[]; goals: string[];
  time: ("short" | "mid" | "long")[]; gear: ("none" | "home" | "gym")[]; low: boolean;
};
export const NO_SEL: Sel = { cats: [], parts: [], goals: [], time: [], gear: [], low: false };

const TIMES: [Sel["time"][number], string][] = [["short", "25 min or less"], ["mid", "30–45 min"], ["long", "45+ min"]];
const GEARS: [Sel["gear"][number], string][] = [["none", "No equipment"], ["home", "At home"], ["gym", "Full gym"]];

export function selCount(s: Sel) {
  return s.cats.length + s.parts.length + s.goals.length + s.time.length + s.gear.length + (s.low ? 1 : 0);
}

/** The workouts that pass every group of the filter. */
export function applySel(list: LibWorkout[], s: Sel, fit: Fit): LibWorkout[] {
  const partSets = s.parts.map((p) => new Set(workoutsFor(p, fit).map((w) => w.key)));
  const goalCats = new Set(GOAL_FILTERS.filter((g) => s.goals.includes(g.key)).flatMap((g) => g.cats));
  return list.filter((w) => {
    if (s.cats.length && !s.cats.includes(w.cat)) return false;
    if (partSets.length && !partSets.some((ps) => ps.has(w.key))) return false;
    if (s.goals.length && !goalCats.has(w.cat)) return false;
    if (s.low && w.impact !== "low") return false;
    if (s.gear.length && !s.gear.some((g) => (g === "none" ? w.gear === "none" : g === "home" ? w.gear !== "gym" : w.gear === "gym"))) return false;
    if (s.time.length) {
      const m = plan(w, fit).minutes;
      if (!s.time.some((t) => (t === "short" ? m <= 25 : t === "mid" ? m > 25 && m <= 45 : m > 45))) return false;
    }
    return true;
  });
}

/** Short labels for what's ticked, for the removable chips under the Filter button. */
export function selLabels(s: Sel): { label: string; remove: (s: Sel) => Sel }[] {
  return [
    ...s.cats.map((k) => ({ label: CATEGORIES.find((c) => c.key === k)!.name, remove: (x: Sel) => ({ ...x, cats: x.cats.filter((y) => y !== k) }) })),
    ...s.parts.map((k) => ({ label: k, remove: (x: Sel) => ({ ...x, parts: x.parts.filter((y) => y !== k) }) })),
    ...s.goals.map((k) => ({ label: GOAL_FILTERS.find((g) => g.key === k)!.label, remove: (x: Sel) => ({ ...x, goals: x.goals.filter((y) => y !== k) }) })),
    ...s.time.map((k) => ({ label: TIMES.find((t) => t[0] === k)![1], remove: (x: Sel) => ({ ...x, time: x.time.filter((y) => y !== k) }) })),
    ...s.gear.map((k) => ({ label: GEARS.find((t) => t[0] === k)![1], remove: (x: Sel) => ({ ...x, gear: x.gear.filter((y) => y !== k) }) })),
    ...(s.low ? [{ label: "Low impact", remove: (x: Sel) => ({ ...x, low: false }) }] : []),
  ];
}

export function FilterSheet({ sel, base, fit, hide = [], onApply, onClose }: {
  sel: Sel; base: LibWorkout[]; fit: Fit; hide?: ("cats" | "parts")[];
  onApply: (s: Sel) => void; onClose: () => void;
}) {
  const [s, setS] = useState<Sel>(sel);
  const n = applySel(base, s, fit).length;
  const toggle = <K extends "cats" | "parts" | "goals" | "time" | "gear">(k: K, v: Sel[K][number]) =>
    setS((x) => ({ ...x, [k]: (x[k] as string[]).includes(v as string) ? (x[k] as string[]).filter((y) => y !== v) : [...(x[k] as string[]), v] }));

  const group = <K extends "cats" | "parts" | "goals" | "time" | "gear">(k: K, title: string, opts: [Sel[K][number], string][]) => (
    <section className="stack-sm" aria-label={title}>
      <div className="between">
        <b>{title}</b>
        <span className="row" style={{ gap: 14 }}>
          <button className="link small" onClick={() => setS((x) => ({ ...x, [k]: opts.map((o) => o[0]) }))}>Select all</button>
          <button className="link small" style={{ color: "var(--text-muted)" }} onClick={() => setS((x) => ({ ...x, [k]: [] }))}>Clear</button>
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {opts.map(([v, label]) => {
          const on = (s[k] as string[]).includes(v as string);
          return (
            <label key={String(v)} className="row" style={{ gap: 10, minHeight: 48, padding: "0 12px", borderRadius: 12, border: `1px solid ${on ? "var(--accent)" : "var(--border)"}`, background: on ? "var(--accent-soft-bg)" : "var(--tabbar)", cursor: "pointer" }}>
              <input type="checkbox" checked={on} onChange={() => toggle(k, v)} style={{ width: 20, height: 20, accentColor: "var(--accent)", flex: "none" }} />
              <span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span>
            </label>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Filter workouts" onClick={(e) => e.stopPropagation()} style={{ paddingBottom: 0 }}>
        <div className="between">
          <h2 className="title" style={{ fontSize: 22, margin: 0 }}>Filter</h2>
          <button className="link" onClick={() => setS(NO_SEL)}>Clear all</button>
        </div>
        {!hide.includes("cats") && group("cats", "Category", CATEGORIES.map((c) => [c.key, c.name]))}
        {!hide.includes("parts") && group("parts", "Body part", PARTS.map((p) => [p.part, p.part]))}
        {group("goals", "Goal", GOAL_FILTERS.map((g) => [g.key, g.label]))}
        {group("time", "Time", TIMES)}
        {group("gear", "Equipment", GEARS)}
        <label className="row" style={{ gap: 10, minHeight: 48, padding: "0 12px", borderRadius: 12, border: `1px solid ${s.low ? "var(--accent)" : "var(--border)"}`, background: s.low ? "var(--accent-soft-bg)" : "var(--tabbar)" }}>
          <input type="checkbox" checked={s.low} onChange={() => setS((x) => ({ ...x, low: !x.low }))} style={{ width: 20, height: 20, accentColor: "var(--accent)" }} />
          <span style={{ fontSize: 15, fontWeight: 600 }}>Low impact only <span className="small muted">(no jumping or running)</span></span>
        </label>
        <div style={{ position: "sticky", bottom: 0, background: "var(--surface)", padding: "12px 0 calc(16px + env(safe-area-inset-bottom))", display: "flex", gap: 10 }}>
          <button className="btn grow" onClick={onClose}>Cancel</button>
          <button className="btn primary grow" onClick={() => onApply(s)} disabled={n === 0}>{n === 0 ? "No workouts match" : `Show ${n} workout${n === 1 ? "" : "s"}`}</button>
        </div>
      </div>
    </div>
  );
}
