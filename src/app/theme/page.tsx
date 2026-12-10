"use client";

import { useEffect, useRef, useState } from "react";
import { BackButton, Logo, Screen } from "@/components/Chrome";
import { CheckIcon } from "@/components/Icons";
import { update } from "@/lib/store";
import { applyTheme, GREEN, QUICK_PICKS, themeVars } from "@/lib/theme";
import type { Data, Theme } from "@/lib/types";

// Theme colour (section 2; artboard 19): quick picks, then fine-tune strength and brightness. A live mini Home shows it.
export default function ThemePage() {
  return <Screen tabs={false}>{(d) => <ThemeBody d={d} />}</Screen>;
}

const same = (a: Theme, b: Theme) => a.h === b.h && a.s === b.s && a.l === b.l;

function ThemeBody({ d }: { d: Data }) {
  const saved = d.theme ?? GREEN;
  const [t, setT] = useState<Theme>(saved);
  const [note, setNote] = useState("");
  const preview = useRef<HTMLDivElement>(null);
  const base = QUICK_PICKS.find((q) => q.h === t.h && (q.s === 0) === (t.s === 0)) ?? QUICK_PICKS[0];

  // The preview (and this screen) shows the colour being tried; the rest of the app keeps the saved one.
  useEffect(() => {
    if (preview.current) applyTheme(t, preview.current);
  }, [t]);

  const use = () => {
    const pick = { ...t, name: base.name };
    update((x) => { x.theme = same(pick, GREEN) ? undefined : pick; });
    setNote(`Saved ✓ ${pick.name} is your theme`);
  };
  const reset = () => {
    setT(GREEN);
    update((x) => { x.theme = undefined; });
    setNote("Saved ✓ Back to GIDDIT green");
  };

  return (
    <div ref={preview} className="stack" style={{ gap: 16 }}>
      <div className="head">
        <BackButton />
        <div className="grow"><h1 className="title">Theme colour</h1><span className="small muted">Buttons, done days, checkmarks and the active tab follow it.</span></div>
      </div>

      {/* Appearance (owner, Dec 10): light by default */}
      <section className="card" style={{ gap: 10 }}>
        <span className="card-title">Appearance</span>
        <div className="seg full" role="radiogroup" aria-label="Appearance" style={{ gridTemplateColumns: "1fr 1fr" }}>
          {(["light", "dark"] as const).map((m) => (
            <button key={m} role="radio" aria-checked={(d.mode ?? "light") === m} className={(d.mode ?? "light") === m ? "on" : ""}
              onClick={() => update((x) => { if (m === "light") delete x.mode; else x.mode = m; })}>{m === "light" ? "☀️ Light" : "🌙 Dark"}</button>
          ))}
        </div>
      </section>

      {/* Live mini Home */}
      <div className="card" aria-label="Preview" style={{ gap: 12, border: "1px solid var(--border)" }}>
        <div className="between">
          <span style={{ transform: "scale(0.8)", transformOrigin: "left center" }}><Logo /></span>
          <span className="avatar" style={{ width: 32, height: 32, fontSize: 15.5 }}>{(d.profile?.firstName[0] ?? "G").toUpperCase()}</span>
        </div>
        <div className="month" aria-hidden style={{ gap: 5 }}>
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className={`day ${[0, 2, 3, 5, 8, 9].includes(i) ? "done" : i === 11 ? "coming" : ""}`} style={{ maxHeight: 30, fontSize: 12 }}>{i + 1}</span>
          ))}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className="check on sm" aria-hidden><CheckIcon size={14} /></span>
          <span className="small grow">Dumbbell bench press · 3 × 10</span>
          <span className="tag green">Push day</span>
        </div>
        <div style={{ height: 6, borderRadius: 3, background: "var(--surface-3)" }}><div style={{ width: "62%", height: "100%", borderRadius: 3, background: "var(--accent-fill)" }} /></div>
        <span className="btn primary small" aria-hidden>Start workout</span>
      </div>

      <section className="stack-sm">
        <span className="label">Quick picks</span>
        <div className="chips" style={{ gap: 12 }}>
          {QUICK_PICKS.map((q) => {
            const on = base.name === q.name;
            return (
              <button key={q.name} onClick={() => { setT({ h: q.h, s: q.s, l: q.l }); setNote(""); }} aria-pressed={on} aria-label={q.name}
                className="stack-sm" style={{ alignItems: "center", gap: 4, background: "none", border: 0, padding: 0, width: 48 }}>
                <span style={{ width: 40, height: 40, borderRadius: "50%", background: themeVars(q)["--accent"], boxShadow: on ? "0 0 0 3px var(--bg), 0 0 0 5px #fff" : "none" }} />
                <span className="small" style={{ color: on ? "var(--text)" : "var(--text-muted)" }}>{q.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card" style={{ gap: 14 }}>
        <label className="field">
          <span className="between"><span className="label">Colour strength</span><span className="small muted">{t.s}</span></span>
          <input type="range" min={0} max={100} value={t.s} onChange={(e) => { setT({ ...t, s: Number(e.target.value) }); setNote(""); }}
            style={{ accentColor: "var(--accent)" }} aria-label="Colour strength" />
          <span className="between small faint"><span>Grey</span><span>Bold</span></span>
        </label>
        <label className="field">
          <span className="between"><span className="label">Brightness</span><span className="small muted">{t.l}</span></span>
          <input type="range" min={45} max={75} value={t.l} onChange={(e) => { setT({ ...t, l: Number(e.target.value) }); setNote(""); }}
            style={{ accentColor: "var(--accent)" }} aria-label="Brightness" />
          <span className="between small faint"><span>Deeper</span><span>Brighter</span></span>
        </label>
      </section>

      <p className="small faint" style={{ margin: 0 }}>Colours that mean something stay the same: workout options A–D, muscles, lesson topics and anything from a friend (blue).</p>

      {note && <span className="small accent" role="status">{note}</span>}
      <button className="btn primary block" onClick={use}>Use this colour</button>
      {!same(saved, GREEN) || !same(t, GREEN) ? <button className="btn ghost block" onClick={reset}>Back to GIDDIT green</button> : null}
    </div>
  );
}
