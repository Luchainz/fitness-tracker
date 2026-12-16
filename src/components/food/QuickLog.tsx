"use client";

// Log food (owner, Dec 16: "1 thing that matters… still giving options to Type, talk, Scan, select"). ONE sheet for every
// way in: when and which meal on top, then ONE box: type it, 🎤 say it or 📷 scan it (a scanned container asks ¼ ½ ¾ All).
// Under the box, Pick: your saved ⭐ and eaten 🕘 meals log in one tap; Fruit bowl, Protein, Carbs and Veggies add a food
// to the box. Giddit recommends 2. Every number comes from USDA / Open Food Facts (or you), never made up, and stays
// editable. "Also save as a meal" is how a meal gets made: there's no separate page for it.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getRecognition, type Recognition } from "../MicButton";
import { BarcodeIcon, XIcon } from "../Icons";
import { BarcodeScan } from "../FoodLog";
import { MEAL_OPTIONS, logFood, mealNow } from "./FoodBits";
import { resolveAll, type Resolved } from "@/lib/foodLookup";
import { macroCheck, scanCode } from "@/lib/nutrition";
import { scaleMicros } from "@/lib/micros";
import { MicrosFold } from "./Micros";
import type { MealCategory, SavedFood, SavedMeal } from "@/lib/types";
import { uid, update, useData } from "@/lib/store";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { copyGroup, logWhole, recentGroups } from "@/lib/dayMeals";
import { FOOD_GROUPS, mealsOf, perServing } from "@/lib/meals";
import { mealPicks, type MealPick } from "@/lib/mealPicks";

type Row = { key: number; label: string; source: string | null; food: SavedFood | null; servings: number; scan?: boolean };

// The food groups under Pick, fruit first ("log fruits easy").
const PICK_GROUPS: { k: string; label: string }[] = [{ k: "Fruit", label: "Fruit bowl" }, { k: "Protein", label: "Protein" }, { k: "Carbs", label: "Carbs" }, { k: "Veggies & beans", label: "Veggies" }];
const FRACTIONS: [number, string][] = [[0.25, "¼"], [0.5, "½"], [0.75, "¾"], [1, "All"]];

export function QuickLog({ date: start, onClose, listen = false, initialText = "", meal, scan = false }: { date: string; onClose: () => void; listen?: boolean; initialText?: string; meal?: MealCategory; scan?: boolean }) {
  const d = useData();
  const today = todayKey();
  const [date, setDate] = useState(start);
  const [other, setOther] = useState(start !== today && start !== addDays(today, 1));
  const [text, setText] = useState(initialText);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [cat, setCat] = useState<MealCategory>(meal ?? mealNow());
  const [hearing, setHearing] = useState(false);
  const [scanning, setScanning] = useState(scan);
  const [scanMsg, setScanMsg] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [keep, setKeep] = useState(false);
  const [keepName, setKeepName] = useState("");
  const rec = useRef<Recognition | null>(null);
  const nextKey = useRef(1000);

  // Typed or said foods are looked up again whenever you look up; scanned ones stay.
  const look = async (t = text) => {
    if (!t.trim()) return;
    setBusy(true);
    const res: Resolved[] = await resolveAll(t);
    setRows((old) => [...res.map((r, i) => ({ key: i, label: r.item.raw, source: r.source, food: r.food, servings: r.servings || 1 })), ...(old ?? []).filter((r) => r.scan)]);
    setBusy(false);
  };

  const talk = () => {
    if (hearing) { rec.current?.stop(); return; }
    const R = getRecognition();
    if (!R) return;
    setScanning(false);
    const r = new R();
    r.lang = navigator.language || "en-US"; r.continuous = false; r.interimResults = false;
    let heard = "";
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) heard += ` ${e.results[i][0].transcript}`; };
    r.onend = () => { setHearing(false); if (heard.trim()) { const t = `${text} ${heard}`.trim(); setText(t); void look(t); } };
    r.onerror = () => setHearing(false);
    rec.current = r; setHearing(true); r.start();
  };
  useEffect(() => { if (listen) talk(); else if (initialText) void look(initialText); return () => rec.current?.stop(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const scanned = async (code: string) => {
    setScanMsg(`Looking up ${code}…`);
    const f = await scanCode(code);
    if ("error" in f) { setScanMsg(f.error); return; }
    setScanMsg(""); setScanning(false);
    setRows((rs) => [...(rs ?? []), { key: nextKey.current++, label: f.name, source: f.src ?? "Label scan", food: f, servings: 1, scan: true }]);
  };

  // A food from a group goes into the box and is looked up at once.
  const addWords = (w: string) => { const t = text.trim() ? `${text.trim().replace(/,$/, "")}, ${w}` : w; setText(t); void look(t); };

  const set = (k: number, fn: (r: Row) => Row) => setRows((rs) => rs?.map((r) => (r.key === k ? fn(r) : r)) ?? null);
  const ready = rows?.filter((r) => r.food) ?? [];
  const total = ready.reduce((s, r) => s + r.food!.kcal * r.servings, 0);
  const later = date > today;
  const save = () => {
    for (const r of ready) logFood(r.food!, r.servings, cat, [date], r.scan ? undefined : r.label);
    if (keep && ready.length) {
      const sum = (k: "kcal" | "protein" | "carbs" | "fat") => Math.round(ready.reduce((n, r) => n + r.food![k] * r.servings, 0));
      const words = ready.map((r) => (r.scan ? `${+r.servings.toFixed(2)} × ${r.food!.brand ? `${r.food!.brand} ` : ""}${r.food!.name}` : r.label)).join("\n");
      const m: SavedMeal = { id: uid(), name: keepName.trim() || ready.map((r) => r.food!.name).slice(0, 2).join(" & "), items: words, makes: 1, createdAt: Date.now(),
        kcal: sum("kcal"), protein: sum("protein"), carbs: sum("carbs"), fat: sum("fat"), checked: words,
        parts: ready.map((r) => ({ text: r.label, name: r.food!.name, amount: `${+r.servings.toFixed(2)} × ${r.food!.serving}`, kcal: Math.round(r.food!.kcal * r.servings), protein: Math.round(r.food!.protein * r.servings), carbs: Math.round(r.food!.carbs * r.servings), fat: Math.round(r.food!.fat * r.servings), src: (r.food!.src ?? "").split(" · ")[0] })) };
      update((x) => { (x.meals ??= []).unshift(m); });
    }
    onClose();
  };
  // ⭐ Saved and 🕘 Eaten: one tap puts the whole meal on the day.
  const saved = d ? mealsOf(d).filter((m) => m.kcal > 0).slice(0, 8).map((m) => ({ key: `s${m.id}`, name: m.name, kcal: perServing(m).kcal, go: () => logWhole(date, cat, m.name, { ...perServing(m), micros: m.micros && m.makes > 1 ? undefined : m.micros }, "Your meal · USDA / Open Food Facts", m.items) })) : [];
  const eaten = d ? recentGroups(d, today, 21, 8).filter((g) => g.date !== date).map((g) => ({ key: `r${g.date}${g.cat}`, name: g.text, kcal: g.kcal, go: () => copyGroup(g, cat, [date]) })) : [];
  const picks = d && !initialText && !rows ? mealPicks(d, date, cat) : [];
  const usePick = (p: MealPick) => {
    if (p.meal) { logWhole(date, cat, p.meal.name, { ...perServing(p.meal) }, "Your meal · USDA / Open Food Facts", p.meal.items); onClose(); return; }
    if (p.group) { copyGroup(p.group, cat, [date]); onClose(); return; }
    const t = p.items.split("\n").join(", ");
    setText(t); void look(t);
  };
  const chips = [
    ...(saved.length ? [{ k: "saved", label: "⭐ Saved" }] : []),
    ...(eaten.length ? [{ k: "eaten", label: "Eaten" }] : []),
    ...PICK_GROUPS.map((g) => ({ k: g.k, label: `${FOOD_GROUPS.find((x) => x.k === g.k)?.ic ?? ""} ${g.label}` })),
  ];
  const open = pick === "saved" ? saved : pick === "eaten" ? eaten : null;
  const groupFoods = pick && !open ? (FOOD_GROUPS.find((g) => g.k === pick)?.foods ?? []).filter((f) => !(d?.foodAvoid ?? []).some((a) => f.toLowerCase().includes(a.toLowerCase()))) : [];
  // 4/4/9 check (accuracy, Dec 12): rows whose numbers don't add up must be ticked before logging.
  const [sure, setSure] = useState<number[]>([]);
  const flagged = ready.filter((r) => macroCheck(r.food!, r.servings) && !sure.includes(r.key));
  const typedOff = text.trim() && (!rows || !rows.some((r) => !r.scan));

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet quick-log" role="dialog" aria-modal="true" aria-label="Log food" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>{later ? "Plan food" : "Log food"}</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        <div className="ql-when">
          <div className="seg" role="group" aria-label="When">
            <button className={date === today && !other ? "on" : ""} aria-pressed={date === today && !other} onClick={() => { setOther(false); setDate(today); }}>Today</button>
            <button className={date === addDays(today, 1) && !other ? "on" : ""} aria-pressed={date === addDays(today, 1) && !other} onClick={() => { setOther(false); setDate(addDays(today, 1)); }}>Tomorrow</button>
            <button className={other ? "on" : ""} aria-pressed={other} onClick={() => setOther(true)}>{other ? shortDate(date) : "Other day"}</button>
          </div>
          {other && <input className="input sm" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Pick a day" />}
        </div>
        <div className="seg full" role="group" aria-label="Meal">
          {MEAL_OPTIONS.map(([k, l]) => <button key={k} className={cat === k ? "on" : ""} aria-pressed={cat === k} onClick={() => setCat(k)}>{l}</button>)}
        </div>

        {/* ONE box: type it, say it, or scan it. */}
        <div className="ql-box">
          <textarea className="textarea" rows={2} placeholder="Type it: 2 eggs, 1 cup rice" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void look(); } }} aria-label="What did you eat" />
          <div className="ql-tools">
            {getRecognition() && (
              <button className={`ql-tool ${hearing ? "on" : ""}`} aria-label={hearing ? "Stop listening" : "Say it"} aria-pressed={hearing} onClick={talk}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
              </button>
            )}
            <button className={`ql-tool ${scanning ? "on" : ""}`} aria-label={scanning ? "Stop scanning" : "Scan a barcode"} aria-pressed={scanning} onClick={() => { setScanning(!scanning); setScanMsg(""); }}><BarcodeIcon size={20} /></button>
          </div>
        </div>
        {hearing && <span className="small accent">Listening… say each food and how much.</span>}
        {scanning && <div className="ql-scan"><BarcodeScan onCode={scanned} busy={!!scanMsg && scanMsg.startsWith("Looking")} />{scanMsg && <span className="small muted">{scanMsg}</span>}</div>}
        {typedOff && <button className="btn primary block" disabled={busy} onClick={() => look()}>{busy ? "Looking up real numbers…" : "Fill in the numbers"}</button>}

        {/* Pick: your meals in one tap, or a food from a group. */}
        {!scanning && !rows?.length && (
          <div className="stack-xs">
            <span className="label">Pick</span>
            <div className="chips ql-pickrow">
              {chips.map((c) => <button key={c.k} className={`chip ${pick === c.k ? "on" : ""}`} aria-pressed={pick === c.k} onClick={() => setPick(pick === c.k ? null : c.k)}>{c.label}</button>)}
            </div>
            {open && (
              <div className="chips nowrap ql-again">
                {open.map((a) => <button key={a.key} className="chip" onClick={() => { a.go(); onClose(); }}><span className="qa-name">{a.name}</span><small className="num muted">{a.kcal} cal</small></button>)}
              </div>
            )}
            {groupFoods.length > 0 && (
              <div className="chips ql-foods">
                {groupFoods.map((f) => <button key={f} className="chip" onClick={() => addWords(f)}>+ {f}</button>)}
              </div>
            )}
          </div>
        )}

        {picks.length > 0 && !pick && !scanning && (
          <div className="ql-picks">
            <span className="label"><b className="accent">Giddit recommends</b></span>
            {picks.map((p) => (
              <button key={p.key} className="ql-pick" onClick={() => usePick(p)}>
                <span className="grow" style={{ minWidth: 0 }}><b>{p.name}</b><small className="muted">{p.why}</small></span>
                <span className="small num">{p.n ? `${p.n.kcal} cal` : "Look up ›"}</span>
              </button>
            ))}
          </div>
        )}

        {rows && rows.length > 0 && (
          <div className="ql-rows">
            {rows.map((r) => r.food ? (
              <div key={r.key} className="ql-row">
                <div className="between" style={{ alignItems: "flex-start" }}>
                  <span><b>{r.food.brand ? `${r.food.brand} ` : ""}{r.food.name}</b><span className="small muted" style={{ display: "block" }}>{+r.servings.toFixed(2)} × {r.food.serving} · {r.source}</span></span>
                  <button className="icon-btn sm plain" aria-label={`Remove ${r.food.name}`} onClick={() => setRows((rs) => rs?.filter((x) => x.key !== r.key) ?? null)}><XIcon size={16} /></button>
                </div>
                {/* A scanned container: how much of it? (owner, Dec 16: "say you'll be using half") */}
                {r.food.pack && (
                  <div className="seg ql-frac" role="group" aria-label="How much of it">
                    <button className={r.servings === 1 ? "on" : ""} aria-pressed={r.servings === 1} onClick={() => set(r.key, (x) => ({ ...x, servings: 1 }))}>1 serving</button>
                    {FRACTIONS.map(([f, l]) => { const n = Math.round(r.food!.pack! * f * 100) / 100; return <button key={l} className={r.servings === n ? "on" : ""} aria-pressed={r.servings === n} onClick={() => set(r.key, (x) => ({ ...x, servings: n }))}>{l}</button>; })}
                  </div>
                )}
                <div className="ql-nums">
                  <label><span>Servings</span><input className="input sm" inputMode="decimal" value={r.servings} onChange={(e) => set(r.key, (x) => ({ ...x, servings: Number(e.target.value) || 0 }))} /></label>
                  {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
                    <label key={k}><span>{k === "kcal" ? "Cal" : k[0].toUpperCase() + k.slice(1)}</span>
                      <input className="input sm" inputMode="numeric" value={Math.round(r.food![k] * r.servings)} onChange={(e) => set(r.key, (x) => ({ ...x, source: "You entered", food: { ...x.food!, src: "You entered", [k]: (Number(e.target.value) || 0) / (x.servings || 1) } }))} />
                    </label>
                  ))}
                </div>
                <MicrosFold m={scaleMicros(r.food.micros, r.servings)} />
                {macroCheck(r.food, r.servings) && (
                  <label className="macro-warn"><input type="checkbox" checked={sure.includes(r.key)} onChange={(e) => setSure((xs) => (e.target.checked ? [...xs, r.key] : xs.filter((x) => x !== r.key)))} /><span><b>Double-check</b> {macroCheck(r.food, r.servings)} Tick if it&apos;s right.</span></label>
                )}
              </div>
            ) : (
              <div key={r.key} className="ql-row miss">
                <b>“{r.label}”</b>
                <span className="small muted">Not found in the food databases, so no numbers were filled in.</span>
                <div className="row" style={{ gap: 8 }}>
                  <Link className="btn small" href={`/food/add?meal=${cat}&q=${encodeURIComponent(r.label)}`}>Search it</Link>
                  <button className="btn small" onClick={() => set(r.key, (x) => ({ ...x, food: { name: x.label, serving: "1 serving", kcal: 0, protein: 0, carbs: 0, fat: 0, src: "You entered" }, source: "You entered", servings: 1 }))}>Enter numbers</button>
                </div>
              </div>
            ))}
            {ready.length > 0 && (
              <label className="ql-keep">
                <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
                <span className="grow">Also save as a meal</span>
                {keep && <input className="input sm" placeholder="Name it" value={keepName} onChange={(e) => setKeepName(e.target.value)} aria-label="Meal name" />}
              </label>
            )}
            <button className="btn primary block big" disabled={!ready.length || flagged.length > 0} onClick={save}>{later ? "Plan" : "Log"} {ready.length} food{ready.length === 1 ? "" : "s"}{later ? ` for ${date === addDays(today, 1) ? "tomorrow" : shortDate(date)}` : ""} · {Math.round(total)} cal</button>
            <span className="small faint">Numbers from USDA and Open Food Facts. Change any of them before you log.</span>
          </div>
        )}
      </div>
    </div>
  );
}
