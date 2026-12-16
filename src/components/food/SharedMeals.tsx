"use client";

// Opening a shared meal or meal plan (owner, Dec 15). Shows each meal with its ingredients and real numbers, looked up
// again here from the food databases (the link carries only the words). One ⋯ to save it; nothing is added until then.
import Link from "next/link";
import { useEffect, useState } from "react";
import { ActionMenu, MI } from "../ActionMenu";
import { BackButton } from "../Chrome";
import { Fold } from "../FoldSection";
import { foodEmoji } from "../HomeToday";
import { MicrosFold } from "./Micros";
import { countFoods, keepPlan, newMeal, type Counted } from "@/lib/meals";

import type { SharedMeals } from "@/lib/share";

export function SharedMealsView({ o, onSaved }: { o: SharedMeals; onSaved: () => void }) {
  const [counted, setCounted] = useState<(Counted | null)[]>(() => o.meals.map(() => null));
  const [open, setOpen] = useState<number | null>(o.meals.length === 1 ? 0 : null);
  const [msg, setMsg] = useState("");
  useEffect(() => { o.meals.forEach(([, items], i) => { void countFoods(items).then((c) => setCounted((xs) => xs.map((x, k) => (k === i ? c : x)))).catch(() => {}); }); }, [o]);

  const isPlan = typeof o.days === "number";
  const saveMeals = () => { for (const [name, items, makes] of [...o.meals].reverse()) newMeal(name, items, makes, o.from); onSaved(); setMsg(`Saved ✓ in Saved › Meals`); return "Saved ✓"; };
  const savePlan = () => {
    const r = keepPlan({ createdAt: Date.now(), days: o.days ?? 5, name: o.name, from: o.from, by: "me", shopping: [], meals: o.meals.map(([label, items, makes]) => ({ label, items, makes: makes > 1 ? makes : undefined, kcal: 0, protein: 0, carbs: 0, fat: 0 })) });
    onSaved();
    setMsg(r === "using" ? "Saved ✓ It's your meal plan now." : "Saved ✓ in Saved › Meals. Switch to it any time.");
    return "Saved ✓";
  };

  const kind = isPlan ? `A meal plan · ${o.days} day${o.days === 1 ? "" : "s"}` : o.meals.length === 1 ? "A meal" : `${o.meals.length} meals`;
  return (
    <>
      <div className="head">
        <BackButton href="/" />
        <div className="grow" style={{ minWidth: 0 }}><span className="label">{kind}{o.from ? ` from ${o.from}` : ""}</span><h1 className="title plan-title">{o.name}</h1></div>
        <ActionMenu label={o.name} top={[]} groups={[[
          isPlan ? { icon: MI.bookmark(false), label: "Save meal plan", sub: "Saved › Meals", onClick: savePlan } : { icon: MI.bookmark(false), label: o.meals.length === 1 ? "Save meal" : "Save all meals", sub: "Saved › Meals", onClick: saveMeals },
          ...(isPlan ? [{ icon: MI.list, label: "Save just the meals", onClick: saveMeals }] : []),
        ]]} />
      </div>
      {msg && <span className="accent small" role="status">{msg} <Link className="link" href="/saved?tab=meals">Open Saved</Link></span>}
      <section className="stack-sm">
        {o.meals.map(([name, items, makes], i) => {
          const c = counted[i];
          const per = c ? { kcal: Math.round(c.kcal / makes), protein: Math.round(c.protein / makes) } : null;
          return (
            <Fold key={i} id={`shared-${i}`} icon={foodEmoji(`${name} ${items}`)} title={name} open={open === i} onToggle={() => setOpen(open === i ? null : i)}
              summary={per ? `${per.kcal} cal · ${per.protein} g protein${makes > 1 ? " a serving" : ""}` : "Looking up real numbers…"}>
              <MealParts c={c} makes={makes} />
            </Fold>
          );
        })}
      </section>
      <span className="small faint">Numbers from USDA and Open Food Facts, looked up on this phone.</span>
    </>
  );
}

/** The ingredients of a meal: each food, its amount and numbers, then the serving's totals and More nutrients. */
export function MealParts({ c, makes }: { c: Counted | null; makes: number }) {
  if (!c) return <span className="small muted">Looking up real numbers…</span>;
  const k = Math.max(1, makes);
  return (
    <div className="stack-sm">
      <span className="small muted">Ingredients{k > 1 ? ` · makes ${k} servings` : ""}</span>
      <div className="meal-parts">
        {c.parts.map((p, i) => (
          <div key={i} className="meal-part">
            <span className="grow" style={{ minWidth: 0 }}><b>{p.name}</b><small className="muted">{p.amount} · {p.src}</small></span>
            <span className="num small">{p.kcal} cal<br /><span className="muted">{p.protein} g P</span></span>
          </div>
        ))}
        {c.missing.map((m) => <div key={m} className="meal-part miss"><span className="grow"><b>{m}</b><small>Not in the food databases, so not counted</small></span></div>)}
      </div>
      <span className="small num"><b>{k > 1 ? "One serving: " : "Total: "}</b>{Math.round(c.kcal / k)} cal · {Math.round(c.protein / k)} g protein · {Math.round(c.carbs / k)} g carbs · {Math.round(c.fat / k)} g fat</span>
      <MicrosFold m={c.micros && k > 1 ? Object.fromEntries(Object.entries(c.micros).map(([a, v]) => [a, Math.round((v as number) / k * 10) / 10])) : c.micros} />
    </div>
  );
}

