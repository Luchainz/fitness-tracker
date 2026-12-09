"use client";

// A ready-made workout (3.4, Dec 9): title, time / focus / equipment / format, what it's for, then every section
// (Prep, the circuits with their rounds, Cooldown). Fitted to you: level, easy on joints, short on time.
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { HeroFigure } from "@/components/ExerciseFigure";
import { RepeatIcon } from "@/components/Icons";
import { SaveButton } from "@/components/LibraryCards";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { LEVEL_NAMES, ageOf, category, defaultFit, libWorkout, libraryHistory, plan, toWorkout, type Fit, type Level, type Line } from "@/lib/library";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function LibraryWorkout() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

const I = {
  time: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M10 1.5h4v2h-4z" /><circle cx="12" cy="13.5" r="8.5" /><path d="M12 8.5v5.2l3 2" stroke="var(--bg)" strokeWidth="2.2" strokeLinecap="round" fill="none" /></svg>,
  focus: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="14" cy="4" r="2" fill="currentColor" /><path d="M6 10l4-2 4 1 3 4M10 8l-2 6 4 3v5M8 14l-4 7" /></svg>,
  gear: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8.5 7a3.5 3.5 0 017 0v1h-2V7a1.5 1.5 0 00-3 0v1h-2z" /><path d="M6 9h12l1 9a3 3 0 01-3 3H8a3 3 0 01-3-3z" /></svg>,
  format: <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M7 8.5h10M7 12h10M7 15.5h10" stroke="var(--bg)" strokeWidth="2" strokeLinecap="round" /></svg>,
};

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
        <h1 className="title" style={{ fontSize: 30 }}>{p.minutes}-Min {w.name}</h1>
        <span className="muted">By GIDDIT Coach · {c.name}{hist.times ? ` · Done ${hist.times}×, last ${shortDate(hist.last!)}` : ""}</span>
      </div>

      <div className="stack" style={{ gap: 16, padding: "4px 0" }}>
        <div className="info-row">{I.time}<span>{p.minutes} min · {LEVEL_NAMES[fit.level]}{fit.joints ? " · Easy on joints" : ""}{fit.quick ? " · Short version" : ""}</span></div>
        <div className="info-row">{I.focus}<span>{w.focus}</span></div>
        <div className="info-row">{I.gear}<span>{w.equipment}</span></div>
        <div className="info-row">{I.format}<span>{w.format}{w.impact === "low" ? " · Low impact" : ""}</span></div>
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

      {p.prep.length > 0 && <Section name="Prep" rounds={1} lines={p.prep} />}
      {p.blocks.map((b, i) => <Section key={i} name={b.name} rounds={b.rounds} rest={b.rest} lines={b.lines} />)}
      {p.cool.length > 0 && <Section name="Cooldown" rounds={1} lines={p.cool} />}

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
        <button className="btn primary grow" onClick={start}>Start Workout</button>
        <button className="btn" style={{ width: 54, padding: 0, flex: "none" }} aria-label="Plan it for a day" onClick={() => setPlanning(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
        </button>
      </div>
    </>
  );
}

function Section({ name, rounds, rest, lines }: { name: string; rounds: number; rest?: number; lines: Line[] }) {
  return (
    <section className="sec-card">
      <div className="sec-head">
        <h3>{name}</h3>
        <span className="rounds"><RepeatIcon size={20} /> {rounds}x</span>
      </div>
      {lines.map((l, i) => (
        <div key={i} className="sec-line">
          <span className="amt">{l.amount}</span>
          <span>
            <div className="mv">{l.name}{l.extra && <span className="muted" style={{ fontWeight: 500 }}> · {l.extra}</span>}</div>
            {l.note && <div className="nt">{l.note}</div>}
          </span>
        </div>
      ))}
      {!!rest && rounds > 1 && (
        <div className="sec-line"><span className="amt">{rest} seconds</span><span className="mv">Rest</span></div>
      )}
    </section>
  );
}
