"use client";

// Meal plan (owner, Dec 12: "edit what was proposed and tweak it to my liking, or input stuff myself"; Dec 15: "clean
// it up, make it simpler"). One day of meals you repeat for a few days. The page is three things: the day's total
// against your goal, the meals (each folds to one line and opens on tap), and the shopping list. Type what's in a meal
// in plain words and the numbers fill in by themselves from the food databases (USDA, Open Food Facts), never guessed.
// One ⋯ menu per meal and one for the plan; Remove always comes with Undo.
import { Em } from "@/components/LineIcons";
import { giddOn } from "@/lib/helpWith";
import { resolveAll } from "@/lib/foodLookup";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { openAssistant } from "@/components/Assistant";
import { ActionMenu, MI } from "@/components/ActionMenu";
import { Fold } from "@/components/FoldSection";
import { MicrosFold } from "@/components/food/Micros";
import { foodEmoji } from "@/components/HomeToday";
import { mealCatOf, saveLog } from "@/lib/assistant";
import { logWhole, planOnCalendar, recentGroups } from "@/lib/dayMeals";
import { todayKey } from "@/lib/dates";
import { ScheduleSheet } from "@/components/ScheduleSheet";
import { scaleMicros, sumMicros } from "@/lib/micros";
import { targets } from "@/lib/nutrition";
import { getData, update } from "@/lib/store";
import { mealsOf, newMeal, perServing, plansOf } from "@/lib/meals";
import { PlanStart } from "@/components/food/PlanStart";
import { mealsPayload, shareLink, shareUrl } from "@/lib/share";
import Link from "next/link";
import type { Data, MealPlan, PlanMeal } from "@/lib/types";

export default function MealPlanPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

const setPlan = (fn: (p: MealPlan) => void) => update((x) => { if (x.mealPlan) fn(x.mealPlan); });

/** Look up one meal's words in the food databases and put the numbers on it (only if the words haven't changed since). */
async function countMeal(i: number, items: string) {
  const text = items.replace(/\s\+\s/g, ", ").trim();
  if (!text) { setPlan((p) => { const m = p.meals[i]; if (m && m.items === items) Object.assign(m, { kcal: 0, protein: 0, carbs: 0, fat: 0, micros: undefined, missing: undefined, checked: items }); }); return; }
  const res = await resolveAll(text);
  const t = res.reduce((a, r) => r.food ? { kcal: a.kcal + r.food.kcal * r.servings, protein: a.protein + r.food.protein * r.servings, carbs: a.carbs + r.food.carbs * r.servings, fat: a.fat + r.food.fat * r.servings } : a, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const k = Math.max(1, getData().mealPlan?.meals[i]?.makes ?? 1);
  t.kcal /= k; t.protein /= k; t.carbs /= k; t.fat /= k;
  const micros = sumMicros(res.map((r) => scaleMicros(r.food?.micros, r.servings / k))).m;
  const missing = res.filter((r) => !r.food).map((r) => r.item.raw);
  setPlan((p) => {
    const m = p.meals[i];
    if (!m || m.items !== items) return;
    Object.assign(m, { kcal: Math.round(t.kcal), protein: Math.round(t.protein), carbs: Math.round(t.carbs), fat: Math.round(t.fat), micros: Object.keys(micros).length ? micros : undefined, missing: missing.length ? missing : undefined, checked: items });
    if (p.meals.every((x) => !x.items.trim() || x.checked === x.items)) p.checkedAt = Date.now();
  });
}

type Undo = { text: string; fn: () => void };

function Body({ d }: { d: Data }) {
  const fresh = useSearchParams().get("new");
  const p = d.mealPlan;
  const [open, setOpen] = useState<number | null>(null);
  const [naming, setNaming] = useState(false);
  const [picking, setPicking] = useState(false);
  const [cal, setCal] = useState(false);
  const params = useSearchParams();
  const [start, setStart] = useState<null | "new" | "switch">(fresh && !p ? "new" : null);
  useEffect(() => { if (params.get("pick")) setPicking(true); }, [params]);
  const [undo, setUndo] = useState<Undo | null>(null);
  const timer = useRef(0);
  const showUndo = (u: Undo) => { setUndo(u); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setUndo(null), 7000); };

  // Any meal whose words haven't been looked up yet (a plan from Giddit, or one saved before Dec 15) gets real numbers.
  const todo = p?.meals.map((m, i) => (m.items.trim() && m.checked !== m.items ? `${i}\u0000${m.items}` : "")).filter(Boolean).join("\u0001") ?? "";
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!todo) return;
    const t = window.setTimeout(async () => {
      setBusy(true);
      await Promise.all(todo.split("\u0001").map((k) => { const [i, items] = k.split("\u0000"); return countMeal(Number(i), items).catch(() => {}); }));
      setBusy(false);
    }, 900);
    return () => window.clearTimeout(t);
  }, [todo]);

  const undoBar = undo && <div className="undo-bar" role="status"><span className="grow">{undo.text}</span><button className="link" onClick={() => { undo.fn(); setUndo(null); }}>Undo</button></div>;

  if (!p) {
    return (
      <>
        <div className="head"><BackButton href="/food" label="Back to Nutrition" /><div className="grow"><span className="label">Nutrition</span><h1 className="title">Meal plan</h1></div></div>
        <section className="card stack-sm">
          <b>Plan your meals for the week</b>
          <span className="small muted">Type what you&apos;ll eat. GIDDIT looks up the real numbers.</span>
          <button className="btn primary block" onClick={() => setStart("new")}>Make a meal plan</button>
          {giddOn(d) && <button className="btn block" onClick={() => openAssistant("Build me a meal plan: ")}>Ask Giddit to build one</button>}
        </section>
        {undoBar}
        {start && <PlanStart d={d} mode={start} onClose={() => setStart(null)} />}
      </>
    );
  }

  const g = targets(d);
  const day = p.meals.reduce((a, m) => ({ kcal: a.kcal + (m.kcal || 0), protein: a.protein + (m.protein || 0), carbs: a.carbs + (m.carbs || 0), fat: a.fat + (m.fat || 0) }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const dayMicros = sumMicros(p.meals.map((m) => m.micros)).m;
  const off = day.kcal - g.kcal;
  const ok = day.kcal > 0 && Math.abs(off) <= g.kcal * 0.1;
  const first = new Date(p.createdAt), last = new Date(p.createdAt + (p.days - 1) * 86400000);
  const wd = (x: Date) => x.toLocaleDateString(undefined, { weekday: "short" });
  const shopCount = p.shopping.reduce((n, s) => n + s.items.length, 0);

  const removeMeal = (i: number) => {
    const m = structuredClone(p.meals[i]);
    setPlan((x) => { x.meals.splice(i, 1); });
    setOpen(null);
    showUndo({ text: `${m.label} removed`, fn: () => setPlan((x) => { x.meals.splice(Math.min(i, x.meals.length), 0, m); }) });
  };
  const removePlan = () => {
    const copy = structuredClone(getData().mealPlan!);
    update((x) => { delete x.mealPlan; });
    showUndo({ text: "Meal plan removed", fn: () => update((x) => { x.mealPlan = copy; }) });
  };

  return (
    <>
      <div className="head">
        <BackButton href="/food" label="Back to Nutrition" />
        <div className="grow" style={{ minWidth: 0 }}>
          {/* Your plans at the top (owner, Dec 16): one tap to switch, or start a new one. */}
          <button className="plan-switch" onClick={() => setStart("switch")} aria-label="My plans">{plansOf(d).length > 1 ? `My plans · ${plansOf(d).length}` : p.by === "ai" ? "Meal plan · by Giddit" : "Meal plan"} ▾</button>
          {naming
            ? <input className="input plan-name" autoFocus value={p.name ?? ""} placeholder="Name this plan" aria-label="Plan name" onChange={(e) => setPlan((x) => { x.name = e.target.value; })} onBlur={() => setNaming(false)} onKeyDown={(e) => e.key === "Enter" && setNaming(false)} />
            : <h1 className="title plan-title">{p.name?.trim() || "My meal plan"}</h1>}
        </div>
        <ActionMenu label="Meal plan" top={[
          { icon: MI.calendar, label: "Calendar", close: true, onClick: () => setCal(true) },
          { icon: MI.share, label: "Share", onClick: () => shareLink(p.name || "Meal plan", shareUrl(mealsPayload(p.name?.trim() || "My meal plan", p.meals.filter((m) => m.items.trim()).map((m) => ({ name: m.label, items: m.items, makes: m.makes })), p.days, d.profile?.firstName))) },
        ]} groups={[
          [{ icon: MI.edit, label: "Rename", onClick: () => setNaming(true) }],
          giddOn(d) ? [{ icon: MI.build, label: "Ask Giddit to change it", onClick: () => openAssistant("Change my meal plan: ") }] : [],
          [{ icon: MI.remove, label: "Remove plan", onClick: removePlan }],
        ]} />
      </div>

      <section className="card stack-sm plan-sum">
        <div className="between" style={{ alignItems: "baseline" }}>
          <span><b className="num plan-kcal">{day.kcal.toLocaleString()}</b><span className="muted"> / {g.kcal.toLocaleString()} cal a day</span></span>
          <span className={`small ${ok ? "accent" : "muted"}`}>{busy ? "Looking up…" : !day.kcal ? "" : ok ? "On goal ✓" : off > 0 ? `${off.toLocaleString()} over` : `${(-off).toLocaleString()} under`}</span>
        </div>
        <span className="mb-track"><span style={{ width: `${Math.min(100, (day.kcal / Math.max(1, g.kcal)) * 100)}%`, background: ok ? "var(--accent-fill)" : off > 0 ? "var(--warn)" : "var(--text-muted)" }} /></span>
        <span className="small muted num">{day.protein} / {g.protein} g protein · {day.carbs} g carbs · {day.fat} g fat</span>
        <div className="fd-row plan-days-row">
          <span className="small">Same meals {wd(first)}–{wd(last)}</span>
          <span className="row" style={{ gap: 6 }}>
            <button className="ql-step sm" aria-label="Fewer days" onClick={() => setPlan((x) => { x.days = Math.max(1, x.days - 1); })}>−</button>
            <b className="num" style={{ minWidth: 52, textAlign: "center" }}>{p.days} day{p.days === 1 ? "" : "s"}</b>
            <button className="ql-step sm" aria-label="More days" onClick={() => setPlan((x) => { x.days = Math.min(14, x.days + 1); })}>+</button>
          </span>
        </div>
        <MicrosFold m={dayMicros} />
      </section>

      <section className="stack-sm" aria-label="Meals">
        {p.meals.map((m, i) => (
          <MealFold key={i} d={d} m={m} i={i} open={open === i} onToggle={() => setOpen(open === i ? null : i)} onRemove={() => removeMeal(i)} />
        ))}
        {picking ? (
          <div className="card stack-sm">
            <div className="between"><b>Add a meal</b><button className="link small" onClick={() => setPicking(false)}>Done</button></div>
            {mealsOf(d).map((sm) => (
              <button key={sm.id} className="fr-row" onClick={() => { setPlan((x) => { x.meals.push({ label: sm.name, items: sm.items, makes: sm.makes > 1 ? sm.makes : undefined, kcal: 0, protein: 0, carbs: 0, fat: 0 }); }); setPicking(false); }}>
                <span className="food-pic sm" aria-hidden><Em e={foodEmoji(`${sm.name} ${sm.items}`)} /></span>
                <span className="grow" style={{ minWidth: 0, textAlign: "left" }}><b className="food-name">{sm.name}</b><span className="small muted">{sm.kcal ? `${perServing(sm).kcal} cal · ${perServing(sm).protein} g protein${sm.makes > 1 ? " a serving" : ""}` : sm.items.replace(/\n/g, ", ") || "No foods yet"}</span></span>
                <span className="fr-add" aria-hidden>+</span>
              </button>
            ))}
            {/* 🕘 Eaten lately: a meal you had goes in with its real numbers (owner, Dec 16: "My meals" = saved + eaten). */}
            {recentGroups(d).filter((g) => !mealsOf(d).some((sm) => sm.items === g.items)).map((g) => (
              <button key={`${g.date}${g.cat}`} className="fr-row" onClick={() => { setPlan((x) => { x.meals.push({ label: g.label, items: g.items, kcal: g.kcal, protein: g.protein, carbs: g.carbs, fat: g.fat, micros: g.micros, checked: g.counted ? g.items : undefined }); }); setPicking(false); }}>
                <span className="food-pic sm" aria-hidden><Em e="🕘" /></span>
                <span className="grow" style={{ minWidth: 0, textAlign: "left" }}><b className="food-name">{g.text}</b><span className="small muted">{g.label} · {g.kcal} cal · {g.protein} g protein</span></span>
                <span className="fr-add" aria-hidden>+</span>
              </button>
            ))}
            <div className="row" style={{ gap: 8 }}>
              <button className="btn small grow" onClick={() => { setPlan((x) => { x.meals.push({ label: "Snack", items: "", kcal: 0, protein: 0, carbs: 0, fat: 0 }); }); setOpen(p.meals.length); setPicking(false); }}>Just type it</button>
            </div>
          </div>
        ) : <button className="btn dashed block" onClick={() => setPicking(true)}>+ Add a meal</button>}
      </section>

      <Fold id="shop" icon="🛒" title="Shopping list" open={open === -1} onToggle={() => setOpen(open === -1 ? null : -1)} summary={shopCount ? `${shopCount} item${shopCount === 1 ? "" : "s"}` : "Nothing yet"}>
        <textarea className="textarea" rows={4} placeholder={"One line per aisle, e.g.\nProtein: chicken 2 lb, eggs 18\nProduce: spinach, bananas"} value={p.shopping.map((s) => `${s.aisle}: ${s.items.join(", ")}`).join("\n")}
          onChange={(e) => setPlan((x) => { x.shopping = e.target.value.split("\n").map((l) => { const [a, ...rest] = l.split(":"); return rest.length ? { aisle: a.trim(), items: rest.join(":").split(",").map((t) => t.trim()).filter(Boolean) } : { aisle: "List", items: l.split(",").map((t) => t.trim()).filter(Boolean) }; }).filter((s) => s.items.length || s.aisle); })} aria-label="Shopping list" />
      </Fold>

      {undoBar}
      {start && <PlanStart d={d} mode={start} onClose={() => setStart(null)} />}
      {/* Put the plan on the calendar (owner, Dec 15): its meals go on each day you pick, as planned ○. */}
      {cal && <ScheduleSheet name={p.name || "Meal plan"} often startMany onClose={() => setCal(false)} onPick={(day, more) => { const r = planOnCalendar(getData(), [day, ...more]); setCal(false); showUndo({ text: `Meals planned on ${r.n} day${r.n === 1 ? "" : "s"}`, fn: r.undo }); }} />}
    </>
  );
}

function MealFold({ d, m, i, open, onToggle, onRemove }: { d: Data; m: PlanMeal; i: number; open: boolean; onToggle: () => void; onRemove: () => void }) {
  const [editing, setEditing] = useState(false);
  const [naming, setNaming] = useState(false);
  const [logged, setLogged] = useState(false);
  const set = (fn: (x: PlanMeal) => void) => setPlan((p) => { fn(p.meals[i]); });
  const n = (v: string) => Math.max(0, Math.round(Number(v.replace(/\D/g, "")) || 0));
  const looking = !!m.items.trim() && m.checked !== m.items;
  // With its numbers when they were looked up for these words (a recipe's words would count the whole pot).
  const log = () => { if (m.checked === m.items && m.kcal) logWhole(todayKey(), mealCatOf(m.label), m.label, m, "Meal plan · USDA / Open Food Facts", m.items, false); else saveLog({ meals: [{ text: m.items, kcal: m.kcal, protein: m.protein, cat: mealCatOf(m.label) }], waterOz: 0, weightLb: 0, note: "" }); setLogged(true); return "Logged for today"; };
  const summary = !m.items.trim() ? "Tap to add foods" : `${m.items.replace(/\s\+\s|\n/g, ", ")}${m.kcal ? ` · ${m.kcal} cal${m.makes ? " a serving" : ""}` : ""}`;
  void d;
  return (
    <Fold id={`meal-${i}`} icon={foodEmoji(`${m.label} ${m.items}`)} title={m.label || "Meal"} open={open} onToggle={onToggle} summary={summary}
      right={<ActionMenu label={m.label || "Meal"} top={[]} groups={[
        m.items.trim() ? [{ icon: MI.added, label: logged ? "Logged today ✓" : "Log today", onClick: log }] : [],
        [{ icon: MI.edit, label: "Rename", onClick: () => { setNaming(true); if (!open) onToggle(); } }, { icon: MI.list, label: "Edit numbers", onClick: () => { setEditing(true); if (!open) onToggle(); } }],
        m.items.trim() ? [{ icon: MI.bookmark(false), label: "Save as a meal", sub: "Saved › Meals, to share or reuse", onClick: () => { newMeal(m.label, m.items, m.makes ?? 1); return "Saved ✓ in Saved › Meals"; } }] : [],
        [{ icon: MI.remove, label: "Remove", onClick: onRemove }],
      ]} />}>
      <div className="stack-sm">
        {naming && <input className="input sm plan-label" autoFocus value={m.label} onChange={(e) => set((x) => { x.label = e.target.value; })} onBlur={() => setNaming(false)} onKeyDown={(e) => e.key === "Enter" && setNaming(false)} aria-label="Meal name" />}
        <textarea className="textarea" rows={2} value={m.items} placeholder="e.g. 1.5 chicken breasts, 1 cup rice, a banana" onChange={(e) => set((x) => { x.items = e.target.value; })} aria-label={`${m.label} foods`} />
        {m.makes ? <span className="small muted">The foods make {m.makes} servings; numbers are for one.</span> : null}
        {m.items.trim() && (
          <span className="small muted num">{looking ? "Looking up real numbers…" : `${m.kcal} cal · ${m.protein} g protein · ${m.carbs ?? 0} g carbs · ${m.fat ?? 0} g fat`}</span>
        )}
        {!looking && m.missing?.length ? <span className="small" style={{ color: "var(--warn)" }}>Not found, so not counted: {m.missing.join(", ")}. Try other words, or Edit numbers in ⋯.</span> : null}
        {editing && (
          <div className="food-grid">
            {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
              <label key={k}><span className="small muted">{k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} g`}</span>
                <input className="input sm" inputMode="numeric" value={m[k] ?? 0} onChange={(e) => set((x) => { x[k] = n(e.target.value); })} aria-label={`${m.label} ${k}`} /></label>
            ))}
          </div>
        )}
        {!looking && <MicrosFold m={m.micros} />}
        {!looking && m.items.trim() && <span className="small faint">From USDA and Open Food Facts.</span>}
      </div>
    </Fold>
  );
}
