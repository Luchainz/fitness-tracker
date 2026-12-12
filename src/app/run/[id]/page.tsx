"use client";

// Run summary (owner, Dec 12): when and what you called it, the miles big, then pace, time, calories, elevation,
// and your splits (owner, Dec 12: no maps).
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { clock, pace, splits } from "@/lib/run";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <Screen>{(d) => <Body d={d} id={id} />}</Screen>;
}

function Body({ d, id }: { d: Data; id: string }) {
  const router = useRouter();
  const run = (d.runs ?? []).find((r) => r.id === id);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(run?.name ?? "");
  const [del, setDel] = useState(false);
  if (!run) return (<><BackButton href="/run" /><p className="muted">That run isn't on this phone.</p></>);

  const when = new Date(run.startedAt);
  const day = when.toDateString() === new Date().toDateString() ? "Today" : when.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const sp = splits(run);
  const best = sp.filter((s) => s.miles === 1).sort((a, b) => a.ms - b.ms)[0];
  const maxMs = Math.max(...sp.map((s) => s.ms / s.miles), 1);
  const stats: [string, string][] = [
    [pace(run.ms, run.miles), "Avg pace"],
    [clock(run.ms), "Time"],
    [String(run.kcal), "Calories"],
    run.kind === "outdoor" ? [run.elevFt !== undefined ? `${run.elevFt} ft` : "–", "Elevation gain"] : [`${run.incline ?? 0}%`, "Incline"],
    [best ? pace(best.ms, 1) : "–", "Best mile"],
    [String(run.laps.length || "–"), "Laps"],
  ];

  return (
    <>
      <div className="between">
        <BackButton href="/run" />
        <span className="label">{run.kind === "outdoor" ? "Outdoor run" : "Treadmill run"}</span>
      </div>
      <div className="run-sum-head">
        <span className="small muted">{day} · {when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
        {editing ? (
          <div className="row" style={{ gap: 8 }}>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            <button className="btn primary" onClick={() => { update((dd) => { const r = dd.runs?.find((x) => x.id === id); if (r) r.name = name.trim() || r.name; }); setEditing(false); }}>Save</button>
          </div>
        ) : (
          <button className="run-name" onClick={() => setEditing(true)} aria-label="Rename this run">{run.name} <span aria-hidden>✎</span></button>
        )}
      </div>

      <div className="run-big">
        <b>{run.miles.toFixed(2)}</b>
        <span>Miles</span>
      </div>

      <div className="run-grid">
        {stats.map(([v, l]) => (<div key={l}><b>{v}</b><span>{l}</span></div>))}
      </div>


      {sp.length > 0 && (
        <section className="card">
          <span className="card-title">Splits</span>
          {sp.map((s) => (
            <div key={s.label} className="split-row">
              <span className="split-l">{s.label}</span>
              <span className="split-bar"><i style={{ width: `${Math.max(12, ((s.ms / s.miles) / maxMs) * 100)}%` }} className={best && s === best ? "best" : ""} /></span>
              <b className="split-p">{pace(s.ms, s.miles)}</b>
            </div>
          ))}
          {run.kind === "treadmill" && <span className="small faint">Treadmill splits use your average pace.</span>}
        </section>
      )}

      {run.laps.length > 0 && (
        <section className="card">
          <span className="card-title">Laps</span>
          {run.laps.map((l, i) => {
            const prev = run.laps[i - 1];
            const lm = l.ms - (prev?.ms ?? 0), lmi = l.miles - (prev?.miles ?? 0);
            return (
              <div key={i} className="split-row">
                <span className="split-l">Lap {i + 1}</span>
                <span className="small muted grow">{lmi.toFixed(2)} mi</span>
                <b className="split-p">{clock(lm)}</b>
              </div>
            );
          })}
        </section>
      )}

      {del
        ? <button className="btn block danger" onClick={() => { update((dd) => { dd.runs = (dd.runs ?? []).filter((x) => x.id !== id); }); router.push("/run"); }}>Yes, delete this run</button>
        : <button className="link small" style={{ alignSelf: "center" }} onClick={() => setDel(true)}>Delete run</button>}
    </>
  );
}
