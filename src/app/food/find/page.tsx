"use client";

// What to eat & why (owner, Dec 12): Nutrition's hub, built like Workouts. Pick a moment or a goal, open its book:
// why it matters, a few plain tips, and everyday foods, each with one line on why. Tap a food for its real numbers
// (USDA / Open Food Facts) and to log it. Nothing here makes up a number.
import Link from "next/link";
import type { CSSProperties } from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { GidAskRow } from "@/components/GidCoach";
import { ChevronRight } from "@/components/Icons";
import { eatBook, foodsIn, lesson, tipsIn, withoutAvoided, type EatBook } from "@/lib/content/eat";
import { giddOn } from "@/lib/helpWith";
import type { Data } from "@/lib/types";

export default function EatHub() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

const MOMENTS = ["before", "after", "water"];
const GOALS = ["protein", "fuel", "lose", "gain"];

function Body({ d }: { d: Data }) {
  const b = eatBook(useSearchParams().get("b"));
  if (b) return <Book d={d} b={b} />;
  const card = (k: string) => { const x = eatBook(k)!; return (
    <Link key={k} href={`/food/find?b=${k}`} className="eat-card" style={{ "--c": x.color } as CSSProperties}>
      <span className="eat-emoji" aria-hidden>{x.emoji}</span>
      <span className="grow"><b>{x.title}</b><span className="small muted">{x.line}</span></span>
      <ChevronRight size={18} />
    </Link>
  ); };
  return (
    <>
      <div className="head">
        <BackButton href="/food" label="Back to Nutrition" />
        <div className="grow"><span className="label">Nutrition</span><h1 className="title">What to eat &amp; why</h1></div>
      </div>
      <span className="small muted">Pick a time or a goal. Each one shows why it matters and everyday foods that help. Tap a food to see its real numbers.</span>
      <section className="stack-sm">
        <h2 className="shelf-title">Browse by moment</h2>
        {MOMENTS.map(card)}
      </section>
      <section className="stack-sm">
        <h2 className="shelf-title">Browse by goal</h2>
        {GOALS.map(card)}
      </section>
      {giddOn(d) && <GidAskRow title="Not sure what to eat?" line="Tell Giddit what you like and what you're training. He'll suggest meals that fit." />}
      <span className="small muted">General guidance, not medical advice. With allergies, a health condition or a medical diet, follow your doctor or a dietitian.</span>
    </>
  );
}

function Book({ d, b }: { d: Data; b: EatBook }) {
  const l = lesson(b.lesson);
  const foods = withoutAvoided(foodsIn(b), d.foodAvoid);
  const tips = tipsIn(b);
  const more = [b.lesson, ...(b.more ?? [])].map(lesson).filter((x): x is NonNullable<typeof x> => !!x);
  return (
    <>
      <div className="eat-hero" style={{ "--c": b.color } as CSSProperties}>
        <span className="eat-hero-emoji" aria-hidden>{b.emoji}</span>
        <h1 className="title">{b.title}</h1>
        <span className="small">{b.line}</span>
      </div>
      <div className="float-top"><BackButton href="/food/find" /></div>
      {l && (
        <section className="card about-card">
          <b>Why it matters</b>
          <p className="about-what">{l.why}</p>
          {tips.length > 0 && <ul className="eat-tips">{tips.map((t) => <li key={t}>{t}</li>)}</ul>}
        </section>
      )}
      <section className="stack-sm">
        <h2 className="shelf-title">Foods that help</h2>
        <span className="small muted">Tap one for its real numbers. You can log it from there.</span>
        <div className="card" style={{ gap: 0, padding: 0 }}>
          {foods.map((f) => (
            <Link key={f.name} className="eat-food" href={`/food/add?q=${encodeURIComponent(f.name)}`}>
              <span className="grow"><b>{f.name}</b><span className="small muted">{f.why}</span></span>
              <ChevronRight size={16} />
            </Link>
          ))}
        </div>
        {d.foodAvoid?.length ? <span className="small muted">Leaving out foods you avoid.</span> : null}
      </section>
      {giddOn(d) && <GidAskRow title="Make it fit you" line="Giddit can turn these into meals for your day or a meal plan." ask={b.ask} />}
      <section className="stack-sm">
        <h2 className="shelf-title">Read more</h2>
        {more.map((x) => <Link key={x.id} className="link small" href={`/learn?open=${x.id}`}>{x.emoji} {x.title} ›</Link>)}
      </section>
      {l?.note && <span className="small muted">{l.note}</span>}
    </>
  );
}
