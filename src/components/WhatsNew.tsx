"use client";

// What's New on Home (owner, Dec 10): for people who don't know what to do yet. A featured ready-made workout,
// advertised: a big title on its colour, "N blocks · X min", Train With Us (starts it) and Preview Blocks. Under it,
// its blocks as small cards (⟳ 3x · Circuit, then the moves). Preview opens every block in the circuit-card layout
// (amount on the left, move on the right, grey note). Then "New to training? Start here": short, easy workouts.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { HeroFigure } from "./ExerciseFigure";
import { MusicButton } from "./MusicButton";
import { Shelf, ShelfCard, weekNumber } from "./Shelf";
import { ChevronLeft, RepeatIcon } from "./Icons";
import { LIBRARY, category, defaultFit, plan, toWorkout, type LibWorkout, type Line } from "@/lib/library";
import { update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

type Sec = { name: string; rounds: number; rest: number; lines: Line[]; kind: string };

function sections(w: LibWorkout, d: Data): Sec[] {
  const p = plan(w, defaultFit(d));
  return [
    ...(p.prep.length ? [{ name: "Warm-up", rounds: 1, rest: 0, lines: p.prep, kind: "Mobility" }] : []),
    ...p.blocks.map((b) => ({ name: b.name, rounds: b.rounds, rest: b.rest, lines: b.lines, kind: b.rounds > 1 ? "Circuit" : "Block" })),
    ...(p.cool.length ? [{ name: "Cooldown", rounds: 1, rest: 0, lines: p.cool, kind: "Recovery" }] : []),
  ];
}

/** This week's featured workout: turns over every Monday; only ones with 2+ blocks so the preview has something to show. */
export function featured(): LibWorkout {
  const pool = LIBRARY.filter((w) => w.blocks.length >= 2);
  return (pool.length ? pool : LIBRARY)[weekNumber() % (pool.length || LIBRARY.length)];
}

export function WhatsNew({ d }: { d: Data }) {
  const router = useRouter();
  const [preview, setPreview] = useState(false);
  const w = featured();
  const c = category(w.cat)!;
  const fit = defaultFit(d);
  const p = plan(w, fit);
  const secs = sections(w, d);
  const start = () => { const nw = toWorkout(w, fit, todayKey(), "in_progress"); update((x) => { x.workouts[nw.id] = nw; }); router.push(`/workout/${nw.id}`); };
  const starters = LIBRARY.filter((x) => x !== w && plan(x, { ...fit, level: 0 }).minutes <= 25).sort((a, b) => (a.impact === "low" ? 0 : 1) - (b.impact === "low" ? 0 : 1)).slice(0, 8);

  return (
    <section className="stack" aria-label="What's New">
      <div className="between" style={{ alignItems: "flex-end" }}>
        <div>
          <h2 className="title" style={{ fontSize: 26 }}>What&apos;s New</h2>
          <span className="small muted">Ready-made by your coach · just press start</span>
        </div>
        <Link className="pill-btn" href="/workout/browse">See all</Link>
      </div>

      <div className="feature-card" style={{ "--from": c.from, "--to": c.to } as CSSProperties}>
        <span className="feature-fig" aria-hidden><HeroFigure id={w.fig} size={230} /></span>
        <div className="feature-top">
          <span className="feature-tag">Featured</span>
          <span className="num">{secs.length} Blocks · {p.minutes} min</span>
        </div>
        <div className="feature-txt">
          <span className="feature-kicker">{c.name} · {w.focus}</span>
          <h3>{w.name}</h3>
        </div>
        <div className="row" style={{ gap: 10, position: "relative", zIndex: 2 }}>
          <button className="feature-go" onClick={start}>Train With Us</button>
          <button className="feature-ghost" onClick={() => setPreview(true)}>Preview Blocks</button>
        </div>
      </div>

      <div className="hscroll block-row">
        {secs.map((s, i) => (
          <button key={i} className="block-card" onClick={() => setPreview(true)}>
            <span className="between">
              <span className={`rounds-chip ${s.rounds > 1 ? "multi" : ""}`}><RepeatIcon size={14} /> {s.rounds}x</span>
              <span className="small muted">{s.kind}</span>
            </span>
            <b>{s.name}</b>
            <span className="small muted">{s.lines.slice(0, 3).map((l) => l.name).join(" · ")}</span>
          </button>
        ))}
      </div>

      <Shelf title="New to training? Start here" href="/workout/browse">
        {starters.map((x) => <ShelfCard key={x.key} w={x} fit={{ ...fit, level: 0 }} />)}
      </Shelf>

      {preview && <BlocksSheet d={d} w={w} secs={secs} minutes={p.minutes} onStart={start} onClose={() => setPreview(false)} />}
    </section>
  );
}

const clock = (s: number) => (s >= 60 && s % 60 === 0 ? `${s / 60} min` : `${s} seconds`);
const amount = (l: Line) => (l.secs !== null ? clock(l.secs) : `${l.reps} reps`);

function BlocksSheet({ d, w, secs, minutes, onStart, onClose }: { d: Data; w: LibWorkout; secs: Sec[]; minutes: number; onStart: () => void; onClose: () => void }) {
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet qsheet" role="dialog" aria-modal="true" aria-label={`${w.name}: the blocks`} onClick={(e) => e.stopPropagation()}>
        <div className="qtop">
          <button className="qicon" aria-label="Close" onClick={onClose}><ChevronLeft size={24} /></button>
          <span className="qtop-title" style={{ flex: 1, textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", textTransform: "uppercase", letterSpacing: ".06em", fontSize: 13, color: "var(--text-muted)" }}>{w.name}</span>
          <span style={{ width: 44 }} />
        </div>
        <div className="qbody">
          <p className="qsum num">{secs.length} blocks · {minutes} min · {w.format}</p>
          {secs.map((s, i) => (
            <section key={i} className="qcard" style={{ "--c": category(w.cat)?.from } as CSSProperties}>
              <div className="qcard-head">
                <h3 style={{ fontSize: 24 }}>{s.name}</h3>
                <span className="qrounds num" style={{ fontSize: 22 }}><RepeatIcon size={22} /> {s.rounds}x</span>
              </div>
              {s.lines.map((l, j) => (
                <div key={j} className="qline">
                  <span className="qamt num">{amount(l)}</span>
                  <span className="qmove"><b>{l.name}</b>{(l.extra || l.note) && <span>{[l.extra, l.note].filter(Boolean).join(" · ")}</span>}</span>
                </div>
              ))}
              {s.rounds > 1 && s.rest > 0 && (
                <div className="qline"><span className="qamt num">{clock(s.rest)}</span><span className="qmove"><b>Rest</b><span>then go again</span></span></div>
              )}
              <Link className="qdrills" href={`/workout/browse/${w.key}`} onClick={onClose}><span className="qplay">▶</span> View drills</Link>
            </section>
          ))}
        </div>
        <div className="qcta">
          <button className="qstart" onClick={onStart}>Start Workout</button>
          <MusicButton d={d} className="qmusic" />
        </div>
      </div>
    </div>
  );
}
