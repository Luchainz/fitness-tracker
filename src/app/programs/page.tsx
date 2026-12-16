"use client";

import { Em } from "@/components/LineIcons";
import { AppHeader } from "@/components/Brand";
import Link from "next/link";
import { AddEx, OpenClose } from "@/components/Icons";
import { PlanWeeks } from "@/components/PlanWeeks";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Screen } from "@/components/Chrome";
import { KINDS, L, LV, MUSCLE, MUSCLES, PRESETS } from "@/lib/content/programs";
import { shortDate, todayKey } from "@/lib/dates";
import { countEdits, editDay, moveName, schemeFor, nextMonday, programWeek, programWorkouts, suggestions } from "@/lib/programs";
import { uid, update } from "@/lib/store";
import type { Data, ProgramChoice, ProgramRun } from "@/lib/types";

// Programs (3.19): 2–4 week plans that level up; Ready to go presets or set your own; edit any day.
export default function Programs() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

const preset = (i: number): ProgramChoice => {
  const [name, kind, days, lv, weeks, body] = PRESETS[i];
  return { name, kind, days, lv, weeks, body, ov: {} };
};

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const active = d.programs.find((p) => p.status === "active");
  const params = useSearchParams();
  const [c, setC] = useState<ProgramChoice>(() => preset(Math.min(PRESETS.length - 1, Math.max(0, Number(params.get("p")) || 0))));
  const [editDayIdx, setEditDayIdx] = useState(-1);
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState("");
  const K = KINDS[c.kind];
  const W = c.weeks;
  const edits = countEdits(c);

  const title = c.name || `${K.name} · ${W} weeks`;

  const start = () => {
    const id = uid(), monday = nextMonday();
    const run: ProgramRun = { ...c, name: title, id, status: "active", startDate: monday, createdAt: Date.now() };
    update((dd) => {
      for (const p of dd.programs) if (p.status === "active") p.status = "ended";
      dd.programs.push(run);
      for (const w of programWorkouts(run, id, monday)) dd.workouts[w.id] = w;
    });
    setMsg(`Started ✓ on your calendar from ${shortDate(monday)}`);
  };
  const saveForLater = () => {
    const id = uid();
    update((dd) => { dd.programs.push({ ...c, name: title, id, status: "saved", createdAt: Date.now() }); dd.saved.push(`p:${id}`); });
    setMsg("Saved ✓ It's in Saved on the Workout tab.");
  };

  // Owner, Dec 12: "3 steps max". 1) how often and how long, 2) look over the days (open one to swap or remove a
  // move), 3) Start. Changes apply to every week. No level tabs, presets grid or build-your-own dropdowns here.
  const cat = PLAN_STYLE[c.kind] ?? KINDS[c.kind]?.name ?? "Your";
  return (
    <>
      <AppHeader d={d} />
      <Link className="link small" href="/workout" style={{ alignSelf: "flex-start" }}>‹ Workouts</Link>

      {active && active.name !== title && <ActiveCard d={d} run={active} />}

      <div className="stack-sm" style={{ gap: 4 }}>
        <span className="cat-tag" style={{ color: K.color }}>{cat} plan</span>
        <h1 className="title page-title">{title}</h1>
        <span className="small muted">{PLAN_ABOUT[c.kind] ?? ""} It gets a little harder each week.</span>
      </div>

      <section className="card plan-step">
        <span className="plan-n">1</span>
        <b>How often, and for how long?</b>
        <div className="seg plan-seg" role="group" aria-label="Days a week">
          {[3, 5, 7].map((n) => <button key={n} className={c.days === n ? "on" : ""} aria-pressed={c.days === n} onClick={() => { setC((x) => ({ ...x, days: n, ov: {} })); setMsg(""); }}>{n} days</button>)}
        </div>
        <div className="seg plan-seg" role="group" aria-label="How long">
          {[1, 2, 3, 4].map((n) => <button key={n} className={c.weeks === n ? "on" : ""} aria-pressed={c.weeks === n} onClick={() => { setC((x) => ({ ...x, weeks: n })); setMsg(""); }}>{n === 1 ? "1 wk" : `${n} wks`}</button>)}
        </div>
      </section>

      <section className="card plan-step">
        <span className="plan-n">2</span>
        <b>Your days</b>
        <span className="small muted">Tap a day to see its exercises. Tap an exercise to set sets, reps and weight.</span>
        {programWeek(c, 0).map((day, i) => (
          <DayCard key={day.weekday} c={c} setC={setC} day={day} w={0} editing={editDayIdx === i}
            onEdit={() => setEditDayIdx(i)} onDone={() => setEditDayIdx(-1)} />
        ))}
        {edits > 0 && (resetting ? (
          <div className="row">
            <span className="small grow">Undo your changes?</span>
            <button className="btn tiny" onClick={() => setResetting(false)}>Keep</button>
            <button className="btn tiny danger" onClick={() => { setC((x) => ({ ...x, ov: {} })); setResetting(false); setEditDayIdx(-1); }}>Undo all</button>
          </div>
        ) : <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setResetting(true)}>Back to the original</button>)}
      </section>

      <section className="card plan-step">
        <span className="plan-n">3</span>
        <b>Start it</b>
        <span className="small muted">It goes on your calendar from {shortDate(nextMonday())}.</span>
        {msg && <span className="small accent" role="status">{msg}</span>}
        <div className="row">
          <button className="btn icon-only" aria-label="Save for later" onClick={saveForLater}><Em e="🔖" /></button>
          <button className="btn primary grow" disabled={msg.startsWith("Started")} onClick={() => { start(); }}>{msg.startsWith("Started") ? "Started ✓" : "Start plan"}</button>
        </div>
        {msg.startsWith("Started") && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => router.push("/progress")}>See it on the calendar ›</button>}
      </section>
    </>
  );
}

const PLAN_STYLE: Record<string, string> = { ppl: "Strength", ul: "Strength", full: "Strength", hiit: "HIIT", pilates: "Pilates", yoga: "Yoga", box: "Boxing", glute: "Glutes & legs" };
const PLAN_ABOUT: Record<string, string> = {
  ppl: "Push, pull and leg days with dumbbells and bands.", ul: "Upper and lower body days.", full: "Your whole body each day.",
  hiit: "Short, sweaty interval days.", pilates: "Core, glutes and posture on the mat.", yoga: "Flow, stretch and breathe.", box: "Punches, footwork and cardio.",
  glute: "Glute and leg days, plus an arms and tone day.",
};

function DayCard({ c, setC, day, w, editing, onEdit, onDone }: {
  c: ProgramChoice; setC: (fn: (x: ProgramChoice) => ProgramChoice) => void; day: ReturnType<typeof programWeek>[number]; w: number;
  editing: boolean; onEdit: () => void; onDone: () => void;
}) {
  const scope = "all" as const;
  const [pick, setPick] = useState<null | { mode: "swap" | "add"; idx: number; muscle: string; lvf: number }>(null);
  const [confirm, setConfirm] = useState(-1);
  const [own, setOwn] = useState("");
  const lv = day.level === "easy" ? 0 : day.level;
  const def = schemeFor(KINDS[c.kind].type, lv); // the day's sets × reps, shown until you change them
  const [detail, setDetail] = useState(-1); // tap a move to set its sets, reps (or seconds) and weight
  const num = (j: number, k: "sets" | "reps" | "wt", v: string, max: number) => { const n = Number(v.replace(/\D/g, "")); setC((x) => ({ ...x, ov: editDay(x, day.name, w, scope, (l) => { l[j] = { ...l[j], [k]: n ? Math.min(max, n) : undefined }; return l; }) })); };
  const edit = (fn: Parameters<typeof editDay>[4]) => { setC((x) => ({ ...x, ov: editDay(x, day.name, w, scope, fn) })); setPick(null); setConfirm(-1); setOwn(""); };
  const sug = pick ? suggestions(c, day.name, w, lv, pick.mode === "swap" ? pick.idx : null, pick.muscle, pick.lvf) : null;

  return (
    <div className="plan-day">
      <button className="between plan-day-top" aria-expanded={editing} onClick={() => { if (editing) { onDone(); setPick(null); } else onEdit(); }}>
        <span style={{ textAlign: "left", minWidth: 0 }}>
          <b>{day.weekday} · {day.name}</b>{day.edited && <span className="small accent"> · changed</span>}
          {!editing && <span className="small muted" style={{ display: "block" }}>{day.moves.slice(0, 3).join(" · ")}{day.moves.length > 3 ? ` +${day.moves.length - 3}` : ""}</span>}
        </span>
        <OpenClose open={editing} />
      </button>

      {editing && (
        <>
          {day.items.map((it, j) => {
            return (
              <div key={j} className="stack-sm" style={{ gap: 4, borderTop: "1px solid var(--divider)", paddingTop: 8 }}>
                <div className="row">
                  <button className="grow plan-move" aria-expanded={detail === j} onClick={() => setDetail(detail === j ? -1 : j)}>
                    <b style={{ fontSize: 15 }}>{moveName(it, lv)}</b>
                    <span className="small muted" style={{ display: "block" }}>
                      {it.sets ?? def.sets} × {it.reps ?? def.timed ?? def.reps}{def.timed ? " sec" : ""}{it.wt ? ` · ${it.wt} lb` : ""}{it.own ? "" : ` · ${MUSCLE[it.slot!]}`}
                    </span>
                  </button>
                  <button className={`btn tiny ${pick?.mode === "swap" && pick.idx === j ? "primary" : "ghost"}`} onClick={() => setPick(pick?.mode === "swap" && pick.idx === j ? null : { mode: "swap", idx: j, muscle: "same", lvf: -1 })}>Swap</button>
                  <button className="btn tiny ghost" aria-label="Remove" onClick={() => setConfirm(j)}>×</button>
                </div>
                {detail === j && day.name !== "Recovery" && (
                  <div className="plan-nums">
                    <label><span>Sets</span><input className="input sm" inputMode="numeric" placeholder={String(def.sets)} value={it.sets ?? ""} onChange={(e) => num(j, "sets", e.target.value, 10)} /></label>
                    <label><span>{def.timed ? "Seconds" : "Reps"}</span><input className="input sm" inputMode="numeric" placeholder={String(def.timed ?? def.reps)} value={it.reps ?? ""} onChange={(e) => num(j, "reps", e.target.value, 999)} /></label>
                    <label><span>Weight</span><input className="input sm" inputMode="numeric" placeholder="lb" value={it.wt ?? ""} onChange={(e) => num(j, "wt", e.target.value, 999)} /></label>
                  </div>
                )}
                {confirm === j && (
                  <div className="row small">
                    <span className="grow">Take this out?</span>
                    <button className="btn tiny" onClick={() => setConfirm(-1)}>Keep</button>
                    <button className="btn tiny danger" onClick={() => edit((l) => l.filter((_, k) => k !== j))}>Remove</button>
                  </div>
                )}
                {pick?.mode === "swap" && pick.idx === j && sug && <Picker sug={sug} pick={pick} setPick={setPick} own={own} setOwn={setOwn}
                  title={`Swap “${moveName(it, lv)}” for…`} onChoose={(slot, l) => edit((list) => { list[j] = { slot, lv: l === lv && it.lv == null ? null : l }; return list; })}
                  onOwn={(n) => edit((list) => { list[j] = { own: n }; return list; })} />}
              </div>
            );
          })}
          <button className="btn small" style={{ border: `1.5px dashed ${pick?.mode === "add" ? "var(--accent)" : "var(--surface-3)"}`, background: "transparent" }}
            onClick={() => setPick(pick?.mode === "add" ? null : { mode: "add", idx: day.items.length, muscle: "All", lvf: lv })} aria-label="Add an exercise"><AddEx /></button>
          {pick?.mode === "add" && sug && <Picker sug={sug} pick={pick} setPick={setPick} own={own} setOwn={setOwn}
            title={`Add to ${day.name}: ideas not in it yet`} onChoose={(slot, l) => edit((list) => [...list, { slot, lv: l === lv ? null : l }])}
            onOwn={(n) => edit((list) => [...list, { own: n }])} />}
        </>
      )}
    </div>
  );
}

function Picker({ sug, pick, setPick, own, setOwn, title, onChoose, onOwn }: {
  sug: ReturnType<typeof suggestions>; pick: { mode: "swap" | "add"; idx: number; muscle: string; lvf: number };
  setPick: (p: { mode: "swap" | "add"; idx: number; muscle: string; lvf: number }) => void; own: string; setOwn: (s: string) => void; title: string;
  onChoose: (slot: string, l: number) => void; onOwn: (name: string) => void;
}) {
  const small = (on: boolean) => ({ height: 28, padding: "0 9px", borderRadius: 999, fontSize: 12, fontWeight: 700, border: `1px solid ${on ? "var(--accent)" : "var(--border)"}`, background: on ? "var(--accent)" : "transparent", color: on ? "var(--on-accent)" : "#C9CDD3" });
  const muscles: [string, string][] = [["same", `${pick.mode === "swap" ? "Same muscles" : "Like this day"} (${sug.home})`], ...MUSCLES.filter((m) => m !== sug.home).map((m) => [m, m] as [string, string]), ["All", "Any muscle"]];
  return (
    <div className="panel">
      <b className="small">{title}</b>
      <div className="row wrap" style={{ gap: 5 }}>{muscles.map(([k, n]) => <button key={k} style={small(pick.muscle === k)} onClick={() => setPick({ ...pick, muscle: k })}>{n}</button>)}</div>
      <div className="row wrap" style={{ gap: 5 }}>{[[-1, "All levels"], ...LV.map((x, i) => [i, x[0]])].map(([k, n]) => <button key={String(k)} style={small(pick.lvf === k)} onClick={() => setPick({ ...pick, lvf: k as number })}>{n}</button>)}</div>
      {sug.options.length === 0 && <span className="small muted">Nothing matches. Try another muscle or level.</span>}
      {sug.options.slice(0, 8).map((o) => (
        <button key={o.slot + o.l} className="between" style={{ background: "none", border: 0, padding: "6px 0", textAlign: "left" }} onClick={() => onChoose(o.slot, o.l)}>
          <span><b style={{ fontSize: 14.5 }}>{L[o.slot][o.l]}</b><span className="small muted" style={{ display: "block" }}>{o.why}</span></span>
          <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".04em", textTransform: "uppercase", color: LV[o.l][1] }}>{LV[o.l][0]}</span>
        </button>
      ))}
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (own.trim()) onOwn(own.trim()); }}>
        <input className="input sm grow" placeholder="or type your own" value={own} onChange={(e) => setOwn(e.target.value)} aria-label="Your own exercise" />
        <button className="btn tiny" type="submit" disabled={!own.trim()}>Use</button>
      </form>
    </div>
  );
}

function ActiveCard({ d, run }: { d: Data; run: ProgramRun }) {
  const [ending, setEnding] = useState(false);
  const ws = Object.values(d.workouts).filter((w) => w.programId === run.id);
  const perWeek = ws.length / run.weeks;
  const doneIn = (w: number) => ws.filter((x) => x.status === "completed" && x.date >= addWeeks(run.startDate!, w) && x.date < addWeeks(run.startDate!, w + 1)).length;
  const today = todayKey();
  const current = Math.max(0, Math.min(run.weeks - 1, Math.floor((Date.parse(today) - Date.parse(run.startDate!)) / (7 * 864e5))));
  return (
    <section className="card featured">
      <span className="label accent">Your program · active</span>
      <b>{run.name}</b>
      <div className="row" style={{ gap: 4 }}>
        {Array.from({ length: run.weeks }, (_, w) => (
          <span key={w} style={{ flex: 1, height: 6, borderRadius: 3, background: doneIn(w) >= perWeek ? "var(--accent)" : w === current ? "var(--accent-border)" : "var(--surface-3)" }} />
        ))}
      </div>
      <span className="small muted">Week {current + 1} · {doneIn(current)} of {Math.round(perWeek)} done · starts {shortDate(run.startDate!)}</span>
      <PlanWeeks d={d} />
      {ending ? (
        <div className="row">
          <span className="small grow">End this program? Finished workouts stay in your history.</span>
          <button className="btn tiny" onClick={() => setEnding(false)}>Keep going</button>
          <button className="btn tiny danger" onClick={() => update((dd) => {
            const p = dd.programs.find((x) => x.id === run.id);
            if (p) p.status = "ended";
            for (const w of Object.values(dd.workouts)) if (w.programId === run.id && w.status === "planned") delete dd.workouts[w.id];
          })}>Yes, end it</button>
        </div>
      ) : (
        <div className="row">
          <Link className="btn small grow" href="/workout?tab=scheduled">See its days</Link>
          <button className="btn small ghost" onClick={() => setEnding(true)}>End program…</button>
        </div>
      )}
    </section>
  );
}

function addWeeks(date: string, n: number) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + 7 * n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
