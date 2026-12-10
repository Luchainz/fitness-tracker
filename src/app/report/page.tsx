"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { ChevronLeft, ChevronRight } from "@/components/Icons";
import { fromKey, weekdayLetters } from "@/lib/dates";
import { KIND_COLOR, monthReport, reportMonths } from "@/lib/report";
import type { Data } from "@/lib/types";

// Monthly report (3.25). Share my month makes a picture of the top numbers only, never weight or journal.
export default function Report() {
  return (
    <Suspense>
      <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

async function shareMonth(r: ReturnType<typeof monthReport>, name: string) {
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1080;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0A0C0A"; g.fillRect(0, 0, 1080, 1080);
  g.fillStyle = "#B7F43C"; g.font = "700 44px sans-serif"; g.fillText("GIDDIT", 80, 120);
  g.fillStyle = "#9AA396"; g.font = "600 36px sans-serif"; g.fillText(`${name ? `${name}'s ` : ""}${r.label}`, 80, 190);
  g.fillStyle = "#F1F5EE"; g.font = "700 64px sans-serif";
  const words = r.headline.split(" "); let line = "", y = 300;
  for (const w of words) { if (g.measureText(`${line}${w} `).width > 920) { g.fillText(line, 80, y); line = ""; y += 80; } line += `${w} `; }
  g.fillText(line, 80, y);
  r.tiles.forEach((t, i) => {
    const x = 80 + (i % 2) * 470, yy = 520 + Math.floor(i / 2) * 230;
    g.fillStyle = "#151915"; g.beginPath(); g.roundRect(x, yy, 440, 200, 28); g.fill();
    g.fillStyle = "#9AA396"; g.font = "600 30px sans-serif"; g.fillText(t.label.toUpperCase(), x + 36, yy + 64);
    g.fillStyle = "#F1F5EE"; g.font = "700 72px sans-serif"; g.fillText(t.value, x + 36, yy + 150);
  });
  g.fillStyle = "#9AA396"; g.font = "500 30px sans-serif"; g.fillText(`Trained ${r.days} of ${r.len} days`, 80, 1010);
  const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
  const file = new File([blob], `giddit-${r.label.replace(" ", "-").toLowerCase()}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `My ${r.label}` }).catch(() => {}); return "Picture ready ✓"; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  return "Picture saved ✓";
}

function Body({ d }: { d: Data }) {
  const months = reportMonths(d);
  const params = useSearchParams();
  const [i, setI] = useState(() => { const m = params.get("m"); const k = m ? months.indexOf(m) : -1; return k >= 0 ? k : Math.max(0, months.length - 1); });
  const [shared, setShared] = useState("");
  if (months.length === 0) {
    return (
      <>
        <div className="head"><BackButton /><h1 className="title grow" style={{ paddingTop: 6 }}>Monthly report</h1></div>
        <span className="muted">Your first report appears once you finish a workout.</span>
      </>
    );
  }
  const r = monthReport(d, months[i]);
  const top = r.muscles[0]?.sets ?? 1;
  const kindTotal = r.kinds.reduce((t, [, n]) => t + n, 0);

  return (
    <>
      <style>{`@media print { .tabbar, .bottombar, .no-print { display: none !important } body { background: #fff; color: #000 } .card { break-inside: avoid; border: 1px solid #ccc } }`}</style>
      <div className="head no-print"><BackButton /><h1 className="title grow" style={{ paddingTop: 6 }}>Monthly report</h1></div>
      <div className="between">
        <button className="icon-btn sm no-print" aria-label="Earlier month" disabled={i === 0} onClick={() => { setI(i - 1); setShared(""); }}><ChevronLeft size={18} /></button>
        <span className="h2">{r.label}</span>
        <button className="icon-btn sm no-print" aria-label="Later month" disabled={i === months.length - 1} onClick={() => { setI(i + 1); setShared(""); }}><ChevronRight size={18} /></button>
      </div>

      <section className="card featured" style={{ background: "linear-gradient(150deg, var(--accent-soft-bg), var(--surface) 70%)" }}>
        <span className="h2">{r.headline}</span>
        <span className="small" style={{ color: "var(--text-2)" }}>{r.blurb}</span>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {r.tiles.map((t) => (
          <div key={t.label} className="stat">
            <span className="label">{t.label}</span>
            <span className="big-num">{t.value}</span>
            <span className="small" style={{ fontWeight: 700, color: t.delta.startsWith("▼") ? "var(--text-muted)" : "var(--accent)" }}>{t.delta || " "}</span>
          </div>
        ))}
      </div>

      <section className="card">
        <div className="between"><span className="card-title">Days you trained</span><span className="small muted">{r.days} of {r.len} days</span></div>
        <div className="weekdays" aria-hidden>{weekdayLetters(r.sun).map((l, k) => <span key={k}>{l}</span>)}</div>
        <div className="month">
          {r.cells.map((k, n) => !k ? <span key={n} /> : (
            <span key={k} style={{ height: 30, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700,
              ...(r.trained.has(k) ? { background: "var(--accent-fill)", color: "var(--on-accent)" } : { background: "var(--tabbar)", color: "var(--text-faint)" }) }}>{fromKey(k).getDate()}</span>
          ))}
        </div>
        {r.busiest && <span className="small muted">Busiest day: {r.busiest}</span>}
      </section>

      {r.kinds.length > 0 && (
        <section className="card">
          <span className="card-title">What you did</span>
          <div className="row" style={{ gap: 2, height: 14 }}>
            {r.kinds.map(([k, n]) => <span key={k} style={{ flex: n, height: "100%", background: KIND_COLOR[k], borderRadius: 3 }} title={`${k}: ${n}`} />)}
          </div>
          <div className="legend">
            {r.kinds.map(([k, n]) => <span key={k}><i style={{ background: KIND_COLOR[k] }} />{k} {n} <span className="faint">({Math.round((n / kindTotal) * 100)}%)</span></span>)}
          </div>
        </section>
      )}

      {r.muscles.length > 0 && (
        <section className="card">
          <span className="card-title">Muscles you worked most</span>
          {r.muscles.map((m) => (
            <div key={m.part} className="row">
              <span style={{ width: 76 }}>{m.part}</span>
              <span className="grow" style={{ height: 10, background: "var(--surface-2)", borderRadius: 4 }}>
                <span style={{ display: "block", height: "100%", width: `${(m.sets / top) * 100}%`, background: "var(--friend)", borderRadius: 4 }} />
              </span>
              <span className="small muted" style={{ width: 56, textAlign: "right" }}>{m.sets} sets</span>
            </div>
          ))}
          {r.least && <span className="small muted">Counted from your logged sets. Least: {r.least.toLowerCase()}.</span>}
        </section>
      )}

      <section className="card">
        <span className="card-title">Records</span>
        {r.prs.length === 0 && <span className="small muted">No new records this month.</span>}
        {r.prs.map((p) => <div key={p.workoutId + p.exerciseId} className="between small"><span>{p.name}</span><b>{p.text}</b></div>)}
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <Link href="/goals/weight" className="stat">
          <span className="label">Body weight</span>
          {r.weight ? <><span className="big-num" style={{ fontSize: 18 }}>{r.weight.start} → {r.weight.end}<small>lb</small></span>
            <span className="small muted">{r.weight.end - r.weight.start > 0 ? "+" : ""}{Math.round((r.weight.end - r.weight.start) * 10) / 10} lb this month</span></> : <span className="small muted">No weigh-ins</span>}
        </Link>
        <div className="stat">
          <span className="label">Sleep + mood</span>
          {r.sleep ? <span className="big-num" style={{ fontSize: 18 }}>{r.sleep.toFixed(1)} h</span> : <span className="small muted">No sleep logged</span>}
          {r.mood && <span className="small muted">Mood {r.mood.toFixed(1)} / 5</span>}
        </div>
      </div>

      <section className="card">
        <div className="between"><span className="card-title">Badges this month</span><Link className="link" href="/achievements">Achievements ›</Link></div>
        <span className="small" style={{ color: "var(--text-2)" }}>{r.badges.length ? r.badges.join(" · ") : "None this month. Your next one is close: open Achievements."}</span>
      </section>
      <section className="card" style={{ border: "1px solid var(--accent-border)" }}>
        <span className="label accent">For next month</span>
        <span>{r.tip}</span>
      </section>

      <div className="row no-print">
        <button className="btn grow" onClick={async () => setShared(await shareMonth(r, d.profile?.firstName ?? ""))}>{shared || "Share my month"}</button>
        <button className="btn grow" onClick={() => window.print()}>Save as PDF</button>
      </div>
      <span className="small faint no-print">The shared picture shows only the top numbers, never your weight or journal.</span>
    </>
  );
}
