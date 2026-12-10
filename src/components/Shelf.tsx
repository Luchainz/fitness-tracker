"use client";

// Shelves (owner, Dec 10, from the music-app "New This Week / Recent Releases" rows): a bold title with ›, then
// big square cards you swipe sideways, name and a grey line under each. Used on the Workout tab.
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CATEGORIES, category, inCategory, plan, type Fit, type LibWorkout } from "@/lib/library";
import { ChevronRight } from "./Icons";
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
        <span className="shelf-word">{c.name}</span>
        <span className="shelf-badge num">{mins} min</span>
      </span>
      <span className="shelf-name">{w.name}</span>
      <span className="shelf-sub">{sub ?? `${c.name} · ${w.gear === "none" ? "No equipment" : w.gear === "gym" ? "Full gym" : "Home kit"}`}</span>
    </Link>
  );
}

export { weekNumber } from "@/lib/shelves";

/** Categories (owner, Dec 10, instead of "New this week"): one square per category, its name big, how many workouts. */
export function CategoryShelf() {
  return (
    <Shelf title="Categories" href="/workout?by=cat">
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
