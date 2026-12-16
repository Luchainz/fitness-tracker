"use client";

// Saved › Meals (owner, Dec 15): your meal plan, plans sent to you, and your named meals (made here or sent to you).
// One ⋯ for the section: New meal, New meal plan. Each meal opens its page (ingredients, numbers, Share).
import { Em } from "@/components/LineIcons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ActionMenu, MI } from "../ActionMenu";
import { foodEmoji } from "../HomeToday";
import { countSavedMeal, mealsOf, perServing, switchPlan } from "@/lib/meals";
import type { Data } from "@/lib/types";

export function MealsTab({ d }: { d: Data }) {
  const router = useRouter();
  const meals = mealsOf(d);
  const plan = d.mealPlan;
  const kept = d.mealPlans ?? [];
  // Meals sent to you (or typed before) get their numbers here, so the list never says "no numbers".
  const todo = meals.filter((m) => m.items.trim() && m.checked !== m.items).map((m) => m.id).join(",");
  useEffect(() => { if (todo) for (const id of todo.split(",")) void countSavedMeal(id).catch(() => {}); }, [todo]);
  const day = (p: NonNullable<Data["mealPlan"]>) => p.meals.reduce((n, m) => n + (m.kcal || 0), 0);
  return (
    <section className="stack-sm">
      <div className="between">
        <span className="small muted">{meals.length} meal{meals.length === 1 ? "" : "s"}{plan || kept.length ? ` · ${(plan ? 1 : 0) + kept.length} plan${(plan ? 1 : 0) + kept.length === 1 ? "" : "s"}` : ""}</span>
        <ActionMenu label="Meals" top={[
          { icon: MI.add, label: "Meal", close: true, onClick: () => router.push("/food/meal") },
          { icon: MI.calendar, label: "Meal plan", close: true, onClick: () => router.push(plan ? "/food/plan" : "/food/plan?new=1") },
        ]} groups={[]} />
      </div>

      {(plan || kept.length > 0) && (
        <div className="card song-list" style={{ gap: 0 }}>
          {plan && (
            <Link className="set-row saved-link" href="/food/plan">
              <span className="grow" style={{ minWidth: 0 }}><b>{plan.name?.trim() || "My meal plan"}</b><span className="small muted" style={{ display: "block" }}>In use · {plan.days} days · {plan.meals.length} meals{day(plan) ? ` · ${day(plan).toLocaleString()} cal a day` : ""}</span></span>
              <span aria-hidden>›</span>
            </Link>
          )}
          {kept.map((p) => (
            <div key={p.id} className="set-row">
              <span className="grow" style={{ minWidth: 0 }}><b>{p.name?.trim() || "Meal plan"}</b><span className="small muted" style={{ display: "block" }}>{p.from ? `From ${p.from} · ` : ""}{p.days} days · {p.meals.map((m) => m.label).join(", ")}</span></span>
              <button className="btn small" onClick={() => { switchPlan(p.id!); router.push("/food/plan"); }}>Use</button>
            </div>
          ))}
        </div>
      )}

      {meals.length ? (
        <div className="card food-results">
          {meals.map((m) => {
            const per = perServing(m);
            return (
              <Link key={m.id} className="fr-row" href={`/food/meal?id=${m.id}`}>
                <span className="food-pic sm" aria-hidden><Em e={foodEmoji(`${m.name} ${m.items}`)} /></span>
                <span className="grow" style={{ minWidth: 0, textAlign: "left" }}>
                  <b className="food-name">{m.name}</b>
                  <span className="small muted">{[m.from ? `From ${m.from}` : "", m.kcal ? `${per.kcal} cal · ${per.protein} g protein${m.makes > 1 ? " a serving" : ""}` : m.items.trim() ? "Looking up numbers…" : "No foods yet"].filter(Boolean).join(" · ")}</span>
                </span>
                <span aria-hidden className="muted">›</span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="card" style={{ gap: 8 }}>
          <b>No meals yet</b>
          <span className="small muted">Make one, like a taco bowl: name it, type what&apos;s in it, and the numbers fill in. Share it with anyone.</span>
          <Link className="btn small primary" href="/food/meal">Make a meal</Link>
        </div>
      )}
    </section>
  );
}
