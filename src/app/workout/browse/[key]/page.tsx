"use client";

import { ENVS, POPS, envOf, popsOf } from "@/lib/tags";
import { clashLine, clashes, insteadFor } from "@/lib/limits";
import { inQueue, toggleNamedMove } from "@/lib/queue";

// A ready-made workout (3.4, Dec 9): title, time / focus / equipment / format, what it's for, then every section
// (Prep, the circuits with their rounds, Cooldown). Chips fit it to you: Load, Time, Place.
// Any move can be swapped before you start (⇄).
import Link from "next/link";
import { CategoryIcon } from "@/components/CategoryIcons";
import { placeSummary } from "@/lib/places";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { SaveButton } from "@/components/LibraryCards";
import { shortDate, todayKey } from "@/lib/dates";
import { planMove, addWholeToDraft, timeOptions, switchOptions, sided, sectionInDraft, toggleSection, LEVEL_NAMES, TRAIN_AT, withTrainAt, category, defaultFit, libWorkout, libraryHistory, placesOf, plan, swappedCount, toWorkout, type Fit, type Level, type Line } from "@/lib/library";
import { update } from "@/lib/store";
import { copyToDays } from "@/lib/repeat";
import { getPlanFor, setPlanFor } from "@/lib/planFor";
import { howtoHref, matchExercise } from "@/lib/moves";
import { STARTER_BY_ID } from "@/lib/workouts";
import { CATEGORY_ABOUT } from "@/lib/content/about";
import { ExtendSheet } from "@/components/ExtendSheet";
import { TrainAtSwitch } from "@/components/TrainAt";
import { recommendFor } from "@/lib/recommend";
import type { Data } from "@/lib/types";
import { SwapSheet } from "@/components/workout/SwapSheet";
import { SwitchSheet } from "@/components/workout/SwitchSheet";
import { WatchMoves } from "@/components/WatchMoves";
import { MoveMenu, SectionMenu, scheduleLib } from "@/components/RowMenus";
import { ScheduleSheet } from "@/components/ScheduleSheet";
import { MI } from "@/components/ActionMenu";
import { keepReadyMade } from "@/lib/mine";
import { MusicButton } from "@/components/MusicButton";
import { FoldChevron } from "@/components/Fold";
import { ChevronDown, PlayIcon, XIcon } from "@/components/Icons";

export default function LibraryWorkout() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

const ic = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "var(--accent)", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const FOCUS = <svg {...ic}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" fill="var(--accent)" /></svg>;
const GEAR = <svg {...ic}><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></svg>;
const FORMAT = <svg {...ic}><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></svg>;

function Body({ d }: { d: Data }) {
  const { key } = useParams<{ key: string }>();
  const router = useRouter();
  // Changes to a curated workout open your own copy in the builder (owner, Dec 15: curated stays as it is).
  const editCopy = () => { if (!w) return; const id = keepReadyMade(w.key); if (id) router.push(`/workout/new?routine=${id}&edit=1`); };
  const w = libWorkout(key);
  const [fit0, setFit] = useState<Fit>(() => ({ ...defaultFit(d), swaps: d.libSwaps?.[key] }));
  // The Workouts switch (Gym / Home gear / No equipment) applies live (owner, Dec 15).
  const fit = withTrainAt(d, fit0);
  const [sheet, setSheet] = useState<null | "level" | "time" | "place" | "switch">(null);
  const [swapAt, setSwapAt] = useState<[number, number] | null>(null); // block, line
  const [watch, setWatch] = useState<{ title: string; lines: Line[] } | null>(null);
  const [planFor, setPf] = useState<string | null>(null);
  useEffect(() => { const pf = getPlanFor(); if (pf) setPf(pf); }, []);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("plan")) setTimeout(() => document.getElementById("lib-actions")?.scrollIntoView({ behavior: "smooth", block: "center" }), 300); }, []);
  const [info, setInfo] = useState(false);
  const [sched, setSched] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(null), 4000); return () => clearTimeout(t); }, [flash]);
  const [openParts, setOpenParts] = useState<Record<number, boolean>>({});
  const [build, setBuild] = useState(false);
  // Opened from the ⋯ menu (owner, Dec 15: one menu for every option): ?extend=1 opens Extend.
  useEffect(() => { if (new URLSearchParams(window.location.search).get("extend")) setBuild(true); }, []);

  if (!w) return <p className="muted">That workout isn't here any more. <Link className="link" href="/workout">Back to Workouts</Link></p>;
  const c = category(w.cat)!;
  const rec = recommendFor(w, fit);
  const added = !!(rec && fit0.adds?.[rec.block]);
  // Giddit recommends (owner, Dec 15): one pick, small, inside the part it belongs to, so they add it right there.
  const tip = rec ? (
    <div className="gr-tip" role="note">
      <span className="grow"><span className="gr-tag">Giddit recommends</span> Superset with {rec.what}. <span className="muted">{rec.why}</span></span>
      <button className={`gr-add ${added ? "on" : ""}`} onClick={() => setFit({ ...fit0, adds: added ? undefined : { [rec.block]: rec.add } })}>{added ? "✓ Undo" : "+ Add"}</button>
    </div>
  ) : null;
  const tipAt = (i: number) => (rec && i - (p.prep.length ? 1 : 0) === rec.block ? tip : null);
  const p = plan(w, fit);
  const hist = libraryHistory(d, w.key);
  const places = placesOf(d);
  const place = places.find((pl) => pl.id === d.place);
  const setPlace = (id: string | null) => {
    update((x) => { if (id) x.place = id; else delete x.place; });
    setFit({ ...fit, have: id ? places.find((pl) => pl.id === id)?.equipment : undefined });
  };
  const changed = swappedCount(p);
  const hit = clashes(d, w);
  const planSecs = [
    ...(p.prep.length ? [{ name: "Warm-up", rounds: 1, rest: 0, lines: p.prep }] : []),
    ...p.blocks,
    ...(p.cool.length ? [{ name: "Cooldown", rounds: 1, rest: 0, lines: p.cool }] : []),
  ];
  const preview = swapAt ? toWorkout(w, fit, todayKey(), "planned") : null;

  const start = () => {
    const nw = toWorkout(w, fit, todayKey(), "in_progress");
    update((x) => { x.workouts[nw.id] = nw; });
    router.push(`/workout/${nw.id}`);
  };
  // Plan (owner, Dec 11): the whole workout goes into the queue; pick today or another day at the end of the queue.
  const toQueue = () => {
    addWholeToDraft(w, fit);
    setPlanFor(null);
    router.push(planFor ? `/workout/new?date=${planFor}` : "/workout/new");
  };

  return (
    <>
      <div className="cat-card cat-hero cat-look" style={{ "--from": c.from, "--to": c.to, "--c": c.color, height: 92 } as React.CSSProperties}>
        <span className="cat-emblem mid" aria-hidden><CategoryIcon k={w.cat} size={36} /></span>
      </div>
      <div className="float-top" style={{ right: 14, display: "flex", justifyContent: "space-between" }}>
        <BackButton />
        <span className="float-circle"><SaveButton d={d} k={`l:${w.key}`} name={w.name} /></span>
      </div>

      <div className="stack-sm">
        <span className="cat-tag" style={{ color: `color-mix(in srgb, ${c.from} 65%, var(--text))` }}>{c.name}</span>
        <h1 className="title" style={{ fontSize: 30 }}>{w.name}</h1>
        {hist.times > 0 && <span className="small muted">Done {hist.times}× · last {shortDate(hist.last!)}</span>}
        {/* Why, in one line (owner, Dec 12: say what it's for; the rest is in More info). */}
        <p className="why-line"><b>Why:</b> {firstSentence(CATEGORY_ABOUT[w.cat]?.good ?? "") || `${w.focus}.`}</p>
      </div>
      {hit.length > 0 && (
        // Injuries & limits (owner, Dec 12): say it once, offer a better fit, never block it.
        <div className="card limit-note" role="note">
          <b>Heads up: {clashLine(hit).toLowerCase()}</b>
          <span className="small muted">You told us to go easy there. Do what feels okay, or try this instead.</span>
          <Link className="link small" href={insteadFor(hit).href}>{insteadFor(hit).label} ›</Link>
        </div>
      )}

      <div className="stat-strip">
        <button className="stat" style={{ background: "none", border: 0, color: "inherit", font: "inherit" }} onClick={() => setSheet("time")}><span className="v">{p.minutes} min</span><span className="k">Time ›</span></button>
        <div className="stat"><span className="v">{LOAD[fit.level]}</span><span className="k">Load</span></div>
        <button className="stat" style={{ background: "none", border: 0, color: "inherit", font: "inherit" }} onClick={() => setSheet("place")}><span className="v">{d.trainAt ? TRAIN_AT.find((t) => t.key === d.trainAt)!.short : place ? "What I have" : w.gear === "none" ? "None" : w.gear === "gym" ? "Full gym" : "Home kit"}</span><span className="k">Equipment ›</span></button>
      </div>

      {/* Light, moderate or heavy (owner, Dec 15): same workout, the weights, versions and reps change. */}
      <div className="seg full" role="radiogroup" aria-label="How heavy?">
        {LOAD.map((l, i) => <button key={l} role="radio" aria-checked={fit.level === i} className={fit.level === i ? "on" : ""} onClick={() => setFit({ ...fit0, level: i as Level })}>{l}</button>)}
      </div>
      {/* No extra chips (owner, Dec 15: "are they taking up space?"): time is the tappable stat above, Switch sits
          by Start and the calendar. */}

      {/* Dec 12 cleanup (owner): exercises first, in plain words; the details, description and options fold away. */}
      <div className="between">
        <h2 className="title" style={{ fontSize: 22 }}>What you&apos;ll do</h2>
      </div>
      {changed > 0 && (
        <span className="small" style={{ color: "var(--accent)" }}>
          {changed} exercise{changed === 1 ? "" : "s"} changed to fit {d.trainAt === "home" ? "what you have at home" : d.trainAt === "none" ? "no equipment" : place ? "what you have" : "your swaps"}.
        </span>
      )}
      {/* One view (owner, Dec 15 cleanup): the plain list, with a ⋯ on each part and each move. */}
      {(
        <div className="plain-plan">
          {planSecs.map((b, i) => (
            <div key={i} className="pp-group">
              <div className={`pp-head ${openParts[i] ? "" : "shut"}`}>
                {/* Every part starts folded (owner, Dec 15: "start with a compressed menu"): one line, tap to open. */}
                <button className="grow pp-toggle row" style={{ minWidth: 0, gap: 12, alignItems: "center" }} onClick={() => setOpenParts((o) => ({ ...o, [i]: !o[i] }))} aria-expanded={!!openParts[i]}>
                  <span className="grow" style={{ minWidth: 0 }}><b>{b.name}</b>
                  <span className="small muted" style={{ display: "block" }}>{b.lines.length} exercise{b.lines.length === 1 ? "" : "s"}{b.rounds > 1 ? ` · ${b.rounds} rounds${b.rest ? `, rest ${clock(b.rest)}` : ""}` : ""}</span></span>
                  <FoldChevron open={!!openParts[i]} />
                </button>
                {(() => { const bi = i - (p.prep.length ? 1 : 0); const ok = bi >= 0 && bi < p.blocks.length; return (
                  <SectionMenu label={b.name} rounds={b.rounds} viaCopy onAddMove={editCopy} onWatch={() => setWatch({ title: b.name, lines: b.lines })}
                    onEdit={editCopy} onRounds={editCopy} onSuperset={editCopy} onRemove={editCopy}
                    onAddToMine={ok ? () => toggleSection(w, fit, bi) : undefined} inMine={ok ? sectionInDraft(d, w, b.name) : undefined} />
                ); })()}
              </div>
              {openParts[i] && b.lines.map((l, j) => {
                const bi = i - (p.prep.length ? 1 : 0);
                const ok = bi >= 0 && bi < p.blocks.length;
                return (
                  <div key={j} className="pp-line">
                    <Link className="grow" href={howtoHref(l.name)} style={{ color: "inherit", minWidth: 0 }}>{l.name}{l.was && <span className="small faint"> · instead of {l.was}</span>}</Link>
                    <span className="pp-amt">{plainAmt(l)}</span>
                    <MoveMenu d={d} name={l.name} onSwap={ok ? () => setSwapAt([bi, j]) : undefined} onHowto={() => router.push(howtoHref(l.name))} onEdit={editCopy} edit={l.secs ? "Edit sets & time" : undefined}
                      {...(() => { const m = ok ? planMove(w, fit, bi, l.name, j) : null; return m ? { onAddToMine: () => toggleNamedMove(m.e.exerciseId, m.e.name, m.part), inMine: inQueue(d, m.e.exerciseId) } : {}; })()} />
                  </div>
                );
              })}
              {openParts[i] && tipAt(i)}
            </div>
          ))}
          <button className="watch-btn" onClick={() => setWatch({ title: w.name, lines: planSecs.flatMap((b) => b.lines) })}><span className="watch-btn-ic"><PlayIcon size={14} /></span> Watch the exercises</button>
        </div>
      )}


      {/* In the page, not pinned over it (owner, Dec 11); now right under the moves so it's never far away. */}
      <div className="lib-actions" id="lib-actions">
        {/* Plan button removed (owner, Dec 15): curated workouts are used as they are; it only shows when you came here from a calendar day. */}
        {planFor && <button className="btn grow" onClick={toQueue}>{`Plan for ${shortDate(planFor).replace(/^\w+, /, "")}`}</button>}
        <button className="btn primary grow" onClick={start}>{`Start · ${p.minutes} min`}</button>
        {/* When? (owner, Dec 15): Start now, Calendar = one day, Save = the bookmark up top. */}
        <button className="icon-btn cal-btn" aria-label="Add to calendar" onClick={() => setSched(true)}>{MI.calendar}</button>
        <button className="icon-btn cal-btn" aria-label="Switch to another workout" onClick={() => setSheet("switch")}>{MI.swap}</button>
        <MusicButton d={d} />
      </div>
      {sched && <ScheduleSheet name={w.name} onClose={() => setSched(false)} onPick={(day, more) => { const id = scheduleLib(w, day); setSched(false); if (more.length) { update((x) => { copyToDays(x, id, more); }); setFlash(`On your calendar: ${more.length + 1} days ✓`); } else router.push(`/workout/${id}?repeat=1`); }} />}
      {flash && <div className="undo-bar" role="status"><span className="grow">{flash}</span><Link className="link" href="/">See it</Link></div>}
      {/* Runs live in Workouts now (owner, Dec 12); the GPS / treadmill tracker launches from here. */}
      {(key.startsWith("run-") || key.startsWith("track-")) && (
        <Link href="/run" className="saved-link card" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <span aria-hidden>🏃</span><span className="grow"><b>Track your run</b><span className="small muted" style={{ display: "block" }}>Outdoor GPS miles and pace, or treadmill</span></span><span aria-hidden>›</span>
        </Link>
      )}

      <section className={`card more-fold ${info ? "" : "closed"}`} style={{ gap: 12 }}>
        <button className="between" style={{ background: "none", border: 0, padding: 0, color: "inherit" }} onClick={() => setInfo(!info)} aria-expanded={info}>
          <span style={{ textAlign: "left" }}><b>About this workout</b></span><FoldChevron open={info} />
        </button>
        {info && <>
          <p style={{ margin: 0, lineHeight: 1.5 }}>{w.desc}</p>
          <div className="info-row">{FOCUS}<span>{w.focus}</span></div>
          <b className="small">Tips</b>
          <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
            <li>Pick a weight you could lift 2 more times. When the last set feels easy, go up next time.</li>
            <li>Sharp pain means stop. Burning muscles are fine; sore joints are not.</li>
          </ul>
        </>}
      </section>
      {/* Extend is a follow-up (owner, Dec 15): after a day is picked ("Repeat it?"), after finishing, or from ⋯ (?extend=1). */}
      {build && <ExtendSheet d={d} w={w} fit={fit} onClose={() => setBuild(false)} />}
      {sheet === "switch" && (
        <SwitchSheet
          options={switchOptions(d, todayKey(), w)} started={false}
          onClose={() => setSheet(null)}
          onShorter={() => { setFit({ ...fit, mins: Math.max(15, Math.round((p.minutes * 0.65) / 5) * 5) }); setSheet(null); }}
          onPick={(x) => { setSheet(null); router.push(`/workout/browse/${x.key}`); }}
        />
      )}
      {sheet && sheet !== "switch" && (
        <div className="sheet-back" onClick={() => setSheet(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="between">
              <h2 className="h2" style={{ margin: 0 }}>{sheet === "level" ? "Your level" : sheet === "time" ? "How much time?" : "Where are you training?"}</h2>
              <button className="icon-btn sm" aria-label="Close" onClick={() => setSheet(null)}><XIcon size={18} /></button>
            </div>
            {sheet === "level" && (
              <>
                <div className="seg full">
                  {LEVEL_NAMES.map((l, i) => <button key={l} className={fit.level === i ? "on" : ""} aria-pressed={fit.level === i} onClick={() => setFit({ ...fit, level: i as Level })}>{l}</button>)}
                </div>
                <span className="small muted">Changes the version of each exercise, the reps and the rounds. Your usual level is in Profile.</span>
              </>
            )}
            {sheet === "time" && (
              <div className="stack-sm">
                {timeOptions(w, fit).map(({ mins: m, minutes: mins }) => {
                  return (
                    <button key={String(m)} className={`pick-row ${fit.mins === m ? "on" : ""}`} onClick={() => { setFit({ ...fit, mins: m }); setSheet(null); }}>
                      <b>{m ? `About ${m} min` : "As written"}</b><span className="muted">{mins} min</span>
                    </button>
                  );
                })}
                {timeOptions(w, fit).length === 1 && <span className="small muted">This one keeps its time: runs and long holds can&apos;t be squeezed.</span>}
                <span className="small muted">More or fewer rounds, and a shorter warm-up and cooldown when time is tight. The minutes on the right are what you get.</span>
              </div>
            )}
            {sheet === "place" && d.trainAt && (
              <div className="stack">
                <TrainAtSwitch d={d} compact />
                <span className="small muted">Moves that need something you don&apos;t have are swapped for ones you can do.</span>
                <button className="btn primary" onClick={() => setSheet(null)}>Done</button>
              </div>
            )}
            {sheet === "place" && !d.trainAt && (
              <div className="stack">
                <TrainAtSwitch d={d} compact />
                <div className="stack-sm">
                  <button className={`pick-row ${!place ? "on" : ""}`} onClick={() => setPlace(null)}><b>Any equipment</b><span className="muted">Exercises as written</span></button>
                  <button className={`pick-row ${place ? "on" : ""}`} onClick={() => setPlace("mine")}>
                    <b>Only what I have</b><span className="muted small">{placeSummary(places[0])}</span>
                  </button>
                </div>
                <span className="small muted">Moves that need something you don&apos;t have are swapped for ones you can do.</span>
                <Link className="link small" href="/places">Change equipment ›</Link>
                <button className="btn primary" onClick={() => setSheet(null)}>Done</button>
              </div>
            )}
          </div>
        </div>
      )}

      {swapAt && preview && (() => {
        const e = preview.blocks[swapAt[0]]?.exercises[swapAt[1]];
        if (!e) return null;
        const from = p.blocks[swapAt[0]].lines[swapAt[1]].name;
        return (
          <SwapSheet
            d={d} w={preview} e={e} have={fit.have}
            onClose={() => setSwapAt(null)}
            onSwap={(x, scope) => {
              setFit({ ...fit, swaps: { ...(fit.swaps ?? {}), [from]: x.name } });
              if (scope === "always") update((dd) => { dd.libSwaps ??= {}; dd.libSwaps[w.key] = { ...(dd.libSwaps[w.key] ?? {}), [from]: x.name }; });
              setSwapAt(null);
            }}
          />
        );
      })()}

      {watch && <WatchMoves title={watch.title} lines={watch.lines} onClose={() => setWatch(null)} />}

    </>
  );
}


const LOAD = ["Light", "Moderate", "Heavy"] as const;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const firstSentence = (t: string) => (t.match(/^[^.]*\./)?.[0] ?? t);
/** What a move works, from GIDDIT's exercise list ("Legs", "Back"…); warm-up stretches have none. */
// Plain words for beginners: "10 reps", "30 sec", "10 each side".
const plainAmt = (l: Line) => {
  if (l.secs !== null) return l.secs >= 60 ? `${clock(l.secs)} min` : `${l.secs} sec`;
  return `${l.reps}${sided(l.name, l.note) ? " each side" : " reps"}`;
};
