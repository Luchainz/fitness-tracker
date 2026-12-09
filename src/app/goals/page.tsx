"use client";

import Link from "next/link";
import { useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { GoalCard } from "@/components/GoalCard";
import { shortDate, todayKey } from "@/lib/dates";
import { addMonths, fitnessCheckpoints, strengthSteps } from "@/lib/goals";
import { uid, update } from "@/lib/store";
import type { Data, Goal } from "@/lib/types";
import { STARTER } from "@/lib/workouts";
import { loggedExercises } from "@/lib/progress";

// My goals (3.12): Set a goal (Strength / Weight / Fitness / Custom), then one card per goal.
export default function Goals() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

type Kind = "strength" | "weight" | "fitness" | "custom";
const HINT: Record<Kind, string> = {
  strength: "Lift more on one exercise, step by step.",
  weight: "Lose or gain body weight on a plan.",
  fitness: "Do more of something: push-ups in a row, minutes, miles.",
  custom: "Anything else, in your own words.",
};

function Body({ d }: { d: Data }) {
  const today = todayKey();
  const logged = loggedExercises(d);
  const choices = [...logged.map((x) => ({ id: x.id, name: x.name })), ...STARTER.filter((e) => !logged.some((l) => l.id === e.id)).map((e) => ({ id: e.id, name: e.name }))];
  const [kind, setKind] = useState<Kind>("strength");
  const [exId, setExId] = useState(choices.find((c) => c.id === "0289")?.id ?? choices[0].id);
  const [now, setNow] = useState("25");
  const [goal, setGoal] = useState("75");
  const [step, setStep] = useState("5");
  const [months, setMonths] = useState(6);
  const [what, setWhat] = useState("Push-ups in a row");
  const [unit, setUnit] = useState("reps");
  const [text, setText] = useState("");
  const [flash, setFlash] = useState("");

  const end = addMonths(today, months);
  const n = (v: string) => Number(v.replace(/[^\d.]/g, "")) || 0;
  const strengthPreview = kind === "strength" && n(goal) !== n(now) ? strengthSteps({ start: n(now), goal: n(goal), step: n(step) || 5, startDate: today, endDate: end }) : [];
  const fitnessPreview = kind === "fitness" && n(goal) !== n(now) ? fitnessCheckpoints({ start: n(now), goal: n(goal), startDate: today, endDate: end }) : [];
  const weeks = Math.max(1, Math.round((months * 30.44) / 7));
  const every = strengthPreview.length ? Math.max(1, Math.round(weeks / strengthPreview.length)) : 0;

  const ok = kind === "custom" ? text.trim().length > 0 : kind === "fitness" ? what.trim() && n(goal) !== n(now) : kind === "strength" ? n(goal) !== n(now) : false;
  const save = () => {
    const ex = choices.find((c) => c.id === exId);
    const g: Goal = {
      id: uid(), type: kind as Goal["type"], createdAt: Date.now(), startDate: today, endDate: end,
      title: kind === "strength" ? ex?.name ?? "Lift" : kind === "fitness" ? what.trim() : text.trim(),
      exerciseId: kind === "strength" ? exId : undefined,
      start: n(now), goal: n(goal), now: n(now), unit: kind === "strength" ? "lb" : kind === "fitness" ? unit : "", step: n(step) || 5,
    };
    update((dd) => { dd.goals.unshift(g); });
    setFlash(`Saved ✓ ${g.title}`);
    setText("");
  };

  return (
    <>
      <div className="head">
        <BackButton />
        <h1 className="title grow" style={{ paddingTop: 6 }}>My goals</h1>
      </div>

      <section className="card featured">
        <span className="card-title">Set a goal</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
          {(["strength", "weight", "fitness", "custom"] as const).map((k) => (
            <button key={k} className={`chip ${kind === k ? "on" : ""}`} style={{ justifyContent: "center", padding: 0 }} aria-pressed={kind === k} onClick={() => { setKind(k); setFlash(""); }}>
              {k[0].toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
        <span className="small muted">{HINT[kind]}</span>

        {kind === "strength" && (
          <>
            <label className="field"><span className="label">Exercise</span>
              <select className="select" value={exId} onChange={(e) => setExId(e.target.value)}>
                {choices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <label className="field"><span className="label">Now (lb)</span><input className="input sm" inputMode="decimal" value={now} onChange={(e) => setNow(e.target.value)} /></label>
              <label className="field"><span className="label">Goal (lb)</span><input className="input sm" inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value)} /></label>
              <label className="field"><span className="label">Step (lb)</span><input className="input sm" inputMode="decimal" value={step} onChange={(e) => setStep(e.target.value)} /></label>
            </div>
          </>
        )}
        {kind === "fitness" && (
          <>
            <label className="field"><span className="label">What do you want to do?</span>
              <input className="input sm" value={what} onChange={(e) => setWhat(e.target.value)} placeholder="e.g. Push-ups in a row" /></label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              <label className="field"><span className="label">Now</span><input className="input sm" inputMode="decimal" value={now} onChange={(e) => setNow(e.target.value)} /></label>
              <label className="field"><span className="label">Goal</span><input className="input sm" inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value)} /></label>
              <label className="field"><span className="label">Unit</span>
                <select className="select" style={{ height: 38, fontSize: 14 }} value={unit} onChange={(e) => setUnit(e.target.value)}>
                  {["reps", "minutes", "miles", "lb"].map((u) => <option key={u}>{u}</option>)}
                </select></label>
            </div>
          </>
        )}
        {kind === "custom" && (
          <label className="field"><span className="label">Your goal, in your words</span>
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Train 3 times a week until summer" /></label>
        )}
        {kind === "weight" ? (
          <Link className="btn primary" href="/goals/weight">Open the weight goal →</Link>
        ) : (
          <>
            <label className="field"><span className="label">Over how long</span>
              <select className="select" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{m} month{m > 1 ? "s" : ""} · until {shortDate(addMonths(today, m))}</option>)}
              </select></label>
            {kind === "strength" && strengthPreview.length > 0 && (
              <div className="stack-sm">
                <span className="small muted">{strengthPreview.length} steps of {n(step) || 5} lb, one about every {every} week{every > 1 ? "s" : ""}:</span>
                <div className="chips" style={{ gap: 6 }}>
                  {strengthPreview.map((s) => <span key={s.lb} className="tag">{s.lb} lb · {shortDate(s.date).replace(/^\w+, /, "")}</span>)}
                </div>
              </div>
            )}
            {kind === "fitness" && fitnessPreview.length > 0 && (
              <div className="stack-sm">
                <span className="small muted">About {Math.max(1, Math.round(Math.abs(n(goal) - n(now)) / weeks))} more each week. Checkpoints:</span>
                <div className="chips" style={{ gap: 6 }}>
                  {fitnessPreview.map((c) => <span key={c.date} className="tag">{c.v} {unit} · {shortDate(c.date).replace(/^\w+, /, "")}</span>)}
                </div>
              </div>
            )}
            {kind === "custom" && <span className="small muted">Check in every week until {shortDate(end)}.</span>}
            <button className="btn primary" disabled={!ok} onClick={save}>Save goal</button>
            {flash && <span className="small accent" role="status">{flash}</span>}
          </>
        )}
      </section>

      {d.weightGoal && <WeightCard d={d} />}
      {d.goals.map((g) => <GoalCard key={g.id} d={d} g={g} />)}
      {d.goals.length === 0 && !d.weightGoal && <span className="small muted">Your goals show here once saved.</span>}
    </>
  );
}

function WeightCard({ d }: { d: Data }) {
  const w = d.weightGoal!;
  return (
    <Link href="/goals/weight" className="card">
      <span className="label">Weight · by {shortDate(addMonths(w.startDate, w.months))}</span>
      <span className="between"><b>Body weight: {w.startLb} → {w.targetLb} lb</b><span className="link">Open ›</span></span>
    </Link>
  );
}
