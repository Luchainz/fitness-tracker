"use client";

import { myRoutines } from "@/lib/mine";
import { useState } from "react";
import { shortDate } from "@/lib/dates";
import { READY_MADE, routineParts } from "@/lib/routines";
import type { Block, Data } from "@/lib/types";
import { copyBlocks, plugInLabel, sortedWorkouts } from "@/lib/workouts";

// Copy exercises into a new workout (3.2; was "Plug in a block", renamed Dec 9 by the owner): Starter sets ·
// My routines · Past workouts. Each row: name, a badge, what's in it, + Add these.
// Whatever is plugged in is a copy, fully editable, and never changes where it came from.
type Tab = "ready" | "routines" | "past";

export function PlugIn({ d, onPlug }: { d: Data; onPlug: (blocks: Block[]) => void }) {
  const routines = myRoutines(d).sort((a, b) => b.createdAt - a.createdAt);
  const finished = sortedWorkouts(d).filter((w) => w.status === "completed" || w.status === "incomplete");
  const [tab, setTab] = useState<Tab>("ready");
  const [done, setDone] = useState<string | null>(null);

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
        {done === k ? "Added ✓" : "+ Add these"}
      </button>
    </div>
  );

  return (
    <div className="stack-sm">
      <div className="seg" role="tablist" aria-label="Copy exercises from" style={{ alignSelf: "flex-start", background: "var(--surface-2)" }}>
        {([["ready", "Starter sets"], ["routines", "My routines"], ["past", "Past workouts"]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      <div className="stack-sm" style={{ gap: 0 }}>
        {tab === "ready" &&
          READY_MADE.map((r) => (
            <Row key={r.key} k={`r:${r.key}`} name={r.name} badge={["Starter set", "green"]} what={r.what} blocks={() => [{ ...r.make(), from: r.name }]} />
          ))}
        {tab === "routines" && (
          routines.length === 0
            ? <span className="small muted" style={{ padding: "8px 0" }}>None yet. Build a workout, then press Keep as my workout.</span>
            : routines.map((r) => (
              <Row key={r.id} k={`m:${r.id}`} name={r.name} badge={["Routine", "blue"]}
                what={`${routineParts(r)} · ${r.blocks.reduce((n, b) => n + b.exercises.length, 0)} exercises`}
                blocks={() => copyBlocks(r.blocks, r.name)} />
            ))
        )}
        {tab === "past" && (
          finished.length === 0
            ? <span className="small muted" style={{ padding: "8px 0" }}>No finished workouts yet.</span>
            : [...finished].reverse().slice(0, 15).map((w) => (
              <Row key={w.id} k={`p:${w.id}`} name={`${w.name || "Workout"} · ${shortDate(w.date)}`} badge={["Past workout", "orange"]}
                what={w.blocks.flatMap((b) => b.exercises.map((e) => e.name)).join(", ")} blocks={() => copyBlocks(w.blocks.filter((b) => b.exercises.length), plugInLabel(w))} />
            ))
        )}
      </div>
    </div>
  );
}
