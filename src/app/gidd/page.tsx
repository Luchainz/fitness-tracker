"use client";

// Meet Giddit, your trainer (owner, Dec 12): who he is, why he helps, and the one switch that turns him on or off. With him
// off, every tool still works on your own.
import { Em } from "@/components/LineIcons";
import Link from "next/link";
import { BackButton, Screen } from "@/components/Chrome";
import { GiddSwitch } from "@/components/GiddSwitch";
import { Sparkle, openAssistant } from "@/components/Assistant";
import { giddOn } from "@/lib/helpWith";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function MeetGidd() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

const DOES: [string, string, string][] = [
  ["🧠", "He learns you", "Your goals, your level, what you like and what hurts. The more you train, the better his picks."],
  ["🏋️", "He builds it for you", "Say \"30 minutes, arms, at home\" and your workout is ready. Same for a full week or a 6-month plan."],
  ["🔁", "He changes it on the spot", "Swap an exercise, add a warm-up, make a set heavier. Mid-workout too. Undo any time."],
  ["🍽", "He helps you eat right", "What to eat for your goal and your workouts, from foods you already eat. Real numbers only."],
  ["💬", "He keeps you going", "One quick nudge a day, never naggy. He remembers what you did and what's next."],
];

const BOTH: [string, string, string][] = [
  ["Find a workout", "Pick a curated workout, at the gym or at home", "Tells you what to do today"],
  ["Make a workout", "Build my own: pick an area, tap + on exercises", "Builds it from one sentence"],
  ["Plan ahead", "Repeat a workout for days, weeks or up to 6 months", "Plans weeks around your goal"],
  ["Food", "Log, scan and make your own meal plans", "Suggests what to eat for your goal and workout"],
  ["Progress", "Charts, bests, streaks and badges", "Explains it and moves you forward"],
];

function Body({ d }: { d: Data }) {
  const on = giddOn(d);
  const set = (v: boolean) => update((x) => { x.giddOn = v; });
  return (
    <>
      <div className="head"><BackButton label="Back" /><h1 className="title grow">Meet Giddit, your trainer</h1></div>

      <section className="card gidd-hero stack-sm">
        <span className="gidd-badge" aria-hidden><Sparkle size={26} /></span>
        <h2 className="h2" style={{ margin: 0 }}>Hey, I&apos;m Giddit.</h2>
        {/* Owner, Dec 12: "He's our personal trainer and guide if we need for this app." */}
        <p className="muted" style={{ margin: 0 }}>I&apos;m your personal trainer, and your guide to this app whenever you need one. Tell me what you want, I set it up, and you just show up.</p>
      </section>

      <section className="stack-sm" aria-label="What Giddit does">
        <h2 className="shelf-title">What he does</h2>
        <div className="card" style={{ gap: 0, padding: "2px 14px" }}>
          {DOES.map(([ic, t, s]) => (
            <div key={t} className="gidd-row"><span className="more-ic" aria-hidden><Em e={ic} /></span><span className="grow"><b style={{ display: "block" }}>{t}</b><span className="small muted">{s}</span></span></div>
          ))}
        </div>
      </section>

      <section className="stack-sm" aria-label="On your own or with Giddit">
        <h2 className="shelf-title">On your own vs. with Giddit</h2>
        <p className="small muted" style={{ margin: 0 }}>Everything works without him. He just does the work for you.</p>
        <div className="card gidd-table" style={{ gap: 0, padding: "4px 14px" }}>
          <div className="gidd-trow head"><span /><b>On your own</b><b>With Giddit</b></div>
          {BOTH.map(([t, own, gidd]) => (
            <div key={t} className="gidd-trow"><b>{t}</b><span className="small">{own}</span><span className="small">{gidd}</span></div>
          ))}
        </div>
      </section>

      {(d.giddFacts?.length ?? 0) > 0 && (
        // What Giddit remembers (round 24): everything you told him, in plain words. Tap × to make him forget it.
        <section className="card stack-sm" aria-label="What Giddit remembers">
          <b>What Giddit remembers about you</b>
          <span className="small muted">Only what you told him. Never shared with anyone.</span>
          <div className="chips">
            {d.giddFacts!.map((f) => (
              <button key={f.text} className="chip" aria-label={`Forget: ${f.text}`} onClick={() => update((dd) => { dd.giddFacts = (dd.giddFacts ?? []).filter((x) => x.text !== f.text); })}>{f.text} ✕</button>
            ))}
          </div>
        </section>
      )}

      <section className="card stack-sm" aria-label="Turn Giddit on or off">
        <GiddSwitch on={on} onChange={set} more={false} />
        <span className="small muted">Switch him off any time. Everything you made stays yours.</span>
      </section>

      {on
        ? <button className="btn primary block" onClick={() => openAssistant()}>Talk to Giddit</button>
        : <Link className="btn block" href="/workout">Find a workout myself</Link>}
      <span className="small muted" style={{ textAlign: "center" }}>Results come from showing up. Giddit isn&apos;t medical advice.</span>
    </>
  );
}
