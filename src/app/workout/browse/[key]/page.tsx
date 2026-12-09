"use client";

// A ready-made workout (3.4, Dec 9): title, time / focus / equipment / format, what it's for, then every section
// (Prep, the circuits with their rounds, Cooldown). Fitted to you: level, easy on joints, short on time.
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { HeroFigure } from "@/components/ExerciseFigure";
import { SaveButton } from "@/components/LibraryCards";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { LEVEL_NAMES, ageOf, category, defaultFit, libWorkout, libraryHistory, plan, toWorkout, type Fit, type Level, type Line } from "@/lib/library";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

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
  const [fit, setFit] = useState<Fit>(() => defaultFit(d));
  const [showFit, setShowFit] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [day, setDay] = useState(addDays(todayKey(), 1));
  const [more, setMore] = useState(false);

  if (!w) return <p className="muted">That workout isn't here any more. <Link className="link" href="/workout">Back to Workouts</Link></p>;
  const c = category(w.cat)!;
  const p = plan(w, fit);
  const hist = libraryHistory(d, w.key);
  const age = ageOf(d.profile);
  const setJoints = (on: boolean) => { setFit({ ...fit, joints: on }); update((x) => { x.fit = { ...x.fit, joints: on }; }); };

  const start = () => {
    const nw = toWorkout(w, fit, todayKey(), "in_progress");
    update((x) => { x.workouts[nw.id] = nw; });
    router.push(`/workout/${nw.id}`);
  };
  const planIt = () => {
    const nw = toWorkout(w, fit, day, "planned");
    update((x) => { x.workouts[nw.id] = nw; });
    router.push("/workout?tab=scheduled");
  };

  return (
    <>
      <div className="cat-card cat-hero" style={{ "--from": c.from, "--to": c.to, height: 260 } as React.CSSProperties}>
        <span className="fig" style={{ right: "50%", transform: "translateX(50%)", bottom: -30 }}><HeroFigure id={w.fig} size={290} /></span>
      </div>
      <div style={{ position: "absolute", top: 14, left: 14, right: 14, zIndex: 5, display: "flex", justifyContent: "space-between" }}>
        <BackButton />
        <span style={{ background: "var(--surface)", borderRadius: "50%" }}><SaveButton d={d} k={`l:${w.key}`} name={w.name} /></span>
      </div>

      <div className="stack-sm">
        <span className="cat-tag" style={{ color: c.from }}>{c.name}</span>
        <h1 className="title" style={{ fontSize: 30 }}>{w.name}</h1>
        {hist.times > 0 && <span className="small muted">Done {hist.times}× · last {shortDate(hist.last!)}</span>}
      </div>

      <div className="stat-strip">
        <div className="stat"><span className="v">{p.minutes} min</span><span className="k">{fit.quick ? "Short version" : "Time"}</span></div>
        <div className="stat"><span className="v">{LEVEL_NAMES[fit.level]}</span><span className="k">{fit.joints ? "Easy on joints" : "Level"}</span></div>
        <div className="stat"><span className="v">{w.gear === "none" ? "None" : w.gear === "gym" ? "Full gym" : "Home kit"}</span><span className="k">Equipment</span></div>
      </div>

      <div className="stack" style={{ gap: 12 }}>
        <div className="info-row">{FOCUS}<span>{w.focus}</span></div>
        {!["Full Gym", "None"].includes(w.equipment) && <div className="info-row">{GEAR}<span>{w.equipment}</span></div>}
        <div className="info-row">{FORMAT}<span>{w.format}{w.impact === "low" ? " · Low impact" : ""}</span></div>
      </div>

      <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>{w.desc}</p>

      {/* Personal trainer: the same workout, fitted to the person */}
      <section className="card" style={{ border: "1px solid var(--accent-border)" }}>
        <button className="between" style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left" }} onClick={() => setShowFit(!showFit)} aria-expanded={showFit}>
          <span>
            <b>Fitted to you</b>
            <span className="small muted" style={{ display: "block" }}>
              {LEVEL_NAMES[fit.level]}{fit.joints ? " · easy on joints" : ""}{fit.quick ? " · short on time" : ""}. Tap to change.
            </span>
          </span>
          <span className="link">{showFit ? "Done" : "Change"}</span>
        </button>
        {showFit && (
          <>
            <div className="seg full">
              {LEVEL_NAMES.map((l, i) => <button key={l} className={fit.level === i ? "on" : ""} aria-pressed={fit.level === i} onClick={() => setFit({ ...fit, level: i as Level })}>{l}</button>)}
            </div>
            <span className="small muted">Changes the version of each move, the reps and the rounds. Your usual level is set in Profile.</span>
            <div className="switch-row">
              <span><b>Easy on joints</b><span className="small muted" style={{ display: "block" }}>No jumping or running: low-impact swaps{age !== null && age >= 65 ? " (on for 65+)" : ""}</span></span>
              <button role="switch" aria-checked={fit.joints} aria-label="Easy on joints" className={`switch ${fit.joints ? "on" : ""}`} onClick={() => setJoints(!fit.joints)}><i /></button>
            </div>
            <div className="switch-row">
              <span><b>Short on time</b><span className="small muted" style={{ display: "block" }}>Fewer rounds, shorter warm-up and cooldown</span></span>
              <button role="switch" aria-checked={fit.quick} aria-label="Short on time" className={`switch ${fit.quick ? "on" : ""}`} onClick={() => setFit({ ...fit, quick: !fit.quick })}><i /></button>
            </div>
          </>
        )}
      </section>

      <h2 className="title" style={{ fontSize: 22 }}>The plan</h2>
      {[
        ...(p.prep.length ? [{ name: "Warm-up", rounds: 1, rest: 0, lines: p.prep }] : []),
        ...p.blocks,
        ...(p.cool.length ? [{ name: "Cooldown", rounds: 1, rest: 0, lines: p.cool }] : []),
      ].map((b, i) => <Section key={i} n={i + 1} name={b.name} rounds={b.rounds} rest={b.rest} lines={b.lines} />)}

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
        <section className="card">
          <b>Plan it for a day</b>
          <input className="input" type="date" value={day} min={todayKey()} onChange={(e) => setDay(e.target.value)} />
          <div className="row">
            <button className="btn primary small" onClick={planIt} disabled={!day}>Put it on my calendar</button>
            <button className="btn small" onClick={() => setPlanning(false)}>Cancel</button>
          </div>
        </section>
      )}

      <div className="sticky-cta">
        <button className="btn grow" style={{ flex: "0 0 30%" }} onClick={() => setPlanning(true)}>Plan</button>
        <button className="btn primary grow" onClick={start}>Start · {p.minutes} min</button>
      </div>
    </>
  );
}

function Section({ n, name, rounds, rest, lines }: { n: number; name: string; rounds: number; rest?: number; lines: Line[] }) {
  return (
    <section className="sec-card">
      <div className="sec-head">
        <span className="row" style={{ gap: 12, alignItems: "center" }}>
          <span className="sec-n">{n}</span>
          <h3>{name}</h3>
        </span>
        {rounds > 1 && <span className="rounds-badge">{rounds} rounds</span>}
      </div>
      {lines.map((l, i) => (
        <div key={i} className="sec-line">
          <span className="grow">
            <div className="mv">{l.name}</div>
            {(l.extra || l.note) && <div className="nt">{[l.extra, l.note].filter(Boolean).join(" · ")}</div>}
          </span>
          <span className="amt-pill">{pill(l)}</span>
        </div>
      ))}
      {!!rest && rounds > 1 && (
        <div className="sec-line rest"><span className="grow">Rest, then go again</span><span className="amt-pill">{clock(rest)}</span></div>
      )}
    </section>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const pill = (l: Line) => (l.secs !== null ? clock(l.secs) : `×${l.reps}`);
