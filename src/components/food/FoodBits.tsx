"use client";

// Food tab pieces (owner, Dec 12, from his reference apps): Calories Remaining (Goal − Food = Left), carbs / fat /
// protein bars against your targets, a diary card per meal with a Log button, and the food detail (serving size,
// number of servings, which meal, add to several days at once, a macro ring and % of your daily goals).
import { Em } from "@/components/LineIcons";
import Link from "next/link";
import { useEffect, useState } from "react";
import { addDays, fromKey, shortDate, todayKey, nowHM } from "@/lib/dates";
import { autoCount, totals } from "@/lib/food";
import { blankEntry } from "@/lib/journal";
import { macroCheck, targets } from "@/lib/nutrition";
import { uid, update } from "@/lib/store";
import type { Data, Meal, MealCategory, SavedFood } from "@/lib/types";
import { FoodRow } from "../JournalFuel";
import { MicrosFold } from "./Micros";
import { scaleMicros, sumMicros } from "@/lib/micros";
import { MEAL_CATS } from "../DayLog";

export const C_CARB = "#2ab3a6", C_FAT = "#7c3aed", C_PRO = "#f2a93b";

/** Goal − Food = Left, then the three macro bars. */
export function CaloriesLeft({ d, date }: { d: Data; date: string }) {
  const meals = (d.journal[date]?.meals ?? []).filter((m) => m.text.trim() && !m.planned);
  const t = totals(meals);
  const mic = sumMicros(meals.map((m) => m.micros));
  const g = targets(d);
  const left = g.kcal - t.kcal;
  return (
    <section className="card cal-left" aria-label="Calories remaining">
      <div className="between">
        <span className="sec-label">Calories remaining</span>
        <Link className="link small" href="/food/goals">{g.set ? "Goals ›" : "Set your goal ›"}</Link>
      </div>
      <div className="cal-eq num">
        <span><b>{g.kcal.toLocaleString()}</b><small>Goal</small></span><i>−</i>
        <span><b>{t.kcal.toLocaleString()}</b><small>Food</small></span><i>=</i>
        <span className={left < 0 ? "over" : "left"}><b>{Math.abs(left).toLocaleString()}</b><small>{left < 0 ? "Over" : "Left"}</small></span>
      </div>
      <div className="macro-bars">
        {([["Carbs", t.carbs, g.carbs, C_CARB], ["Fat", t.fat, g.fat, C_FAT], ["Protein", t.protein, g.protein, C_PRO]] as const).map(([l, v, goal, c]) => (
          <div key={l} className="mb">
            <span className="small muted">{l}</span>
            <b className="num">{Math.round(v)} g <small className="muted">/ {goal}</small></b>
            <span className="mb-track"><span style={{ width: `${Math.min(100, (v / Math.max(1, goal)) * 100)}%`, background: c }} /></span>
          </div>
        ))}
      </div>
      <MicrosFold m={mic.m} note={mic.withData < meals.length ? `From ${mic.withData} of ${meals.length} foods; the rest had no label numbers.` : undefined} />
      {!g.set && <span className="small muted">These are starting numbers. Set your goal (lose, maintain or gain) for numbers made for you.</span>}
    </section>
  );
}

const pct = (m: { kcal: number; protein: number; carbs: number; fat: number }) => {
  const c = m.carbs * 4, f = m.fat * 9, p = m.protein * 4, all = c + f + p || 1;
  return { c: Math.round((c / all) * 100), f: Math.round((f / all) * 100), p: Math.round((p / all) * 100) };
};

const MEAL_IC: Record<string, string> = { breakfast: "☕", lunch: "🥪", dinner: "🍽️", snack: "🍎", beverage: "🥤" };

/** One card per meal: what's in it in one line, calories and the C / F / P split, Log; tap to see every food. */
export function DiaryCards({ d, date }: { d: Data; date: string }) {
  const meals = (d.journal[date]?.meals ?? []).filter((m) => m.text.trim());
  const [open, setOpen] = useState<string | null>(null);
  // Foods logged as words (by voice, Git or a meal plan) get their numbers from the food databases.
  const uncounted = meals.filter((m) => m.kcal === undefined && !m.counted).length;
  useEffect(() => { if (uncounted) void autoCount(date); }, [uncounted, date]);
  const cats = MEAL_CATS.filter((c) => c.k !== "beverage" || meals.some((m) => m.cat === "beverage"));
  return (
    <section className="stack-sm" aria-label="Diary">
      <h2 className="shelf-title">Diary</h2>
      {cats.map((c) => {
        const ms = meals.filter((m) => m.cat === c.k);
        const t = totals(ms);
        const p = pct(t);
        const isOpen = open === c.k;
        return (
          <div key={c.k} className="card diary-card">
            <div className="dc-top">
              <button className="dc-main" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.k)} disabled={!ms.length}>
                <span className="dc-ic" aria-hidden><Em e={MEAL_IC[c.k]} /></span>
                <span className="grow" style={{ minWidth: 0, textAlign: "left" }}>
                  <b className="dc-title">{c.k === "snack" ? "Snacks" : c.label}</b>
                  <span className="dc-sum">{ms.length ? `${ms[0].text}${ms.length > 1 ? ` and ${ms.length - 1} more` : ""}` : "Nothing yet"}</span>
                  {t.kcal > 0 && <span className="small muted num">{t.kcal} cal · {p.p}% protein · {p.c}% carbs · {p.f}% fat</span>}
                </span>
              </button>
              <Link className="dc-log" href={`/food/add?meal=${c.k}${date !== todayKey() ? `&date=${date}` : ""}`}>Log</Link>
            </div>
            {isOpen && <div className="dc-list">{ms.map((m) => <FoodRow key={m.uid} d={d} m={m} date={date} />)}</div>}
          </div>
        );
      })}
    </section>
  );
}

/** A donut: carbs, fat and protein shares of the calories, the calories in the middle. */
export function MacroRing({ kcal, carbs, fat, protein, size = 84 }: { kcal: number; carbs: number; fat: number; protein: number; size?: number }) {
  const p = pct({ kcal, carbs, fat, protein });
  const R = 15.9, L = 2 * Math.PI * R;
  let at = 0;
  const seg = (share: number, color: string) => {
    const len = (share / 100) * L;
    const el = <circle key={color} cx="20" cy="20" r={R} fill="none" stroke={color} strokeWidth="4" strokeDasharray={`${len} ${L - len}`} strokeDashoffset={-at} transform="rotate(-90 20 20)" />;
    at += len;
    return el;
  };
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={`${kcal} calories: ${p.c}% carbs, ${p.f}% fat, ${p.p}% protein`}>
      <circle cx="20" cy="20" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="4" />
      {kcal > 0 && [seg(p.c, C_CARB), seg(p.f, C_FAT), seg(p.p, C_PRO)]}
      <text x="20" y="20" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="currentColor">{kcal}</text>
      <text x="20" y="26.5" textAnchor="middle" fontSize="4.2" fill="var(--text-muted)">cal</text>
    </svg>
  );
}

export const MEAL_OPTIONS: [MealCategory, string][] = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["dinner", "Dinner"], ["snack", "Snack"]];
export const mealNow = (): MealCategory => { const h = new Date().getHours(); return h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 21 ? "dinner" : "snack"; };

/** Put a food on one or more days, and remember it for next time. */
/** A future day goes in as planned (owner, Dec 15); `said` keeps the words it came from. */
export function logFood(f: SavedFood, n: number, cat: MealCategory, days: string[], said?: string, planned?: boolean) {
  const today = todayKey();
  const k = (v: number) => Math.round(v * n);
  update((x) => {
    for (const date of days) {
      const j = (x.journal[date] ??= blankEntry(date));
      const m: Meal = { uid: uid(), cat, time: date === today && !planned ? nowHM() : "", text: f.brand && !f.name.toLowerCase().includes(f.brand.toLowerCase()) ? `${f.brand} ${f.name}` : f.name, serving: n === 1 ? f.serving : `${+n.toFixed(2)} × ${f.serving}`, kcal: k(f.kcal), protein: k(f.protein), carbs: k(f.carbs), fat: k(f.fat), src: f.src || "You entered", ...(f.micros ? { micros: scaleMicros(f.micros, n) } : {}), ...(said ? { said } : {}), ...((planned ?? date > today) ? { planned: true } : {}) };
      j.meals.push(m);
      j.updatedAt = Date.now();
    }
    x.recentFoods = [f, ...(x.recentFoods ?? []).filter((r) => r.name !== f.name || r.serving !== f.serving)].slice(0, 40);
  });
}

/** The food page: serving, servings, meal, several days, ring, % of goals, Add. Numbers stay editable. */
export function FoodDetail({ d, food, date, meal, onAdded, onBack }: { d: Data; food: SavedFood; date: string; meal: MealCategory; onAdded: (days: number) => void; onBack: () => void }) {
  const [f, setF] = useState<SavedFood>(food);
  const [n, setN] = useState(1);
  const [cat, setCat] = useState<MealCategory>(meal);
  const [days, setDays] = useState<string[]>([date]);
  const [edit, setEdit] = useState(false);
  const g = targets(d);
  const week = Array.from({ length: 7 }, (_, i) => addDays(date, i));
  const m = { kcal: Math.round(f.kcal * n), carbs: Math.round(f.carbs * n), fat: Math.round(f.fat * n), protein: Math.round(f.protein * n) };
  const p = pct(m);
  const num = (v: string) => Math.max(0, Number(v.replace(/[^\d.]/g, "")) || 0);
  const warn = macroCheck(f, n);
  const [sure, setSure] = useState(false);
  return (
    <section className="stack food-detail">
      <div className="card fd-card">
        <div className="between" style={{ alignItems: "flex-start" }}>
          <span>
            <b className="fd-name">{f.name}</b>
            {f.brand && <span className="small muted" style={{ display: "block" }}>{f.brand}</span>}
          </span>
          <button className="link small" onClick={onBack}>Change</button>
        </div>
        <span className="src-tag">{f.src || "You entered"}</span>
        <label className="fd-row"><span>Serving size</span><input className="input sm" value={f.serving} onChange={(e) => setF({ ...f, serving: e.target.value })} aria-label="Serving size" /></label>
        <div className="fd-row">
          <span>Number of servings</span>
          <span className="row" style={{ gap: 6 }}>
            <button className="ql-step sm" aria-label="Fewer servings" onClick={() => setN(Math.max(0.25, +(n - 0.25).toFixed(2)))}>−</button>
            <input className="input sm num" style={{ width: 64, textAlign: "center" }} inputMode="decimal" value={n} onChange={(e) => setN(num(e.target.value) || 0)} aria-label="Number of servings" />
            <button className="ql-step sm" aria-label="More servings" onClick={() => setN(+(n + 0.25).toFixed(2))}>+</button>
          </span>
        </div>
        <label className="fd-row"><span>Meal</span>
          <select className="input sm" value={cat} onChange={(e) => setCat(e.target.value as MealCategory)} aria-label="Meal">
            {MEAL_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
      </div>

      <div className="card fd-days">
        <span className="small"><b>Add to multiple days</b> <span className="muted">· meal prep for the week</span></span>
        <div className="fd-week">
          {week.map((k) => {
            const on = days.includes(k);
            return (
              <button key={k} className={on ? "on" : ""} aria-pressed={on} aria-label={shortDate(k)} onClick={() => setDays(on ? (days.length > 1 ? days.filter((x) => x !== k) : days) : [...days, k].sort())}>
                <small>{fromKey(k).toLocaleDateString(undefined, { weekday: "short" })}</small><b className="num">{fromKey(k).getDate()}</b>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card fd-macros">
        <div className="row" style={{ gap: 16, alignItems: "center" }}>
          <MacroRing {...m} />
          <div className="fd-split grow">
            {([["Carbs", m.carbs, p.c, C_CARB], ["Fat", m.fat, p.f, C_FAT], ["Protein", m.protein, p.p, C_PRO]] as const).map(([l, v, s, c]) => (
              <span key={l}><small style={{ color: c }}>{s}%</small><b className="num">{v} g</b><small className="muted">{l}</small></span>
            ))}
          </div>
        </div>
        <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setEdit(!edit)}>{edit ? "Done" : "Numbers look off? Edit them"}</button>
        {edit && (
          <div className="food-grid">
            {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
              <label key={k}><span className="small muted">{k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} g`}</span>
                <input className="input sm" inputMode="numeric" value={f[k]} onChange={(e) => setF({ ...f, [k]: num(e.target.value), src: "You entered" })} aria-label={`${k} per serving`} /></label>
            ))}
          </div>
        )}
        <span className="small"><b>Percent of daily goals</b></span>
        <div className="fd-goals">
          {([["Calories", m.kcal, g.kcal, "var(--accent-fill)"], ["Carbs", m.carbs, g.carbs, C_CARB], ["Fat", m.fat, g.fat, C_FAT], ["Protein", m.protein, g.protein, C_PRO]] as const).map(([l, v, goal, c]) => (
            <span key={l}><span className="mb-track"><span style={{ width: `${Math.min(100, (v / Math.max(1, goal)) * 100)}%`, background: c }} /></span><small className="num">{Math.round((v / Math.max(1, goal)) * 100)}%</small><small className="muted">{l}</small></span>
          ))}
        </div>
        <MicrosFold m={scaleMicros(f.micros, n)} />
      </div>

      {warn && (
        <label className="macro-warn"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /><span><b>Double-check this</b> {warn} Tick to log it anyway.</span></label>
      )}
      <button className="btn primary block big" disabled={!n || (!!warn && !sure)} onClick={() => { logFood(f, n, cat, days); onAdded(days.length); }}>
        Add{days.length > 1 ? ` to ${days.length} days` : ""} · {m.kcal} cal
      </button>
    </section>
  );
}
