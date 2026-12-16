"use client";

// Log food and drinks with their numbers (owner, Dec 10): type it, snap a photo or scan a barcode. GIDDIT fills in
// calories, protein, carbs and fat; you can change any number before saving. Today's totals sit on top, against an
// optional daily goal ("2,200 goal − 1,240 food = 960 left").
import { Em } from "@/components/LineIcons";
import { useEffect, useRef, useState } from "react";
import { validCode } from "@/lib/nutrition";
import { lookupBarcode, macroLine, photoToBase64, recognize, sumFoods, totals, type Food } from "@/lib/food";
import { uid, update } from "@/lib/store";
import { Tick } from "./Tick";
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
          <span><b><Tick value={t.kcal} /></b><small>Food</small></span><i>=</i>
          <span className={goal - t.kcal < 0 ? "over" : "left"}><b><Tick value={goal - t.kcal} /></b><small>{goal - t.kcal < 0 ? "Over" : "Left"}</small></span>
        </div>
      ) : (
        <div className="small"><b><Tick value={t.kcal} /> cal</b> <span className="muted">today</span></div>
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
          <button key={k} type="button" role="tab" aria-selected={mode === k} className={mode === k ? "on" : ""} onClick={() => { setMode(k); setMsg(""); if (k === "photo") file.current?.click(); }}><span aria-hidden><Em e={ic} size={16} /></span> {l}</button>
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
          <span aria-hidden><Em e="📷" size={28} /></span><b>{busy ? "Looking…" : "Take or choose a photo"}</b><span className="small muted">A plate, a drink, or a nutrition label</span>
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
/** Barcode scanner (owner, Dec 15: "make sure that works proficiently"). The phone's own barcode reader when the
 *  browser has one (Chrome on Android), otherwise ZXing tuned for food labels only (EAN-13, EAN-8, UPC-A, UPC-E) with
 *  try-harder. Asks for a sharp HD picture with continuous focus, checks the barcode's check digit (or needs the same
 *  read twice) so a smudged label can't look up the wrong food, and offers the flashlight where the phone has one. */
export function BarcodeScan({ onCode, busy }: { onCode: (code: string) => void; busy: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState("");
  const [typed, setTyped] = useState("");
  const [torch, setTorch] = useState<null | boolean>(null); // null = this camera has no light
  const track = useRef<MediaStreamTrack | null>(null);
  const cb = useRef(onCode);
  cb.current = onCode;
  useEffect(() => {
    let done = false, last = "", timer = 0;
    let stream: MediaStream | null = null;
    let stopZxing: (() => void) | undefined;
    const accept = (raw: string) => {
      const code = raw.replace(/\D/g, "");
      if (done || code.length < 8) return;
      if (!validCode(code) && code !== last) { last = code; return; }
      done = true;
      navigator.vibrate?.(60);
      cb.current(code);
    };
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
        if (done) { stream.getTracks().forEach((t) => t.stop()); return; }
        const t = stream.getVideoTracks()[0];
        track.current = t;
        const caps = (t.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { focusMode?: string[]; torch?: boolean };
        if (caps.focusMode?.includes("continuous")) await t.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => {});
        if (caps.torch) setTorch(false);
        const v = video.current!;
        v.srcObject = stream;
        await v.play().catch(() => {});
        const BD = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): { detect: (s: HTMLVideoElement) => Promise<{ rawValue: string }[]> }; getSupportedFormats?: () => Promise<string[]> } }).BarcodeDetector;
        const want = ["ean_13", "ean_8", "upc_a", "upc_e"];
        const have = BD ? await BD.getSupportedFormats?.().catch(() => [] as string[]) : [];
        const formats = (have ?? []).filter((f) => want.includes(f));
        if (BD && formats.length) {
          const det = new BD({ formats });
          const tick = async () => {
            if (done) return;
            if (v.readyState >= 2) { try { const r = await det.detect(v); if (r[0]) accept(r[0].rawValue); } catch { /* next frame */ } }
            timer = window.setTimeout(tick, 120);
          };
          void tick();
        } else {
          const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
          const hints = new Map<number, unknown>([
            [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]],
            [DecodeHintType.TRY_HARDER, true],
          ]);
          const reader = new BrowserMultiFormatReader(hints as never, { delayBetweenScanAttempts: 100 });
          const controls = await reader.decodeFromStream(stream, v, (result) => { if (result) accept(result.getText()); });
          stopZxing = () => controls.stop();
          if (done) stopZxing();
        }
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setErr(name === "NotAllowedError" ? "Camera is blocked for GIDDIT. Allow it in your browser settings, or type the barcode number." : "Camera isn't available here. Type the barcode number instead.");
      }
    })();
    return () => { done = true; window.clearTimeout(timer); stopZxing?.(); stream?.getTracks().forEach((t) => t.stop()); track.current = null; };
  }, []);
  const light = async () => {
    const t = track.current; if (!t || torch === null) return;
    await t.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] }).then(() => setTorch(!torch)).catch(() => setTorch(null));
  };
  return (
    <div className="stack-sm">
      {!err && (
        <div className="scan-box">
          <video ref={video} muted playsInline autoPlay aria-label="Camera: point it at a barcode" />
          <span className="scan-line" aria-hidden />
          {torch !== null && <button className="scan-torch" aria-pressed={torch} aria-label={torch ? "Light off" : "Light on"} onClick={light}>{torch ? "Light off" : "Light"}</button>}
        </div>
      )}
      <span className="small muted">{err || (busy ? "Looking it up…" : "Point the camera at the barcode. Hold it steady, a hand's length away.")}</span>
      <form className="row" style={{ gap: 8 }} onSubmit={(ev) => { ev.preventDefault(); if (typed.trim()) onCode(typed.trim()); }}>
        <input className="input sm grow" inputMode="numeric" placeholder="Or type the barcode number" value={typed} onChange={(ev) => setTyped(ev.target.value)} aria-label="Barcode number" />
        <button className="btn small" type="submit" disabled={!typed.trim() || busy}>Look up</button>
      </form>
    </div>
  );
}
