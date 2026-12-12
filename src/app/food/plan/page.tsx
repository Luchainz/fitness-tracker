"use client";

// Meal plan (owner, Dec 12: "if I ask for a meal prep plan and it's built, I could also edit what was proposed and
// tweak it to my liking, or input stuff myself and make my own plan"). One day of meals you repeat; every meal, food
// and number can be changed, foods can be added from search, and the day's total is checked against your goal.
import { giddOn } from "@/lib/helpWith";
import { resolveAll } from "@/lib/foodLookup";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { openAssistant } from "@/components/Assistant";
import { foodEmoji } from "@/components/HomeToday";
import { mealCatOf, saveLog } from "@/lib/assistant";
import { localFoods, targets } from "@/lib/nutrition";
import { update } from "@/lib/store";
import type { Data, MealPlan, PlanMeal } from "@/lib/types";

export default function MealPlanPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

const BLANK: PlanMeal[] = ["Breakfast", "Lunch", "Snack", "Dinner"].map((label) => ({ label, items: "", kcal: 0, protein: 0, carbs: 0, fat: 0 }));
const setPlan = (fn: (p: MealPlan) => void) => update((x) => { if (x.mealPlan) fn(x.mealPlan); });

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const fresh = useSearchParams().get("new");
  const p = d.mealPlan;
  const [checking, setChecking] = useState(false);
  const [missing, setMissing] = useState<string[]>([]);
  const [sure, setSure] = useState(false);
  // Saved from Git's chat (?check=1): check every number against the food database straight away.
  const auto = useSearchParams().get("check");
  const runCheck = useRef<() => void>(null);
  const did = useRef(false);
  // Giddit's plans get checked against the food database by default (Dec 12), not only when asked.
  useEffect(() => { if ((auto || (p?.by === "ai" && !p.checkedAt)) && p && !did.current) { did.current = true; runCheck.current?.(); } }, [auto, p]);
  const start = () => update((x) => { x.mealPlan = { createdAt: Date.now(), days: 5, name: "My meal plan", meals: BLANK.map((m) => ({ ...m })), shopping: [], by: "me" }; });

  if (!p) {
    return (
      <>
        <div className="head"><BackButton href="/food" label="Back to Nutrition" /><div className="grow"><span className="label">Nutrition</span><h1 className="title">Meal plan</h1></div></div>
        <section className="card stack-sm">
          <b>Make a plan for the week</b>
          <span className="small muted">Pick what you'll eat each day, and GIDDIT adds up calories and protein against your goal. Build it yourself in a few taps{giddOn(d) ? ", or have Giddit build one" : ""}. You can change anything.</span>
          <button className="btn primary block" onClick={start}>{fresh ? "Start with a blank plan" : "Build my own"}</button>
          {giddOn(d) && <button className="btn block" onClick={() => openAssistant("Build me a meal plan: ")}>Ask Giddit to build one</button>}
        </section>
      </>
    );
  }

  const checkAll = async () => {
    setChecking(true);
    const miss: string[] = [];
    const sums = await Promise.all(p.meals.map(async (m) => {
      const res = await resolveAll(m.items.replace(/\s\+\s/g, ", "));
      res.forEach((r) => { if (!r.food) miss.push(r.item.raw); });
      return res.reduce((a, r) => r.food ? { kcal: a.kcal + r.food.kcal * r.servings, protein: a.protein + r.food.protein * r.servings, carbs: a.carbs + r.food.carbs * r.servings, fat: a.fat + r.food.fat * r.servings } : a, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
    }));
    setPlan((x) => { x.checkedAt = Date.now(); x.meals.forEach((m, i) => { const t = sums[i]; if (!m.items.trim() || !t.kcal) return; m.kcal = Math.round(t.kcal); m.protein = Math.round(t.protein); m.carbs = Math.round(t.carbs); m.fat = Math.round(t.fat); }); });
    setMissing(miss);
    setChecking(false);
  };
  runCheck.current = checkAll;
  const g = targets(d);
  const day = p.meals.reduce((a, m) => ({ kcal: a.kcal + (m.kcal || 0), protein: a.protein + (m.protein || 0) }), { kcal: 0, protein: 0 });
  const off = day.kcal - g.kcal;
  return (
    <>
      <div className="head">
        <BackButton href="/food" label="Back to Nutrition" />
        <div className="grow"><span className="label">{p.by === "ai" ? "Built by Giddit · yours to change" : "Nutrition"}</span><h1 className="title">Meal plan</h1></div>
      </div>
      <section className="card stack-sm">
        <input className="input plan-name" value={p.name ?? ""} placeholder="Name this plan" onChange={(e) => setPlan((x) => { x.name = e.target.value; })} aria-label="Plan name" />
        <div className="fd-row">
          <span>Days of meal prep</span>
          <span className="row" style={{ gap: 6 }}>
            <button className="ql-step sm" aria-label="Fewer days" onClick={() => setPlan((x) => { x.days = Math.max(1, x.days - 1); })}>−</button>
            <b className="num" style={{ minWidth: 28, textAlign: "center" }}>{p.days}</b>
            <button className="ql-step sm" aria-label="More days" onClick={() => setPlan((x) => { x.days = Math.min(14, x.days + 1); })}>+</button>
          </span>
        </div>
        <div className={`plan-total ${Math.abs(off) <= g.kcal * 0.1 ? "ok" : ""}`}>
          <b className="num">{day.kcal.toLocaleString()} / {g.kcal.toLocaleString()} cal · {day.protein} / {g.protein}g protein</b>
          <span className="small">{!day.kcal ? "Add foods and the day adds up here." : Math.abs(off) <= g.kcal * 0.1 ? "Right on your goal ✓" : off > 0 ? `${off.toLocaleString()} over your goal a day` : `${(-off).toLocaleString()} under your goal a day`}</span>
        </div>
      </section>

      <div className="plan-days" aria-label="Days on this plan">
        {Array.from({ length: p.days }, (_, k) => { const dt = new Date(p.createdAt + k * 86400000); return <span key={k} className="pd"><b>{dt.toLocaleDateString(undefined, { weekday: "short" })}</b><small>Day {k + 1}</small></span>; })}
      </div>
      <span className="small muted" style={{ marginTop: -6 }}>The same {p.meals.length} meals each day; prep them all at once.</span>
      {p.by === "ai" && !p.checkedAt && !checking && <span className="small" style={{ color: "var(--warn)" }}>Giddit&apos;s numbers are estimates until you check them against the food database.</span>}
      <button className="btn dashed block" disabled={checking} onClick={checkAll}>{checking ? "Checking every food…" : "✓ Check all numbers against the food database"}</button>
      {missing.length > 0 && <span className="small" style={{ color: "var(--warn)" }}>Not found, so not counted: {missing.join(", ")}. Add their numbers by hand.</span>}

      {p.meals.map((m, i) => <MealEditor key={i} d={d} m={m} i={i} />)}
      <button className="btn dashed block" onClick={() => setPlan((x) => { x.meals.push({ label: "Snack", items: "", kcal: 0, protein: 0, carbs: 0, fat: 0 }); })}>+ Add a meal</button>

      <section className="card stack-sm">
        <span className="sec-label">Shopping list</span>
        <textarea className="textarea" rows={4} placeholder={"One line per aisle, e.g.\nProtein: chicken 2 lb, eggs 18\nProduce: spinach, bananas"} value={p.shopping.map((s) => `${s.aisle}: ${s.items.join(", ")}`).join("\n")}
          onChange={(e) => setPlan((x) => { x.shopping = e.target.value.split("\n").map((l) => { const [a, ...rest] = l.split(":"); return rest.length ? { aisle: a.trim(), items: rest.join(":").split(",").map((t) => t.trim()).filter(Boolean) } : { aisle: "List", items: l.split(",").map((t) => t.trim()).filter(Boolean) }; }).filter((s) => s.items.length || s.aisle); })} aria-label="Shopping list" />
      </section>

      <div className="row" style={{ gap: 8 }}>
        {giddOn(d) && <button className="btn grow" onClick={() => openAssistant("Change my meal plan: ")}>Ask Giddit to change it</button>}
        {sure
          ? <><button className="btn" onClick={() => setSure(false)}>Keep</button><button className="btn danger" onClick={() => { update((x) => { delete x.mealPlan; }); router.push("/food"); }}>Delete plan</button></>
          : <button className="btn" onClick={() => setSure(true)}>Delete</button>}
      </div>
    </>
  );
}

function MealEditor({ d, m, i }: { d: Data; m: PlanMeal; i: number }) {
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [logged, setLogged] = useState(false);
  const set = (fn: (x: PlanMeal) => void) => setPlan((p) => { fn(p.meals[i]); });
  const n = (v: string) => Math.max(0, Math.round(Number(v.replace(/\D/g, "")) || 0));
  const hits = q.trim() ? localFoods(d, q).slice(0, 6) : [];
  return (
    <section className="card stack-sm plan-meal">
      <div className="between">
        <input className="input sm plan-label" value={m.label} onChange={(e) => set((x) => { x.label = e.target.value; })} aria-label="Meal name" />
        <button className="tl-ic danger" aria-label={`Remove ${m.label}`} onClick={() => setPlan((p) => { p.meals.splice(i, 1); })}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" /></svg>
        </button>
      </div>
      <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
        <span className="food-pic sm" aria-hidden>{foodEmoji(`${m.label} ${m.items}`)}</span>
        <textarea className="textarea grow" rows={2} value={m.items} placeholder="What's in it, e.g. 6 oz chicken + 1 cup rice" onChange={(e) => set((x) => { x.items = e.target.value; })} aria-label={`${m.label} foods`} />
      </div>
      <div className="food-grid">
        {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
          <label key={k}><span className="small muted">{k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} g`}</span>
            <input className="input sm" inputMode="numeric" value={m[k] ?? 0} onChange={(e) => set((x) => { x[k] = n(e.target.value); })} aria-label={`${m.label} ${k}`} /></label>
        ))}
      </div>
      {adding ? (
        <div className="stack-sm">
          <input className="input sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a food to add" aria-label="Search a food to add" autoFocus />
          {hits.map((f) => (
            <button key={f.name + f.serving} className="fr-row" onClick={() => { set((x) => { x.items = [x.items.trim(), `${f.serving} ${f.name}`].filter(Boolean).join(" + "); x.kcal += f.kcal; x.protein += f.protein; x.carbs = (x.carbs ?? 0) + f.carbs; x.fat = (x.fat ?? 0) + f.fat; }); setQ(""); }}>
              <span className="grow" style={{ textAlign: "left" }}><b className="food-name">{f.name}</b><span className="small muted">{f.serving} · {f.protein}g P</span></span>
              <span className="food-kcal num">{f.kcal}</span><span className="fr-add" aria-hidden>+</span>
            </button>
          ))}
          <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => { setAdding(false); setQ(""); }}>Done adding</button>
        </div>
      ) : (
        <div className="row" style={{ gap: 8 }}>
          <button className="btn small grow" onClick={() => setAdding(true)}>+ Add a food</button>
          <button className="btn small grow" disabled={!m.items.trim() || logged} onClick={() => { saveLog({ meals: [{ text: m.items, kcal: m.kcal, protein: m.protein, cat: mealCatOf(m.label) }], waterOz: 0, weightLb: 0, note: "" }); setLogged(true); }}>{logged ? "Logged today ✓" : "Log today"}</button>
        </div>
      )}
    </section>
  );
}
