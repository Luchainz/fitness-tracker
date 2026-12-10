"use client";

// Log food and drinks with their numbers (owner, Dec 10): type it, snap a photo or scan a barcode. GIDDIT fills in
// calories, protein, carbs and fat; you can change any number before saving. Today's totals sit on top, against an
// optional daily goal ("2,200 goal − 1,240 food = 960 left").
import { useEffect, useRef, useState } from "react";
import { lookupBarcode, macroLine, photoToBase64, recognize, sumFoods, totals, type Food } from "@/lib/food";
import { uid, update } from "@/lib/store";
import type { Data, JournalEntry, MealCategory } from "@/lib/types";

type SetFn = (fn: (x: JournalEntry) => void, msg?: string) => void;
type Mode = "type" | "photo" | "scan";
const num = (v: string) => Math.max(0, Math.round(Number(v.replace(/[^\d.]/g, "")) || 0));

export function FoodTotals({ d, e }: { d: Data; e?: JournalEntry }) {
  const t = totals(e?.meals ?? []);
  const goal = d.foodGoal?.kcal;
  const [editing, setEditing] = useState(false);
  const [g, setG] = useState(String(goal ?? ""));
  return (
    <div className="food-totals">
      {goal ? (
        <div className="food-eq" aria-label={`${goal} goal minus ${t.kcal} food equals ${goal - t.kcal} left`}>
          <span><b className="num">{goal.toLocaleString()}</b><small>Goal</small></span><i>−</i>
          <span><b className="num">{t.kcal.toLocaleString()}</b><small>Food</small></span><i>=</i>
          <span className={goal - t.kcal < 0 ? "over" : "left"}><b className="num">{(goal - t.kcal).toLocaleString()}</b><small>{goal - t.kcal < 0 ? "Over" : "Left"}</small></span>
        </div>
      ) : (
        <div className="small"><b className="num">{t.kcal.toLocaleString()} cal</b> <span className="muted">today</span></div>
      )}
      <div className="food-macros small muted">
        <span><b>{t.protein}g</b> protein{d.foodGoal?.protein ? ` / ${d.foodGoal.protein}g` : ""}</span><span><b>{t.carbs}g</b> carbs</span><span><b>{t.fat}g</b> fat</span>
        <button type="button" className="link small" onClick={() => setEditing(!editing)}>{goal ? "Goal" : "Set a goal"}</button>
      </div>
      {editing && (
        <form className="row" style={{ gap: 8 }} onSubmit={(ev) => { ev.preventDefault(); update((x) => { x.foodGoal = { ...(x.foodGoal ?? {}), kcal: num(g) || undefined }; }); setEditing(false); }}>
          <input className="input sm grow" inputMode="numeric" placeholder="Calories a day, e.g. 2200" value={g} onChange={(ev) => setG(ev.target.value)} aria-label="Daily calorie goal" />
          <button className="btn small primary" type="submit">Save</button>
        </form>
      )}
    </div>
  );
}

/** Add food: pick the meal, then type / photo / scan. Returns to the list after saving. */
export function AddFood({ cat, time, set, onSaved }: { cat: MealCategory; time: () => string; set: SetFn; onSaved: () => void }) {
  const [mode, setMode] = useState<Mode>("type");
  const [text, setText] = useState("");
  const [items, setItems] = useState<(Food & { n: number })[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [manual, setManual] = useState({ kcal: "", protein: "", carbs: "", fat: "" });
  const file = useRef<HTMLInputElement>(null);

  const got = (r: { items: Food[]; note?: string } | { error: string }) => {
    if ("error" in r) { setMsg(r.error); return; }
    setItems(r.items.map((f) => ({ ...f, n: 1 })));
    setMsg(r.items.length ? (r.note ?? "") : (r.note || "Couldn't find any food in that."));
  };
  const estimate = async () => { if (!text.trim()) return; setBusy(true); setMsg(""); got(await recognize({ text })); setBusy(false); };
  const photo = async (f?: File) => { if (!f) return; setBusy(true); setMsg("Looking at your photo…"); got(await recognize(await photoToBase64(f))); setBusy(false); };
  const scanned = async (code: string) => {
    setBusy(true); setMsg(`Looking up ${code}…`);
    const r = await lookupBarcode(code);
    setBusy(false);
    if ("error" in r) setMsg(r.error); else { setItems([{ ...r, n: 1 }]); setMsg(""); }
  };

  const save = () => {
    const at = time();
    if (items.length) {
      set((j) => { for (const f of items) j.meals.push({ uid: uid(), cat, time: at, text: f.name, serving: f.n === 1 ? f.serving : `${f.n} × ${f.serving}`, kcal: Math.round(f.kcal * f.n), protein: Math.round(f.protein * f.n), carbs: Math.round(f.carbs * f.n), fat: Math.round(f.fat * f.n) }); }, `${items.length} saved ✓`);
    } else {
      if (!text.trim()) return;
      const m = { kcal: num(manual.kcal), protein: num(manual.protein), carbs: num(manual.carbs), fat: num(manual.fat) };
      set((j) => { j.meals.push({ uid: uid(), cat, time: at, text: text.trim(), ...Object.fromEntries(Object.entries(m).filter(([, v]) => v > 0)) }); }, "Saved ✓");
    }
    setItems([]); setText(""); setManual({ kcal: "", protein: "", carbs: "", fat: "" }); setMsg(""); onSaved();
  };
  const sum = sumFoods(items.map((f) => ({ ...f, kcal: f.kcal * f.n, protein: f.protein * f.n, carbs: f.carbs * f.n, fat: f.fat * f.n })));

  return (
    <div className="stack-sm">
      <div className="food-modes" role="tablist" aria-label="How to add">
        {([["type", "✍️", "Type"], ["photo", "📷", "Photo"], ["scan", "▦", "Scan"]] as const).map(([k, ic, l]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} className={mode === k ? "on" : ""} onClick={() => { setMode(k); setMsg(""); if (k === "photo") file.current?.click(); }}><span aria-hidden>{ic}</span> {l}</button>
        ))}
      </div>

      {mode === "type" && !items.length && (
        <>
          <div className="row" style={{ gap: 8 }}>
            <input className="input grow" placeholder="2 eggs, toast and a coffee" value={text} onChange={(ev) => setText(ev.target.value)} aria-label="What you ate" autoFocus onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); void estimate(); } }} />
            <button type="button" className="btn small" onClick={estimate} disabled={!text.trim() || busy}>{busy ? "…" : "✦ Count it"}</button>
          </div>
          <details className="food-manual">
            <summary className="small muted">Or type the numbers yourself</summary>
            <div className="food-grid">
              {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
                <label key={k}><span className="small muted">{k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} g`}</span>
                  <input className="input sm" inputMode="numeric" value={manual[k]} onChange={(ev) => setManual({ ...manual, [k]: ev.target.value })} aria-label={k === "kcal" ? "Calories" : `${k} grams`} /></label>
              ))}
            </div>
          </details>
        </>
      )}
      <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={(ev) => { void photo(ev.target.files?.[0]); ev.target.value = ""; }} aria-label="Photo of your food" />
      {mode === "photo" && !items.length && (
        <button type="button" className="food-drop" onClick={() => file.current?.click()} disabled={busy}>
          <span aria-hidden style={{ fontSize: 28 }}>📷</span><b>{busy ? "Looking…" : "Take or choose a photo"}</b><span className="small muted">A plate, a drink, or a nutrition label</span>
        </button>
      )}
      {mode === "scan" && !items.length && <BarcodeScan onCode={scanned} busy={busy} />}

      {msg && <span className="small muted" role="status">{msg}</span>}

      {items.length > 0 && (
        <div className="food-items">
          {items.map((f, i) => (
            <div key={i} className="food-item">
              <div className="between" style={{ alignItems: "flex-start", gap: 8 }}>
                <input className="input sm grow" value={f.name} onChange={(ev) => setItems(items.map((x, j) => (j === i ? { ...x, name: ev.target.value } : x)))} aria-label="Food name" />
                <button type="button" className="icon-btn sm plain" aria-label={`Remove ${f.name}`} onClick={() => setItems(items.filter((_, j) => j !== i))}>×</button>
              </div>
              <div className="row" style={{ gap: 8, alignItems: "center" }}>
                <span className="small muted grow">{f.serving}</span>
                <button type="button" className="ql-step sm" aria-label="Less" onClick={() => setItems(items.map((x, j) => (j === i ? { ...x, n: Math.max(0.5, x.n - 0.5) } : x)))}>−</button>
                <b className="num" style={{ minWidth: 34, textAlign: "center" }}>{f.n}×</b>
                <button type="button" className="ql-step sm" aria-label="More" onClick={() => setItems(items.map((x, j) => (j === i ? { ...x, n: x.n + 0.5 } : x)))}>+</button>
              </div>
              <div className="food-grid">
                {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
                  <label key={k}><span className="small muted">{k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} g`}</span>
                    <input className="input sm" inputMode="numeric" value={Math.round(f[k] * f.n)} onChange={(ev) => setItems(items.map((x, j) => (j === i ? { ...x, [k]: num(ev.target.value) / x.n } : x)))} aria-label={`${f.name} ${k}`} /></label>
                ))}
              </div>
            </div>
          ))}
          <div className="between small"><span className="muted">Total</span><b>{macroLine({ kcal: Math.round(sum.kcal), protein: Math.round(sum.protein), carbs: Math.round(sum.carbs), fat: Math.round(sum.fat) })}</b></div>
          <button type="button" className="link small" onClick={() => { setItems([]); setMsg(""); }}>Start over</button>
        </div>
      )}

      <button type="button" className="btn primary block" onClick={save} disabled={busy || (!items.length && !text.trim())}>Save{items.length > 1 ? ` ${items.length} items` : ""}</button>
    </div>
  );
}

/** Live barcode scan with the back camera; type the number if the camera isn't available. */
function BarcodeScan({ onCode, busy }: { onCode: (code: string) => void; busy: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState("");
  const [typed, setTyped] = useState("");
  const cb = useRef(onCode);
  cb.current = onCode;
  useEffect(() => {
    let stop: (() => void) | undefined;
    let done = false;
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromConstraints({ video: { facingMode: "environment" } }, video.current!, (result) => {
          if (result && !done) { done = true; controls.stop(); cb.current(result.getText()); }
        });
        stop = () => controls.stop();
      } catch {
        setErr("Camera isn't available here. Type the barcode number instead.");
      }
    })();
    return () => { done = true; stop?.(); };
  }, []);
  return (
    <div className="stack-sm">
      {!err && <div className="scan-box"><video ref={video} muted playsInline aria-label="Camera: point it at a barcode" /><span className="scan-line" aria-hidden /></div>}
      <span className="small muted">{err || "Point the camera at the barcode."}</span>
      <form className="row" style={{ gap: 8 }} onSubmit={(ev) => { ev.preventDefault(); if (typed.trim()) onCode(typed.trim()); }}>
        <input className="input sm grow" inputMode="numeric" placeholder="Or type the barcode number" value={typed} onChange={(ev) => setTyped(ev.target.value)} aria-label="Barcode number" />
        <button className="btn small" type="submit" disabled={!typed.trim() || busy}>Look up</button>
      </form>
    </div>
  );
}
