"use client";

import { TourButton } from "@/components/Tour";

// Nutrition (owner, Dec 12; was Food): one day at a time, every part its own section that folds to a one-line summary
// and opens on tap, still editable when closed where it matters (water fills with one tap). Logging is one button:
// say it or type it and the numbers come from a food database (QuickLog), or scan a barcode.
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Fold, useSections } from "@/components/FoldSection";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { DateBar } from "@/components/JournalFuel";
import { CaloriesLeft, DiaryCards, mealNow } from "@/components/food/FoodBits";
import { QuickLog } from "@/components/food/QuickLog";
import { MealPlanCard } from "@/components/HomeToday";
import { BarcodeIcon, ChevronRight, SearchIcon } from "@/components/Icons";
import type { CSSProperties } from "react";
import { waterOz } from "@/components/DayLog";
import { blankEntry } from "@/lib/journal";
import { totals } from "@/lib/food";
import { targets } from "@/lib/nutrition";
import { update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

export default function NutritionPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const date = useSearchParams().get("date") || todayKey();
  const q = date !== todayKey() ? `&date=${date}` : "";
  const { open, toggle } = useSections("giddit:nutrition-open", { food: true });
  const [logging, setLogging] = useState<null | "say" | "type">(null);
  const meals = (d.journal[date]?.meals ?? []).filter((m) => m.text.trim());
  const t = totals(meals);
  const g = targets(d);
  const oz = waterOz(d.journal[date]);
  const wGoal = d.waterGoal ?? 100;
  const water = (n: number) => update((x) => { const j = (x.journal[date] ??= blankEntry(date)); j.waterOz = Math.max(0, waterOz(j) + n); j.updatedAt = Date.now(); });
  const plan = d.mealPlan;
  const planKcal = plan ? plan.meals.reduce((s, m) => s + m.kcal, 0) : 0;

  return (
    <>
      <AppHeader d={d} />
      <h1 className="title">Nutrition <TourButton page="nutrition" /></h1>
      <DateBar date={date} base="/food" />

      {/* One way to log: say it or type it; numbers come from food databases. Scan for packaged food. */}
      <section className="log-hero">
        <button className="lh-say" onClick={() => setLogging("say")}>
          <span className="lh-mic" aria-hidden><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg></span>
          <span className="grow"><b>Log food</b><span className="small">Say or type it: &ldquo;2 eggs and a cup of rice&rdquo;</span></span>
        </button>
        <div className="lh-row">
          <Link className="lh-btn" href={`/food/add?scan=1&meal=${mealNow()}${q}`}><BarcodeIcon size={18} /> Scan</Link>
          <Link className="lh-btn" href={`/food/add?meal=${mealNow()}${q}`}><SearchIcon size={18} /> Search</Link>
        </div>
      </section>

      {/* What to eat & why (owner, Dec 12): the same hub idea as Workouts, from GIDDIT's Learn articles. */}
      <Link href="/food/find" className="eat-card" style={{ "--c": "#A8E030" } as CSSProperties}>
        <span className="eat-emoji" aria-hidden>🥗</span>
        <span className="grow"><b>What to eat &amp; why</b><span className="small muted">Before and after workouts, building muscle, losing fat and more.</span></span>
        <ChevronRight size={18} />
      </Link>

      <Fold id="cal" icon="🔥" title="Calories & macros" open={!!open.cal} onToggle={() => toggle("cal")}
        summary={<>{Math.max(0, g.kcal - t.kcal).toLocaleString()} cal left · protein {Math.round(t.protein)}/{g.protein} g</>}>
        <CaloriesLeft d={d} date={date} />
      </Fold>

      <Fold id="food" icon="🍽️" title="Today's food" open={!!open.food} onToggle={() => toggle("food")}
        summary={meals.length ? `${meals.length} logged · ${Math.round(t.kcal).toLocaleString()} cal` : "Nothing logged yet"}>
        <DiaryCards d={d} date={date} />
      </Fold>

      <Fold id="water" icon="💧" title="Water" open={!!open.water} onToggle={() => toggle("water")}
        summary={<span className="water-mini"><span className="wm-track"><i style={{ width: `${Math.min(100, (oz / wGoal) * 100)}%` }} /></span><em>{oz} / {wGoal} oz</em></span>}
        right={<button className="btn small primary" onClick={() => water(8)} aria-label="Add 8 ounces of water">+8 oz</button>}>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn small" onClick={() => water(-8)}>−8 oz</button>
          <button className="btn small" onClick={() => water(16)}>+16 oz</button>
          <button className="btn small" onClick={() => water(32)}>+32 oz</button>
          <label className="row small muted" style={{ gap: 6, marginLeft: "auto" }}>Goal
            <input className="input sm" style={{ width: 70 }} inputMode="numeric" value={wGoal} onChange={(e) => { const v = Number(e.target.value); update((x) => { x.waterGoal = v > 0 ? v : undefined; }); }} />oz
          </label>
        </div>
      </Fold>

      <Fold id="plan" icon="🥗" title="Meal plan" open={!!open.plan} onToggle={() => toggle("plan")}
        summary={plan ? `${plan.name ?? `${plan.days}-day meal prep`} · ${plan.days} days · ${planKcal.toLocaleString()} cal a day` : "No plan yet"}
        right={<Link className="btn small" href={plan ? "/food/plan" : "/food/plan?new=1"}>{plan ? "Open" : "Build"}</Link>}>
        {plan ? <MealPlanCard d={d} /> : (
          <div className="stack-sm">
            <span className="small muted">Build one in a few taps, with real food numbers. You can change anything after.</span>
            <Link className="btn small primary" href="/food/plan?new=1">Build my meal plan</Link>
          </div>
        )}
      </Fold>

      <Link className="link small" style={{ alignSelf: "center" }} href="/food/goals">Change my goal and targets ›</Link>

      {logging && <QuickLog date={date} listen={logging === "say"} onClose={() => setLogging(null)} />}
    </>
  );
}
