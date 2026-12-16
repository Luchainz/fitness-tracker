"use client";

// One box on Workouts (owner, Dec 15 cleanup): type or talk ("chest & triceps, 30 min") and it finds ready-made
// workouts that fit, or picks exercises to build from. Under it, chips straight to each body group, a plan, or
// yours. One way to each thing: no second builder, no separate search toggle.
import Link from "next/link";
import { useState } from "react";
import type { Data, Exercise } from "@/lib/types";
import { LIBRARY, defaultFit, plan, category } from "@/lib/library";
import { matches } from "@/lib/search";
import { allExercises } from "@/lib/workouts";
import { areaFor, sortArea } from "@/lib/areas";
import { update } from "@/lib/store";
import { MicButton } from "./MicButton";
import { SearchIcon } from "./Icons";
import { PlanStart } from "./PlanStart";
import { AddMine } from "./AddMine";
import { inQueue, toggleQueue } from "@/lib/queue";
import { mainMuscle } from "@/lib/muscles";
import { Li } from "./LineIcons";

const CHIPS: [string, string][] = [
  ["Upper body", "/workout/categories?g=Upper%20body"],
  ["Abs & core", "/workout/categories?m=Core"],
  ["Lower body", "/workout/categories?g=Lower%20body"],
  ["Full body", "/workout/categories?g=Full%20body"],
];

// Words people say → the area lists Build my own uses.
const AREA_WORDS: [RegExp, string[]][] = [
  [/\bchest|pecs?\b/, ["Chest"]], [/\bback|lats?\b/, ["Back"]], [/\bshoulders?|delts?\b/, ["Shoulders"]],
  [/\bbiceps?|bis\b/, ["Biceps"]], [/\btriceps?|tris\b/, ["Triceps"]], [/\bforearms?|grip\b/, ["Forearms"]],
  [/\barms?\b/, ["Biceps", "Triceps"]], [/\babs|core|obliques?\b/, ["Core"]],
  [/\bquads?\b/, ["Quads"]], [/\bhamstrings?|hammies\b/, ["Hamstrings"]], [/\bglutes?|booty|butt\b/, ["Glutes"]], [/\bcalf|calves\b/, ["Calves"]],
  [/\blegs?|lower body\b/, ["Quads", "Hamstrings", "Glutes"]], [/\bupper body\b/, ["Chest", "Back", "Shoulders"]],
  [/\bfull body|whole body|everything\b/, ["Chest", "Back", "Quads", "Glutes", "Shoulders", "Core"]],
  [/\bpush\b/, ["Chest", "Shoulders", "Triceps"]], [/\bpull\b/, ["Back", "Biceps"]],
];

export function areasIn(text: string): string[] {
  const t = text.toLowerCase();
  const out: string[] = [];
  for (const [re, as] of AREA_WORDS) if (re.test(t)) for (const a of as) if (!out.includes(a)) out.push(a);
  return out;
}
const minutesIn = (text: string) => { const m = text.match(/(\d{1,3})\s*(m\b|min)/i); return m ? Number(m[1]) : null; };

/** Exercises for what they asked: the main ones per area, about one per 5 minutes (3 to 8). */
export function picksFor(d: Data, text: string): Exercise[] {
  const areas = areasIn(text);
  if (!areas.length) return [];
  const mins = minutesIn(text);
  const want = Math.max(3, Math.min(8, mins ? Math.round(mins / 5) : 6));
  const pools = areas.map((a) => { const ar = areaFor(a); return ar ? sortArea(allExercises(d).filter(ar.has), a) : []; });
  const out: Exercise[] = [];
  for (let i = 0; out.length < want && i < 10; i++) for (const p of pools) { const e = p[i]; if (e && out.length < want && !out.some((x) => x.id === e.id)) out.push(e); }
  return out;
}

/** Ready-made workouts that fit: each part of the ask ("chest", "triceps") counts, closest time first. */
function readyFor(d: Data, text: string) {
  const bits = text.split(/,|&|\+|\band\b|\bwith\b/i).map((x) => x.trim()).filter(Boolean);
  const mins = minutesIn(text);
  const fit = defaultFit(d);
  return LIBRARY.map((w) => {
    const hay = `${w.name} ${w.focus} ${w.cat} ${category(w.cat)?.name ?? ""} ${w.format} ${w.equipment}`;
    const score = bits.filter((b) => matches(hay, b)).length;
    const m = plan(w, fit).minutes;
    return { w, m, score: score - (mins ? Math.abs(m - mins) / 30 : 0) };
  }).filter((x) => x.score > 0.4).sort((a, b) => b.score - a.score).slice(0, 3);
}

/** Exercises whose name has every word typed ("diamond push" finds Diamond push-ups), yours first, up to 5. */
function byName(d: Data, q: string): Exercise[] {
  const words = q.toLowerCase().replace(/[-]/g, " ").split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/s$/, ""));
  if (!words.length) return [];
  const hay = (e: Exercise) => e.name.toLowerCase().replace(/[-]/g, " ");
  return allExercises(d).filter((e) => words.every((w) => hay(e).includes(w))).sort((a, b) => Number(!!b.mine) - Number(!!a.mine)).slice(0, 5);
}

export function FindBox({ d }: { d: Data }) {
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [planning, setPlanning] = useState(false);
  const [added, setAdded] = useState(false);
  const [making, setMaking] = useState(false);
  const go = (v = text) => { setQ(v.trim()); setAdded(false); setMaking(false); };
  const ready = q ? readyFor(d, q) : [];
  // One exercise typed ("diamond push-ups", "muscle-ups"): show exercises, not a whole picked list.
  const oneMove = /\b(push|pull|chin|muscle)[- ]?ups?\b|\b(squat|lunge|plank|dip|curl|row|burpee|press|raise|fly|crunch|sit[- ]?up)s?\b/i.test(q) && areasIn(q.replace(/\b(push|pull)[- ]?ups?\b/gi, "")).length === 0;
  const picks = q && !oneMove ? picksFor(d, q) : [];
  // Exercises by name (owner, Dec 16: "type in different variations of push-ups"): tap + to put one in your bag.
  // Not there? Add it as your own: it's its own exercise from then on.
  const named = q ? byName(d, q) : [];
  const exact = named.some((e) => e.name.toLowerCase() === q.toLowerCase());
  const toBag = () => {
    update((x) => { for (const e of picks) if (!x.picks.includes(e.id)) x.picks = [...x.picks, e.id]; });
    setAdded(true);
  };
  return (
    <section className="find-box" aria-label="Find or build a workout">
      <form className="fb-field" onSubmit={(e) => { e.preventDefault(); go(); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <SearchIcon size={18} />
        <input value={text} onChange={(e) => { setText(e.target.value); if (!e.target.value) setQ(""); }} placeholder="Search exercises, programs..."
          aria-label="Type or say what you want to train" enterKeyHint="search" />
        {text ? <button type="button" className="fb-x" aria-label="Clear" onClick={() => { setText(""); setQ(""); }}>✕</button>
          : <MicButton icon label="Say it" onText={(t) => { setText(t); go(t); }} />}
      </form>
      {!q && (
        <div className="chips fb-chips">
          {CHIPS.map(([n, href]) => <Link key={n} className="chip" href={href}>{n}</Link>)}
          <button className="chip fb-g" onClick={() => setPlanning(true)}><Li k="calendar" size={15} /> A plan</button>
          <Link className="chip fb-g" href="/saved?tab=mine"><Li k="pencil" size={15} /> Mine</Link>
        </div>
      )}
      {q && (
        <div className="fb-results">
          {ready.length > 0 && <>
            <span className="label">Ready-made that fit</span>
            <div className="card song-list">
              {ready.map(({ w, m }) => (
                <Link key={w.key} href={`/workout/browse/${w.key}`} className="fb-row">
                  <span className="fb-dot" style={{ background: category(w.cat)?.color }} aria-hidden />
                  <span className="grow"><b>{w.name}</b><small>{m} min · {w.equipment}</small></span>
                  <span className="fb-open" aria-hidden>›</span>
                </Link>
              ))}
            </div>
          </>}
          {picks.length > 0 && <>
            <span className="label">Or build it</span>
            <div className="card fb-build">
              <b>{picks.length} exercises picked for you</b>
              <small>{picks.map((e) => e.name).join(", ")}</small>
              {added ? <span className="accent small" role="status">✓ In your bag. Tap the bar below to start, pick a day or save it.</span>
                : <button className="btn block" onClick={toBag}>Put them in my bag</button>}
            </div>
          </>}
          {named.length > 0 && <>
            <span className="label">Exercises</span>
            <div className="card song-list">
              {named.map((e) => { const on = inQueue(d, e.id); return (
                <button key={e.id} className="fb-row" onClick={() => toggleQueue(e.id)} aria-pressed={on}>
                  <span className="grow"><b>{e.name}</b><small>{[mainMuscle(e), e.mine ? "Mine" : e.equipment].filter(Boolean).join(" · ")}</small></span>
                  <span className={`fb-add ${on ? "on" : ""}`} aria-label={on ? `${e.name} is in your bag` : `Add ${e.name}`}>{on ? "✓" : <Li k="plus" size={18} />}</span>
                </button>
              ); })}
            </div>
          </>}
          {!exact && !making && (
            <button className="add-own" onClick={() => setMaking(true)}><Li k="plus" size={18} /> <span>Add “{q}” as my own exercise</span></button>
          )}
          {making && <AddMine name={q} onCancel={() => setMaking(false)} onAdd={(e) => { toggleQueue(e.id); setMaking(false); setText(""); setQ(""); }} />}
        </div>
      )}
      {planning && <PlanStart d={d} onClose={() => setPlanning(false)} />}
    </section>
  );
}
