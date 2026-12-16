"use client";

// Ready-made workout pieces (3.4, Dec 9): big category cards, workout rows with a thumbnail, the bookmark.
import { curatedOf } from "@/lib/curated";
import { detailsOf } from "@/lib/tags";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { clashLine, clashes } from "@/lib/limits";
import { AREAS, CATEGORIES, category, inCategory, plan, type Fit, type LibWorkout } from "@/lib/library";
import { isSaved, toggleSaved } from "@/lib/routines";
import type { Data } from "@/lib/types";
import type { Category } from "@/lib/content/library";
import { exerciseCount, partColor, workoutsFor, type PartInfo } from "@/lib/parts";
import { WorkoutMenu } from "./RowMenus";
import { CategoryIcon } from "./CategoryIcons";
import { PART_GROUPS, toneOf } from "./BodyFigure";
import { BodyPair } from "./BodyPair";
import { Li } from "./LineIcons";

const litFor = (part: string) => { const g = PART_GROUPS[part] ?? {}; return Object.fromEntries([...(g.front ?? []), ...(g.back ?? [])].map((x) => [x, 1])); };

const wash = (c: Category) => ({ "--from": c.from, "--to": c.to, "--c": c.color }) as CSSProperties;

export function CategoryCard({ c, hero = false }: { c: Category; hero?: boolean }) {
  const n = inCategory(c.key).length;
  const inner = (
    <>
      <span className="cat-emblem"><CategoryIcon k={c.key} size={hero ? 96 : 84} /></span>
      <span className="txt">
        <span className="name">{hero ? c.full : c.name}</span>
        <span className="sub">{c.line}</span>
      </span>
      {!hero && <span className="count">{n} workouts →</span>}
    </>
  );
  if (hero) return <div className="cat-card cat-hero cat-look" style={wash(c)}>{inner}</div>;
  return <Link href={`/workout/browse?c=${c.key}`} className="cat-card" style={wash(c)} aria-label={`${c.name}: ${n} workouts`}>{inner}</Link>;
}

/** Same big card as a category, for a body part (owner, Dec 9: "browsing should be identical"). */
export function PartCard({ p, fit, hero = false, female = false }: { p: PartInfo; fit: Fit; hero?: boolean; female?: boolean }) {
  const n = workoutsFor(p.part, fit).length;
  const ex = exerciseCount(p.part);
  const inner = (
    <>
      {/* Same front + back drawing as everywhere else (v7.87j). */}
      <span className="fig body-fig"><BodyPair lit={litFor(p.part)} tone={toneOf(p.part)} female={female} size="sm" label="" /></span>
      <span className="txt">
        <span className="name">{p.part}</span>
        <span className="sub">{p.line}</span>
      </span>
      {!hero && <span className="count">{n} workouts · {ex} exercises →</span>}
    </>
  );
  const style = { "--from": p.color, "--to": p.to, "--c": p.color } as CSSProperties;
  // Open page (owner, Dec 12: "I like B but also A"): the cards zoom in (B), the page you open shows the whole body,
  // front and back, in the part's colour (A).
  if (hero) return <div className="cat-card cat-hero part cat-look part-hero" style={style}>{inner}</div>;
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
    <span className="lib-thumb art-text cat-look" style={{ ...wash(c), width: size, height: size }} aria-hidden>
      <MinArt w={w} />
    </span>
  );
}

export function levelWord(fit: Fit) {
  // Light, moderate or heavy (owner, Dec 15): the same workout fits anyone; the load is what changes.
  return ["Light", "Moderate", "Heavy"][fit.level];
}

/** A ready-made workout, music-list style (owner, Dec 10): square picture, name, grey line, ⋯ for Start, Save,
 * Share, Add its moves to my workout, Plan it, See the plan, More like this. */
export function LibRow({ d, w, fit, showCat = true, menu, tag }: { d: Data; w: LibWorkout; fit: Fit; showCat?: boolean; /** a different ⋯ (Saved) */ menu?: ReactNode; /** small pill before the details (Saved: "Curated") */ tag?: string }) {
  const c = category(w.cat)!;
  const gear = w.gear === "none" ? "No equipment" : w.gear === "gym" ? "Full gym" : w.equipment.split(",")[0];
  const saved = isSaved(d, `l:${w.key}`);
  const hit = clashes(d, w);
  const cu = curatedOf(w.key); // curated workouts wear their card's colour (owner, Dec 15)
  return (
    <div className="list-item">
      {cu ? <Link href={`/workout/browse/${w.key}`} className="li-art lg cu-look" aria-hidden tabIndex={-1} style={{ "--from": cu.from, "--to": cu.to, "--c": cu.color } as CSSProperties}><span className="min-art"><CategoryIcon k={cu.icon} size={30} /></span></Link>
        : <Link href={`/workout/browse/${w.key}`} className="li-art lg cat-look" aria-hidden tabIndex={-1} style={wash(c)}><span className="min-art"><CategoryIcon k={w.cat} size={30} /></span></Link>}
      <Link href={`/workout/browse/${w.key}`} className="li-txt">
        <b>{w.name}{saved && !tag && <span className="li-saved" aria-label="Saved"> <BookmarkIcon on size={13} /></span>}</b>
        {/* One line (owner, Dec 15 walkthrough): minutes · where · what it works. Level, reps and rest show once opened. */}
        <span className="num">{tag && <span className="mini-tag">{tag}</span>}{[`${plan(w, fit).minutes} min`, gear, detailsOf(w)[0], w.impact === "low" ? "Low impact" : null].filter(Boolean).join(" · ")}</span>
        {hit.length > 0 && <span className="li-limit">⚠ {clashLine(hit)}</span>}
      </Link>
      {menu ?? <WorkoutMenu d={d} w={w} />}
    </div>
  );
}

/** Stone card (owner's mockup, Dec 16): name + ⋯, one quiet line, then three small icon chips. No pictures. */
export function StoneRow({ d, w, fit }: { d: Data; w: LibWorkout; fit: Fit }) {
  const gear = w.gear === "none" ? "No equipment" : w.gear === "gym" ? "Gym" : "Gym or home";
  const n = w.blocks.reduce((k, b) => k + b.items.length, 0);
  const area = detailsOf(w)[0];
  const hit = clashes(d, w);
  return (
    <div className="st-wcard">
      <div className="st-wtop">
        <Link href={`/workout/browse/${w.key}`} className="st-wname">{w.name}</Link>
        <WorkoutMenu d={d} w={w} />
      </div>
      <Link href={`/workout/browse/${w.key}`} className="st-wbody">
        <span className="st-wline">{[gear, w.impact === "low" ? "Low impact" : null].filter(Boolean).join(" · ")}</span>
        <span className="st-wchips">
          <span><Li k="clock" size={14} />{plan(w, fit).minutes} min</span>
          {area && <span><Li k="dumbbell" size={14} />{area}</span>}
          <span><Li k="bars" size={14} />{n} exercises</span>
        </span>
        {hit.length > 0 && <span className="li-limit">{clashLine(hit)}</span>}
      </Link>
    </div>
  );
}

/** Text instead of a figure (owner, Dec 10: "just the text and the nice card backgrounds"): the minutes, big. */
export function MinArt({ w, fit }: { w: LibWorkout; fit?: Fit }) {
  const m = fit ? plan(w, fit).minutes : null;
  return <span className="min-art num">{m !== null ? <><b>{m}</b><small>min</small></> : <b className="cat-word">{({ cross: "Cross", pilates: "Pilates", lowimpact: "Gentle" } as Record<string, string>)[w.cat] ?? category(w.cat)?.name}</b>}</span>;
}

export { CATEGORIES };

export { AREAS };
