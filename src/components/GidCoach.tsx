"use client";

// Gid's card at the top of Home (owner, Dec 12): he calls the shots for today. What's on, water, what to eat (your
// meal plan if you have one), and calories for today and the workouts coming up. Every row does something.
import { wants } from "@/lib/helpWith";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import type { Data } from "@/lib/types";
import { gidToday, whenWord, type GidTip } from "@/lib/gid";
import { update, uid } from "@/lib/store";
import { blankEntry } from "@/lib/journal";
import { nowHM, todayKey } from "@/lib/dates";
import { mealCatOf, saveLog } from "@/lib/assistant";
import { openAssistant } from "./Assistant";
import { LogSheetModal } from "./DayLog";
import { OpenClose } from "./Icons";
import { SuggestRow } from "./Suggest";
import { eatPicks, hidden, nextUp } from "@/lib/suggest";

const ICON: Record<GidTip["k"], string> = { water: "💧", food: "🍽", meal: "🍽", back: "↩", kcal: "🔥", stretch: "🤸", rest: "🧘" };

/** Gid folds away (owner, Dec 12: "if someone doesn't want to use him he'll be in the way"). One tap on − shrinks
 *  his card to a single line and it stays that way (per card) until they open it again. */
export function useGidFold(key: string): [boolean, () => void] {
  const k = `giddit:gid-fold:${key}`;
  const [folded, setFolded] = useState(false);
  useEffect(() => { try { setFolded(localStorage.getItem(k) === "1"); } catch {} }, [k]);
  return [folded, () => setFolded((f) => { try { localStorage.setItem(k, f ? "0" : "1"); } catch {} return !f; })];
}

export function GidTop({ folded, onToggle, line }: { folded: boolean; onToggle: () => void; line?: string }) {
  return (
    <button className="gid-top" onClick={onToggle} aria-expanded={!folded} aria-label={folded ? "Open Gid's card" : "Fold Gid's card away"}>
      <span className="gid-av" aria-hidden>✦</span>
      <span className="grow" style={{ minWidth: 0, textAlign: "left" }}><b>Gid</b> <small>· your trainer</small>{folded && line && <small className="gid-fold-line">{line}</small>}</span>
      <OpenClose open={!folded} />
    </button>
  );
}

export function GidCoachCard({ d }: { d: Data }) {
  const today = todayKey();
  const g = gidToday(d, today);
  const [folded, toggle] = useGidFold("home");
  // First visit (owner, Dec 12): Gid says hi inside his own card, not as a pop-up over the page.
  const [hello, setHello] = useState(false);
  useEffect(() => { try { setHello(!localStorage.getItem("giddit:git-intro")); } catch {} }, []);
  const gotIt = () => { setHello(false); try { localStorage.setItem("giddit:git-intro", "1"); } catch {} };
  const [logging, setLogging] = useState(false);
  const [ahead, setAhead] = useState(false);
  const [stretchOpen, setStretchOpen] = useState(false);
  const [eatOpen, setEatOpen] = useState(false);
  const eat = eatPicks(d, today);
  const nu = g.week[0].name ? null : nextUp(d, today);
  const next = nu && wants(d, "tips") && !hidden(d, nu.key, today) ? nu : null;
  const addWater = (oz: number) => update((x) => {
    const j = (x.journal[today] ??= blankEntry(today));
    j.waterOz = (j.waterOz ?? Math.round((j.water ?? 0) * 8)) + oz;
    j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz, time: nowHM() }];
    j.updatedAt = Date.now();
  });
  const act = (t: GidTip) => {
    if (t.done) return null;
    if (t.k === "water") return <button className="btn tiny primary" onClick={() => addWater(16)}>+16 oz</button>;
    if (t.k === "food") return <button className="btn tiny primary" onClick={() => setLogging(true)}>Log</button>;
    if (t.k === "meal" && t.mealIdx != null) {
      const m = d.mealPlan!.meals[t.mealIdx];
      return <button className="btn tiny primary" onClick={() => saveLog({ meals: [{ text: m.items, kcal: m.kcal, protein: m.protein, cat: mealCatOf(m.label) }], waterOz: 0, weightLb: 0, note: "" })}>Ate it</button>;
    }
    if (t.k === "back") return <button className="btn tiny primary" onClick={() => openAssistant("I'm coming back after a break. Build me a comeback plan that gets me back to where I was and past it.", false, true)}>Build</button>;
    if (t.k === "kcal") return eat.picks.length ? <button className="btn tiny" aria-expanded={eatOpen} onClick={() => setEatOpen(!eatOpen)}>{eatOpen ? "Hide" : "What to eat?"}</button> : <Link className="btn tiny" href="/food">See</Link>;
    if (t.k === "stretch") return <button className="btn tiny" onClick={() => openAssistant("Add a 5-minute dynamic warm-up that fits today's workout to the start of it.", false, true)}>Add</button>;
    return <button className="btn tiny" aria-expanded={stretchOpen} onClick={() => setStretchOpen(!stretchOpen)}>{stretchOpen ? "Hide" : "Show me"}</button>;
  };
  const coming = g.week.slice(1).filter((x) => x.name);
  return (
    <section className={`card gid-card ${folded ? "folded" : ""}`} aria-label="Gid, your trainer">
      <GidTop folded={folded} onToggle={toggle} line={g.say} />
      {!folded && <>
      {hello && (
        <div className="gid-hello" role="note">
          <span><b>Hey, I&apos;m Gid, your trainer!</b> Tap Gid up top any time to type or talk: workouts, plans, food, or finding your way around. Rather do it yourself? All good.</span>
          <button className="link small" onClick={gotIt}>Got it</button>
        </div>
      )}
      <p className="gid-say">{g.say}</p>
      {next && <SuggestRow s={next} />}
      <div className="gid-list">
        {g.tips.map((t) => (
          <Fragment key={t.k}>
          <div className={`gid-row ${t.done ? "done" : ""}`}>
            <span className="gid-ic" aria-hidden>{t.done ? "✓" : ICON[t.k]}</span>
            <span className="grow" style={{ minWidth: 0 }}><b>{t.text}</b>{t.sub && <small>{t.sub}</small>}</span>
            {act(t)}
          </div>
          {t.k === "rest" && stretchOpen && <StretchPicks />}
          {t.k === "kcal" && eatOpen && <EatPicks picks={eat.picks} />}
          </Fragment>
        ))}
      </div>
      {coming.length > 0 && wants(d, "food") && (
        <>
          <button className="gid-ahead" aria-expanded={ahead} onClick={() => setAhead(!ahead)}>
            <span className="grow">Fuel for what&apos;s coming up</span><OpenClose open={ahead} />
          </button>
          {ahead && (
            <div className="gid-list">
              {g.week.slice(1).map((x) => (
                <div key={x.date} className="gid-row">
                  <span className="gid-day">{whenWord(x.offset)}</span>
                  <span className="grow" style={{ minWidth: 0 }}><b>{x.name ?? "Rest day"}</b><small>About {x.kcal.toLocaleString()} cal · {x.protein}g protein</small></span>
                </div>
              ))}
            </div>
          )}
          <small className="gid-note">{g.setGoal ? "From your calorie goal." : "Estimates from your weight."} Training days a bit more, rest days a bit less. Not medical advice.</small>
        </>
      )}
      <button className="gid-talk" onClick={() => openAssistant()}>
        <span className="grow">Talk to Gid…</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
      </button>
      </>}
      {logging && <LogSheetModal d={d} k="meal" date={today} onClose={() => setLogging(false)} />}
    </section>
  );
}

/** What should I eat? (owner, Dec 12): meals you've had before or from your plan that fit what's left. */
function EatPicks({ picks }: { picks: ReturnType<typeof eatPicks>["picks"] }) {
  return (
    <div className="eat-picks">
      {picks.map((m) => (
        <div key={m.text} className="eat-pick">
          <span className="grow" style={{ minWidth: 0 }}><b style={{ display: "block" }}>{m.text}</b><small className="muted">{m.kcal} cal · {m.protein}g protein · {m.from}</small></span>
          <button className="btn tiny primary" onClick={() => saveLog({ meals: [{ text: m.text, kcal: m.kcal, protein: m.protein, cat: mealCatOf(["breakfast", "lunch", "dinner"][new Date().getHours() < 11 ? 0 : new Date().getHours() < 16 ? 1 : 2]) }], waterOz: 0, weightLb: 0, note: "" })}>Ate it</button>
        </div>
      ))}
      <button className="link small" style={{ textAlign: "left" }} onClick={() => openAssistant("What should I eat next? Suggest 2–3 options that fit what I have left today.", false, true)}>Something else? Ask Gid</button>
    </div>
  );
}

/** "We give them a little bit, then let them know: if you want something else, tell me" (owner, Dec 12). One row,
 *  used after a short list anywhere. ask = what Gid gets when tapped (sent right away); none = just opens the chat. */
export function GidAskRow({ title = "Want something else?", line = "Tell Gid what you want and he'll build it.", ask }: { title?: string; line?: string; ask?: string }) {
  return (
    <button className="card gid-ask-row" onClick={() => openAssistant(ask, false, !!ask)}>
      <span className="gid-av" aria-hidden>✦</span>
      <span className="grow"><b>{title}</b><span className="small muted">{line}</span></span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
    </button>
  );
}

// Show me (owner, Dec 12): straight to a stretch, no chat. Three picks and the whole section.
const STRETCHES: { key: string; title: string; sub: string; href?: string }[] = [
  { key: "mob-daily-10", title: "Daily Mobility", sub: "About 10 min · hips, back, shoulders" },
  { key: "mob-full-stretch", title: "Full Body Stretch", sub: "About 15 min · every major muscle" },
  { key: "rehab", title: "Stretch for an injury", sub: "Back, knee, shoulder, ankle and more", href: "/workout/browse?c=mobility#rebuild" },
];
function StretchPicks() {
  return (
    <div className="gid-picks">
      {STRETCHES.map((s) => (
        <Link key={s.key} className="gid-pick" href={s.href ?? `/workout/browse/${s.key}`}>
          <span className="grow" style={{ minWidth: 0 }}><b>{s.title}</b><small>{s.sub}</small></span><span aria-hidden>›</span>
        </Link>
      ))}
      <Link className="link small" href="/workout/browse?c=mobility">All stretching ›</Link>
    </div>
  );
}
