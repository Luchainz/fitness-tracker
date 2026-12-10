"use client";

// Ready-made workout pieces (3.4, Dec 9): big category cards, workout rows with a thumbnail, the bookmark.
import Link from "next/link";
import type { CSSProperties } from "react";
import { HeroFigure } from "./ExerciseFigure";
import { AREAS, CATEGORIES, category, inCategory, plan, type Fit, type LibWorkout } from "@/lib/library";
import { isSaved, toggleSaved } from "@/lib/routines";
import type { Data } from "@/lib/types";
import type { Category } from "@/lib/content/library";
import { exerciseCount, workoutsFor, type PartInfo } from "@/lib/parts";
import { WorkoutMenu } from "./RowMenus";
import { CategoryIcon } from "./CategoryIcons";
import { BodyFigure } from "./BodyFigure";

const wash = (c: Category) => ({ "--from": c.from, "--to": c.to }) as CSSProperties;

export function CategoryCard({ c, hero = false }: { c: Category; hero?: boolean }) {
  const n = inCategory(c.key).length;
  const inner = (
    <>
      <span className="cat-emblem"><CategoryIcon k={c.key} size={hero ? 96 : 84} /></span>
      <span className="txt">
        <span className="name">{c.name}</span>
        <span className="sub">{c.line}</span>
      </span>
      {!hero && <span className="count">{n} workouts →</span>}
    </>
  );
  if (hero) return <div className="cat-card cat-hero" style={wash(c)}>{inner}</div>;
  return <Link href={`/workout/browse?c=${c.key}`} className="cat-card" style={wash(c)} aria-label={`${c.name}: ${n} workouts`}>{inner}</Link>;
}

/** Same big card as a category, for a body part (owner, Dec 9: "browsing should be identical"). */
export function PartCard({ p, fit, hero = false, female = false }: { p: PartInfo; fit: Fit; hero?: boolean; female?: boolean }) {
  const n = workoutsFor(p.part, fit).length;
  const ex = exerciseCount(p.part);
  const inner = (
    <>
      <span className="fig body-fig"><BodyFigure part={p.part} female={female} height={hero ? 180 : 148} color="#FF5A1F" /></span>
      <span className="txt">
        <span className="name">{p.part}</span>
        <span className="sub">{p.line}</span>
      </span>
      {!hero && <span className="count">{n} workouts · {ex} exercises →</span>}
    </>
  );
  const style = { "--from": p.color, "--to": p.to } as CSSProperties;
  if (hero) return <div className="cat-card cat-hero part" style={style}>{inner}</div>;
  return <Link href={`/workout/browse?part=${encodeURIComponent(p.part)}`} className="cat-card part" style={style} aria-label={`${p.part}: ${n} workouts, ${ex} exercises`}>{inner}</Link>;
}

export function BookmarkIcon({ on, size = 18 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
      <path d="M6 3.5h12v17l-6-4.2-6 4.2z" />
    </svg>
  );
}

export function SaveButton({ d, k, name, size = 22 }: { d: Data; k: string; name: string; size?: number }) {
  const on = isSaved(d, k);
  return (
    <button className="icon-btn sm plain" style={{ color: on ? "var(--accent)" : "var(--text-muted)" }} aria-pressed={on} aria-label={`${on ? "Unsave" : "Save"} ${name}`} onClick={(e) => { e.preventDefault(); toggleSaved(k); }}>
      <BookmarkIcon on={on} size={size} />
    </button>
  );
}

export function LibThumb({ w, size = 104 }: { w: LibWorkout; size?: number }) {
  const c = category(w.cat)!;
  return (
    <span className="lib-thumb art-text" style={{ ...wash(c), width: size, height: size }} aria-hidden>
      <MinArt w={w} />
    </span>
  );
}

export function levelWord(fit: Fit) {
  return ["Beginner", "Intermediate", "Advanced"][fit.level];
}

/** A ready-made workout, music-list style (owner, Dec 10): square picture, name, grey line, ⋯ for Start, Save,
 * Share, Add its moves to my queue, Plan it, See the plan, More like this. */
export function LibRow({ d, w, fit, showCat = true }: { d: Data; w: LibWorkout; fit: Fit; showCat?: boolean }) {
  const c = category(w.cat)!;
  const p = plan(w, fit);
  const gear = w.gear === "none" ? "No equipment" : w.gear === "gym" ? "Full gym" : w.equipment.split(",")[0];
  const saved = isSaved(d, `l:${w.key}`);
  return (
    <div className="list-item">
      <Link href={`/workout/browse/${w.key}`} className="li-art lg" aria-hidden tabIndex={-1} style={wash(c)}><MinArt w={w} fit={fit} /></Link>
      <Link href={`/workout/browse/${w.key}`} className="li-txt">
        <b>{w.name}{saved && <span className="li-saved" aria-label="Saved"> <BookmarkIcon on size={13} /></span>}</b>
        <span className="num">{[showCat ? c.name : null, levelWord(fit), gear, w.impact === "low" ? "Low impact" : null].filter(Boolean).join(" · ")}</span>
      </Link>
      <WorkoutMenu d={d} w={w} />
    </div>
  );
}

/** Text instead of a figure (owner, Dec 10: "just the text and the nice card backgrounds"): the minutes, big. */
export function MinArt({ w, fit }: { w: LibWorkout; fit?: Fit }) {
  const m = fit ? plan(w, fit).minutes : null;
  return <span className="min-art num">{m !== null ? <><b>{m}</b><small>min</small></> : <b className="cat-word">{category(w.cat)?.name}</b>}</span>;
}

export { CATEGORIES };

/** Target an area (Phase 5): our 3D figure doing a move for that area, the muscle glowing red. */
export function AreaTile({ a, size = 132, plain = false, count, rest }: { a: (typeof AREAS)[number]; size?: number; plain?: boolean; count?: number; rest?: { days: number | null; fresh: boolean } }) {
  const art = (
    <span className="area-art" style={{ width: size, height: size }}>
      <HeroFigure id={a.fig} size={size + 10} style={{ marginTop: -4 }} />
    </span>
  );
  if (plain) return art;
  return (
    <Link href={`/workout/browse?area=${a.key}`} className="area-tile" style={{ width: size }}>
      {art}
      <b>{a.name}</b>
      {rest && (
        <span className={`small ${rest.fresh ? "accent" : ""}`} style={rest.fresh ? undefined : { color: "var(--warn, #f0a830)" }}>
          {rest.fresh ? "● Rested" : `● Worked ${rest.days === 0 ? "today" : "yesterday"}`}
        </span>
      )}
      {count !== undefined && <span className="small muted">{count} workout{count === 1 ? "" : "s"}</span>}
    </Link>
  );
}

export { AREAS };
