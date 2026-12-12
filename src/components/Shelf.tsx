"use client";

// Shelves (owner, Dec 10, from the music-app "New This Week / Recent Releases" rows): a bold title with ›, then
// big square cards you swipe sideways, name and a grey line under each. Used on the Workout tab.
import Link from "next/link";
import { PRESETS } from "@/lib/content/programs";
import type { CSSProperties, ReactNode } from "react";
import { CATEGORIES, category,  type Fit, type LibWorkout } from "@/lib/library";
import { todayKey } from "@/lib/dates";
import { ChevronRight } from "./Icons";
import { BodyFigure } from "./BodyFigure";
import { PARTS } from "@/lib/parts";
import { CategoryIcon } from "./CategoryIcons";
import { SHELVES, shelfFit, shelfList, type ShelfKey } from "@/lib/shelves";
import type { Data } from "@/lib/types";

export function Shelf({ title, href, children, line, top }: { title: string; href?: string; children: ReactNode; line?: string; top?: ReactNode }) {
  return (
    <section className="shelf">
      {href ? (
        <Link href={href} className="shelf-title">{title} <ChevronRight size={20} /></Link>
      ) : (
        <h2 className="shelf-title">{title}</h2>
      )}
      {line && <span className="small muted shelf-line">{line}</span>}
      {top}
      <div className="hscroll shelf-row">{children}</div>
    </section>
  );
}

export function ShelfCard({ w, sub }: { w: LibWorkout; fit?: Fit; sub?: string }) {
  const c = category(w.cat)!;
  return (
    <Link href={`/workout/browse/${w.key}`} className="shelf-card">
      <span className="shelf-art" style={{ "--from": c.from, "--to": c.to } as CSSProperties}>
        <span className="shelf-word">{SHORT[w.cat] ?? c.name}</span>
      </span>
      <span className="shelf-name">{w.name}</span>
      <span className="shelf-sub">{sub ?? [SHORT[w.cat] ?? c.name, ...cardTags(w)].join(" · ")}</span>
    </Link>
  );
}

export { weekNumber } from "@/lib/shelves";

const SHORT: Record<string, string> = { mobility: "Mobility", cross: "Cross", running: "Running" };

/** What's in it, for the line under a card (owner, Dec 10): "Gym · Legs · Core", "Yoga · Hips · Spine". */
export function cardTags(w: LibWorkout): string[] {
  const parts = (w.parts ?? []).filter((p) => p !== "Full body");
  const list = parts.length ? parts : w.parts?.includes("Full body") ? ["Full body"] : w.focus.split(/,\s*/).map((x) => x.trim());
  return [...new Set(list)].filter((x) => x && x.toLowerCase() !== category(w.cat)?.name.toLowerCase()).slice(0, 3);
}

/** The last card in a row (owner, Dec 12: "a show all button so they aren't all on the screen taking up space"). */
export function ShowAllCard({ href, n, sm = false }: { href: string; n: number; sm?: boolean }) {
  return (
    <Link href={href} className={`shelf-card show-all ${sm ? "sm" : ""}`} aria-label={`Show all ${n}`}>
      <span className="shelf-art all-art"><span className="all-txt">Show all</span><ChevronRight size={28} /></span>
    </Link>
  );
}

/** Same shuffle all day, a new one tomorrow (owner, Dec 12: categories can rotate). */
export function dailyShuffle<T>(list: T[], salt = 0): T[] {
  let seed = [...todayKey()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7 + salt);
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** One category card (owner, Dec 10): gradient square, emblem, its name big, how many workouts; name and line under. */
export function CategoryCard({ c }: { c: (typeof CATEGORIES)[number] }) {
  return (
    <Link href={`/workout/browse?c=${c.key}`} className="shelf-card">
      <span className="shelf-art" style={{ "--from": c.from, "--to": c.to } as CSSProperties}>
        <span className="shelf-icon"><CategoryIcon k={c.key} size={72} /></span>
        <span className="shelf-word sm">{c.name}</span>
      </span>
      <span className="shelf-name">{c.name}</span>
      <span className="shelf-sub">{c.line}</span>
    </Link>
  );
}

/** Categories row: 4 cards (a different 4 each day), then Show all. */
export function CategoryShelf({ limit = 4 }: { limit?: number }) {
  const list = dailyShuffle(CATEGORIES);
  return (
    <Shelf title="Categories" href="/workout/categories">
      {list.slice(0, limit).map((c) => <CategoryCard key={c.key} c={c} />)}
      {list.length > limit && <ShowAllCard href="/workout/categories" n={list.length} />}
    </Shelf>
  );
}

/** Categories on Workouts (owner, Dec 12): every category in one row, in a set order, Running among them like HIIT
 *  and Strength. No shuffle and no Show all here, so nothing goes missing. */
export function CategoryRow() {
  return (
    <Shelf title="Categories" href="/workout/categories">
      {CATEGORIES.map((c) => <CategoryCard key={c.key} c={c} />)}
    </Shelf>
  );
}

/** Ready-made plans (owner, Dec 12): open one to see every day, change days, weeks and moves, or take one week.
 *  Ordered for your level; no counts on the card. */
const PLAN_CAT: Record<string, string> = { ppl: "strength", ul: "gym", full: "strength", hiit: "hiit", pilates: "pilates", yoga: "yoga", box: "cross" };
const PLAN_LINE: Record<string, string> = { ppl: "Push, pull and legs that level up", ul: "Upper and lower days", full: "Whole body each day", hiit: "Short, sweaty intervals", pilates: "Core, glutes and posture", yoga: "Flow, stretch and breathe", box: "Punches, footwork and cardio" };
export function PlanShelf({ level = 0 }: { level?: number }) {
  // Owner, Dec 12: "way too much". Three plans that fit your level, each named for what it is; anything else, Gid.
  const fits = PRESETS.map((p, i) => ({ p, i })).sort((a, b) => Math.abs(a.p[3] - Math.min(1, level)) - Math.abs(b.p[3] - Math.min(1, level))).slice(0, 3);
  return (
    <Shelf title="Plans you can change" line="Pick one, set your days, start.">
      {fits.map(({ p, i }) => {
        const c = category(PLAN_CAT[p[1]] ?? "strength")!;
        return (
          <Link key={p[0]} href={`/programs?p=${i}`} className="shelf-card">
            <span className="shelf-art" style={{ "--from": c.from, "--to": c.to } as CSSProperties}><span className="shelf-word sm">{c.name}</span></span>
            <span className="shelf-name">{p[0]}</span>
            <span className="shelf-sub">{PLAN_LINE[p[1]] ?? "Change any day or week"}</span>
          </Link>
        );
      })}
    </Shelf>
  );
}

/** One body part card (owner, Dec 10): the standing body with that part lit up. */
export function PartCard({ part, female, color, to }: { part: string; female: boolean; color: string; to: string }) {
  return (
    <Link href={`/workout/browse?part=${encodeURIComponent(part)}`} className="shelf-card sm">
      <span className="shelf-art part-art" style={{ "--from": color, "--to": to } as CSSProperties}>
        <span className="part-fig"><BodyFigure part={part} female={female} height={104} color="#FF5A1F" /></span>
      </span>
      <span className="shelf-name">{part}</span>
    </Link>
  );
}

/** Browse by body part row: the old cards, 4 then Show all. */
export function PartShelfRow({ d, limit = 4 }: { d: Data; limit?: number }) {
  return (
    <Shelf title="Body parts & styles" href="/workout/categories" line="Each one has its workouts and the exercises that make them.">
      {PARTS.slice(0, limit).map((p) => <PartCard key={p.part} part={p.part} female={d.mapBody === "female"} color={p.color} to={p.to} />)}
      <ShowAllCard href="/workout/categories" n={PARTS.length} sm />
    </Shelf>
  );
}

/** A shelf by its rule (lib/shelves.ts): the first 4, then Show all; "›" opens every match. */
export function ShelfFor({ k, d, fit, sub, limit = 4, title, line, top }: { k: ShelfKey; d: Data; fit: Fit; sub?: string; limit?: number; title?: string; line?: string; top?: ReactNode }) {
  const list = shelfList(k, d, fit);
  if (!list.length) return null;
  const f = shelfFit(k, fit);
  const href = `/workout/browse?shelf=${k}`;
  return (
    <Shelf title={title ?? SHELVES[k].title} href={href} line={line} top={top}>
      {list.slice(0, limit).map((w) => <ShelfCard key={w.key} w={w} fit={f} sub={sub} />)}
      {list.length > limit && <ShowAllCard href={href} n={list.length} />}
    </Shelf>
  );
}
