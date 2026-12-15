"use client";

// Food goals (owner, Dec 12: "how much to eat if I'm trying to get the gains or lose weight"): pick Lose, Maintain or
// Gain and how fast; your weight gives calories, protein, carbs and fat. Use them as they are, or change any number.
import { ageOf } from "@/lib/library";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { setWeight } from "@/components/ProfileSheet";
import { latestLb, suggestTargets, type Aim } from "@/lib/nutrition";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function FoodGoals() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

const RATES: Record<Aim, [number, string][]> = {
  lose: [[0.5, "½ lb a week"], [1, "1 lb a week"], [1.5, "1½ lb a week"]],
  maintain: [[0, "Stay here"]],
  gain: [[0.25, "¼ lb a week (lean)"], [0.5, "½ lb a week"]],
};

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const g = d.foodGoal ?? {};
  const [aim, setAim] = useState<Aim>(g.aim ?? "maintain");
  const [rate, setRate] = useState<number>(g.rate ?? (aim === "lose" ? 1 : aim === "gain" ? 0.25 : 0));
  const [lb, setLb] = useState(String(latestLb(d) ?? ""));
  const w = Number(lb) || 0;
  // Height and sex (optional) let GIDDIT use Mifflin-St Jeor, the standard estimate dietitians use (accuracy, Dec 12).
  const h0 = g.heightIn ?? d.profile?.heightIn;
  const [ft, setFt] = useState(h0 ? String(Math.floor(h0 / 12)) : "");
  const [inch, setInch] = useState(h0 ? String(h0 % 12) : "");
  const [sex, setSex] = useState<"m" | "f" | undefined>(g.sex ?? (d.mapBody === "female" ? "f" : d.mapBody === "male" ? "m" : undefined));
  const heightIn = (Number(ft) || 0) * 12 + (Number(inch) || 0) || undefined;
  const age = ageOf(d.profile);
  const s = w ? suggestTargets(w, aim, rate, { heightIn, sex, age }) : null;
  const [custom, setCustom] = useState<{ kcal: string; protein: string; carbs: string; fat: string } | null>(g.auto === false && g.kcal ? { kcal: String(g.kcal), protein: String(g.protein ?? ""), carbs: String(g.carbs ?? ""), fat: String(g.fat ?? "") } : null);
  const vals = custom ? { kcal: +custom.kcal || 0, protein: +custom.protein || 0, carbs: +custom.carbs || 0, fat: +custom.fat || 0 } : s;
  const pick = (a: Aim) => { setAim(a); setRate(RATES[a][a === "lose" ? 1 : 0][0]); };
  const save = () => {
    if (!vals) return;
    if (w && w !== latestLb(d)) setWeight(w);
    update((x) => { x.foodGoal = { ...vals, aim, rate, auto: !custom, heightIn, sex }; if (x.profile && heightIn) x.profile.heightIn = heightIn; });
    router.push("/food");
  };
  return (
    <>
      <div className="head"><BackButton href="/food" label="Back to Food" /><div className="grow"><span className="label">Food</span><h1 className="title">Your goal</h1></div></div>
      <section className="card stack-sm">
        <span className="sec-label">What are you going for?</span>
        <div className="seg" role="radiogroup" aria-label="Goal">
          {([["lose", "Lose fat"], ["maintain", "Maintain"], ["gain", "Build muscle"]] as const).map(([k, l]) => <button key={k} role="radio" aria-checked={aim === k} className={aim === k ? "on" : ""} onClick={() => pick(k)}>{l}</button>)}
        </div>
        {aim !== "maintain" && (
          <div className="chips">
            {RATES[aim].map(([r, l]) => <button key={r} className={`chip ${rate === r ? "on" : ""}`} aria-pressed={rate === r} onClick={() => setRate(r)}>{l}</button>)}
          </div>
        )}
        <label className="fd-row"><span>Your weight (lb)</span><input className="input sm num" style={{ width: 100 }} inputMode="decimal" value={lb} onChange={(e) => setLb(e.target.value.replace(/[^\d.]/g, ""))} aria-label="Your weight in pounds" /></label>
        <div className="fd-row"><span>Height <small className="muted">(optional)</small></span>
          <span className="row" style={{ gap: 6 }}>
            <input className="input sm num" style={{ width: 54 }} inputMode="numeric" placeholder="ft" value={ft} onChange={(e) => setFt(e.target.value.replace(/\D/g, "").slice(0, 1))} aria-label="Height, feet" />
            <input className="input sm num" style={{ width: 54 }} inputMode="numeric" placeholder="in" value={inch} onChange={(e) => setInch(e.target.value.replace(/\D/g, "").slice(0, 2))} aria-label="Height, inches" />
          </span>
        </div>
        <div className="fd-row"><span>Sex <small className="muted">(optional, for the formula)</small></span>
          <div className="seg" role="radiogroup" aria-label="Sex">
            {([["m", "Male"], ["f", "Female"]] as const).map(([k, l]) => <button key={k} role="radio" aria-checked={sex === k} className={sex === k ? "on" : ""} onClick={() => setSex(sex === k ? undefined : k)}>{l}</button>)}
          </div>
        </div>
      </section>
      <AvoidCard d={d} />

      {s && (
        <section className="card stack-sm goal-out">
          <span className="sec-label">Eat about this much a day</span>
          <div className="goal-nums num">
            <span><b>{(vals?.kcal ?? 0).toLocaleString()}</b><small>calories</small></span>
            <span><b>{vals?.protein}g</b><small>protein</small></span>
            <span><b>{vals?.carbs}g</b><small>carbs</small></span>
            <span><b>{vals?.fat}g</b><small>fat</small></span>
          </div>
          <span className="small muted">
            {aim === "maintain" ? `About ${s.maintain.toLocaleString()} keeps you where you are.` : `You burn about ${s.maintain.toLocaleString()} a day. ${aim === "lose" ? `Eating ${(s.maintain - s.kcal).toLocaleString()} less` : `Eating ${(s.kcal - s.maintain).toLocaleString()} more`} gets you ${aim === "lose" ? "down" : "up"} about ${rate} lb a week.`}
            {" "}Protein keeps your muscle{aim === "gain" ? " growing" : ""}. A starting point: check your weight every week and nudge it.
          </span>
          <span className="src-tag">Estimate · {s.how === "Mifflin-St Jeor" ? "Mifflin-St Jeor formula, moderately active" : `15 cal per lb rule of thumb${!heightIn || !sex ? " (add height and sex for a closer number)" : !age ? " (add your age in Settings for a closer number)" : ""}`} · protein {aim === "maintain" ? "0.8" : "1"} g per lb</span>
          {custom ? (
            <div className="food-grid">
              {(["kcal", "protein", "carbs", "fat"] as const).map((k) => (
                <label key={k}><span className="small muted">{k === "kcal" ? "Calories" : `${k[0].toUpperCase()}${k.slice(1)} g`}</span>
                  <input className="input sm" inputMode="numeric" value={custom[k]} onChange={(e) => setCustom({ ...custom, [k]: e.target.value.replace(/\D/g, "") })} aria-label={k} /></label>
              ))}
            </div>
          ) : null}
          <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setCustom(custom ? null : { kcal: String(s.kcal), protein: String(s.protein), carbs: String(s.carbs), fat: String(s.fat) })}>{custom ? "Use the suggested numbers" : "Set my own numbers"}</button>
        </section>
      )}
      {!w && <span className="small muted">Add your weight to get your numbers.</span>}
      <button className="btn primary block big" disabled={!vals} onClick={save}>Save my goal</button>
    </>
  );
}

/** Foods I avoid (Dec 12): allergies and dislikes. Giddit's meal picks and plans leave them out. */
function AvoidCard({ d }: { d: Data }) {
  const [txt, setTxt] = useState("");
  const list = d.foodAvoid ?? [];
  const add = () => { const v = txt.trim(); if (!v) return; update((x) => { x.foodAvoid = [...new Set([...(x.foodAvoid ?? []), ...v.split(/,\s*/).filter(Boolean)])]; }); setTxt(""); };
  return (
    <section className="card stack-sm">
      <span className="sec-label">Foods I avoid</span>
      <span className="small muted">Allergies or things you don&apos;t eat. Giddit leaves them out.</span>
      {list.length > 0 && <div className="chips">{list.map((f) => <button key={f} className="chip on" onClick={() => update((x) => { x.foodAvoid = (x.foodAvoid ?? []).filter((y) => y !== f); })} aria-label={`Remove ${f}`}>{f} ×</button>)}</div>}
      <div className="row" style={{ gap: 8 }}>
        <input className="input grow" placeholder="e.g. peanuts, shellfish, mushrooms" value={txt} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") add(); }} aria-label="A food you avoid" />
        <button className="btn" onClick={add}>Add</button>
      </div>
    </section>
  );
}
