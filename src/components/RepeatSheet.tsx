"use client";

// Do this again (owner, Dec 9): plan the days ahead around the workout you just built or finished. Tap the days you'll
// train (any days, not just tomorrow), and any day can hold something lighter instead: a short or longer stretch, or easy
// cardio. Then "Exactly the same" or "A little more weight". Every day is its own copy, so you can still edit any one.
import Link from "next/link";
import { useMemo, useState } from "react";
import { addDays, shortDate } from "@/lib/dates";
import { defaultFit, type Fit } from "@/lib/library";
import {
  applyPlan, backToBack, everyOtherDay, FILLERS, fillerMinutes, heavierPlan, needsRest, repeatDays,
  type DayChoice, type RepeatHow,
} from "@/lib/repeat";
import { update } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { RepeatIcon, XIcon } from "./Icons";

const DAY = ["S", "M", "T", "W", "T", "F", "S"];
const LENGTHS: [number, string][] = [[1, "This week"], [2, "2 weeks"], [4, "1 month"], [13, "3 months"], [26, "6 months"]];
const dayOf = (k: string) => new Date(`${k}T12:00:00`);
export type DayPlan = Record<string, DayChoice>;

/** Short word under a day: the workout's own name for "this", or Stretch / Cardio. */
function tagFor(c: DayChoice | undefined, name: string) {
  if (!c) return "";
  if (c === "this") return name.split(/\s+/)[0];
  return FILLERS.find((f) => f.key === c)!.short;
}

/**
 * The 7-day planner. Tap an empty day to put this workout on it; tap a planned day to change what goes on it
 * (this workout, a stretch, easy cardio, or nothing). Days that already have something planned say so.
 */
export function DayPlanner({ d, from, days, name, plan, onChange, fit }: {
  d: Data; from: string; days: string[]; name: string; plan: DayPlan; onChange: (p: DayPlan) => void; fit: Fit;
}) {
  const [focus, setFocus] = useState<string | null>(null);
  const planned = useMemo(() => {
    const m: Record<string, string> = {};
    for (const x of Object.values(d.workouts)) if (x.status === "planned" && days.includes(x.date)) m[x.date] = m[x.date] ? `${m[x.date]} + more` : x.name;
    return m;
  }, [d.workouts, days]);
  const mins = useMemo(() => Object.fromEntries(FILLERS.map((f) => [f.key, fillerMinutes(f.key, fit)])), [fit]);
  const alt = everyOtherDay(days, from);
  const altOn = alt.length > 1 && alt.every((k) => plan[k] === "this") && Object.values(plan).filter((c) => c === "this").length === alt.length;
  const set = (k: string, c: DayChoice | null) => {
    const next = { ...plan };
    if (c) next[k] = c; else delete next[k];
    onChange(next);
  };
  const tap = (k: string) => {
    if (!plan[k]) { set(k, "this"); setFocus(k); }
    else setFocus(focus === k ? null : k);
  };
  const choice = focus ? plan[focus] : undefined;

  return (
    <div className="stack-sm">
      <div className="day-pick" role="group" aria-label="Days">
        {days.map((k) => {
          const c = plan[k];
          return (
            <button key={k} className={`${c === "this" ? "on" : c ? "lite" : ""} ${focus === k ? "focus" : ""}`} aria-pressed={!!c}
              aria-label={`${shortDate(k)}${c ? `: ${c === "this" ? name : FILLERS.find((f) => f.key === c)!.label}` : ""}${planned[k] ? `, already planned: ${planned[k]}` : ""}`}
              onClick={() => tap(k)}>
              <span className="dp-l">{DAY[dayOf(k).getDay()]}</span>
              <span className="dp-n">{dayOf(k).getDate()}</span>
              <span className="dp-t">{c ? tagFor(c, name) : planned[k] ? "•" : ""}</span>
            </button>
          );
        })}
      </div>

      {focus && plan[focus] ? (
        <div className="day-choice">
          <span className="small"><b>{shortDate(focus)}</b>{planned[focus] ? <span className="muted"> · already planned: {planned[focus]}</span> : null}</span>
          <div className="chips">
            <button className={`chip ${choice === "this" ? "on" : ""}`} aria-pressed={choice === "this"} onClick={() => set(focus, "this")}>{name}</button>
            {FILLERS.map((f) => (
              <button key={f.key} className={`chip ${choice === f.key ? "on" : ""}`} aria-pressed={choice === f.key} onClick={() => set(focus, f.key)}>
                {f.label} · {mins[f.key]} min
              </button>
            ))}
            <button className="chip" onClick={() => { set(focus, null); setFocus(null); }}>Rest day</button>
          </div>
        </div>
      ) : (
        <div className="between small">
          <span className="muted">{Object.keys(plan).length ? "Tap a day to change what goes on it." : "Tap the days you’ll train. Any days you like."}</span>
          {alt.length > 1 && (
            <button className="link" aria-pressed={altOn} onClick={() => {
              const next: DayPlan = {};
              for (const [k, c] of Object.entries(plan)) if (c !== "this") next[k] = c;
              if (!altOn) for (const k of alt) next[k] = "this";
              onChange(next);
            }}>{altOn ? "Clear" : "Every other day"}</button>
          )}
        </div>
      )}
    </div>
  );
}

/** Warning for hard sessions on back-to-back days. Stretch and easy cardio days in between are fine. */
export function RestWarning({ w, plan }: { w: Pick<Workout, "date" | "blocks">; plan: DayPlan }) {
  const these = Object.keys(plan).filter((k) => plan[k] === "this");
  if (!needsRest(w) || !these.length || !backToBack(w, these)) return null;
  return (
    <span className="small" style={{ color: "var(--warn)" }}>
      Back-to-back days on the same muscles. Trainers usually leave about 48 hours between hard sessions; a stretch or easy cardio day in between works well.
    </span>
  );
}

/** preset (owner, Dec 15 "Repeat it? 3 days, 7 days, more…"): 3 = this workout twice more, a day apart; 7 = a week of it
 *  with recovery between (stretch or easy cardio), one rest day. Anything else starts empty. Every pick can be changed. */
export function presetPlan(days: string[], n?: number): DayPlan {
  // Once = one more time, two days on (owner, Dec 15: "maybe they liked it, want to just try it again").
  if (n === 1) return { [days[1]]: "this" };
  if (n === 3) return { [days[1]]: "this", [days[3]]: "this" };
  if (n === 5) return { [days[0]]: "stretch10", [days[1]]: "this", [days[2]]: "cardio", [days[3]]: "this" };
  if (n === 7) return { [days[0]]: "stretch10", [days[1]]: "this", [days[2]]: "cardio", [days[3]]: "this", [days[4]]: "stretch10", [days[5]]: "this" };
  return {};
}

export function RepeatSheet({ d, w, onClose, preset }: { d: Data; w: Workout; onClose: () => void; preset?: number }) {
  const days = repeatDays(w);
  const fit = useMemo(() => defaultFit(d), [d]);
  const [plan, setPlan] = useState<DayPlan>(() => presetPlan(days, preset));
  const ups = heavierPlan(w);
  const [how, setHow] = useState<RepeatHow>(ups.length ? "heavier" : "same"); // the step up is suggested, not forced
  const [made, setMade] = useState<{ id: string; date: string; choice: DayChoice }[] | null>(null);
  const n = Object.keys(plan).length;
  const nThis = Object.values(plan).filter((c) => c === "this").length;

  // For how long (owner, Dec 12: "build it out for a week or 2, a month, a 6-month plan … do the hard work once,
  // then just show up"): the days you picked repeat every week for as long as you choose.
  const [weeks, setWeeks] = useState(1);
  const add = () => {
    let out: { id: string; date: string; choice: DayChoice }[] = [];
    const all: DayPlan = {};
    for (let i = 0; i < weeks; i++) for (const [k, c] of Object.entries(plan)) all[addDays(k, i * 7)] = c;
    update((dd) => { out = applyPlan(dd, w, all, ups.length ? how : "same", fit); });
    setMade(out);
  };
  const what = (c: DayChoice) => (c === "this" ? `${w.name}${how === "heavier" && ups.length ? " · stepped up" : ""}` : FILLERS.find((f) => f.key === c)!.label);

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Repeat it" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2 row" style={{ margin: 0, gap: 8 }}><RepeatIcon size={20} /> Repeat it</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>

        {made ? (
          <>
            <span>Added to {made.length} day{made.length === 1 ? "" : "s"}. Tap a day to change anything on it; the others stay as they are.</span>
            <div className="stack-sm">
              {made.slice(0, 5).map((m) => (
                <Link key={m.id} href={`/workout/${m.id}`} className="pick-row">
                  <span><b style={{ display: "block" }}>{shortDate(m.date)}</b><span className="small muted">{what(m.choice)}</span></span>
                  <span className="link">Edit ›</span>
                </Link>
              ))}
            </div>
            {made.length > 5 && <Link className="link small" href="/calendar">+ {made.length - 5} more on your calendar ›</Link>}
            <button className="btn primary block" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            <span className="small muted">Plan your next days around {w.name}. Every day is its own copy, so you can change any one later.</span>
            <DayPlanner d={d} from={w.date} days={days} name={w.name} plan={plan} onChange={setPlan} fit={fit} />
            <RestWarning w={w} plan={plan} />

            {n > 0 && (
              <div className="stack-sm">
                <b>For how long?</b>
                <div className="chips" role="radiogroup" aria-label="For how long">
                  {LENGTHS.map(([wk, l]) => <button key={wk} role="radio" aria-checked={weeks === wk} className={`chip ${weeks === wk ? "on" : ""}`} onClick={() => setWeeks(wk)}>{l}</button>)}
                </div>
                {weeks > 1 && <span className="small muted">The same days every week until {shortDate(addDays(Object.keys(plan).sort().slice(-1)[0], (weeks - 1) * 7))}. Do the work once, then just show up.</span>}
              </div>
            )}

            {ups.length > 0 && nThis > 0 && (
              <div className="stack-sm">
                <b>{w.name}: how?</b>
                <button className={`pick-row ${how === "same" ? "on" : ""}`} aria-pressed={how === "same"} onClick={() => setHow("same")}>
                  <span><b style={{ display: "block" }}>Exactly the same</b><span className="small muted">Same exercises, sets, reps and weight</span></span>
                </button>
                <button className={`pick-row ${how === "heavier" ? "on" : ""}`} aria-pressed={how === "heavier"} onClick={() => setHow("heavier")}>
                  <span>
                    <b style={{ display: "block" }}>Step it up · Giddit recommends</b>
                    <span className="small muted">
                      {ups.slice(0, 3).map((u) => `${u.name} ${u.from} → ${u.to}${u.unit === "lb" ? " lb" : u.unit === "s" ? " s" : " reps"}`).join(" · ")}{ups.length > 3 ? ` · +${ups.length - 3} more` : ""}
                    </span>
                  </span>
                </button>
                {(w.status === "completed" || w.status === "incomplete") && <span className="small muted">Only what you finished goes up.</span>}
              </div>
            )}

            <button className="btn primary block" disabled={!n} onClick={add}>
              {n ? `Add to ${n * weeks} day${n * weeks === 1 ? "" : "s"}` : "Tap a day to start"}
            </button>
            <div className="between small">
              <Link className="link" href={`/workout/new?from=${w.id}`}>Change it first ›</Link>
              <Link className="link" href="/workout/browse">Something else for a day ›</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
