"use client";

// Add food (owner, Dec 12: "a scanner that I can scan a box or item or insert it and calories, protein, etc is all
// accounted for"). Search (your foods, everyday foods, packaged foods), Scan a barcode, snap a Photo, or Quick add the
// numbers yourself. Picking a food opens its page: serving, servings, meal, several days, then Add.
import { Em } from "@/components/LineIcons";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { BarcodeScan } from "@/components/FoodLog";
import { FoodDetail, MEAL_OPTIONS, mealNow } from "@/components/food/FoodBits";
import { foodEmoji } from "@/components/HomeToday";
import { BarcodeIcon, ChevronLeft, SearchIcon } from "@/components/Icons";
import { photoToBase64, recognize } from "@/lib/food";
import { resolveAll } from "@/lib/foodLookup";
import { localFoods, scanCode, searchPackaged } from "@/lib/nutrition";
import { shortDate, todayKey } from "@/lib/dates";
import type { Data, MealCategory, SavedFood } from "@/lib/types";

export default function AddFoodPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

type Mode = "search" | "scan" | "quick";

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const router = useRouter();
  const date = params.get("date") || todayKey();
  const [meal, setMeal] = useState<MealCategory>((params.get("meal") as MealCategory) || mealNow());
  const [mode, setMode] = useState<Mode>(params.get("scan") ? "scan" : "search");
  const [q, setQ] = useState(() => params.get("q") ?? "");
  const [packaged, setPackaged] = useState<SavedFood[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [picked, setPicked] = useState<SavedFood | null>(null);
  const [photoHits, setPhotoHits] = useState<SavedFood[]>([]);
  const [scanKey, setScanKey] = useState(0);
  const [scanMiss, setScanMiss] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const back = `/food${date !== todayKey() ? `?date=${date}` : ""}`;

  useEffect(() => {
    if (q.trim().length < 3) { setPackaged([]); return; }
    const ac = new AbortController();
    const t = setTimeout(async () => { setBusy(true); setPackaged(await searchPackaged(q, ac.signal)); setBusy(false); }, 450);
    return () => { clearTimeout(t); ac.abort(); };
  }, [q]);

  if (picked) {
    return (
      <>
        <div className="head"><button className="icon-btn" aria-label="Back to search" onClick={() => setPicked(null)}><ChevronLeft /></button><div className="grow"><span className="label">Add to {date === todayKey() ? "today" : shortDate(date)}</span><h1 className="title">Food</h1></div></div>
        <FoodDetail d={d} food={picked} date={date} meal={meal} onBack={() => setPicked(null)} onAdded={() => router.push(back)} />
      </>
    );
  }

  const mine = q.trim() ? localFoods(d, q) : (d.recentFoods ?? []).slice(0, 8);
  const scanned = async (code: string) => {
    setBusy(true); setMsg(`Looking up ${code}…`);
    const r = await scanCode(code);
    setBusy(false);
    if ("error" in r) { setMsg(r.error); setScanMiss(true); } else { setMsg(""); setScanMiss(false); setPicked(r); }
  };
  const photo = async (f?: File) => {
    if (!f) return;
    setBusy(true); setMsg("Looking at your photo…");
    const r = await recognize(await photoToBase64(f));
    setBusy(false);
    if ("error" in r) { setMsg(r.code === "setup" || r.code === "signin" ? `${r.error} Scan or search instead.` : r.error); return; }
    // The photo only says WHAT and how much (accuracy, Dec 12); the numbers come from the food databases.
    setMsg("Looking up real numbers…");
    const res = r.items.length ? await resolveAll(r.items.map((x) => `${x.serving} ${x.name}`).join(", ")) : [];
    const hits = res.filter((x) => x.food).map((x) => ({ ...x.food!, serving: x.servings === 1 ? x.food!.serving : `${+x.servings.toFixed(2)} × ${x.food!.serving}`, kcal: Math.round(x.food!.kcal * x.servings), protein: Math.round(x.food!.protein * x.servings), carbs: Math.round(x.food!.carbs * x.servings), fat: Math.round(x.food!.fat * x.servings) }));
    const miss = res.filter((x) => !x.food).map((x) => x.item.raw);
    setPhotoHits(hits);
    setMsg(!r.items.length ? (r.note || "Couldn't find any food in that.") : `${hits.length ? "Tap a food to check the amount and add it." : ""}${miss.length ? ` Not in the food databases: ${miss.join(", ")}. Search them or Quick add.` : ""}`.trim());
  };

  return (
    <>
      <div className="head">
        <BackButton href={back} label="Back to Food" />
        <div className="grow"><span className="label">{date === todayKey() ? "Today" : shortDate(date)}</span><h1 className="title">Add food</h1></div>
      </div>
      <div className="chips" role="radiogroup" aria-label="Meal">
        {MEAL_OPTIONS.map(([k, l]) => <button key={k} role="radio" aria-checked={meal === k} className={`chip ${meal === k ? "on" : ""}`} onClick={() => setMeal(k)}>{l}</button>)}
      </div>
      <div className="seg add-modes" role="tablist">
        <button role="tab" aria-selected={mode === "search"} className={mode === "search" ? "on" : ""} onClick={() => setMode("search")}><SearchIcon size={16} /> Search</button>
        <button role="tab" aria-selected={mode === "scan"} className={mode === "scan" ? "on" : ""} onClick={() => setMode("scan")}><BarcodeIcon size={16} /> Scan</button>
        <button role="tab" aria-selected={false} onClick={() => file.current?.click()}><Em e="📷" size={16} /> Photo</button>
        <button role="tab" aria-selected={mode === "quick"} className={mode === "quick" ? "on" : ""} onClick={() => setMode("quick")}>Quick add</button>
      </div>
      <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void photo(e.target.files?.[0]); e.target.value = ""; }} aria-label="Photo of your food" />
      {msg && <span className="small muted" role="status">{msg}</span>}
      {photoHits.length > 0 && <FoodList title="From your photo" list={photoHits} onPick={setPicked} />}

      {mode === "scan" && <BarcodeScan key={scanKey} onCode={scanned} busy={busy} />}
      {mode === "scan" && scanMiss && <button className="btn block" onClick={() => { setScanMiss(false); setMsg(""); setScanKey((k) => k + 1); }}>Scan again</button>}

      {mode === "search" && (
        <>
          <label className="search-field">
            <SearchIcon size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search foods, brands…" aria-label="Search foods" autoFocus enterKeyHint="search" />
            {q && <button aria-label="Clear search" onClick={() => setQ("")}>✕</button>}
          </label>
          {mine.length > 0 && <FoodList title={q.trim() ? "Your foods & everyday foods" : "Recent"} list={mine} onPick={setPicked} />}
          {q.trim().length >= 3 && <FoodList title={busy ? "Packaged foods · searching…" : "Packaged foods"} list={packaged} onPick={setPicked} empty={busy ? "" : "No packaged foods found. Try a brand name, or scan it."} />}
          {!q.trim() && !mine.length && <span className="small muted">Type a food, like &ldquo;greek yogurt&rdquo; or a brand. Or scan the barcode on the box.</span>}
        </>
      )}

      {mode === "quick" && <QuickAdd onAdd={setPicked} />}
    </>
  );
}

function FoodList({ title, list, onPick, empty }: { title: string; list: SavedFood[]; onPick: (f: SavedFood) => void; empty?: string }) {
  return (
    <section className="stack-sm">
      <span className="sec-label muted-label">{title}</span>
      {list.length ? (
        <div className="card food-results">
          {list.map((f, i) => (
            <button key={`${f.code ?? f.name}-${i}`} className="fr-row" onClick={() => onPick(f)}>
              <span className="food-pic sm" aria-hidden><Em e={foodEmoji(f.name)} /></span>
              <span className="grow" style={{ minWidth: 0, textAlign: "left" }}>
                <b className="food-name">{f.name}</b>
                <span className="small muted">{[f.brand, f.serving, `${f.protein}g P`].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="food-kcal num">{f.kcal}</span>
              <span className="fr-add" aria-hidden>+</span>
            </button>
          ))}
        </div>
      ) : empty ? <span className="small muted">{empty}</span> : null}
    </section>
  );
}

function QuickAdd({ onAdd }: { onAdd: (f: SavedFood) => void }) {
  const [f, setF] = useState({ name: "", serving: "1 serving", kcal: "", protein: "", carbs: "", fat: "" });
  const n = (v: string) => Math.max(0, Math.round(Number(v) || 0));
  return (
    <form className="card stack-sm" onSubmit={(e) => { e.preventDefault(); if (f.name.trim()) onAdd({ name: f.name.trim(), serving: f.serving || "1 serving", kcal: n(f.kcal), protein: n(f.protein), carbs: n(f.carbs), fat: n(f.fat), src: "You entered" }); }}>
      <input className="input" placeholder="Food name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Food name" autoFocus />
      <input className="input" placeholder="Serving (e.g. 1 cup)" value={f.serving} onChange={(e) => setF({ ...f, serving: e.target.value })} aria-label="Serving" />
      <div className="food-grid">
        {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
          <label key={k}><span className="small muted">{k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} g`}</span>
            <input className="input sm" inputMode="numeric" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-label={k} /></label>
        ))}
      </div>
      <button className="btn primary" disabled={!f.name.trim()}>Next</button>
    </form>
  );
}
