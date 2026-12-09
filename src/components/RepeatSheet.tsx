"use client";

// Do this again (owner, Dec 9): put the workout you just built or finished on more days. Pick the days, then
// "Exactly the same" or "A little more weight". Each day is its own copy, so you can still edit any one of them.
import Link from "next/link";
import { useState } from "react";
import { shortDate } from "@/lib/dates";
import { backToBack, heavierPlan, needsRest, repeatDays, repeatPresets, repeatWorkout, type RepeatHow } from "@/lib/repeat";
import { update } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { RepeatIcon, XIcon } from "./Icons";

const DAY = ["S", "M", "T", "W", "T", "F", "S"];
const dayOf = (k: string) => new Date(`${k}T12:00:00`);

/** The 7-day strip: tap days on and off. A dot marks days that already have something planned. */
export function DayPicker({ d, from, days, picked, onChange }: { d: Data; from: string; days: string[]; picked: string[]; onChange: (p: string[]) => void }) {
  const busy = new Set(Object.values(d.workouts).filter((x) => x.status === "planned").map((x) => x.date));
  const presets = repeatPresets(days, from);
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  return (
    <div className="stack-sm">
      <div className="chips">
        {presets.map((p) => (
          <button key={p.label} className={`chip ${same(p.days, picked) ? "on" : ""}`} aria-pressed={same(p.days, picked)} onClick={() => onChange(same(p.days, picked) ? [] : p.days)}>{p.label}</button>
        ))}
      </div>
      <div className="day-pick" role="group" aria-label="Days">
        {days.map((k) => {
          const on = picked.includes(k);
          return (
            <button key={k} className={on ? "on" : ""} aria-pressed={on} aria-label={`${shortDate(k)}${busy.has(k) ? ", already has a plan" : ""}`}
              onClick={() => onChange(on ? picked.filter((x) => x !== k) : [...picked, k])}>
              <span className="dp-l">{DAY[dayOf(k).getDay()]}</span>
              <span className="dp-n">{dayOf(k).getDate()}</span>
              <span className={`dp-dot ${busy.has(k) ? "" : "none"}`} aria-hidden />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function RepeatSheet({ d, w, onClose }: { d: Data; w: Workout; onClose: () => void }) {
  const days = repeatDays(w);
  const [picked, setPicked] = useState<string[]>(days.slice(0, 1));
  const ups = heavierPlan(w);
  const [how, setHow] = useState<RepeatHow>("same");
  const [made, setMade] = useState<{ id: string; date: string }[] | null>(null);
  const warn = needsRest(w) && picked.length > 0 && backToBack(w, picked);

  const add = () => {
    let ids: string[] = [];
    update((dd) => { ids = repeatWorkout(dd, w, picked, ups.length ? how : "same"); });
    const sorted = [...picked].sort();
    setMade(ids.map((id, i) => ({ id, date: sorted[i] })));
  };

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Do this again" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2 row" style={{ margin: 0, gap: 8 }}><RepeatIcon size={20} /> Do this again</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>

        {made ? (
          <>
            <span><b>{w.name}</b> is on {made.length} more day{made.length === 1 ? "" : "s"}. Tap a day to change anything on it; the others stay as they are.</span>
            <div className="stack-sm">
              {made.map((m) => (
                <Link key={m.id} href={`/workout/${m.id}`} className="pick-row">
                  <span><b style={{ display: "block" }}>{shortDate(m.date)}</b><span className="small muted">Planned{how === "heavier" && ups.length ? " · a little more weight" : " · same as this one"}</span></span>
                  <span className="link">Edit ›</span>
                </Link>
              ))}
            </div>
            <button className="btn primary block" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            <span className="small muted">Same workout on more days. You can change any day later.</span>
            <div className="stack-sm">
              <b>Which days?</b>
              <DayPicker d={d} from={w.date} days={days} picked={picked} onChange={setPicked} />
            </div>
            {warn && (
              <span className="small" style={{ color: "var(--warn)" }}>
                Back-to-back days on the same muscles. Trainers usually leave about 48 hours between hard sessions; &quot;Every other day&quot; does that for you. Light, stretch or easy cardio days are fine back to back.
              </span>
            )}

            {ups.length > 0 && (
              <div className="stack-sm">
                <b>How?</b>
                <button className={`pick-row ${how === "same" ? "on" : ""}`} aria-pressed={how === "same"} onClick={() => setHow("same")}>
                  <span><b style={{ display: "block" }}>Exactly the same</b><span className="small muted">Same moves, sets, reps and weight</span></span>
                </button>
                <button className={`pick-row ${how === "heavier" ? "on" : ""}`} aria-pressed={how === "heavier"} onClick={() => setHow("heavier")}>
                  <span>
                    <b style={{ display: "block" }}>A little more weight</b>
                    <span className="small muted">
                      {ups.slice(0, 3).map((u) => `${u.name} ${u.from} → ${u.to} lb`).join(" · ")}{ups.length > 3 ? ` · +${ups.length - 3} more` : ""}
                    </span>
                  </span>
                </button>
                {(w.status === "completed" || w.status === "incomplete") && <span className="small muted">Only lifts where you finished every set go up. The rest stay the same.</span>}
              </div>
            )}

            <button className="btn primary block" disabled={!picked.length} onClick={add}>
              {picked.length ? `Add to ${picked.length} day${picked.length === 1 ? "" : "s"}` : "Pick a day"}
            </button>
            <Link className="link" style={{ alignSelf: "center" }} href={`/workout/new?from=${w.id}`}>Or change it first, then pick a day ›</Link>
          </>
        )}
      </div>
    </div>
  );
}
