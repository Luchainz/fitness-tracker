"use client";

// "Make it feel alive" on Home (owner, Dec 12, round 24): the Sunday recap (or a fresh-week start when there's
// nothing to recap: no guilt, one easy pick), and Repeat last workout in one tap.
import { Em } from "@/components/LineIcons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { recapWeek, weekRecap } from "@/lib/alive";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { todaysPick } from "@/lib/library";
import { repeatWorkout } from "@/lib/repeat";
import { update } from "@/lib/store";
import { dismiss, hidden } from "@/lib/suggest";
import { sortedWorkouts } from "@/lib/workouts";
import type { Data } from "@/lib/types";
import { XIcon } from "./Icons";

export function WeekRecapCard({ d }: { d: Data }) {
  const today = todayKey();
  const from = recapWeek(today);
  if (!from) return null;
  const key = `recap:${from}`;
  if (hidden(d, key, today)) return null;
  const r = weekRecap(d, from);
  const close = () => update((dd) => dismiss(dd, key, today));
  // Nothing done that week (owner, Dec 12: "what if you do nothing for a week?"): no recap, just a fresh start.
  if (r.workouts === 0 && r.runs === 0) {
    const pick = todaysPick(d, today);
    return (
      <section className="card recap fresh" aria-label="A fresh week">
        <div className="between"><span className="sec-label">Fresh week</span><button className="icon-x" onClick={close} aria-label="Close"><XIcon size={16} /></button></div>
        <b className="card-title">New week, clean slate.</b>
        <span className="small muted">Start small. One easy workout gets you going.</span>
        {pick && <Link className="btn primary small" style={{ alignSelf: "flex-start" }} href={`/workout/browse/${pick.key}`}>{pick.name} ›</Link>}
      </section>
    );
  }
  const stats: [string, string][] = [[String(r.workouts), r.workouts === 1 ? "workout" : "workouts"], [String(r.minutes), "minutes"], r.runs ? [String(r.miles), "miles run"] : [String(r.sets), "sets"]];
  return (
    <section className="card recap" aria-label="Your week">
      <div className="between">
        <span className="sec-label">Your week · {shortDate(r.from)} – {shortDate(r.to)}</span>
        <button className="icon-x" onClick={close} aria-label="Close the recap"><XIcon size={16} /></button>
      </div>
      <div className="recap-stats">{stats.map(([v, k]) => <span key={k}><b className="num">{v}</b><small>{k}</small></span>)}</div>
      {r.best && <span className="recap-line"><Em e="🏆" size={16} /> <b>{r.best.name}</b> · {r.best.text}</span>}
      <Link className="recap-aim" href={r.aim.href}><span className="sec-label">Next week</span><span>{r.aim.text}</span></Link>
    </section>
  );
}

/** One tap to do your last workout again today (owner, Dec 12). */
export function RepeatLast({ d }: { d: Data }) {
  const router = useRouter();
  const today = todayKey();
  const last = sortedWorkouts(d).filter((w) => w.status === "completed").sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.finishedAt ?? 0) - (a.finishedAt ?? 0)))[0];
  const planned = Object.values(d.workouts).some((w) => w.date === today && w.status !== "completed");
  if (!last || planned || last.date === today) return null;
  const go = () => {
    let id = "";
    update((dd) => { id = repeatWorkout(dd, last, [today], "same")[0]; });
    if (id) router.push(`/workout/${id}`);
  };
  const ago = last.date === addDays(today, -1) ? "yesterday" : shortDate(last.date);
  return (
    <button className="card repeat-last" onClick={go}>
      <span className="repeat-ic" aria-hidden>↻</span>
      <span className="grow" style={{ minWidth: 0 }}><b>Repeat last workout</b><small>{last.name} · {ago}</small></span>
      <span className="link small">Go ›</span>
    </button>
  );
}
