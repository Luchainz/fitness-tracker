"use client";

import { HELP, giddOn, helpList, type Help } from "@/lib/helpWith";
import { todaysPick } from "@/lib/library";
import { todayKey } from "@/lib/dates";
import { HelpWithPicker } from "@/components/HelpWith";
import { LimitsPicker } from "@/components/LimitsPicker";
import { BodyFields, bodyEmpty, bodyVals, readBody } from "@/components/BodyFields";
import { setWeight } from "@/components/ProfileSheet";
import { latestLb } from "@/lib/nutrition";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo, Screen } from "@/components/Chrome";
import { ChevronLeft } from "@/components/Icons";
import { sampleData } from "@/lib/sample";
import { getData, resetAll, update } from "@/lib/store";
import type { Profile } from "@/lib/types";

// Welcome after sign-up (3.21). Until sign-in exists (backend stage), the email-code step is skipped and the
// answers are saved on this device.
// Same three starting points as Workouts (owner, Dec 12), so nobody is asked twice.
const OFTEN: { v: Profile["workoutsAWeek"]; t: "new" | "some" | "exp"; title: string; line: string; level: Profile["level"] }[] = [
  { v: "0-1", t: "new", title: "I'm brand new", line: "Not sure what I'm doing yet. Show me the basics.", level: 0 },
  { v: "2-4", t: "some", title: "I've got some experience", line: "I know a little. Still learning.", level: 1 },
  { v: "5+", t: "exp", title: "I know what I'm doing", line: "I got this. Give me real work.", level: 2 },
];
const GOALS = ["Build muscle", "Lose fat", "Get stronger", "Tone up", "Move more", "Learn the basics"];
const STEPS = 4;
const DONE = 5;
const ENJOYS = ["Lifting", "HIIT", "Pilates", "Yoga + stretch", "Boxing", "Cardio", "Plyometrics", "Seated", "Not sure yet"];

export default function Welcome() {
  return <Screen tabs={false} needsProfile={false}>{(d) => <WelcomeSteps existing={d.profile} />}</Screen>;
}

function WelcomeSteps({ existing }: { existing: Profile | null }) {
  const router = useRouter();
  const [step, setStep] = useState(existing ? DONE : 1);
  const [erasing, setErasing] = useState(false);
  const trySample = () => { update(() => sampleData(first.trim() || "Alex")); router.push("/"); };
  const [first, setFirst] = useState(existing?.firstName ?? "");
  const [agreed, setAgreed] = useState(!!existing);
  const [often, setOften] = useState<Profile["workoutsAWeek"] | null>(existing?.workoutsAWeek ?? null);
  const [goals, setGoals] = useState<string[]>(existing?.goals ?? []);
  const [enjoys, setEnjoys] = useState<string[]>(existing?.enjoys ?? []);
  const [help, setHelp] = useState<Help[]>(() => (existing ? helpList(getData()) : HELP.map((h) => h.k)));
  const [helpOpen, setHelpOpen] = useState(false);
  const [limits, setLimits] = useState<string[]>(() => (existing ? getData().limits ?? [] : []));
  const [body, setBody] = useState<"male" | "female" | null>(() => (existing ? getData().mapBody ?? "male" : null));
  const [bv, setBv] = useState(() => bodyVals(existing?.heightIn, existing ? latestLb(getData()) : null, existing?.age));

  const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const finish = () => {
    const o = OFTEN.find((x) => x.v === often) ?? OFTEN[0];
    const b = readBody(bv);
    if (b.lb && b.lb !== latestLb(getData())) setWeight(b.lb);
    update((d) => {
      d.profile = {
        firstName: first.trim(), lastName: "", birthday: existing?.birthday ?? "", tips: existing?.tips ?? false,
        workoutsAWeek: o.v, level: o.level, goals, enjoys, createdAt: d.profile?.createdAt ?? Date.now(),
        ...(b.heightIn ? { heightIn: b.heightIn } : {}), ...(b.age ? { age: b.age } : {}),
      };
      d.mapBody = body ?? "male";
      d.track = o.t;
      d.helpWith = help;
      d.limits = limits;
    });
    setStep(DONE);
  };

  const ready = step === 1 ? first.trim().length > 0 && agreed && !!body : step === 3 ? !!often : true;
  const pick = step === DONE ? todaysPick(getData(), todayKey()) : null;

  return (
    <>
      <div className="between">
        {step > 1 && step < DONE ? (
          <button className="icon-btn" aria-label="Back" onClick={() => setStep(step - 1)}><ChevronLeft /></button>
        ) : (
          <Logo />
        )}
        {step < DONE && <span className="label">{step} of {STEPS}</span>}
      </div>
      {step < DONE && (
        <div style={{ height: 4, background: "var(--surface-2)", borderRadius: 4 }}>
          <div style={{ width: `${(step / STEPS) * 100}%`, height: "100%", background: "var(--accent-fill)", borderRadius: 4 }} />
        </div>
      )}

      {/* Step 1 (owner, Dec 12): just hello, your first name and man or woman. Muscle pictures follow it quietly. */}
      {step === 1 && (
        <>
          <h1 className="title">Hey there 👋</h1>
          <p className="muted" style={{ margin: 0 }}>Let&apos;s get you set up. It takes 30 seconds.</p>
          <label className="field"><span className="label">What should we call you?</span>
            <input className="input" value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" placeholder="First name" /></label>
          <div className="field" role="group" aria-label="I'm a">
            <span className="label">I&apos;m a</span>
            <div className="seg browse-seg">
              {(["male", "female"] as const).map((b) => (
                <button key={b} className={body === b ? "on" : ""} aria-pressed={body === b} onClick={() => setBody(b)}>{b === "male" ? "Man" : "Woman"}</button>
              ))}
            </div>
          </div>
          <label className="row" style={{ marginTop: 6 }}><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I agree to the Terms and <Link className="link" href="/privacy">Privacy Policy</Link></span></label>
          <button className="link small" style={{ alignSelf: "flex-start" }} onClick={trySample}>Just looking? Try it with sample data</button>
        </>
      )}

      {/* Step 2 (owner, Dec 15): height, weight and age, all optional, so Giddit can tailor things to you. */}
      {step === 2 && (
        <>
          <h1 className="title">A little about you</h1>
          <p className="muted" style={{ margin: 0 }}>Optional. Helps Giddit pick starting weights, meal sizes and workouts that fit. Only you see it.</p>
          <BodyFields v={bv} onChange={setBv} />
        </>
      )}

      {step === 3 && (
        <>
          <h1 className="title">Where are you starting{first.trim() ? `, ${first.trim()}` : ""}?</h1>
          <p className="muted" style={{ margin: 0 }}>No wrong answer. Change it any time.</p>
          <div className="stack">
            {OFTEN.map((o) => (
              <button key={o.v} className="card" style={{ border: often === o.v ? "1px solid var(--accent)" : "1px solid transparent", textAlign: "left" }} onClick={() => setOften(o.v)} aria-pressed={often === o.v}>
                <span className="card-title">{o.title}</span>
                <span className="muted">{o.line}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* Step 3: two quick tap questions, so Home has a real pick for you right away. What shows up stays folded. */}
      {step === 4 && (
        <>
          <h1 className="title">What are you after?</h1>
          <p className="muted" style={{ margin: 0 }}>Tap all that fit. We&apos;ll pick your first workout from this.</p>
          <span className="label">Your goal</span>
          <div className="chips">
            {GOALS.map((g) => (
              <button key={g} className={`chip ${goals.includes(g) ? "on" : ""}`} aria-pressed={goals.includes(g)} onClick={() => toggle(goals, setGoals, g)}>{g}</button>
            ))}
          </div>
          <span className="label" style={{ marginTop: 8 }}>You like</span>
          <div className="chips">
            {ENJOYS.map((g) => (
              <button key={g} className={`chip ${enjoys.includes(g) ? "on" : ""}`} aria-pressed={enjoys.includes(g)} onClick={() => toggle(enjoys, setEnjoys, g)}>{g}</button>
            ))}
          </div>
          <span className="label" style={{ marginTop: 8 }}>Anything to work around? · optional</span>
          <LimitsPicker on={limits} onChange={setLimits} />
          <button className="wel-fold" style={{ marginTop: 10 }} onClick={() => setHelpOpen(!helpOpen)} aria-expanded={helpOpen}>
            <span className="grow" style={{ textAlign: "left" }}><b>What shows up</b><span className="small muted" style={{ display: "block" }}>{help.length === HELP.length ? "Food, water, photos and tips are all on" : `${help.length} of ${HELP.length} on`}</span></span>
            <span className="wel-pm" aria-hidden>{helpOpen ? "−" : "+"}</span>
          </button>
          {helpOpen && <HelpWithPicker on={help} onChange={setHelp} />}
        </>
      )}

      {step === DONE && (
        <>
          <h1 className="title">You&apos;re all set{first ? `, ${first}` : ""}!</h1>
          {pick && (
            <Link href={`/workout/browse/${pick.key}`} className="card first-pick">
              <span className="sec-label">Your first workout</span>
              <b className="card-title">{pick.name}</b>
              <span className="small muted">{pick.focus}</span>
              <span className="btn primary small" style={{ alignSelf: "flex-start", marginTop: 6 }}>Let&apos;s go ›</span>
            </Link>
          )}
          {giddOn(getData()) && <Link className="btn block" href={`/train?ask=${encodeURIComponent("Build my first workout. Ask me what I want to work on and how long I've got.")}`}>Have Giddit build a different one</Link>}
          <Link className="btn ghost block" href="/">Go to Home</Link>
          {/* The tour (owner, Dec 15): offered right here, so everyone knows what the app can do. Always in Settings too. */}
          <Link className="card tour-offer" href="/tour">
            <span className="sec-label">Quick tour · 15 pictures, about a minute</span>
            <b>See everything GIDDIT can do</b>
            <span className="small muted">Your quick icons, curated workouts, building your own, extending it, the warm-up, your journal and more. Swipe through, or skip it. It's always in Settings.</span>
          </Link>
          {existing && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => setStep(1)}>Change my answers</button>}
          {existing && (erasing ? (
            <div className="confirm">
              <span className="small">Erase everything on this device (workouts, journal, goals, your own workouts and plans)? You can&apos;t undo this.</span>
              <div className="row">
                <button className="btn small grow" onClick={() => setErasing(false)}>Keep it</button>
                <button className="btn small danger grow" onClick={() => { resetAll(); setErasing(false); setStep(1); setFirst(""); }}>Yes, erase</button>
              </div>
            </div>
          ) : (
            <button className="link" style={{ alignSelf: "flex-start", color: "var(--danger-text)" }} onClick={() => setErasing(true)}>Start fresh…</button>
          ))}
        </>
      )}

      {step < DONE && (
        <div className="bottombar">
          <button
            className="btn primary block"
            disabled={!ready}
            onClick={() => (step === STEPS ? finish() : setStep(step + 1))}
          >
            {step === STEPS ? "Finish" : (step === 4 && !goals.length && !enjoys.length) || (step === 2 && bodyEmpty(bv)) ? "Skip" : "Continue"}
          </button>
        </div>
      )}
    </>
  );
}
