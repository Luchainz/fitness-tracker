"use client";

// The one-layout building blocks (owner, Dec 15): StatCard (2-column grid), MoveRow (one row everywhere) and
// WeekCompare (sessions side by side). Same padding, type and colours wherever they show.
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ExerciseThumb } from "./ExerciseFigure";
import type { Session } from "@/lib/activity";

/** Name, a grey line, 7 mini bars, a big number with its unit, and a ›. */
export function StatCard({ name, sub, bars, big, unit, href, color }: { name: string; sub?: string; bars: number[]; big: string | number; unit: string; href?: string; color: string }) {
  const max = Math.max(1, ...bars);
  const inner = (
    <>
      <span className="sc-top"><b>{name}</b>{href && <span className="sc-go" aria-hidden>›</span>}</span>
      {sub && <span className="sc-sub">{sub}</span>}
      <span className="sc-bars" aria-hidden>{bars.map((v, i) => <i key={i} style={{ height: `${Math.max(8, (v / max) * 100)}%`, opacity: v ? 1 : 0.25 }} className={i === bars.length - 1 ? "now" : ""} />)}</span>
      <span className="sc-big"><b className="num">{big}</b> <small>{unit}</small></span>
    </>
  );
  const style = { "--c": color } as CSSProperties;
  return href ? <Link className="statcard" href={href} style={style}>{inner}</Link> : <div className="statcard" style={style}>{inner}</div>;
}

export const StatGrid = ({ children }: { children: ReactNode }) => <div className="stat-grid">{children}</div>;

/** One row everywhere: mini body, the name, one grey line, ›. */
export function MoveRow({ id, name, line, href, bodyPart, right }: { id: string; name: string; line: string; href: string; bodyPart?: string; right?: ReactNode }) {
  return (
    <Link className="moverow" href={href}>
      <ExerciseThumb id={id} bodyPart={bodyPart} size={52} />
      <span className="mr-tx"><b>{name}</b><small>{line}</small></span>
      {right ?? <span className="mr-go" aria-hidden>›</span>}
    </Link>
  );
}

const EFFORT: Record<string, [string, string]> = { easy: ["#22C55E", "Easy"], right: ["#EAB308", "Just right"], tough: ["#EF4444", "Tough"] };
const md = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** The last few times side by side: set number, reps (and weight), and a dot for how hard it felt. */
export function WeekCompare({ sessions }: { sessions: Session[] }) {
  if (!sessions.length) return null;
  return (
    <div className="weekcmp" role="table" aria-label="Your last sessions side by side">
      {[...sessions].reverse().map((s, i) => (
        <div key={s.date + i} className="wc-card" role="rowgroup">
          <span className="wc-head"><b>{i === 0 ? "Last time" : md(s.date)}</b>{s.effort && <i className="wc-dot" style={{ background: EFFORT[s.effort][0] }} title={EFFORT[s.effort][1]} />}</span>
          {s.sets.map((x, j) => (
            <span key={j} className="wc-set" role="row"><small>{j + 1}</small><b className="num">{x.timed ? `${x.reps}s` : x.reps}</b><span className="muted">{x.weight && /^\d/.test(x.weight) ? `${x.weight} lb` : x.timed ? "" : "body"}</span></span>
          ))}
        </div>
      ))}
    </div>
  );
}
