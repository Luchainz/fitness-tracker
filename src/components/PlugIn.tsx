"use client";

import { useState } from "react";
import { shortDate, todayKey } from "@/lib/dates";
import { READY_MADE, routineParts } from "@/lib/routines";
import type { Block, Data } from "@/lib/types";
import { copyBlocks, plugInLabel, sortedWorkouts } from "@/lib/workouts";

// Plug in a block (3.2, v5): Ready-made · My routines · A past date. Each row: name, a badge, what's in it, + Plug in.
// Whatever is plugged in is a copy, fully editable, and never changes where it came from.
type Tab = "ready" | "routines" | "past";

export function PlugIn({ d, onPlug }: { d: Data; onPlug: (blocks: Block[]) => void }) {
  const routines = Object.values(d.routines).sort((a, b) => b.createdAt - a.createdAt);
  const finished = sortedWorkouts(d).filter((w) => w.status === "completed" || w.status === "incomplete");
  const lastDay = finished.length ? finished[finished.length - 1].date : todayKey();
  const [tab, setTab] = useState<Tab>("ready");
  const [day, setDay] = useState(lastDay);
  const [done, setDone] = useState<string | null>(null);
  const dayWorkouts = finished.filter((w) => w.date === day);

  const plug = (key: string, blocks: Block[]) => {
    onPlug(blocks);
    setDone(key);
    window.setTimeout(() => setDone((k) => (k === key ? null : k)), 1600);
  };
  const Row = ({ k, name, badge, what, blocks }: { k: string; name: string; badge: [string, string]; what: string; blocks: () => Block[] }) => (
    <div className="list-row" style={{ alignItems: "flex-start" }}>
      <div className="grow stack-sm" style={{ gap: 3 }}>
        <span className="row wrap" style={{ gap: 6 }}>
          <b>{name}</b>
          <span className={`tag ${badge[1]}`}>{badge[0]}</span>
        </span>
        <span className="small muted">{what}</span>
      </div>
      <button className="link" style={{ paddingTop: 2, whiteSpace: "nowrap" }} onClick={() => plug(k, blocks())}>
        {done === k ? "Added ✓" : "+ Plug in"}
      </button>
    </div>
  );

  return (
    <div className="stack-sm">
      <span className="small muted">or plug in a block</span>
      <div className="seg" role="tablist" aria-label="Plug in from" style={{ alignSelf: "flex-start", background: "var(--surface-2)" }}>
        {([["ready", "Ready-made"], ["routines", "My routines"], ["past", "A past date"]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      <div className="stack-sm" style={{ gap: 0 }}>
        {tab === "ready" &&
          READY_MADE.map((r) => (
            <Row key={r.key} k={`r:${r.key}`} name={r.name} badge={["Ready-made", "green"]} what={r.what} blocks={() => [{ ...r.make(), from: r.name }]} />
          ))}
        {tab === "routines" && (
          routines.length === 0
            ? <span className="small muted" style={{ padding: "8px 0" }}>No routines yet. Build a workout, then press Save as routine.</span>
            : routines.map((r) => (
              <Row key={r.id} k={`m:${r.id}`} name={r.name} badge={["Routine", "blue"]}
                what={`${routineParts(r)} · ${r.blocks.reduce((n, b) => n + b.exercises.length, 0)} exercises`}
                blocks={() => copyBlocks(r.blocks, r.name)} />
            ))
        )}
        {tab === "past" && (
          <>
            <label className="row" style={{ padding: "6px 0" }}>
              <span className="small muted">Day</span>
              <input className="input sm grow" type="date" value={day} max={todayKey()} onChange={(e) => e.target.value && setDay(e.target.value)} />
            </label>
            {dayWorkouts.length === 0 && <span className="small muted" style={{ padding: "6px 0" }}>No finished workout on {shortDate(day)}.</span>}
            {dayWorkouts.flatMap((w) =>
              w.blocks.filter((b) => b.exercises.length).map((b) => (
                <Row key={`${w.id}:${b.uid}`} k={`p:${w.id}:${b.uid}`} name={`${b.part} · ${shortDate(w.date)}${b.partner ? ` · with ${b.partner.name}` : ""}`} badge={["Past day", "orange"]}
                  what={b.exercises.map((e) => e.name).join(", ")} blocks={() => copyBlocks([b], plugInLabel(w))} />
              )),
            )}
          </>
        )}
      </div>
    </div>
  );
}
