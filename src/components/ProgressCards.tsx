"use client";

// Progress, made lively (owner, Dec 10). This week: a ring for workouts against your usual week, how it compares
// with last week, your streak, and seven day bars. Strength: your most-trained lifts as cards (best, a little trend
// line, change this month, PR badge); tap one and its full chart opens. Muscles: front and back figures glowing by
// how much each muscle was trained this week or month; tap a muscle for its sets and workouts.
import Link from "next/link";
import { Tick } from "./Tick";
import { useId, useState } from "react";
import { BACK, BODY, FRONT, NAMES, warp } from "@/lib/bodymap";
import { addDays, fromKey, MONTHS, shortDate, todayKey, weekdayLetters } from "@/lib/dates";
import { weekStart } from "@/lib/achievements";
import { exerciseSeries } from "@/lib/progress";
import { muscleSets, topLifts, weekSummary, type LiftCard } from "@/lib/insights";
import { LineChart } from "./LineChart";
import { XIcon } from "./Icons";
import type { Data } from "@/lib/types";

// ---------- This week ----------
const USUAL: Record<string, number> = { "0-1": 2, "2-4": 3, "5+": 5 };

export function WeekCard({ d }: { d: Data }) {
  const s = weekSummary(d);
  const goal = USUAL[d.profile?.workoutsAWeek ?? "2-4"] ?? 3;
  const pct = Math.min(1, s.thisWeek / goal);
  const diff = s.thisWeek - s.lastWeek;
  const maxSets = Math.max(1, ...s.days.map((x) => x.sets));
  const r = 34, c = 2 * Math.PI * r;
  const letters = weekdayLetters(false);
  return (
    <section className="card week-glance" aria-label="This week">
      <div className="row" style={{ gap: 16, alignItems: "center" }}>
        <div className="ring" role="img" aria-label={`${s.thisWeek} of ${goal} workouts this week`}>
          <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden>
            <circle cx="42" cy="42" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="8" />
            <circle cx="42" cy="42" r={r} fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round"
              strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 42 42)" />
          </svg>
          <span className="ring-num num"><b><Tick value={s.thisWeek} from={0} /></b><small>of {goal}</small></span>
        </div>
        <div className="grow" style={{ minWidth: 0 }}>
          <span className="label">This week</span>
          <b style={{ display: "block", fontSize: 19, lineHeight: 1.25 }}>
            {s.thisWeek >= goal ? "Week done. Nice work." : `${goal - s.thisWeek} more to hit your usual week`}
          </b>
          <span className="small muted num" style={{ display: "block" }}>
            {diff > 0 ? `${diff} more than last week so far` : diff < 0 ? `${-diff} fewer than last week so far` : "Same as last week so far"}
            {s.streak > 1 ? ` · 🔥 ${s.streak}-day streak` : ""}
          </span>
        </div>
      </div>
      <div className="week-bars" role="img" aria-label={`Sets this week: ${s.days.map((x) => x.sets).join(", ")}`}>
        {s.days.map((x, i) => (
          <div key={x.date} className={`wb ${x.isToday ? "today" : ""} ${x.future ? "future" : ""}`}>
            <span className="wb-col"><span className="wb-fill" style={{ height: `${x.sets ? Math.max(12, (x.sets / maxSets) * 100) : 0}%` }} /></span>
            <span className="wb-l">{letters[i]}</span>
          </div>
        ))}
      </div>
      <span className="small faint num">{s.sets} sets this week · Mon {fromKey(weekStart(todayKey())).getDate()} to Sun {fromKey(addDays(weekStart(todayKey()), 6)).getDate()}</span>
    </section>
  );
}

// ---------- Strength snapshot ----------
function Spark({ v }: { v: number[] }) {
  if (v.length < 2) return <svg width="100%" height="30" aria-hidden />;
  const lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1;
  const pts = v.map((y, i) => `${(i / (v.length - 1)) * 100},${28 - ((y - lo) / span) * 24}`).join(" ");
  return (
    <svg width="100%" height="30" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden>
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function StrengthSnapshot({ d }: { d: Data }) {
  const lifts = topLifts(d, 4);
  const [open, setOpen] = useState<string | null>(null);
  if (!lifts.length) return null;
  const sel = lifts.find((l) => l.id === open);
  return (
    <section className="stack-sm" aria-label="Strength">
      <div className="between"><h2 className="shelf-title" style={{ fontSize: 22 }}>Strength</h2><span className="small muted">Tap a lift for its chart</span></div>
      <div className="lift-grid">
        {lifts.map((l) => <LiftTile key={l.id} l={l} on={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)} />)}
      </div>
      {sel && <LiftChart d={d} id={sel.id} name={sel.name} onClose={() => setOpen(null)} />}
    </section>
  );
}

function LiftTile({ l, on, onClick }: { l: LiftCard; on: boolean; onClick: () => void }) {
  return (
    <button className={`lift-tile ${on ? "on" : ""}`} onClick={onClick} aria-expanded={on} aria-label={`${l.name}: best ${l.best} lb. Show chart`}>
      <span className="between" style={{ alignItems: "flex-start", gap: 6 }}>
        <span className="lift-name">{l.name}</span>
        {l.pr && <span className="pr-badge" title={`New record ${shortDate(l.pr.date)}: ${l.pr.text}`}>PR</span>}
      </span>
      <span className="num"><b className="lift-best">{l.best}</b> <span className="small muted">lb × {l.bestReps} best</span></span>
      <Spark v={l.spark} />
      <span className={`small num ${l.change && l.change > 0 ? "up" : "muted"}`}>
        {l.change === null ? "Keep logging to see a trend" : l.change > 0 ? `↑ ${l.change} lb this month` : l.change < 0 ? `↓ ${-l.change} lb this month` : "Holding steady this month"}
      </span>
    </button>
  );
}

type Metric = "est" | "top" | "reps";
function LiftChart({ d, id, name, onClose }: { d: Data; id: string; name: string; onClose: () => void }) {
  const [metric, setMetric] = useState<Metric>("est");
  const points = exerciseSeries(d, id)
    .map((p) => ({ date: p.date, y: metric === "est" ? p.est : metric === "top" ? p.top : p.reps }))
    .filter((p): p is { date: string; y: number } => p.y !== null);
  const unit = metric === "reps" ? "reps" : "lb";
  const first = points[0], last = points[points.length - 1];
  const change = first && last && first.y > 0 && points.length > 1 ? ((last.y - first.y) / first.y) * 100 : null;
  return (
    <section className="card">
      <div className="between"><b>{name}</b><button className="icon-btn sm" aria-label="Close chart" onClick={onClose}><XIcon size={16} /></button></div>
      <div className="seg" role="tablist" aria-label="Measure" style={{ alignSelf: "flex-start", background: "var(--surface-2)" }}>
        {([["est", "Est. 1RM"], ["top", "Top weight"], ["reps", "Reps"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={metric === k} onClick={() => setMetric(k)} style={metric === k ? { background: "var(--surface-3)", color: "#fff" } : undefined}>{l}</button>
        ))}
      </div>
      {points.length === 0 ? <span className="small muted">Nothing logged for this yet.</span> : (
        <>
          <LineChart series={[{ label: metric === "est" ? "est. 1RM" : metric === "top" ? "top weight" : "most reps", points }]} unit={unit}
            ariaLabel={`${name}: from ${Math.round(first.y)} to ${Math.round(last.y)} ${unit}`} />
          <div className="between small">
            {change !== null ? <span style={{ color: change >= 0 ? "var(--up)" : "var(--warn)" }}>{change >= 0 ? "↑" : "↓"} {Math.abs(change).toFixed(1)}% since {MONTHS[fromKey(first.date).getMonth()].slice(0, 3)}</span> : <span className="muted">One workout so far</span>}
            <span className="muted">latest {Math.round(last.y)} {unit}</span>
          </div>
          {metric === "est" && <span className="small faint">Est. 1-rep max: what you could lift once, worked out from your best set each day.</span>}
        </>
      )}
    </section>
  );
}

// ---------- Muscle heat map ----------
const MIRROR = "matrix(-1 0 0 1 200 0)";
const MAIN_GROUPS = ["chest", "shoulders", "biceps", "triceps", "abs", "quads", "traps", "lats", "lowerback", "glutes", "hamstrings", "calves"];

export function MuscleHeat({ d }: { d: Data }) {
  const today = todayKey();
  const [span, setSpan] = useState<"week" | "month">(() => (Object.keys(muscleSets(d, weekStart(today), today)).length ? "week" : "month"));
  const from = span === "week" ? weekStart(today) : `${today.slice(0, 7)}-01`;
  const hits = muscleSets(d, from, today);
  const max = Math.max(1, ...Object.values(hits).map((h) => h.sets));
  const [sel, setSel] = useState<string | null>(null);
  const female = d.mapBody === "female";
  const skipped = MAIN_GROUPS.filter((g) => !hits[g]?.sets);
  const h = sel ? hits[sel] : undefined;
  return (
    <section className="card" aria-label="Muscles worked">
      <div className="between">
        <span className="card-title">Muscles worked</span>
        <div className="seg" style={{ background: "var(--surface-2)" }}>
          <button className={span === "week" ? "on" : ""} aria-pressed={span === "week"} onClick={() => { setSpan("week"); setSel(null); }}>Week</button>
          <button className={span === "month" ? "on" : ""} aria-pressed={span === "month"} onClick={() => { setSpan("month"); setSel(null); }}>Month</button>
        </div>
      </div>
      <div className="heat-figs">
        <HeatFig list={FRONT} hits={hits} max={max} female={female} sel={sel} onPick={setSel} label="Front" />
        <HeatFig list={BACK} hits={hits} max={max} female={female} sel={sel} onPick={setSel} label="Back" />
      </div>
      <div className="heat-legend small muted"><span>Not yet</span><span className="heat-bar" /><span>Lots</span></div>
      {sel ? (
        <div className="panel" style={{ gap: 6 }}>
          <div className="between"><b>{NAMES[sel] ?? sel}</b><span className="small num">{h?.sets ?? 0} sets · {h?.workouts.length ?? 0} workout{h?.workouts.length === 1 ? "" : "s"}</span></div>
          {!h && <span className="small muted">Not trained this {span}. Tap + on a {NAMES[sel]?.toLowerCase()} move in Workouts to add one.</span>}
          {h?.workouts.slice(0, 5).map((w) => <Link key={w.id} href={`/day/${w.id}`} className="between small" style={{ color: "inherit", padding: "4px 0" }}><span>{w.name}</span><span className="muted">{shortDate(w.date)} ›</span></Link>)}
        </div>
      ) : (
        <span className="small muted">{skipped.length && skipped.length < MAIN_GROUPS.length ? `Not trained this ${span}: ${skipped.map((g) => NAMES[g]).join(", ")}. ` : ""}Tap a muscle to see its sets and workouts.</span>
      )}
    </section>
  );
}

function HeatFig({ list, hits, max, female, sel, onPick, label }: { list: [string, string, string][]; hits: Record<string, { sets: number }>; max: number; female: boolean; sel: string | null; onPick: (g: string | null) => void; label: string }) {
  const id = useId().replace(/:/g, "");
  const fill = (g: string) => {
    const t = (hits[g]?.sets ?? 0) / max;
    if (!t) return "rgba(255,255,255,.08)";
    return `rgba(255,${Math.round(170 - 110 * t)},${Math.round(60 - 30 * t)},${(0.4 + 0.6 * t).toFixed(2)})`;
  };
  return (
    <figure className="heat-fig">
      <svg viewBox="0 0 200 420" aria-label={`${label} of the body`}>
        <defs><filter id={`${id}g`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
        {[undefined, MIRROR].map((tf) => <path key={tf ?? "r"} d={warp(BODY, female)} transform={tf} fill="rgba(0,0,0,.35)" stroke="rgba(255,255,255,.25)" strokeWidth="1.2" />)}
        <ellipse cx="100" cy="32" rx={female ? 15 : 17} ry={female ? 21 : 23} fill="rgba(0,0,0,.35)" stroke="rgba(255,255,255,.25)" strokeWidth="1.2" />
        {list.filter(([g]) => g !== "knee").map(([g, dd]) => [undefined, MIRROR].map((tf) => (
          <path key={g + (tf ?? "")} d={warp(dd, female)} transform={tf} fill={fill(g)}
            stroke={sel === g ? "#fff" : "rgba(255,255,255,.18)"} strokeWidth={sel === g ? 2 : 0.8}
            filter={hits[g]?.sets ? `url(#${id}g)` : undefined} style={{ cursor: "pointer" }}
            onClick={() => onPick(sel === g ? null : g)} role="button" aria-label={`${NAMES[g] ?? g}: ${hits[g]?.sets ?? 0} sets`} />
        )))}
      </svg>
      <figcaption className="small faint">{label}</figcaption>
    </figure>
  );
}
