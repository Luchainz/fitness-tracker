"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { SHAPES, badges, milestones, streaks, weekStrip, type Badge } from "@/lib/achievements";
import { shortDate, todayKey } from "@/lib/dates";
import { uid, update } from "@/lib/store";
import type { Data } from "@/lib/types";

// Achievements (3.20): streak, badges (our own shapes and colours), milestones, my own goals.
export default function Achievements() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

const dateShort = (k?: string) => (k ? shortDate(k).replace(/^\w+, /, "") : "");

function BadgeIcon({ b, size = 56 }: { b: Badge; size?: number }) {
  const got = !!b.earned;
  return (
    <span style={{ position: "relative", width: size, height: size, display: "inline-block" }} aria-hidden>
      <svg viewBox="0 0 24 24" width={size} height={size}>
        <path d={SHAPES[b.shape]} fill={got ? b.color : "#1B201B"} stroke={got ? b.color : "#3A423A"} strokeWidth="1" />
      </svg>
      <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-head)", fontWeight: 700,
        fontSize: (b.mark.length > 3 ? 11 : b.mark.length > 2 ? 14 : 18) * (size / 56), color: got ? "#0A0C0A" : "#5E665E" }}>{b.mark}</span>
    </span>
  );
}

function Body({ d }: { d: Data }) {
  const st = streaks(d);
  const strip = weekStrip(d);
  const all = badges(d);
  const earned = all.filter((b) => b.earned);
  const [filter, setFilter] = useState<"All" | "Earned" | "Close">("All");
  const shown = all.filter((b) => filter === "All" || (filter === "Earned" ? b.earned : !b.earned && b.have / b.need >= 0.5));
  const [pick, setPick] = useState<string>(() => (all.find((b) => !b.earned && b.have > 0) ?? all[0]).name);
  const P = all.find((b) => b.name === pick) ?? all[0];
  const miles = milestones(d);
  const [draft, setDraft] = useState("");
  const [undo, setUndo] = useState<{ g: Data["ownGoals"][number]; i: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const bar = (x: number, c: string) => (
    <span style={{ display: "block", height: 6, borderRadius: 3, background: "var(--surface-3)", overflow: "hidden" }}>
      <span style={{ display: "block", height: "100%", width: `${Math.round(Math.min(1, x) * 100)}%`, background: c }} />
    </span>
  );

  return (
    <>
      <div className="head">
        <BackButton />
        <h1 className="title grow" style={{ paddingTop: 6 }}>Achievements</h1>
      </div>

      <section className="card" style={{ background: "linear-gradient(150deg, color-mix(in srgb, #FF9F43 22%, var(--surface)), var(--surface) 70%)", border: "1px solid color-mix(in srgb, #FF9F43 40%, var(--border))" }}>
        <span className="label" style={{ color: "var(--warn)" }}>Streak</span>
        <span className="big-num" style={{ fontSize: 26 }}>{st.now} {st.now === 1 ? "day" : "days"} in a row</span>
        <span className="small muted">Your best is {st.best}. Rest days don&apos;t break it. Missing a planned workout does, unless you make it up that week.</span>
        <div className="row" style={{ justifyContent: "space-between" }}>
          {strip.map((s) => (
            <span key={s.key} className="stack-sm" style={{ alignItems: "center", gap: 3 }}>
              <span style={{ width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13.5, fontWeight: 700,
                ...(s.state === "done" ? { background: "var(--warn)", color: "#2A1500" } : s.state === "rest" ? { border: "1.5px dashed #6B5A45", color: "#C9A27A" } : s.state === "today" ? { border: "2px solid var(--warn)" } : { border: "1px solid var(--border)" }) }}
                aria-label={`${s.key}: ${s.state === "done" ? "worked out" : s.state === "rest" ? "rest day" : s.state}`}>
                {s.state === "done" ? "✓" : s.state === "rest" ? "R" : ""}
              </span>
              <span className="faint" style={{ fontSize: 11.5 }}>{s.letter}</span>
            </span>
          ))}
        </div>
      </section>

      <div className="chips">
        {([["All", `All ${all.length}`], ["Earned", `Earned ${earned.length}`], ["Close", "Almost there"]] as const).map(([k, n]) => (
          <button key={k} className={`chip ${filter === k ? "on" : ""}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>{n}</button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
        {shown.map((b) => (
          <button key={b.name} onClick={() => setPick(b.name)} aria-pressed={pick === b.name}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "10px 4px", borderRadius: 14, background: "var(--surface)", color: b.earned ? "var(--text)" : "var(--text-muted)", border: `1px solid ${pick === b.name ? "var(--accent)" : "transparent"}` }}>
            <BadgeIcon b={b} />
            <b style={{ fontSize: 13.5, textAlign: "center" }}>{b.name}</b>
            <span style={{ fontSize: 12 }} className={b.earned ? "accent" : "muted"}>{b.earned ? `Earned ${dateShort(b.earned)}` : `${b.have} of ${b.need}`}</span>
          </button>
        ))}
        {shown.length === 0 && <span className="small muted" style={{ gridColumn: "1 / -1" }}>Nothing here yet.</span>}
      </div>
      <section className="card" style={{ borderLeft: `5px solid ${P.color}` }}>
        <div className="row"><BadgeIcon b={P} size={40} /><b>{P.name}</b></div>
        <span className="small" style={{ color: "var(--text-2)" }}>{P.how}</span>
        {bar(P.have / P.need, P.color)}
        <span className="small muted">{P.earned ? `Earned ${dateShort(P.earned)} ✓` : `${P.have} of ${P.need} · ${P.need - P.have} to go`}</span>
      </section>

      <section className="card">
        <div className="between"><span className="card-title">Milestones</span><Link className="link" href="/goals/weight">Weight goal ›</Link></div>
        {miles.map((m) => (
          <div key={m.name} className="stack-sm" style={{ gap: 4 }}>
            <div className="between small"><b>{m.name}</b><span className={m.earned ? "accent" : "muted"} style={{ fontWeight: 700 }}>{m.earned ? `✓ ${dateShort(m.earned)}` : m.note ?? `${m.have} of ${m.need}`}</span></div>
            {bar(m.have / m.need, m.earned ? "var(--accent)" : "var(--friend)")}
          </div>
        ))}
        <span className="small faint">Lifts come from your saved sets; weight from your weigh-ins.</span>
      </section>

      <section className="card">
        <span className="card-title">My own goals</span>
        {d.ownGoals.map((g, i) => (
          <div key={g.id} className="row">
            <button className={`check sm ${g.done ? "on" : ""}`} aria-pressed={!!g.done} aria-label={g.done ? "Mark not done" : "Mark done"}
              onClick={() => update((dd) => { const x = dd.ownGoals.find((y) => y.id === g.id); if (x) x.done = x.done ? undefined : todayKey(); })}>{g.done ? "✓" : ""}</button>
            <span className={`grow ${g.done ? "strike" : ""}`}>{g.text}</span>
            <button className="icon-btn sm plain" aria-label={`Remove ${g.text}`} onClick={() => {
              update((dd) => { dd.ownGoals = dd.ownGoals.filter((y) => y.id !== g.id); });
              setUndo({ g, i });
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => setUndo(null), 6000);
            }}>×</button>
          </div>
        ))}
        {undo && (
          <div className="row small" role="status">
            <span className="grow muted">“{undo.g.text}” removed</span>
            <button className="link" onClick={() => { update((dd) => { dd.ownGoals.splice(Math.min(undo.i, dd.ownGoals.length), 0, undo.g); }); setUndo(null); }}>Undo</button>
          </div>
        )}
        <form className="row" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (!t) return; update((dd) => { dd.ownGoals.push({ id: uid(), text: t }); }); setDraft(""); }}>
          <input className="input sm grow" placeholder="e.g. Run a mile without stopping" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Your own goal" />
          <button className="btn small primary" type="submit" disabled={!draft.trim()}>Add</button>
        </form>
      </section>
    </>
  );
}
