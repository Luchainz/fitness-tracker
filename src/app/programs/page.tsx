"use client";

import Link from "next/link";
import { PickField } from "@/components/FilterSheet";
import { shareLink, shareUrl } from "@/lib/share";
import { PlanWeeks } from "@/components/PlanWeeks";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronRight } from "@/components/Icons";
import { BackButton, Screen } from "@/components/Chrome";
import { BODY, KINDS, L, LV, MUSCLE, MUSCLES, PRESETS } from "@/lib/content/programs";
import { shortDate, todayKey } from "@/lib/dates";
import {
  schemeFor,
  countEdits, dayLevels, editDay, endLevel, levelName, moveName, nextMonday, programWeek, programWorkouts, suggestions, weekLevel, weekNote,
} from "@/lib/programs";
import { uid, update } from "@/lib/store";
import type { Data, ProgramChoice, ProgramRun } from "@/lib/types";

// Programs (3.19): 2–4 week plans that level up; Ready to go presets or set your own; edit any day.
export default function Programs() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

const preset = (i: number): ProgramChoice => {
  const [name, kind, days, lv, weeks, body] = PRESETS[i];
  return { name, kind, days, lv, weeks, body, ov: {} };
};
const lvTag = (l: number | "easy") =>
  l === "easy" ? { background: "#212721", color: "#C9CDD3" } : { background: LV[l][2], color: LV[l][1] };

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const active = d.programs.find((p) => p.status === "active");
  const [c, setC] = useState<ProgramChoice>(() => preset(0));
  const [wk, setWk] = useState(0);
  const [editDayIdx, setEditDayIdx] = useState(-1);
  const [scope, setScope] = useState<"all" | "week">("all");
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState("");
  const K = KINDS[c.kind];
  const W = c.weeks, end = endLevel(c);
  const week = programWeek(c, Math.min(wk, W - 1));
  const edits = countEdits(c);

  // Building your own starts at your level (owner, Dec 9), not the preset's.
  const choose = (o: Partial<ProgramChoice>) => { setC((x) => ({ ...x, ...(x.name && o.lv === undefined ? { lv: d.profile?.level ?? x.lv } : {}), name: "", ov: {}, ...o })); setWk(0); setEditDayIdx(-1); setMsg(""); };
  const chip = (on: boolean) => `chip ${on ? "on" : ""}`;
  const title = c.name || `${K.name} · ${W} weeks`;
  const first = Object.values(programWeek(c, 0))[0]?.items[0]?.slot;
  const ladder: { w: number; lv: number }[] = [];
  for (let w = 0; w < W; w++) { const lv = dayLevels(c, w)[0]; if (!ladder.some((x) => x.lv === lv)) ladder.push({ w, lv }); }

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

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">Programs</h1>
          <span className="small muted">2–4 week plans that level up: beginner → advanced</span>
        </div>
      </div>

      {active && <ActiveCard d={d} run={active} />}

      <section className="stack-sm">
        <span className="label">Ready to go</span>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {PRESETS.map(([name, kind, days, lv, weeks], i) => {
            const on = c.name === name;
            const k = KINDS[kind];
            return (
              <button key={name} onClick={() => { setC(preset(i)); setWk(0); setEditDayIdx(-1); setMsg(""); }} aria-pressed={on}
                style={{ position: "relative", height: 82, padding: "10px 12px", borderRadius: 14, textAlign: "left", display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 2,
                  border: `1px solid ${on ? k.color : "var(--border)"}`, background: `linear-gradient(150deg, ${k.color}33, var(--surface) 70%)` }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={k.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", top: 10, right: 10 }} aria-hidden><path d={k.icon} /></svg>
                <b style={{ fontSize: 13.5 }}>{name}</b>
                <span className="small muted" style={{ fontSize: 11.5 }}>{weeks} wks · {days} days · {LV[lv][0]}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Plans by body type (owner, Dec 10): their own small section here, for people looking for it, not on Educate. */}
      <section className="stack-sm" aria-label="Plans by body type">
        <span className="label">By body type</span>
        <div className="stack-sm" style={{ gap: 8 }}>
          {([["ecto", "Naturally lean", "Ectomorph · 3 days · heavy, 6–8 reps", "ppl", 3], ["meso", "Naturally muscular", "Mesomorph · 4 days · 8–12 reps", "ul", 4], ["endo", "Gains easily", "Endomorph · 5 days · circuits and HIIT", "full", 5]] as const).map(([k, name, sub, kind, days]) => (
            <Link key={k} href={`/plan?kind=${kind}&days=${days}&body=${k}`} className="repeat-cta">
              <span className="grow"><b>{name}</b><span className="small muted" style={{ display: "block" }}>{sub}</span></span>
              <ChevronRight />
            </Link>
          ))}
        </div>
        <Link className="link small" href="/learn?topic=body">What are body types? ›</Link>
      </section>

      <section className="card">
        <span className="card-title">Or set your own</span>
        {/* Big picker rows (owner, Dec 9), same look as Filter, instead of five rows of small chips. */}
        <PickField label="Kind" value={[c.kind]} options={Object.entries(KINDS).map(([k, v]) => [k, v.name])} onChange={(v) => v[0] && choose({ kind: v[0] })} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <PickField label="Days a week" value={[String(c.days)]} options={[3, 5, 7].map((n) => [String(n), `${n} days`])} onChange={(v) => v[0] && choose({ days: Number(v[0]) })} />
          <PickField label="How long" value={[String(c.weeks)]} options={[2, 3, 4].map((n) => [String(n), `${n} weeks`])} onChange={(v) => v[0] && choose({ weeks: Number(v[0]) })} />
          <PickField label="Start at" value={[String(c.lv)]} options={LV.map((l, i) => [String(i), l[0]])} onChange={(v) => v[0] && choose({ lv: Number(v[0]) })} />
          <PickField label="Made for" value={[c.body]} options={[["any", "Any body"], ["ecto", "Ectomorph"], ["meso", "Mesomorph"], ["endo", "Endomorph"]]} onChange={(v) => v[0] && setC((x) => ({ ...x, body: v[0] }))} />
        </div>
        <span className="small muted">{["Start at Beginner: new, or back after a break. You learn each move first.", "Start at Intermediate: you train 2–4 times a week and know the basics.", "Start at Advanced: you train often. Heavier weights and harder moves from day one."][c.lv]}</span>
        <span className="small faint">Plans for a body type are for anyone; nothing is saved about you.</span>
      </section>

      <section className="card" style={{ borderTop: `4px solid ${K.color}` }}>
        <span className="h2">{title}</span>
        <span className="small muted">{c.days} days a week · {W} weeks · {LV[c.lv][0]}{end > c.lv ? ` → ${LV[end][0]}` : ", heavier each week"}.{BODY[c.body]}</span>
        <span className="small">Gear: <span className="muted">{K.gear}</span></span>
        <span className="label">Level each week</span>
        <div className="row" style={{ gap: 4 }}>
          {Array.from({ length: W }, (_, w) => {
            const v = weekLevel(c, w);
            return <span key={w} style={{ flex: 1, height: 8, borderRadius: 4, background: LV[Math.round(v)][1], opacity: 0.5 + v / 4 }} />;
          })}
        </div>
        <div className="row" style={{ gap: 6 }}>
          {Array.from({ length: W }, (_, w) => {
            const v = weekLevel(c, w), col = LV[Math.round(v)];
            const on = w === wk;
            return (
              <button key={w} aria-pressed={on} onClick={() => { setWk(w); setEditDayIdx(-1); }}
                style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "8px 4px", borderRadius: 12, border: `1px solid ${on ? col[1] : "var(--border)"}`, background: on ? col[2] : "var(--tabbar)" }}>
                <b style={{ fontSize: 13 }}>Week {w + 1}</b>
                <span style={{ fontSize: 10.5, color: col[1], fontWeight: 700, textAlign: "center" }}>{levelName(v)}</span>
              </button>
            );
          })}
        </div>
        <span className="small muted">{weekNote(c, Math.min(wk, W - 1))}</span>

        {week.map((day, i) => (
          <DayCard key={day.weekday} c={c} setC={setC} day={day} w={Math.min(wk, W - 1)} editing={editDayIdx === i}
            onEdit={() => setEditDayIdx(i)} onDone={() => setEditDayIdx(-1)} scope={scope} setScope={setScope} />
        ))}

        {edits > 0 && (
          <div className="panel">
            <b className="small">Your version · {edits} {edits === 1 ? "change" : "changes"}</b>
            {resetting ? (
              <div className="row">
                <span className="small grow">Undo every change?</span>
                <button className="btn tiny" onClick={() => setResetting(false)}>Keep</button>
                <button className="btn tiny danger" onClick={() => { setC((x) => ({ ...x, ov: {} })); setResetting(false); setEditDayIdx(-1); }}>Undo all</button>
              </div>
            ) : <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => setResetting(true)}>Back to the original…</button>}
          </div>
        )}

        {first && ladder.length > 1 && (
          <div className="stack-sm">
            <span className="label">How one move levels up</span>
            {ladder.map(({ w, lv }) => (
              <div key={w} className="row">
                <span style={{ width: 36, height: 36, flex: "none", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, background: LV[lv][2], color: LV[lv][1] }}>W{w + 1}</span>
                <span className="grow"><b>{L[first][lv]}</b><span className="small muted" style={{ display: "block" }}>{LV[lv][0]} · week {w + 1}</span></span>
              </div>
            ))}
            <span className="small faint">Weights are starting points. Finish every set and go up next time.</span>
          </div>
        )}
        {msg && <span className="small accent" role="status">{msg}</span>}
        <div className="row">
          <button className="btn grow" onClick={saveForLater}>Save for later</button>
          <button className="btn primary grow" disabled={msg.startsWith("Started")} onClick={() => { start(); }}>{msg.startsWith("Started") ? "Started ✓" : edits ? "Start my version" : "Start this program"}</button>
        </div>
        {msg.startsWith("Started") && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => router.push("/progress")}>See it on the calendar ›</button>}
        <button className="btn small ghost" style={{ alignSelf: "flex-start" }} onClick={async () => setMsg(await shareLink(title, shareUrl({ v: 1, t: "p", from: d.profile?.firstName, c: { ...c, name: title } })))}>↗ Share this plan with someone</button>
      </section>
    </>
  );
}

function DayCard({ c, setC, day, w, editing, onEdit, onDone, scope, setScope }: {
  c: ProgramChoice; setC: (fn: (x: ProgramChoice) => ProgramChoice) => void; day: ReturnType<typeof programWeek>[number]; w: number;
  editing: boolean; onEdit: () => void; onDone: () => void; scope: "all" | "week"; setScope: (s: "all" | "week") => void;
}) {
  const [pick, setPick] = useState<null | { mode: "swap" | "add"; idx: number; muscle: string; lvf: number }>(null);
  const [confirm, setConfirm] = useState(-1);
  const [own, setOwn] = useState("");
  const lv = day.level === "easy" ? 0 : day.level;
  const def = schemeFor(KINDS[c.kind].type, lv); // the day's sets × reps, shown as the placeholder
  const edit = (fn: Parameters<typeof editDay>[4]) => { setC((x) => ({ ...x, ov: editDay(x, day.name, w, scope, fn) })); setPick(null); setConfirm(-1); setOwn(""); };
  const sug = pick ? suggestions(c, day.name, w, lv, pick.mode === "swap" ? pick.idx : null, pick.muscle, pick.lvf) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 12, borderRadius: 12, background: "var(--tabbar)", border: editing ? "1px solid var(--accent)" : "1px solid transparent" }}>
      <div className="between">
        <span className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <b>{day.weekday} · {day.name}</b>
          <span className="tag" style={lvTag(day.level)}>{day.level === "easy" ? "Easy" : LV[day.level][0]}</span>
          {day.edited && <span className="tag pink">Edited</span>}
        </span>
        <button className={`btn tiny ${editing ? "primary" : "ghost"}`} onClick={() => { if (editing) { onDone(); setPick(null); } else onEdit(); }}>{editing ? "Done" : "Edit"}</button>
      </div>
      {!editing && <span className="small" style={{ color: "var(--text-2)" }}>{day.moves.join(" · ")}</span>}
      <span className="small muted">{day.scheme}</span>

      {editing && (
        <>
          <div className="seg" style={{ alignSelf: "flex-start", background: "var(--surface-2)" }}>
            <span className="small muted" style={{ alignSelf: "center", padding: "0 8px" }}>Change applies to</span>
            <button className={scope === "all" ? "on" : ""} onClick={() => setScope("all")}>Every week</button>
            <button className={scope === "week" ? "on" : ""} onClick={() => setScope("week")}>Week {w + 1} only</button>
          </div>
          {day.items.map((it, j) => {
            const shown = it.own ? null : it.lv == null ? lv : it.lv;
            return (
              <div key={j} className="stack-sm" style={{ gap: 4, borderTop: "1px solid var(--divider)", paddingTop: 8 }}>
                <div className="row">
                  <span className="grow">
                    <b style={{ fontSize: 13.5 }}>{moveName(it, lv)}</b>
                    <span style={{ display: "block", fontSize: 10.5, fontWeight: 800, letterSpacing: ".04em", textTransform: "uppercase", color: shown === null ? "#C9B8FF" : LV[shown][1] }}>
                      {it.own ? "Your own" : `${MUSCLE[it.slot!]} · ${LV[shown!][0]}${it.lv != null && it.lv !== lv ? " (changed)" : ""}`}
                    </span>
                  </span>
                  <button className="btn tiny" disabled={j === 0} aria-label="Move up" onClick={() => edit((l) => { [l[j - 1], l[j]] = [l[j], l[j - 1]]; return l; })}>↑</button>
                  <button className={`btn tiny ${pick?.mode === "swap" && pick.idx === j ? "primary" : "ghost"}`} onClick={() => setPick(pick?.mode === "swap" && pick.idx === j ? null : { mode: "swap", idx: j, muscle: "same", lvf: -1 })}>Swap</button>
                  <button className="btn tiny ghost" aria-label="Remove" onClick={() => setConfirm(j)}>×</button>
                </div>
                {day.name !== "Recovery" && (
                  <div className="row small" style={{ gap: 6 }}>
                    <span className="muted">This move:</span>
                    <input className="input sm" style={{ width: 52 }} inputMode="numeric" aria-label={`Sets for ${moveName(it, lv)}`} placeholder={String(def.sets)} value={it.sets ?? ""}
                      onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, "")); setC((x) => ({ ...x, ov: editDay(x, day.name, w, scope, (l) => { l[j] = { ...l[j], sets: n ? Math.min(10, n) : undefined }; return l; }) })); }} />
                    <span>sets ×</span>
                    <input className="input sm" style={{ width: 52 }} inputMode="numeric" aria-label={`${def.timed ? "Seconds" : "Reps"} for ${moveName(it, lv)}`} placeholder={String(def.timed ?? def.reps)} value={it.reps ?? ""}
                      onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, "")); setC((x) => ({ ...x, ov: editDay(x, day.name, w, scope, (l) => { l[j] = { ...l[j], reps: n ? Math.min(999, n) : undefined }; return l; }) })); }} />
                    <span>{def.timed ? "sec" : "reps"}</span>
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
            onClick={() => setPick(pick?.mode === "add" ? null : { mode: "add", idx: day.items.length, muscle: "All", lvf: lv })}>+ Add a move</button>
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
  const small = (on: boolean) => ({ height: 28, padding: "0 9px", borderRadius: 999, fontSize: 11, fontWeight: 700, border: `1px solid ${on ? "var(--accent)" : "var(--border)"}`, background: on ? "var(--accent)" : "transparent", color: on ? "var(--on-accent)" : "#C9CDD3" });
  const muscles: [string, string][] = [["same", `${pick.mode === "swap" ? "Same muscles" : "Like this day"} (${sug.home})`], ...MUSCLES.filter((m) => m !== sug.home).map((m) => [m, m] as [string, string]), ["All", "Any muscle"]];
  return (
    <div className="panel">
      <b className="small">{title}</b>
      <div className="row wrap" style={{ gap: 5 }}>{muscles.map(([k, n]) => <button key={k} style={small(pick.muscle === k)} onClick={() => setPick({ ...pick, muscle: k })}>{n}</button>)}</div>
      <div className="row wrap" style={{ gap: 5 }}>{[[-1, "All levels"], ...LV.map((x, i) => [i, x[0]])].map(([k, n]) => <button key={String(k)} style={small(pick.lvf === k)} onClick={() => setPick({ ...pick, lvf: k as number })}>{n}</button>)}</div>
      {sug.options.length === 0 && <span className="small muted">Nothing matches. Try another muscle or level.</span>}
      {sug.options.slice(0, 8).map((o) => (
        <button key={o.slot + o.l} className="between" style={{ background: "none", border: 0, padding: "6px 0", textAlign: "left" }} onClick={() => onChoose(o.slot, o.l)}>
          <span><b style={{ fontSize: 13 }}>{L[o.slot][o.l]}</b><span className="small muted" style={{ display: "block" }}>{o.why}</span></span>
          <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".04em", textTransform: "uppercase", color: LV[o.l][1] }}>{LV[o.l][0]}</span>
        </button>
      ))}
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (own.trim()) onOwn(own.trim()); }}>
        <input className="input sm grow" placeholder="or type your own" value={own} onChange={(e) => setOwn(e.target.value)} aria-label="Your own move" />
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
