"use client";

// Make a meal plan (owner, Dec 16): "are we building a plan? Do we want to use something we already have, or start from
// scratch? … super simple, one-liners". One sheet, one line each: from my meals, from one I have, Giddit's ready-made
// pick for your goal (the rest folded under "More ready-made"), or from scratch. Also the plan switcher at the top of
// the Meal plan page: your plans, one line each, tap to use one.
import { Em } from "@/components/LineIcons";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GOAL_WORD, readyFor } from "@/lib/content/mealPlans";
import { copyPlan, mealsOf, newPlan, plansOf, switchPlan, takeReadyPlan } from "@/lib/meals";
import { recentGroups } from "@/lib/dayMeals";
import type { Data, MealPlan } from "@/lib/types";
import { ChevronRight, XIcon } from "../Icons";

const kcalOf = (p: MealPlan) => p.meals.reduce((n, m) => n + (m.kcal || 0), 0);
const planLine = (p: MealPlan) => [`${p.meals.length} meal${p.meals.length === 1 ? "" : "s"}`, kcalOf(p) ? `${kcalOf(p).toLocaleString()} cal a day` : "", p.from ? `from ${p.from}` : ""].filter(Boolean).join(" · ");

function Row({ ic, title, sub, onClick, on }: { ic: string; title: string; sub?: string; onClick: () => void; on?: boolean }) {
  return (
    <button className={`ps-row ${on ? "on" : ""}`} onClick={onClick}>
      <span className="ps-ic" aria-hidden><Em e={ic} /></span>
      <span className="grow" style={{ minWidth: 0 }}><b>{title}</b>{sub && <small>{sub}</small>}</span>
      {on ? <span className="small accent">In use</span> : <ChevronRight size={18} />}
    </button>
  );
}

export function PlanStart({ d, onClose, mode = "new" }: { d: Data; onClose: () => void; mode?: "new" | "switch" }) {
  const router = useRouter();
  const [view, setView] = useState<"main" | "mine" | "ready">(mode === "switch" ? "mine" : "main");
  const plans = plansOf(d);
  const mine = mealsOf(d).length + recentGroups(d).length;
  const ready = readyFor(d.foodGoal?.aim, d.foodAvoid);
  const top = ready[0];
  const go = (fn: () => void, q = "") => { fn(); onClose(); router.push(`/food/plan${q}`); };

  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet plan-start" role="dialog" aria-modal="true" aria-label="Make a meal plan" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>{view === "mine" ? "My plans" : view === "ready" ? "Ready-made plans" : "Plan · start from"}</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>

        {view === "main" && (
          <div className="ps-list">
            {mine > 0 && <Row ic="🥣" title="My meals" sub="Saved and eaten, one tap each" onClick={() => go(() => newPlan("meals"), "?pick=1")} />}
            {plans.length > 0 && <Row ic="📋" title="A plan I have" sub="Copy it and change it" onClick={() => setView("mine")} />}
            {top && <Row ic="✨" title={top.name} sub={`Giddit recommends · ${top.why}`} onClick={() => go(() => takeReadyPlan(top))} />}
            <Row ic="✏️" title="From scratch" sub="Breakfast, lunch, snack and dinner to type in" onClick={() => go(() => newPlan("scratch"))} />
            {ready.length > 1 && <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setView("ready")}>+{ready.length - 1} more ready-made ›</button>}
          </div>
        )}

        {view === "mine" && (
          <div className="ps-list">
            {plans.map((p) => mode === "switch"
              ? <Row key={p.id ?? "cur"} ic="📋" title={p.name?.trim() || "Meal plan"} sub={planLine(p)} on={p === d.mealPlan} onClick={() => { if (p !== d.mealPlan && p.id) switchPlan(p.id); onClose(); }} />
              : <Row key={p.id ?? "cur"} ic="📋" title={p.name?.trim() || "Meal plan"} sub={planLine(p)} onClick={() => go(() => copyPlan(p))} />)}
            {mode === "switch" && <button className="btn block" onClick={() => setView("main")}>+ New plan</button>}
            {mode === "new" && <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setView("main")}>‹ Back</button>}
          </div>
        )}

        {view === "ready" && (
          <div className="ps-list">
            {ready.map((p) => <Row key={p.id} ic="✨" title={p.name} sub={`${GOAL_WORD[p.goal]} · ${p.why}`} onClick={() => go(() => takeReadyPlan(p))} />)}
            <span className="small faint">Numbers come from USDA and Open Food Facts when you open it. Change anything.</span>
            <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setView("main")}>‹ Back</button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
