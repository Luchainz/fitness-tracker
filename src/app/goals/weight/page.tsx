"use client";

import Link from "next/link";
import { useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { LineChart } from "@/components/LineChart";
import { fromKey, MONTHS, nowHM, shortDate, todayKey } from "@/lib/dates";
import { addMonths, weightRows, weightStatus } from "@/lib/goals";
import { blankEntry, logValue } from "@/lib/journal";
import { update } from "@/lib/store";
import type { Data, WeightGoal } from "@/lib/types";

// Weight goal (3.11): edit panel, summary with pace, weigh-ins vs plan chart, Days / Weeks / Months table, Today.
// Weigh-ins are the journal's body weight (3.8), so a weight typed in either place shows in both. Always private.
export default function WeightGoalPage() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "");

function Body({ d }: { d: Data }) {
  const today = todayKey();
  const g = d.weightGoal;
  const [editing, setEditing] = useState(!g);
  return (
    <>
      <div className="head">
        <BackButton href="/goals" />
        <div className="grow stack-sm" style={{ gap: 6 }}>
          <h1 className="title" style={{ fontSize: 24 }}>Weight goal</h1>
          <div className="row">
            <div className="seg" style={{ background: "var(--surface)" }}>
              <Link href="/progress" style={{ height: 32, padding: "0 14px", display: "inline-flex", alignItems: "center", color: "#C9CDD3", fontWeight: 600, fontSize: 14.5 }}>Lifts</Link>
              <button className="on">Weight</button>
            </div>
            {g && <button className={`btn tiny ${editing ? "primary" : "ghost"}`} onClick={() => setEditing(!editing)}>{editing ? "Done" : "Edit goal"}</button>}
          </div>
        </div>
      </div>
      {editing && <EditGoal d={d} today={today} onDone={() => setEditing(false)} />}
      {g && <Plan d={d} g={g} today={today} />}
      <Today d={d} today={today} />
    </>
  );
}

function EditGoal({ d, today, onDone }: { d: Data; today: string; onDone: () => void }) {
  const g = d.weightGoal;
  const lastWeight = Object.values(d.journal).filter((e) => e.weight).sort((a, b) => (a.date < b.date ? 1 : -1))[0]?.weight;
  const [start, setStart] = useState(String(g?.startLb ?? lastWeight ?? ""));
  const [target, setTarget] = useState(String(g?.targetLb ?? ""));
  const [months, setMonths] = useState(g?.months ?? 6);
  const startDate = g?.startDate ?? today;
  const s = Number(start), t = Number(target);
  const valid = s > 0 && t > 0 && s !== t;
  const end = addMonths(startDate, months);
  const perDay = valid ? (t - s) / ((fromKey(end).getTime() - fromKey(startDate).getTime()) / 864e5) : 0;
  const dir = t < s ? "lose" : "gain";
  return (
    <section className="card featured">
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        <label className="field"><span className="label">Start (lb)</span><input className="input sm" inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="field"><span className="label">Target (lb)</span><input className="input sm" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
        <label className="field"><span className="label">Months</span>
          <select className="select" style={{ height: 38 }} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{m}</option>)}
          </select></label>
      </div>
      {valid && (
        <span className="small">
          Plan: {dir} {f1(Math.abs(perDay * 30.44))} lb a month · {f1(Math.abs(perDay * 7))} a week · {f1(Math.abs(perDay))} a day · ends {shortDate(end)}
          {Math.abs(perDay * 7) > 2 && <span style={{ color: "var(--warn)" }}> · faster than about 2 lb a week is hard to keep up; consider more months.</span>}
        </span>
      )}
      <button className="btn primary" disabled={!valid} onClick={() => {
        update((dd) => { dd.weightGoal = { startLb: s, targetLb: t, months, startDate } satisfies WeightGoal; });
        onDone();
      }}>Save goal</button>
    </section>
  );
}

function Plan({ d, g, today }: { d: Data; g: WeightGoal; today: string }) {
  const st = weightStatus(d, g, today);
  const [by, setBy] = useState<"days" | "weeks" | "months">("weeks");
  const rows = weightRows(d, g, today, by);
  const planPts = [{ date: g.startDate, y: g.startLb }, { date: st.endDate, y: g.targetLb }];
  const label = (r: string) => (by === "months" ? `${MONTHS[Number(r.slice(5, 7)) - 1].slice(0, 3)} ${r.slice(0, 4)}` : by === "weeks" ? `Wk of ${shortDate(r.slice(8)).replace(/^\w+, /, "")}` : shortDate(r));
  return (
    <>
      <section className="card">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <div><span className="label">Start · {shortDate(g.startDate).replace(/^\w+, /, "")}</span><div className="big-num">{f1(g.startLb)}<small>lb</small></div></div>
          <div><span className="label">Now</span><div className="big-num">{f1(st.now)}<small>lb</small></div></div>
          <div><span className="label">Target · {shortDate(st.endDate).replace(/^\w+, /, "")}</span><div className="big-num">{f1(g.targetLb)}<small>lb</small></div></div>
        </div>
        <div style={{ height: 8, background: "var(--surface-3)", borderRadius: 4 }}>
          <div style={{ width: `${st.pct}%`, height: "100%", background: "var(--accent-fill)", borderRadius: 4 }} />
        </div>
        <div className="between small">
          <span><b>{st.pct}% there</b> <span className="muted">· {f1(st.toGo)} lb to go · {st.weeksLeft} weeks left</span></span>
        </div>
        {st.last ? (
          st.behind <= 0.05
            ? <span className="small" style={{ color: "var(--up)" }}>✓ On track</span>
            : <span className="small" style={{ color: "var(--warn)" }}>Behind plan by {f1(st.behind)} lb</span>
        ) : <span className="small muted">Log a weigh-in below to see your pace.</span>}
      </section>

      {st.ins.length > 0 && (
        <section className="card">
          <span className="card-title">Weigh-ins vs plan</span>
          <LineChart
            series={[{ label: "weighed", points: st.ins }, { label: "plan", points: planPts, dashed: true }]}
            unit="lb"
            format={f1}
            ariaLabel={`Weigh-ins from ${f1(st.ins[0].y)} to ${f1(st.now)} lb against a plan from ${g.startLb} to ${g.targetLb} lb`}
          />
        </section>
      )}

      <section className="card">
        <div className="seg" role="tablist" style={{ alignSelf: "flex-start", background: "var(--surface-2)" }}>
          {(["days", "weeks", "months"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={by === k} className={by === k ? "on" : ""} onClick={() => setBy(k)}>{k[0].toUpperCase() + k.slice(1)}</button>
          ))}
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15 }}>
          <thead>
            <tr className="label" style={{ textAlign: "right" }}>
              <th style={{ textAlign: "left", fontWeight: 600, padding: "4px 0" }}>{by === "days" ? "Day" : by === "weeks" ? "Week" : "Month"}</th>
              <th style={{ fontWeight: 600 }}>Plan</th><th style={{ fontWeight: 600 }}>Weighed</th><th style={{ fontWeight: 600 }}>vs plan</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} style={{ borderTop: "1px solid var(--divider)", textAlign: "right" }}>
                <td style={{ textAlign: "left", padding: "8px 0" }}>{label(r.label)}</td>
                <td className="muted">{f1(r.plan)}</td>
                <td>{r.weighed === null ? <span className="faint">—</span> : f1(r.weighed)}</td>
                <td>{r.diff === null ? "" : r.diff <= 0.05 ? <span style={{ color: "var(--up)" }}>✓</span> : <span style={{ color: "var(--warn)" }}>+{f1(r.diff)}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

function Today({ d, today }: { d: Data; today: string }) {
  const e = d.journal[today] ?? blankEntry(today);
  const [w, setW] = useState(e.weight ? String(e.weight) : "");
  const [saved, setSaved] = useState(false);
  const set = (fn: (x: typeof e) => void) => update((dd) => { const x = dd.journal[today] ?? blankEntry(today); fn(x); x.updatedAt = Date.now(); dd.journal[today] = x; });
  return (
    <section className="card">
      <span className="card-title">Today</span>
      <div className="row">
        <input className="input" inputMode="decimal" placeholder="Weight (lb)" value={w} onChange={(ev) => { setW(ev.target.value); setSaved(false); }} aria-label="Today's weight in pounds" />
        <button className="btn primary small" disabled={!(Number(w) > 0)} onClick={() => { set((x) => logValue(x, "weight", Number(w), nowHM())); setSaved(true); }}>{saved ? "Saved ✓" : "Save"}</button>
      </div>
      <label className="field"><span className="label">Diet lately</span>
        <textarea className="textarea" style={{ minHeight: 60 }} value={e.diet ?? ""} onChange={(ev) => set((x) => { x.diet = ev.target.value; })} placeholder="e.g. more protein, fewer late snacks" /></label>
      <label className="field"><span className="label">How I feel</span>
        <textarea className="textarea" style={{ minHeight: 60 }} value={e.feel ?? ""} onChange={(ev) => set((x) => { x.feel = ev.target.value; })} placeholder="Energy, hunger, sleep…" /></label>
      <span className="small faint">Saved to today&apos;s journal. Body weight is only ever seen by you.</span>
    </section>
  );
}
