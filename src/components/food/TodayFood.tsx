"use client";

// Today's food on Home (owner, Dec 15): "give me optional to log my food intake for the day… maybe I have eaten things
// OR I plan on eating something… and see my macros and micros". One card: calories left and the macros (micros behind
// one tap), then each meal on one line, ✓ eaten or ○ planned (tap ○ when you eat it). Each meal has one ⋯: put it on
// the calendar (Once / More often), add it to your meal plan, send it, save it as a meal, remove (Undo). Your meal
// plan's meals for today sit underneath as ○ until you log them. Off when food is switched off.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { catOfLabel, dayTotals, groupToPlan, logWhole, mealGroups, nameOf, removeGroup, saveGroup, setEaten, copyGroup, type MealGroup } from "@/lib/dayMeals";
import { targets } from "@/lib/nutrition";
import { mealsPayload, shareLink, shareUrl } from "@/lib/share";
import type { Data, MealCategory } from "@/lib/types";
import { ActionMenu, MI } from "../ActionMenu";
import { ScheduleSheet } from "../ScheduleSheet";
import { MicrosFold } from "./Micros";
import { QuickLog } from "./QuickLog";
import { PlanStart } from "./PlanStart";
import { waterOz } from "../DayLog";
import { blankEntry } from "@/lib/journal";
import { update } from "@/lib/store";
import { helpList, wants } from "@/lib/helpWith";
import { C_CARB, C_FAT, C_PRO } from "./FoodBits";
import { giddOn } from "@/lib/helpWith";
import { mealAsk } from "@/lib/mealPicks";
import { openAssistant } from "../Assistant";
import { CountSheet, addWater, setWaterTo } from "../Water";
import { DropIcon, SearchIcon } from "../Icons";


// On Nutrition (owner, Dec 16: "1 thing that matters… build it and around it easily") the same card is the whole page:
// ‹ › days above it, a water line inside it, and two buttons: + Log food and ⚒ Plan. Goals, the water goal and What to
// eat & why sit in the card's ⋯ so nothing repeats.
export function TodayFood({ d, date = todayKey(), full = false, startPlan = false, startScan = false }: { d: Data; date?: string; full?: boolean; startPlan?: boolean; startScan?: boolean }) {
  const router = useRouter();
  const today = todayKey();
  const [logging, setLogging] = useState<MealCategory | true | null>(startScan ? true : null);
  const [scanFirst, setScanFirst] = useState(startScan);
  const [undo, setUndo] = useState<{ text: string; fn: () => void } | null>(null);
  const [cal, setCal] = useState<MealGroup | null>(null);
  const [planning, setPlanning] = useState(startPlan);
  useEffect(() => { if (startPlan) setPlanning(true); }, [startPlan]);
  useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 5000); return () => clearTimeout(t); }, [undo]);

  const g = targets(d);
  const t = dayTotals(d, date);
  const groups = mealGroups(d, date);
  const future = date > today;
  const left = g.kcal - t.eaten.kcal;
  const pct = (n: number) => Math.min(100, (n / Math.max(1, g.kcal)) * 100);
  // Your meal plan's meals for today, until they're logged.
  // (Not the one you logged and then added to the plan.)
  const plan = date === today ? (d.mealPlan?.meals ?? []).filter((m) => m.items.trim() && !(d.journal[date]?.meals ?? []).some((x) => x.said === m.items || x.text === m.label) && !groups.some((g) => g.items === m.items)) : [];
  // Water (Dec 16): one line at the bottom of this card, on Home and on Nutrition. Tap +8 oz (Undo), tap the number to fix it.
  const showWater = false; // its own card under this one now (stone mockup, Dec 16)
  const [fixWater, setFixWater] = useState(false);
  const oz = waterOz(d.journal[date]);
  const wGoal = d.waterGoal ?? 100;
  const setOz = (to: number) => setWaterTo(date, to);
  const findMeal = () => { if (giddOn(d)) openAssistant(mealAsk(d, left, g.protein - t.eaten.protein), false, true); else router.push("/food/find"); };
  const waterSwitch = () => update((x) => { const l = helpList(x); x.helpWith = l.includes("water") ? l.filter((k) => k !== "water") : [...l, "water"]; });
  const title = date === today ? (full ? "Today's food" : "Today's Food") : date === addDays(today, 1) ? "Tomorrow's food" : `Food · ${shortDate(date)}`;

  const mealMenu = (m: MealGroup) => (
      <ActionMenu label={m.label} top={[
                { icon: MI.calendar, label: "Calendar", close: true, onClick: () => setCal(m) },
                { icon: MI.list, label: "Meal plan", onClick: () => { groupToPlan(m); return "Added to your meal plan ✓"; } },
                { icon: MI.share, label: "Send", onClick: () => { const n = nameOf(m); return shareLink(n, shareUrl(mealsPayload(n, [{ name: n, items: m.items }], undefined, d.profile?.firstName))); } },
              ]} groups={[
                [{ icon: MI.bookmark(false), label: "Save as a meal", sub: "Keep it in My meals to use again", onClick: () => { saveGroup(m); return "Saved to My meals ✓"; } },
                  ...(date === today && !future ? [] : [{ icon: MI.add, label: "Eat it today too", onClick: () => { copyGroup(m, m.cat, [today], false); return "On today ✓"; } }])],
                [{ icon: MI.remove, label: "Remove", onClick: () => setUndo({ text: `${m.label} removed`, fn: removeGroup(date, m.cat) }) }],
              ]} />
  );
  return (
    <section className={`card food-today ${full ? "" : "mk-food"}`} aria-label={title}>
      <div className="between">
        {full ? <span className="sec-label">{title}</span> : <Link href="/food" className="card-title mk-ct">{title}</Link>}
        {full && <ActionMenu label={title} top={[
          { icon: MI.list, label: "Meal plan", close: true, onClick: () => router.push(d.mealPlan ? "/food/plan" : "/food/plan?new=1") },
          { icon: MI.bookmark(false), label: "My meals", close: true, onClick: () => router.push("/saved?tab=meals") },
        ]} groups={full ? [[
          { icon: MI.edit, label: "Goals & targets", sub: "Calories, protein and your goal", href: "/food/goals" },
          { icon: MI.info, label: wants(d, "water") ? "Water goal: on" : "Water goal: off", sub: wants(d, "water") ? `${wGoal} oz a day · tap to turn off` : "Tap to track water here", onClick: () => { waterSwitch(); return wants(d, "water") ? "Water off" : "Water on ✓"; } },
          { icon: MI.info, label: "What to eat & why", sub: "Before and after workouts and more", href: "/food/find" },
        ]] : [[{ icon: MI.info, label: "Nutrition", sub: "Every food, water and your goals", href: `/food${date !== today ? `?date=${date}` : ""}` }]]} />}
      </div>

      {!full && !future ? (
        // Home (stone mockup): "2,680 cal left" big, then one line of macros left.
        <div className="mk-cal">
          <b className="num"><span>{Math.max(0, left).toLocaleString()}</span> cal {left >= 0 ? "left" : "over"}</b>
          <span className="small muted num">P: {Math.max(0, Math.round(g.protein - t.eaten.protein))}g · C: {Math.max(0, Math.round(g.carbs - t.eaten.carbs))}g · F: {Math.max(0, Math.round(g.fat - t.eaten.fat))}g</span>
        </div>
      ) : future && !groups.length ? <span className="muted">Nothing planned yet. Plan breakfast, lunch and dinner so the day is ready.</span> : <div className="ft-nums">
        <div className="between" style={{ alignItems: "baseline" }}>
          <b className="num ft-left">{future ? `${t.planned.kcal.toLocaleString()} cal planned` : left >= 0 ? `${left.toLocaleString()} cal left` : `${(-left).toLocaleString()} cal over`}</b>
          <span className="small muted num">of {g.kcal.toLocaleString()}</span>
        </div>
        <span className="ft-bar" aria-hidden><i style={{ width: `${pct(t.eaten.kcal)}%` }} /><i className="pl" style={{ width: `${Math.min(100 - pct(t.eaten.kcal), pct(t.planned.kcal))}%` }} /></span>
        {/* Home keeps the card short (Dec 16: everything above the fold): calories left only; the macro bars and
            micros live on Nutrition, one tap away. */}
        {full && <div className="ft-macros num">
          {([["Protein", future ? t.planned.protein : t.eaten.protein, g.protein, C_PRO], ["Carbs", future ? t.planned.carbs : t.eaten.carbs, g.carbs, C_CARB], ["Fat", future ? t.planned.fat : t.eaten.fat, g.fat, C_FAT]] as const).map(([l, v, goal, c]) => (
            <span key={l}><small className="muted">{l}</small><i className="mt"><i style={{ background: c, width: `${Math.min(100, (v / Math.max(1, goal)) * 100)}%` }} /></i><b>{Math.round(v)}<small> / {goal} g</small></b></span>
          ))}
        </div>}
        {!future && t.planned.kcal > 0 && <span className="small muted num">+ {t.planned.kcal.toLocaleString()} cal planned · tap ○ when you eat it</span>}
      </div>}
      {!future && full && <MicrosFold m={t.micros.m} />}

      {!future && (groups.length > 0 || plan.length > 0) && (
        // Home (mockup, Dec 16): one plain line per meal, a teal ✓ when eaten. Tap ✓/○ to flip it; ⋯ lives on Nutrition.
        <ul className="mk-meals">
          {groups.map((m) => (
            <li key={m.cat} className={m.planned ? "planned" : ""}>
              <button className="mk-tick" aria-pressed={!m.planned} aria-label={m.planned ? `Mark ${m.label} eaten` : `${m.label} eaten. Tap to mark it planned`} onClick={() => setEaten(date, m.cat, m.planned)}>
                {m.planned ? <i aria-hidden /> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
              </button>
              <Link href="/food" className="mk-meal">{m.label}: {m.text}</Link>
              {full && mealMenu(m)}
            </li>
          ))}
          {plan.map((m, i) => (
            <li key={`p${i}`} className="planned">
              <button className="mk-tick" aria-label={`Log ${m.label} from your meal plan`} onClick={() => logWhole(date, catOfLabel(m.label), m.label, m, "Meal plan · USDA / Open Food Facts", m.items, false)}><i aria-hidden /></button>
              <Link href="/food/plan" className="mk-meal">{m.label}: {m.items}</Link>
            </li>
          ))}
        </ul>
      )}
      {future && (groups.length > 0 || plan.length > 0) && (
        <div className="ft-rows">
          {groups.map((m) => (
            <div key={m.cat} className={`ft-row ${m.planned ? "planned" : ""}`}>
              <button className={`ft-tick ${m.planned ? "" : "on"}`} disabled={future} aria-pressed={!m.planned}
                aria-label={m.planned ? `Mark ${m.label} eaten` : `${m.label} eaten. Tap to mark it planned`}
                onClick={() => setEaten(date, m.cat, m.planned)}>{m.planned ? "" : "✓"}</button>
              <Link href={`/food${date !== today ? `?date=${date}` : ""}`} className="ft-main">
                <b>{m.label}</b><small>{m.text}</small>
              </Link>
              <span className="ft-kcal num">{m.counted ? `${m.kcal}` : "…"}<small> cal</small></span>
              {mealMenu(m)}
            </div>
          ))}
          {plan.map((m, i) => (
            <div key={`p${i}`} className="ft-row planned from-plan">
              <button className="ft-tick" aria-label={`Log ${m.label} from your meal plan`} onClick={() => logWhole(date, catOfLabel(m.label), m.label, m, "Meal plan · USDA / Open Food Facts", m.items, false)} />
              <Link href="/food/plan" className="ft-main"><b>{m.label}</b><small>From your meal plan</small></Link>
              <span className="ft-kcal num">{m.kcal ? m.kcal : "…"}<small> cal</small></span>
            </div>
          ))}
        </div>
      )}

      <div className="ft-btns">
        <button className="btn ft-add" onClick={() => setLogging(true)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg> {future ? "Plan food" : "Log food"}</button>
        {!future && <button className="btn ft-find" onClick={findMeal}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 3v7a2 2 0 002 2M11 3v7a2 2 0 01-2 2v9M9 3v6M17 21V3c-2 0-3 3-3 7 0 2 1 3 3 3" /></svg> Find a meal</button>}
        {full && <button className="btn ft-plan" onClick={() => setPlanning(true)} aria-label="Plan meals"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg> Plan</button>}
      </div>

      {showWater && (
        <div className="ft-water">
          <DropIcon size={17} />
          <button className="ft-wtxt num" onClick={() => setFixWater(true)} aria-label={`Water: ${oz} of ${wGoal} ounces. Tap to fix it`}>Water: <b>{oz}</b> / {wGoal} oz</button>
          <button className="pill-btn" onClick={() => { const before = oz; addWater(date, 8); setUndo({ text: `+8 oz water · ${before + 8} oz today`, fn: () => setOz(before) }); }} aria-label="Add 8 ounces of water">+ 8 oz</button>
        </div>
      )}
      {fixWater && <CountSheet title="Water today" value={oz} step={8} unit="oz" onChange={setOz} onClose={() => setFixWater(false)} />}

      {planning && <PlanStart d={d} onClose={() => setPlanning(false)} />}
      {logging && <QuickLog scan={scanFirst} date={date} meal={logging === true ? undefined : logging} onClose={() => { setLogging(null); setScanFirst(false); }} />}
      {cal && <ScheduleSheet name={cal.label} often onClose={() => setCal(null)} onPick={(day, more) => {
        const days = [day, ...more];
        const back = copyGroup(cal, cal.cat, days, true);
        setCal(null);
        setUndo({ text: `${cal.label} planned on ${days.length} day${days.length === 1 ? "" : "s"}`, fn: back });
      }} />}
      {undo && (
        <div className="undo-bar" role="status">
          <span className="grow">{undo.text}</span>
          <button className="link" onClick={() => { undo.fn(); setUndo(null); }}>Undo</button>
        </div>
      )}
    </section>
  );
}
