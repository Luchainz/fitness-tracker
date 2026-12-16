"use client";

// A named meal (owner, Dec 15: "taco bowls… I can have the ingredients… loaded fries that are protein packed… send it
// to another member"). Name it, type what's in it (or tap foods from the food groups), say how many servings it makes,
// and the numbers fill in from the food databases. One ⋯: Share, Add to meal plan, Log a serving, Rename, Remove.
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { ActionMenu, MI } from "@/components/ActionMenu";
import { MealParts } from "@/components/food/SharedMeals";
import { logWhole } from "@/lib/dayMeals";
import { ScheduleSheet } from "@/components/ScheduleSheet";
import { todayKey } from "@/lib/dates";
import { addToPlan, countSavedMeal, editMeal, findMeal, FOOD_GROUPS, newMeal, perServing, removeMeal } from "@/lib/meals";
import { mealsPayload, shareLink, shareUrl } from "@/lib/share";
import { mealNow } from "@/components/food/FoodBits";
import type { Data } from "@/lib/types";

export default function MealPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("id") ?? "";
  const m = findMeal(d, id);
  const [naming, setNaming] = useState(params.get("new") === "1");
  const [group, setGroup] = useState<string | null>(null);
  const [undo, setUndo] = useState<null | (() => void)>(null);
  const [cal, setCal] = useState(false);
  const back = params.get("from") === "plan" ? "/food/plan" : "/saved?tab=meals";

  // Make one when opened as /food/meal (no id yet).
  useEffect(() => { if (!id) router.replace(`/food/meal?id=${newMeal()}&new=1${params.get("from") ? `&from=${params.get("from")}` : ""}`); }, [id, router, params]);
  // Numbers fill in a moment after you stop typing.
  const todo = m && m.items.trim() && m.checked !== m.items ? m.items : "";
  const mid = m?.id;
  useEffect(() => { if (!todo || !mid) return; const t = setTimeout(() => void countSavedMeal(mid), 900); return () => clearTimeout(t); }, [todo, mid]);

  if (!m) {
    return undo
      ? <div className="stack" style={{ paddingTop: 40 }}><b>Meal removed</b><button className="btn primary" onClick={() => { undo(); setUndo(null); }}>Undo</button><BackButton href={back} label="Back" /></div>
      : null;
  }
  const looking = !!todo;
  const per = perServing(m);
  const add = (line: string) => editMeal(m.id, (x) => { x.items = [x.items.trim(), line].filter(Boolean).join("\n"); });
  const share = () => shareLink(m.name, shareUrl(mealsPayload(m.name, [m], undefined, d.profile?.firstName)));
  // With its own numbers (one serving), not looked up again from the name.
  const log = () => { logWhole(todayKey(), mealNow(), m.name, { ...per, micros: m.makes > 1 ? undefined : m.micros }, "Your meal · USDA / Open Food Facts", m.items, false); return "Logged for today ✓"; };

  return (
    <>
      <div className="head">
        <BackButton href={back} label="Back" />
        <div className="grow" style={{ minWidth: 0 }}>
          <span className="label">Meal{m.from ? ` · from ${m.from}` : ""}</span>
          {naming
            ? <input className="input plan-name" autoFocus value={m.name} placeholder="Name it, like Taco bowl" aria-label="Meal name" onFocus={(e) => e.target.select()} onChange={(e) => editMeal(m.id, (x) => { x.name = e.target.value; })} onBlur={() => setNaming(false)} onKeyDown={(e) => e.key === "Enter" && setNaming(false)} />
            : <h1 className="title plan-title">{m.name || "My meal"}</h1>}
        </div>
        <ActionMenu label={m.name} top={[
          { icon: MI.share, label: "Share", onClick: share },
          { icon: MI.list, label: "Meal plan", onClick: () => { addToPlan(m); return "Added to your meal plan ✓"; } },
          { icon: MI.added, label: "Log", onClick: log },
        ]} groups={[
          [{ icon: MI.calendar, label: "Put on calendar", sub: "Once or more often, as planned", onClick: () => setCal(true) }],
          [{ icon: MI.edit, label: "Rename", onClick: () => setNaming(true) }],
          [{ icon: MI.remove, label: "Remove", onClick: () => setUndo(() => removeMeal(m.id)) }],
        ]} />
      </div>

      <section className="card stack-sm plan-sum">
        <div className="between" style={{ alignItems: "baseline" }}>
          <span><b className="num plan-kcal">{per.kcal.toLocaleString()}</b><span className="muted"> cal{m.makes > 1 ? " a serving" : ""}</span></span>
          <span className="small muted">{looking ? "Looking up…" : `${per.protein} g protein`}</span>
        </div>
        <span className="small muted num">{per.carbs} g carbs · {per.fat} g fat</span>
        <div className="fd-row plan-days-row">
          <span className="small">Makes</span>
          <span className="row" style={{ gap: 6 }}>
            <button className="ql-step sm" aria-label="Fewer servings" onClick={() => editMeal(m.id, (x) => { x.makes = Math.max(1, x.makes - 1); })}>−</button>
            <b className="num" style={{ minWidth: 86, textAlign: "center" }}>{m.makes} serving{m.makes === 1 ? "" : "s"}</b>
            <button className="ql-step sm" aria-label="More servings" onClick={() => editMeal(m.id, (x) => { x.makes = Math.min(20, x.makes + 1); })}>+</button>
          </span>
        </div>
      </section>

      <section className="card stack-sm">
        <span className="sec-label">What&apos;s in it</span>
        <textarea className="textarea" rows={5} value={m.items} aria-label="Foods in this meal" placeholder={"One food per line, for the whole batch:\n1 lb ground beef\n2 medium sweet potatoes\n1 can black beans\n2 cups rice"} onChange={(e) => editMeal(m.id, (x) => { x.items = e.target.value; })} />
        <span className="small muted">Or tap to add from a food group</span>
        <div className="chips wrap" role="group" aria-label="Food groups">
          {FOOD_GROUPS.map((g) => <button key={g.k} className={`chip ${group === g.k ? "on" : ""}`} aria-pressed={group === g.k} onClick={() => setGroup(group === g.k ? null : g.k)}>{g.ic} {g.k}</button>)}
        </div>
        {group && (
          <div className="chips wrap" aria-label={`${group} foods`}>
            {FOOD_GROUPS.find((g) => g.k === group)!.foods.map((f) => <button key={f} className="chip add-chip" onClick={() => add(f)}>+ {f}</button>)}
          </div>
        )}
      </section>

      {m.items.trim() && (
        <section className="card">
          <MealParts c={looking || !m.parts ? null : { kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, micros: m.micros, parts: m.parts, missing: m.missing ?? [] }} makes={m.makes} />
        </section>
      )}
      {cal && <ScheduleSheet name={m.name} often onClose={() => setCal(false)} onPick={(day, more) => { for (const k of [day, ...more]) logWhole(k, mealNow(), m.name, { ...per, micros: m.makes > 1 ? undefined : m.micros }, "Your meal · USDA / Open Food Facts", m.items, true); setCal(false); }} />}
    </>
  );
}
