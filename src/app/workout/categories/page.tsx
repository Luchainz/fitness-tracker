"use client";

// Show all (owner, Dec 12): every category and every body part on one screen, the same cards as the Workouts rows,
// laid out in a grid (2 across on a phone, 4 on a tablet or computer). Tap one to open its workouts.
import { BackButton, Screen } from "@/components/Chrome";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { exerciseCount, muscle, partInfo, partsIn, type PartName } from "@/lib/parts";
import { MoveBook } from "@/components/PartShelf";
import { allExercises } from "@/lib/workouts";
import { PART_GROUPS, TONES, toneOf } from "@/components/BodyFigure";
import { BodyPair } from "@/components/BodyPair";
import type { Data, Exercise } from "@/lib/types";

// Muscle groups first (owner, Dec 15): Upper body, Abs & core, Lower body, Full body. Then the 12 areas a complete
// strength routine covers: chest, back, shoulders and arms (biceps, triceps, forearms) up top, abs & deep core,
// quads, hamstrings, glutes and calves below. Full body opens every area. "All of …" opens the whole group.
const INSIDE: Record<string, string[]> = {
  "Upper body": ["Chest", "Back", "Shoulders", "Arms"],
  Arms: ["Biceps", "Triceps", "Forearms"],
  "Lower body": ["Quads", "Hamstrings", "Glutes", "Calves"],
  "Full body": ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Forearms", "Core", "Quads", "Hamstrings", "Glutes", "Calves"],
};
const TOP = ["Upper body", "Core", "Lower body", "Full body"];
const UP: Record<string, string> = { Arms: "Upper body" };
// Display names and the drawing each card uses (Glutes here lights the glutes alone: hamstrings have their own card).
const NAME: Record<string, string> = { Core: "Abs & core" };
const FIG: Record<string, string> = { Glutes: "Glutes alone" };
const label = (n: string) => NAME[n] ?? n;
const figOf = (n: string) => FIG[n] ?? n;
/** Where a card goes: a group opens its areas, a muscle opens its moves, a body part opens its book. */
function hrefOf(n: string, from?: string) {
  if (INSIDE[n]) return `/workout/categories?g=${encodeURIComponent(n)}`;
  return `/workout/categories?m=${encodeURIComponent(n)}${from ? `&from=${encodeURIComponent(from)}` : ""}`;
}
const countOf = (d: Data, n: string) => { const m = muscle(n); return m ? allExercises(d).filter(m.has).length : exerciseCount(n as PartName); };
// One moves page for every area (owner, Dec 15: one way to show the same thing): a muscle (Biceps), a body part
// (Chest) or a whole group (All upper body) all open here with their moves; ready-made workouts live in Find a workout.
const LINE: Record<string, string> = {
  Core: "Abs and deep core: they brace your spine.", Back: "Upper, mid and lower back: rows and pulls.",
  Shoulders: "Front, side and rear delts: presses and raises.", Chest: "Pushing: presses, push-ups and flys.",
};
const UPPER = new Set(["Chest", "Back", "Shoulders", "Arms"]);
type Area = { name: string; line: string; has: (e: Exercise) => boolean; up: string };
/** Moves whose main job is this area first (owner, Dec 15 walkthrough: a glutes list should open on hip thrusts
 *  and bridges, not squats), then the big moves that also work it. */
function sortArea(list: Exercise[], n: string): Exercise[] {
  const main = (e: Exercise) => (n === "Glutes" ? e.body_part === "Glutes" : (e.target ?? "").toLowerCase() === n.toLowerCase());
  return [...list.filter(main), ...list.filter((e) => !main(e))];
}
function areaFor(n: string): Area | undefined {
  const m = muscle(n);
  if (m) return { name: m.name, line: m.line, has: m.has, up: m.part === "Arms" ? "Arms" : "Lower body" };
  if (n === "Upper body" || n === "Lower body" || n === "Arms") return { name: `All ${n.toLowerCase()}`, line: `The best exercises for each area. Search for the rest.`, has: (e) => (partsIn(n as PartName) as readonly string[]).includes(e.body_part), up: n === "Arms" ? "Arms" : n };
  const p = partInfo(n);
  if (!p || !["Chest", "Back", "Shoulders", "Core"].includes(n)) return undefined;
  return { name: label(n), line: LINE[n] ?? p.line, has: (e) => e.body_part === n, up: UPPER.has(n) ? "Upper body" : "" };
}

// Tall cards, 2 per row (owner, Dec 15, picked look B). Same front + back drawing as every list row and the
// exercise page (owner: "it all stays the same throughout the entire site"), zoomed to the area, in its group colour.
function litOf(part: string) {
  const g = PART_GROUPS[part] ?? {};
  return Object.fromEntries([...(g.front ?? []), ...(g.back ?? [])].map((x) => [x, 1]));
}
function Fig({ part, fem }: { part: string; fem: boolean }) {
  return <span className="bt-fig bt-pair"><BodyPair lit={litOf(part)} tone={toneOf(part)} female={fem} size="sm" label="" /></span>;
}
function Tile({ name, href, fem, n, label: shown }: { name: string; href: string; fem: boolean; n: number; label?: string }) {
  return (
    <Link href={href} className="bt-tall" style={{ "--tone": TONES[toneOf(figOf(name))].lo } as React.CSSProperties}>
      <Fig part={figOf(name)} fem={fem} />
      <span className="bt-cap"><b>{shown ?? label(name)}</b><small>{n} exercises</small></span>
    </Link>
  );
}

export default function AllCategories() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const sp = useSearchParams();
  const g = sp.get("g");
  const group = g && INSIDE[g] ? g : null;
  const m = areaFor(sp.get("m") ?? "");
  const from = sp.get("from");
  const fem = d.mapBody === "female";
  const items = group ? INSIDE[group] : TOP;
  const all = group && group !== "Full body" ? group : null;
  const back = m ? (from && INSIDE[from] ? hrefOf(from) : m.up ? hrefOf(m.up) : "/workout/categories") : group ? (UP[group] ? hrefOf(UP[group]) : "/workout/categories") : "/workout";
  return (
    <>
      <div className="head">
        <BackButton href={back} label={m || group ? "Back" : "Back to Workouts"} />
        <div className="grow"><span className="label">Build my own</span><h1 className="title">{m ? m.name : group ?? "Pick a muscle group"}</h1></div>
      </div>
      {m ? (
        <>
          {/* BodyPair (one layout, Dec 15): front and back, this area lit in its group colour. */}
          {(() => { const k = figOf(sp.get("m")!); return <BodyPair lit={litOf(k)} tone={toneOf(k)} female={fem} size="md" />; })()}
          <p className="small muted" style={{ margin: 0 }}>{m.line}</p>
          <MoveBook d={d} pool={sortArea(allExercises(d).filter(m.has), sp.get("m")!)} label={m.name}
            groups={INSIDE[sp.get("m")!] ? INSIDE[sp.get("m")!].flatMap((a) => (a === "Arms" ? INSIDE.Arms : [a])).map((a) => {
              const am = areaFor(a);
              return { label: label(a), pool: am ? sortArea(allExercises(d).filter(am.has), a) : [], href: hrefOf(a, sp.get("m")!) };
            }).filter((x) => x.pool.length) : undefined} />
        </>
      ) : (
        <>
          <div className="bt-list">
            {/* "All …" first in every group (owner, Dec 15): the one most people tap first. */}
            {all && <Tile name={all} label={`All ${all.toLowerCase()}`} n={countOf(d, all)} fem={fem} href={`/workout/categories?m=${encodeURIComponent(all)}`} />}
            {items.map((n) => <Tile key={n} name={n} n={countOf(d, n)} fem={fem} href={hrefOf(n, group ?? undefined)} />)}
          </div>
        </>
      )}
    </>
  );
}
