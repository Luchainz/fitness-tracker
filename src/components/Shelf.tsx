"use client";

// Shelves (owner, Dec 10, from the music-app "New This Week / Recent Releases" rows): a bold title with ›, then
// big square cards you swipe sideways, name and a grey line under each. Used on the Workout tab.
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CATEGORIES, category, inCategory, plan, type Fit, type LibWorkout } from "@/lib/library";
import { ChevronRight } from "./Icons";
import { useState } from "react";
import { BodyFigure } from "./BodyFigure";
import { PARTS, workoutsFor } from "@/lib/parts";
import { CategoryIcon } from "./CategoryIcons";
import { SHELVES, shelfFit, shelfList, type ShelfKey } from "@/lib/shelves";
import type { Data } from "@/lib/types";

export function Shelf({ title, href, children }: { title: string; href?: string; children: ReactNode }) {
  return (
    <section className="shelf">
      {href ? (
        <Link href={href} className="shelf-title">{title} <ChevronRight size={20} /></Link>
      ) : (
        <h2 className="shelf-title">{title}</h2>
      )}
      <div className="hscroll shelf-row">{children}</div>
    </section>
  );
}

export function ShelfCard({ w, fit, sub }: { w: LibWorkout; fit: Fit; sub?: string }) {
  const c = category(w.cat)!;
  const mins = plan(w, fit).minutes;
  return (
    <Link href={`/workout/browse/${w.key}`} className="shelf-card">
      <span className="shelf-art" style={{ "--from": c.from, "--to": c.to } as CSSProperties}>
        <span className="shelf-word">{SHORT[w.cat] ?? c.name}</span>
        <span className="shelf-badge num">{mins} min</span>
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

/** Browse (owner, Dec 10): one row at the top of Workouts, Category or Body part, small square cards. Categories
 * open their list; body parts open their page (ready-made workouts, then every exercise with + and search). */
export function BrowseRow({ d, fit }: { d: Data; fit: Fit }) {
  const [by, setBy] = useState<"cat" | "part">(() => { try { return localStorage.getItem("giddit:browseRow") === "part" ? "part" : "cat"; } catch { return "cat"; } });
  const pick = (v: "cat" | "part") => { setBy(v); try { localStorage.setItem("giddit:browseRow", v); } catch { /* blocked */ } };
  return (
    <section className="shelf" id="browse" aria-label="Browse">
      <div className="between">
        <h2 className="shelf-title" style={{ margin: 0 }}>Browse</h2>
        <div className="seg" role="group" aria-label="Browse by" style={{ background: "var(--surface)" }}>
          <button className={by === "cat" ? "on" : ""} aria-pressed={by === "cat"} onClick={() => pick("cat")}>Category</button>
          <button className={by === "part" ? "on" : ""} aria-pressed={by === "part"} onClick={() => pick("part")}>Body part</button>
        </div>
      </div>
      <div className="hscroll shelf-row">
        {by === "cat" ? CATEGORIES.map((c) => (
          <Link key={c.key} href={`/workout/browse?c=${c.key}`} className="shelf-card sm">
            <span className="shelf-art" style={{ "--from": c.from, "--to": c.to } as CSSProperties}>
              <span className="shelf-badge num">{inCategory(c.key).length}</span>
              <span className="shelf-icon"><CategoryIcon k={c.key} size={56} /></span>
            </span>
            <span className="shelf-name">{c.name}</span>
          </Link>
        )) : PARTS.map((p) => (
          <Link key={p.part} href={`/workout/browse?part=${encodeURIComponent(p.part)}`} className="shelf-card sm">
            <span className="shelf-art part-art" style={{ "--from": p.color, "--to": p.to } as CSSProperties}>
              <span className="shelf-badge num">{workoutsFor(p.part, fit).length}</span>
              <span className="part-fig"><BodyFigure part={p.part} female={d.mapBody === "female"} height={104} color="#FF5A1F" /></span>
            </span>
            <span className="shelf-name">{p.part}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Categories (owner, Dec 10, instead of "New this week"): one square per category, its name big, how many workouts. */
export function CategoryShelf() {
  return (
    <Shelf title="Categories" href="/workout/browse">
      {CATEGORIES.map((c) => (
        <Link key={c.key} href={`/workout/browse?c=${c.key}`} className="shelf-card">
          <span className="shelf-art" style={{ "--from": c.from, "--to": c.to } as CSSProperties}>
            <span className="shelf-badge num">{inCategory(c.key).length} workouts</span>
            <span className="shelf-icon"><CategoryIcon k={c.key} size={72} /></span>
            <span className="shelf-word sm">{c.name}</span>
          </span>
          <span className="shelf-name">{c.name}</span>
          <span className="shelf-sub">{c.line}</span>
        </Link>
      ))}
    </Shelf>
  );
}

/** A shelf by its rule (lib/shelves.ts): the first 8, and "›" opens every match. */
export function ShelfFor({ k, d, fit, sub }: { k: ShelfKey; d: Data; fit: Fit; sub?: string }) {
  const list = shelfList(k, d, fit);
  if (!list.length) return null;
  const f = shelfFit(k, fit);
  return (
    <Shelf title={SHELVES[k].title} href={`/workout/browse?shelf=${k}`}>
      {list.slice(0, 8).map((w) => <ShelfCard key={w.key} w={w} fit={f} sub={sub} />)}
    </Shelf>
  );
}
