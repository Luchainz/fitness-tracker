"use client";

// A ready-made workout (3.4, Dec 9): title, time / focus / equipment / format, what it's for, then every section
// (Prep, the circuits with their rounds, Cooldown). Three chips fit it to you: Level (+ easy on joints), Time, Place.
// Any move can be swapped before you start (⇄).
import Link from "next/link";
import { placeSummary } from "@/lib/places";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { SaveButton } from "@/components/LibraryCards";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { timeOptions, switchOptions, sided, sectionInDraft, toggleSection, LEVEL_NAMES, ageOf, category, defaultFit, libWorkout, libraryHistory, placesOf, plan, swappedCount, toWorkout, type Fit, type Level, type Line } from "@/lib/library";
import { update } from "@/lib/store";
import { getPlanFor, setPlanFor } from "@/lib/planFor";
import { howtoHref } from "@/lib/moves";
import { sideCue } from "@/lib/workouts";
import type { Data } from "@/lib/types";
import { SwapSheet } from "@/components/workout/SwapSheet";
import { SwitchSheet } from "@/components/workout/SwitchSheet";
import { WatchMoves } from "@/components/WatchMoves";
import { MusicButton } from "@/components/MusicButton";
import { FoldAll, FoldChevron, useFolds } from "@/components/Fold";
import { ChevronDown, PlayIcon, RepeatTimes, XIcon } from "@/components/Icons";

export default function LibraryWorkout() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

const ic = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "var(--accent)", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
const FOCUS = <svg {...ic}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="0.8" fill="var(--accent)" /></svg>;
const GEAR = <svg {...ic}><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></svg>;
const FORMAT = <svg {...ic}><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></svg>;

function Body({ d }: { d: Data }) {
  const { key } = useParams<{ key: string }>();
  const router = useRouter();
  const w = libWorkout(key);
  const [fit, setFit] = useState<Fit>(() => ({ ...defaultFit(d), swaps: d.libSwaps?.[key] }));
  const [sheet, setSheet] = useState<null | "level" | "time" | "place" | "switch">(null);
  const [swapAt, setSwapAt] = useState<[number, number] | null>(null); // block, line
  const [watch, setWatch] = useState<{ title: string; lines: Line[] } | null>(null);
  const [planning, setPlanning] = useState(false);
  const [planFor, setPf] = useState<string | null>(null);
  useEffect(() => { const pf = getPlanFor(); if (pf) { setPf(pf); setDay(pf); } }, []);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("plan")) { setPlanning(true); setTimeout(() => document.getElementById("plan-day")?.scrollIntoView({ behavior: "smooth", block: "center" }), 300); } }, []);
  const [day, setDay] = useState(addDays(todayKey(), 1));
  const [more, setMore] = useState(false);
  const folds = useFolds(`lib:${key}`);

  if (!w) return <p className="muted">That workout isn't here any more. <Link className="link" href="/workout">Back to Workouts</Link></p>;
  const c = category(w.cat)!;
  const p = plan(w, fit);
  const hist = libraryHistory(d, w.key);
  const age = ageOf(d.profile);
  const setJoints = (on: boolean) => { setFit({ ...fit, joints: on }); update((x) => { x.fit = { ...x.fit, joints: on }; }); };
  const places = placesOf(d);
  const place = places.find((pl) => pl.id === d.place);
  const setPlace = (id: string | null) => {
    update((x) => { if (id) x.place = id; else delete x.place; });
    setFit({ ...fit, have: id ? places.find((pl) => pl.id === id)?.equipment : undefined });
  };
  const changed = swappedCount(p);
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
  const planItFor = (date: string) => {
    const nw = toWorkout(w, fit, date, "planned");
    update((x) => { x.workouts[nw.id] = nw; });
    setPlanFor(null);
    router.push("/");
  };
  const planIt = () => {
    const nw = toWorkout(w, fit, day, "planned");
    update((x) => { x.workouts[nw.id] = nw; });
    setPlanFor(null);
    router.push("/workout?tab=scheduled");
  };

  return (
    <>
      <div className="cat-card cat-hero" style={{ "--from": c.from, "--to": c.to, height: 260 } as React.CSSProperties}>
        <span className="hero-word">{c.name}</span>
      </div>
      <div className="float-top" style={{ right: 14, display: "flex", justifyContent: "space-between" }}>
        <BackButton />
        <span style={{ background: "var(--surface)", borderRadius: "50%" }}><SaveButton d={d} k={`l:${w.key}`} name={w.name} /></span>
      </div>

      <div className="stack-sm">
        <span className="cat-tag" style={{ color: `color-mix(in srgb, ${c.from} 65%, var(--text))` }}>{c.name}</span>
        <h1 className="title" style={{ fontSize: 30 }}>{w.name}</h1>
        {hist.times > 0 && <span className="small muted">Done {hist.times}× · last {shortDate(hist.last!)}</span>}
      </div>

      <div className="stat-strip">
        <div className="stat"><span className="v">{p.minutes} min</span><span className="k">{fit.mins ? "Fitted time" : "Time"}</span></div>
        <div className="stat"><span className="v">{LEVEL_NAMES[fit.level]}</span><span className="k">{fit.joints ? "Easy on joints" : "Level"}</span></div>
        <div className="stat"><span className="v">{place ? "What I have" : w.gear === "none" ? "None" : w.gear === "gym" ? "Full gym" : "Home kit"}</span><span className="k">Equipment</span></div>
      </div>

      <div className="stack" style={{ gap: 12 }}>
        <div className="info-row">{FOCUS}<span>{w.focus}</span></div>
        {!["Full Gym", "None"].includes(w.equipment) && <div className="info-row">{GEAR}<span>{w.equipment}</span></div>}
        <div className="info-row">{FORMAT}<span>{w.format}{w.impact === "low" ? " · Low impact" : ""}</span></div>
      </div>

      <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>{w.desc}</p>

      {/* Personal trainer: three chips fit the same workout to the person */}
      <div className="fit-chips" role="group" aria-label="Fit this workout">
        <button className="fit-chip" onClick={() => setSheet("level")}>{LEVEL_NAMES[fit.level]}{fit.joints ? " · joints" : ""} <ChevronDown size={14} /></button>
        <button className="fit-chip" onClick={() => setSheet("time")}>{p.minutes} min <ChevronDown size={14} /></button>
        <button className="fit-chip" onClick={() => setSheet("place")}>{place ? "Only what I have" : "Any equipment"} <ChevronDown size={14} /></button>
        <button className="fit-chip" style={{ borderColor: "var(--border)" }} onClick={() => setSheet("switch")}>⇄ Switch</button>
      </div>
      {changed > 0 && (
        <span className="small" style={{ color: "var(--accent)" }}>
          {changed} move{changed === 1 ? "" : "s"} changed to fit {place ? "what you have" : "your swaps"}. Marked “instead of” below.
        </span>
      )}

      <div className="between"><h2 className="title" style={{ fontSize: 22 }}>The plan</h2><FoldAll folds={folds} keys={planSecs.map((_, i) => String(i))} /></div>
      {planSecs.map((b, i) => {
        const bi = i - (p.prep.length ? 1 : 0);
        const swappable = bi >= 0 && bi < p.blocks.length;
        return <Section key={i} n={i + 1} name={b.name} rounds={b.rounds} rest={b.rest} lines={b.lines} open={folds.isOpen(String(i))} onToggle={() => folds.toggle(String(i))} onSwap={swappable ? (li) => setSwapAt([bi, li]) : undefined} onWatch={() => setWatch({ title: b.name, lines: b.lines })}
          added={swappable ? sectionInDraft(d, w, b.name) : undefined} onAdd={swappable ? () => toggleSection(w, fit, bi) : undefined} />;
      })}

      <section className="card" style={{ gap: 8 }}>
        <button className="between" style={{ background: "none", border: 0, padding: 0, color: "inherit" }} onClick={() => setMore(!more)} aria-expanded={more}>
          <b>Coach tips</b><span className="link">{more ? "Hide" : "Show"}</span>
        </button>
        {more && (
          <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
            <li>Pick a weight you could lift 2 more times at the end of each set. When the last set feels easy, go up next time.</li>
            <li>Circuits: do each move once, back to back, then rest and repeat for the rounds shown.</li>
            <li>Sharp pain means stop. Burning muscles are fine; hurting joints are not. Turn on <b>Easy on joints</b> any time.</li>
            <li>New to a move? Tap it during the workout to see the 3D how-to.</li>
          </ul>
        )}
      </section>

      {planning && (
        <section className="card" id="plan-day">
          <b>Plan it for a day</b>
          <input className="input" type="date" value={day} min={todayKey()} onChange={(e) => setDay(e.target.value)} />
          <div className="row">
            <button className="btn primary small" onClick={planIt} disabled={!day}>Put it on my calendar</button>
            <button className="btn small" onClick={() => setPlanning(false)}>Cancel</button>
          </div>
        </section>
      )}

      {sheet === "switch" && (
        <SwitchSheet
          options={switchOptions(d, todayKey(), w)} started={false}
          onClose={() => setSheet(null)}
          onShorter={() => { setFit({ ...fit, mins: Math.max(15, Math.round((p.minutes * 0.65) / 5) * 5) }); setSheet(null); }}
          onOtherGear={() => { setFit({ ...fit, have: ["Bodyweight", "Dumbbells", "Kettlebell", "Barbell", "Bands"] }); setSheet(null); }}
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
                <span className="small muted">Changes the version of each move, the reps and the rounds. Your usual level is in Profile.</span>
                <div className="switch-row">
                  <span><b>Easy on joints</b><span className="small muted" style={{ display: "block" }}>No jumping or running: low-impact swaps{age !== null && age >= 65 ? " (on for 65+)" : ""}</span></span>
                  <button role="switch" aria-checked={fit.joints} aria-label="Easy on joints" className={`switch ${fit.joints ? "on" : ""}`} onClick={() => setJoints(!fit.joints)}><i /></button>
                </div>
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
            {sheet === "place" && (
              <div className="stack">
                <div className="stack-sm">
                  <button className={`pick-row ${!place ? "on" : ""}`} onClick={() => setPlace(null)}><b>Any equipment</b><span className="muted">Moves as written</span></button>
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

      <div className="sticky-cta">
        {planFor
          ? <button className="btn primary grow" onClick={() => { setDay(planFor); planItFor(planFor); }}>Plan for {shortDate(planFor).replace(/^\w+, /, "")}</button>
          : <button className="btn grow" style={{ flex: "0 0 30%" }} onClick={() => setPlanning(true)}>Plan</button>}
        <button className={`btn grow ${planFor ? "" : "primary"}`} onClick={start}>{planFor ? "Start now" : `Start · ${p.minutes} min`}</button>
        <MusicButton d={d} />
      </div>
    </>
  );
}

function Section({ n, name, rounds, rest, lines, open, onToggle, onSwap, onWatch, added, onAdd }: { n: number; name: string; rounds: number; rest?: number; lines: Line[]; open: boolean; onToggle: () => void; onSwap?: (i: number) => void; onWatch: () => void; added?: boolean; onAdd?: () => void }) {
  return (
    <section className={`sec-card ${open ? "" : "closed"}`}>
      <div className="sec-head">
        <button className="row sec-toggle" style={{ gap: 12, alignItems: "center" }} onClick={onToggle} aria-expanded={open}>
          <span className="sec-n">{n}</span>
          <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}><h3>{name}</h3>{!open && <small className="muted">{lines.length} moves · tap to open</small>}</span>
          <FoldChevron open={open} />
        </button>
        <span className={`repeat-badge ${rounds > 1 ? "" : "one"}`} role="img" aria-label={rounds > 1 ? `Repeat ${rounds} times` : "Once through"} title={rounds > 1 ? `Repeat ${rounds} times` : "Once through"}><RepeatTimes n={rounds} size={34} /><span className="repeat-word">{rounds > 1 ? "times" : "once"}</span></span>
      </div>
      {open && <>
      {lines.map((l, i) => (
        <div key={i} className="sec-line">
          <span className="grow">
            <Link className="mv" href={howtoHref(l.name)} style={{ display: "block", color: "inherit" }}>{l.name} <span className="small faint">ⓘ</span></Link>
            {(() => { const sc = sideCue(l.name, sided(l.name, l.note)); return sc ? <span className="side-cue"><b>L</b><b>R</b>{sc === "each" ? "Each side" : "Alternate sides"}</span> : null; })()}
            {(l.extra || (l.note && !/^each side$/i.test(l.note)) || l.was) && <div className="nt">{[l.was && `instead of ${l.was}`, l.extra, l.note && !/^each side$/i.test(l.note) ? l.note : ""].filter(Boolean).join(" · ")}</div>}
          </span>
          <span className="amt-pill">{pill(l)}</span>
          {onSwap && <button className="icon-btn sm plain" style={{ color: "var(--text-muted)" }} aria-label={`Swap ${l.name}`} onClick={() => onSwap(i)}>⇄</button>}
        </div>
      ))}
      {!!rest && rounds > 1 && (
        <div className="sec-line rest"><span className="grow">Rest, then go again</span><span className="amt-pill">{clock(rest)}</span></div>
      )}
      <button className="watch-btn" onClick={onWatch}><span className="watch-btn-ic"><PlayIcon size={14} /></span> Watch the moves <span className="muted">· {lines.length}</span></button>
      {onAdd && (
        <div className="sec-add-row">
          <button className={`sec-add ${added ? "on" : ""}`} aria-pressed={!!added} onClick={onAdd}>{added ? "✓ In my workout" : "+ Add just this part to my workout"}</button>
          {added && <Link className="link small" href="/workout/new">Review ›</Link>}
        </div>
      )}
      </>}
    </section>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const pill = (l: Line) => (l.secs !== null ? clock(l.secs) : `×${l.reps}`);
