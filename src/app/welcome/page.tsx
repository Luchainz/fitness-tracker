"use client";

import { HELP, helpList, type Help } from "@/lib/helpWith";
import { HelpWithPicker } from "@/components/HelpWith";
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
const ENJOYS = ["Lifting", "HIIT", "Pilates", "Yoga + stretch", "Boxing", "Cardio", "Not sure yet"];

export default function Welcome() {
  return <Screen tabs={false} needsProfile={false}>{(d) => <WelcomeSteps existing={d.profile} />}</Screen>;
}

function WelcomeSteps({ existing }: { existing: Profile | null }) {
  const router = useRouter();
  const [step, setStep] = useState(existing ? 4 : 1);
  const [erasing, setErasing] = useState(false);
  const trySample = () => { update(() => sampleData(first.trim() || "Alex")); router.push("/"); };
  const [first, setFirst] = useState(existing?.firstName ?? "");
  const [last, setLast] = useState(existing?.lastName ?? "");
  const [birthday, setBirthday] = useState(existing?.birthday ?? "");
  const [tips, setTips] = useState(existing?.tips ?? false);
  const [agreed, setAgreed] = useState(!!existing);
  const [often, setOften] = useState<Profile["workoutsAWeek"] | null>(existing?.workoutsAWeek ?? null);
  const [goals, setGoals] = useState<string[]>(existing?.goals ?? []);
  const [enjoys, setEnjoys] = useState<string[]>(existing?.enjoys ?? []);
  const [help, setHelp] = useState<Help[]>(() => (existing ? helpList(getData()) : HELP.map((h) => h.k)));
  const [body, setBody] = useState<"male" | "female" | null>(() => (existing ? getData().mapBody ?? "male" : null));

  const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const finish = () => {
    const o = OFTEN.find((x) => x.v === often) ?? OFTEN[0];
    update((d) => {
      d.profile = {
        firstName: first.trim(), lastName: last.trim(), birthday, tips, workoutsAWeek: o.v, level: o.level,
        goals, enjoys, createdAt: d.profile?.createdAt ?? Date.now(),
      };
      d.mapBody = body ?? "male";
      d.track = o.t;
      d.helpWith = help;
    });
    setStep(4);
  };

  const ready = step === 1 ? first.trim().length > 0 && agreed && !!body : step === 2 ? !!often : true;

  return (
    <>
      <div className="between">
        {step > 1 && step < 4 ? (
          <button className="icon-btn" aria-label="Back" onClick={() => setStep(step - 1)}><ChevronLeft /></button>
        ) : (
          <Logo />
        )}
        {step < 4 && <span className="label">{step} of 3</span>}
      </div>
      {step < 4 && (
        <div style={{ height: 4, background: "var(--surface-2)", borderRadius: 4 }}>
          <div style={{ width: `${(step / 3) * 100}%`, height: "100%", background: "var(--accent-fill)", borderRadius: 4 }} />
        </div>
      )}

      {step === 1 && (
        <>
          <h1 className="title">A bit about you</h1>
          <p className="muted" style={{ margin: 0 }}>Train, track and look back on every workout. Everything stays on this device for now.</p>
          <label className="field"><span className="label">First name</span>
            <input className="input" value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" /></label>
          <div className="field" role="group" aria-label="Show exercises on">
            <span className="label">Show exercises on a</span>
            <div className="seg browse-seg">
              {(["male", "female"] as const).map((b) => (
                <button key={b} className={body === b ? "on" : ""} aria-pressed={body === b} onClick={() => setBody(b)}>{b === "male" ? "Man's body" : "Woman's body"}</button>
              ))}
            </div>
            <span className="small muted">The muscle maps match it. Change it any time in Profile.</span>
          </div>
          <label className="field"><span className="label">Last name · optional</span>
            <input className="input" value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" /></label>
          <label className="field"><span className="label">Birthday · optional</span>
            <input className="input" type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} />
            <span className="small muted">Only used for a birthday badge.</span></label>
          <label className="row"><input type="checkbox" checked={tips} onChange={(e) => setTips(e.target.checked)} />
            <span>Email me tips and new programs</span></label>
          <label className="row"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I agree to the Terms and <Link className="link" href="/privacy">Privacy Policy</Link></span></label>
          <button className="link small" style={{ alignSelf: "flex-start" }} onClick={trySample}>Just looking? Try it with sample data</button>
        </>
      )}

      {step === 2 && (
        <>
          <h1 className="title">Where are you starting?</h1>
          <p className="muted" style={{ margin: 0 }}>You can change this any time.</p>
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

      {step === 3 && (
        <>
          <h1 className="title">What do you want most?</h1>
          <div className="chips">
            {GOALS.map((g) => (
              <button key={g} className={`chip ${goals.includes(g) ? "on" : ""}`} aria-pressed={goals.includes(g)} onClick={() => toggle(goals, setGoals, g)}>{g}</button>
            ))}
          </div>
          <h2 className="h2">What do you want help with?</h2>
          <p className="small muted" style={{ margin: 0 }}>All optional. Turn off anything you don&apos;t care about. Change it any time in Settings.</p>
          <HelpWithPicker on={help} onChange={setHelp} />
          <h2 className="h2">What do you enjoy?</h2>
          <div className="chips">
            {ENJOYS.map((g) => (
              <button key={g} className={`chip ${enjoys.includes(g) ? "on" : ""}`} aria-pressed={enjoys.includes(g)} onClick={() => toggle(enjoys, setEnjoys, g)}>{g}</button>
            ))}
          </div>
        </>
      )}

      {step === 4 && (
        <>
          <h1 className="title">You&apos;re all set{first ? `, ${first}` : ""}!</h1>
          <p className="muted" style={{ margin: 0 }}>I&apos;m Gid, your trainer. Want me to build your first workout, or would you rather look around first?</p>
          <Link className="btn primary block" href={`/train?ask=${encodeURIComponent("Build my first workout. Ask me what I want to work on and how long I've got.")}`}>Build my first workout with Gid</Link>
          <Link className="btn block" href="/workout">I&apos;ll pick one myself</Link>
          {goals.includes("Learn the basics") && <Link className="btn block" href="/learn">Start with 7 short lessons</Link>}
          <Link className="btn ghost block" href="/">Go to Home</Link>
          {existing && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => setStep(1)}>Change my answers</button>}
          {existing && (erasing ? (
            <div className="confirm">
              <span className="small">Erase everything on this device (workouts, journal, goals, routines)? You can&apos;t undo this.</span>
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

      {step < 4 && (
        <div className="bottombar">
          <button
            className="btn primary block"
            disabled={!ready}
            onClick={() => (step === 3 ? finish() : setStep(step + 1))}
          >
            {step === 3 ? (goals.length || enjoys.length ? "Finish" : "Skip and finish") : "Continue"}
          </button>
        </div>
      )}
    </>
  );
}
