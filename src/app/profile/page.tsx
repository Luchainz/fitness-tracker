"use client";

import { FoldChevron } from "@/components/Fold";

import { giddOn, helpList } from "@/lib/helpWith";
import { HelpWithPicker } from "@/components/HelpWith";
import { GiddSwitch } from "@/components/GiddSwitch";
import { LimitsPicker } from "@/components/LimitsPicker";
import { BodyFields, bodyVals, readBody } from "@/components/BodyFields";
import { setWeight } from "@/components/ProfileSheet";
import { latestLb } from "@/lib/nutrition";

import Link from "next/link";
import { PickField } from "@/components/FilterSheet";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { ModeToggle } from "@/components/Brand";
import { api } from "@/lib/api";
import { badges, streaks } from "@/lib/achievements";
import { removeLogin, signOut, useAccount } from "@/lib/account";
import { download, journalCsv, workoutsCsv } from "@/lib/export";
import { BackupRow } from "@/components/Backup";
import { disablePush, enablePush, pushState, type PushState } from "@/lib/push";
import { loadFriends, myProfile, saveProfile, type Me } from "@/lib/social";
import { resetAll, update } from "@/lib/store";
import { settingsOf } from "@/lib/theme";
import type { Data, Notify, Settings } from "@/lib/types";

// Profile + settings (3.22): the avatar on Home.
export default function ProfilePage() {
  return <Screen>{(d) => <Profile d={d} />}</Screen>;
}

const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
const RESTS = [45, 60, 90, 120, 180];
const NOTIFY: { k: keyof Notify; t: string; sub?: string }[] = [
  { k: "reminders", t: "Workout reminders", sub: "The morning of a planned workout" },
  { k: "sent", t: "Someone sent you a workout" },
  { k: "requests", t: "Friend requests" },
  { k: "cheers", t: "Cheers" },
  { k: "tips", t: "Tips and new workouts by email" },
];
const WHO = [
  { v: "me", t: "Only me" },
  { v: "friends", t: "Friends" },
  { v: "friends_coach", t: "Friends + coach" },
];

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? "on" : ""}`} onClick={() => onChange(!on)}><i /></button>;
}

function Row({ title, sub, children, href }: { title: string; sub?: ReactNode; children?: ReactNode; href?: string }) {
  const body = (
    <>
      <span className="grow"><span style={{ display: "block", fontWeight: 600 }}>{title}</span>{sub && <span className="small muted">{sub}</span>}</span>
      {children ?? (href ? <span className="link">›</span> : null)}
    </>
  );
  return href ? <Link href={href} className="list-row">{body}</Link> : <div className="list-row">{body}</div>;
}

function Profile({ d }: { d: Data }) {
  const a = useAccount();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [people, setPeople] = useState<{ friends: number; requests: number } | null>(null);
  const [push, setPush] = useState<PushState | null>(null);
  const [editName, setEditName] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState("");
  const [err, setErr] = useState("");
  const [customFrom, setCustomFrom] = useState(false);
  const st = settingsOf(d);
  const p = d.profile!;
  const name = p.firstName.trim() || "You";
  const admin = me?.role === "admin";

  useEffect(() => {
    if (!a.user) return;
    void myProfile().then(setMe);
    void loadFriends().then((f) => setPeople({ friends: f.friends.length, requests: f.incoming.length })).catch(() => {});
  }, [a.user]);
  useEffect(() => {
    void pushState().then(setPush);
  }, []);

  const setSettings = (fn: (s: Settings) => void) => update((x) => { const s = settingsOf(x); fn(s); x.settings = s; });
  const setProfile = (fn: (pr: NonNullable<Data["profile"]>) => void) => update((x) => { if (x.profile) fn(x.profile); });

  const sendAs = me?.send_as || p.firstName;
  const sendMode = customFrom ? "custom" : !me?.send_as || me.send_as === p.firstName ? "name" : me.send_as === `Coach ${p.firstName}` ? "coach" : "custom";
  const setSendAs = (v: string) => { setMe((m) => (m ? { ...m, send_as: v } : m)); void saveProfile({ send_as: v }); };

  const st0 = streaks(d);
  const earned = badges(d).filter((b) => b.earned).length;
  const done = Object.values(d.workouts).filter((w) => w.status === "completed").length;

  const deleteAccount = async () => {
    setErr("");
    if (a.user) {
      const r = await api("/api/account/delete", { confirm: "DELETE" });
      if (r.error) return setErr(r.error);
      await removeLogin().catch(() => {});
      await signOut().catch(() => {});
    }
    resetAll();
    router.replace("/welcome");
  };

  return (
    <>
      <div className="head"><BackButton href="/you#more" label="Back to You" /><h1 className="title grow">Settings</h1></div>
      {/* Settings is its own place (owner, Dec 15): who you are on top, then groups that start closed. */}

      {/* 1. Who you are */}
      <section className="card" style={{ alignItems: "center", textAlign: "center" }}>
        <span className="avatar" style={{ width: 64, height: 64, fontSize: 26 }}>{(p.firstName[0] ?? "?").toUpperCase()}</span>
        <span className="row" style={{ gap: 8 }}><b style={{ fontSize: 19 }}>{name}</b>{admin && <span className="tag green">ADMIN</span>}</span>
        <span className="small muted">{a.user?.email ?? "On this device only"}{a.user ? ` · ${admin ? "Admin" : "Member"}` : ""}</span>
        <div className="stats" style={{ width: "100%" }}>
          <Link href="/progress" className="stat"><span className="big-num">{done}</span><span className="label">Workouts</span></Link>
          <Link href="/achievements" className="stat"><span className="big-num">{st0.now}</span><span className="label">Day streak</span></Link>
          <Link href="/achievements" className="stat"><span className="big-num">{earned}</span><span className="label">Badges</span></Link>
        </div>
      </section>

      {/* About you (owner, Dec 15): height, weight and age together under the person, change one or all, one Save.
          Optional, so Giddit can tailor things. Weight is no longer a Home shortcut. */}
      <AboutYou d={d} />

      {!a.user && a.backend && (
        <Link href="/account" className="card featured">
          <b>Sign in or create an account</b>
          <span className="small muted">Keep your workouts on every device, add friends and send workouts. What&apos;s on this device comes with you.</span>
        </Link>
      )}

      <SettingsGroup k="training" title="Training" sub="Giddit, level, injuries">
      {/* Giddit Trainer on or off (owner, Dec 12). */}
      <section className="card stack-sm">
        <GiddSwitch on={giddOn(d)} onChange={(v) => update((x) => { x.giddOn = v; })} />
      </section>

      {/* 4. Training */}
      <section className="card" style={{ gap: 12 }}>
        <div className="field">
          <span style={{ fontWeight: 600 }}>My level</span>
          <div className="seg" style={{ alignSelf: "flex-start" }}>
            {LEVELS.map((l, i) => <button key={l} className={p.level === i ? "on" : ""} onClick={() => { setProfile((x) => { x.level = i as 0 | 1 | 2; }); update((x) => { x.track = (["new", "some", "exp"] as const)[i]; }); }}>{l}</button>)}
          </div>
          <span className="small muted">Sets the workouts you see, Giddit&apos;s suggestions and starting weights.</span>
        </div>
        <div className="between">
          <span><b>Help Giddit learn</b><span className="small muted" style={{ display: "block" }}>Shares anonymous patterns, like &ldquo;a beginner kept a 3-day plan for 6 weeks&rdquo;, so Giddit gets better for everyone. Never your name, weight, notes or anything that points to you. Nobody else ever sees your details.</span></span>
          <button role="switch" aria-checked={d.shareLearning !== false} aria-label="Help Giddit learn" className={`switch ${d.shareLearning !== false ? "on" : ""}`} onClick={() => update((x) => { x.shareLearning = x.shareLearning === false; })}><i /></button>
        </div>
        <div className="between">
          <span><b>Take the tour</b><span className="small muted" style={{ display: "block" }}>Swipe through every screen with pictures: what&apos;s there, what to tap, what to explore.</span></span>
          <Link className="btn small" href="/tour">Start</Link>
        </div>
        <div className="between">
          <span style={{ fontWeight: 600 }}>Units</span>
          <div className="seg"><button className="on">lb</button><button disabled title="Coming later">kg</button></div>
        </div>
        <div className="between">
          <span style={{ fontWeight: 600 }}>Week starts</span>
          <div className="seg">
            <button className={st.weekStart === "mon" ? "on" : ""} onClick={() => setSettings((s) => { s.weekStart = "mon"; })}>Mon</button>
            <button className={st.weekStart === "sun" ? "on" : ""} onClick={() => setSettings((s) => { s.weekStart = "sun"; })}>Sun</button>
          </div>
        </div>
        <div className="field">
          <PickField label="Suggested rest" value={[String(st.rest)]} options={RESTS.map((r) => [String(r), r < 60 ? `${r} sec` : r % 60 ? `${Math.floor(r / 60)} min ${r % 60} s` : `${r / 60} min`])}
            onChange={(v) => v[0] && setSettings((s) => { s.rest = Number(v[0]); })} />
          <span className="small muted">New exercises suggest this rest. Tap ⏱ on an exercise to time it.</span>
        </div>
        <div className="between">
          <span><b>Auto-start rest</b><span className="small muted" style={{ display: "block" }}>Start the rest timer after every set you check. Circuits and HIIT always do.</span></span>
          <Switch on={!!d.autoRest} label="Auto-start rest" onChange={(v) => update((x) => { x.autoRest = v; })} />
        </div>
        <div className="between">
          <span style={{ fontWeight: 600 }}>I&apos;m a</span>
          <div className="seg">
            {(["male", "female"] as const).map((b) => <button key={b} className={(d.mapBody ?? "male") === b ? "on" : ""} onClick={() => update((x) => { x.mapBody = b; })}>{b === "male" ? "Man" : "Woman"}</button>)}
          </div>
        </div>
      </section>

      {/* Injuries & limits (owner, Dec 12). */}
      <section className="card stack-sm">
        <span className="sec-label">Injuries &amp; limits</span>
        <span className="small muted">Tap anything you need to work around. Workouts picked for you will fit, and others show a heads up. Not medical advice.</span>
        <LimitsPicker on={d.limits ?? []} onChange={(v) => update((x) => { x.limits = v; })} />
      </section>

      </SettingsGroup>
      <SettingsGroup k="shows" title="What shows up" sub="Food, water, photos, tips">
      {/* Everything is optional (owner, Dec 12): pick what you want help with. */}
      <section className="card stack-sm">
        <span className="sec-label">What do you want help with?</span>
        <span className="small muted">Anything off disappears from the app and from Giddit&apos;s nudges.</span>
        <HelpWithPicker on={helpList(d)} onChange={(v) => update((x) => { x.helpWith = v; })} />
      </section>

      </SettingsGroup>
      <SettingsGroup k="look" title="Look" sub="Light or dark, app colour">
      {/* Look (Dec 12): Light / Gym Dark and the app colour, here in Settings with everything else. */}
      <section className="card stack-sm">
        <span className="sec-label">Look</span>
        <ModeToggle d={d} wide />
        <Link href="/theme" className="set-link"><span className="grow"><b style={{ display: "block" }}>App colour</b><span className="small muted">The colour the whole app uses</span></span><span aria-hidden>›</span></Link>
      </section>

      </SettingsGroup>
      <SettingsGroup k="account" title="Account & people" sub="Name, email, friends">
      {/* 3. Account */}
      <section className="card" style={{ gap: 0 }}>
        <span className="label" style={{ marginBottom: 4 }}>Account</span>
        {editName ? (
          <div className="stack-sm" style={{ padding: "10px 0" }}>
            <div className="row">
              <input className="input sm grow" aria-label="First name" value={p.firstName} onChange={(e) => setProfile((x) => { x.firstName = e.target.value.slice(0, 40); })} />
            </div>
            <button className="btn small primary" disabled={!p.firstName.trim()} onClick={() => setEditName(false)}>Done</button>
          </div>
        ) : (
          <Row title="Name" sub={name}><button className="link" onClick={() => setEditName(true)}>Edit</button></Row>
        )}
        {a.user && <Row title="Email" sub={a.user.email} />}
        {a.user && <Row title="Signed in with" sub={(me?.provider ?? a.user.app_metadata?.provider) === "google" ? "Google" : (me?.provider ?? a.user.app_metadata?.provider) === "apple" ? "Apple" : "Email and password"} />}
        <Row title="Birthday" sub="Optional, only for the Birthday badge">
          <input className="input sm" type="date" style={{ width: 150 }} aria-label="Birthday" value={p.birthday} onChange={(e) => setProfile((x) => { x.birthday = e.target.value; })} />
        </Row>
        {a.user && (
          <div className="stack-sm" style={{ padding: "10px 0", borderTop: "1px solid var(--divider)" }}>
            <span style={{ fontWeight: 600 }}>&ldquo;From&rdquo; name when I send</span>
            <div className="chips">
              <button className={`chip ${sendMode === "name" ? "on" : ""}`} onClick={() => { setCustomFrom(false); setSendAs(p.firstName); }}>{p.firstName || "My name"}</button>
              <button className={`chip ${sendMode === "coach" ? "on" : ""}`} onClick={() => { setCustomFrom(false); setSendAs(`Coach ${p.firstName}`); }}>Coach {p.firstName}</button>
              <button className={`chip ${sendMode === "custom" ? "on" : ""}`} onClick={() => setCustomFrom(true)}>Custom</button>
            </div>
            {sendMode === "custom" && (
              <input className="input sm" placeholder="e.g. Coach Dre" value={me?.send_as ?? ""} onChange={(e) => setSendAs(e.target.value.slice(0, 30))} onBlur={() => !me?.send_as?.trim() && (setCustomFrom(false), setSendAs(p.firstName))} aria-label="Custom From name" />
            )}
          </div>
        )}
      </section>

      {/* 2. People */}
      {a.user && (
        <section className="card" style={{ gap: 0 }}>
          <span className="label" style={{ marginBottom: 4 }}>People</span>
          <Row title="Friends" href="/friends" sub={people ? `${people.friends} friend${people.friends === 1 ? "" : "s"}${people.requests ? ` · ${people.requests} request${people.requests === 1 ? "" : "s"}` : ""}` : " "} />
          <Row title="Send a workout" href="/send" sub={`Sends as From ${sendAs}`} />
          <Row title="Monthly report" href="/report" />
        </section>
      )}
      {!a.user && (
        <section className="card" style={{ gap: 0 }}>
          <Row title="Monthly report" href="/report" />
        </section>
      )}

      </SettingsGroup>
      <SettingsGroup k="notify" title="Notifications" sub="What GIDDIT reminds you about">
      {/* 6. Notifications */}
      <section className="card" style={{ gap: 0 }}>
        {NOTIFY.map((n) => (
          <Row key={n.k} title={n.t} sub={n.sub}>
            <Switch label={n.t} on={n.k === "tips" ? p.tips : st.notify[n.k]} onChange={(v) => {
              if (n.k === "tips") setProfile((x) => { x.tips = v; });
              setSettings((s) => { s.notify[n.k] = v; });
            }} />
          </Row>
        ))}
        {a.user && push && (
          <div className="stack-sm" style={{ paddingTop: 10, borderTop: "1px solid var(--divider)" }}>
            {push === "on" ? (
              <span className="between"><span className="small accent">✓ Notifications on for this device</span><button className="link" onClick={async () => setPush(await disablePush())}>Turn off</button></span>
            ) : push === "off" ? (
              <button className="btn small" onClick={async () => setPush(await enablePush(a.user!.id))}>Turn on notifications on this device</button>
            ) : (
              <span className="small muted">
                {push === "denied" ? "Notifications are blocked for GIDDIT in this browser's settings."
                  : push === "unsupported" ? "This browser can't show notifications. On iPhone, add GIDDIT to your Home Screen first."
                  : "Phone notifications aren't switched on for GIDDIT yet."}
              </span>
            )}
          </div>
        )}
      </section>

      </SettingsGroup>
      <SettingsGroup k="privacy" title="Privacy & data" sub="Who sees what, downloads, backup">
      {/* 7. Privacy */}
      <section className="card">
        <Link className="link small" href="/privacy" style={{ alignSelf: "flex-start" }}>Read how GIDDIT uses your data ›</Link>
        {a.user && (
          <>
            <span style={{ fontWeight: 600 }}>Who can see my workouts</span>
            <div className="chips">
              {WHO.map((w) => (
                <button key={w.v} className={`chip ${(me?.who_sees ?? "friends") === w.v ? "on" : ""}`} onClick={() => { setMe((m) => (m ? { ...m, who_sees: w.v } : m)); void saveProfile({ who_sees: w.v }); }}>{w.t}</button>
              ))}
            </div>
          </>
        )}
        {a.user && (
          <div className="stack-sm" style={{ gap: 4 }}>
            <span style={{ fontWeight: 600 }}>What friends can see</span>
            {([["history", "Past workouts", "The last 90 days with your top lifts. Off: only this week."], ["badges", "Badges", "So you can compare and compete."], ["plans", "Plans", "What you've planned for the week ahead."]] as const).map(([k, t, sub]) => {
              const on = d.share?.[k] !== false;
              return (
                <div key={k} className="switch-row">
                  <span><b>{t}</b><span className="small muted" style={{ display: "block" }}>{sub}</span></span>
                  <button role="switch" aria-checked={on} aria-label={`Share ${t.toLowerCase()} with friends`} className={`switch ${on ? "on" : ""}`} onClick={() => update((x) => { x.share = { ...(x.share ?? {}), [k]: !on }; })}><i /></button>
                </div>
              );
            })}
          </div>
        )}
        <span className="small muted">Your journal and body weight are always private to you.</span>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn small" onClick={() => download(`giddit-workouts-${new Date().toISOString().slice(0, 10)}.csv`, workoutsCsv(d))}>Download my workouts</button>
          <button className="btn small ghost" onClick={() => download(`giddit-journal-${new Date().toISOString().slice(0, 10)}.csv`, journalCsv(d))}>Journal</button>
        </div>
        <span className="small faint">Spreadsheets open in Excel, Numbers or Google Sheets.</span>
        <b style={{ marginTop: 6 }}>Backup</b>
        <span className="small muted">One file with everything. Keep it safe, and use it to move to a new phone.</span>
        <BackupRow d={d} />
      </section>

      </SettingsGroup>
      {/* 8. Admin */}
      {admin && (
        <section className="card" style={{ gap: 0 }}>
          <Row title="Admin" sub="Users, invites and roles" href="/admin" />
        </section>
      )}

      {/* 9. Sign out / delete */}
      {a.user && <button className="btn ghost block" onClick={async () => { await signOut(); router.push("/"); }}>Sign out</button>}
      {deleting ? (
        <div className="confirm">
          <b>{a.user ? "Delete my account?" : "Erase everything on this device?"}</b>
          <span className="small">Goes: your workouts, journal, plans, goals and badges{a.user ? ", on every device" : ""}.{a.user ? " Stays: workouts you sent stay with the people you sent them to." : ""} This can&apos;t be undone.</span>
          <label className="field"><span className="small">Type DELETE to confirm</span>
            <input className="input sm" value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" />
          </label>
          {err && <span className="error">{err}</span>}
          <div className="row">
            <button className="btn small grow" onClick={() => { setDeleting(false); setTyped(""); }}>Keep it</button>
            <button className="btn small danger grow" disabled={typed !== "DELETE"} onClick={() => void deleteAccount()}>{a.user ? "Delete my account" : "Erase"}</button>
          </div>
        </div>
      ) : (
        <button className="link" style={{ alignSelf: "flex-start", color: "var(--danger-text)" }} onClick={() => setDeleting(true)}>{a.user ? "Delete my account…" : "Erase this device's data…"}</button>
      )}
    </>
  );
}

/** One Settings group (owner, Dec 15): a title and a short line; tap to open. Starts closed. */
function SettingsGroup({ k, title, sub, children }: { k: string; title: string; sub: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={`set-group ${open ? "open" : ""}`} aria-label={title} data-k={k}>
      <button className="set-group-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="grow"><b>{title}</b><span className="small muted">{sub}</span></span>
        <FoldChevron open={open} />
      </button>
      {open && <div className="set-group-body">{children}</div>}
    </section>
  );
}

function AboutYou({ d }: { d: Data }) {
  const p = d.profile!;
  const start = bodyVals(p.heightIn ?? d.foodGoal?.heightIn, latestLb(d), p.age);
  const [v, setV] = useState(start);
  const changed = JSON.stringify(v) !== JSON.stringify(start);
  const save = () => {
    const b = readBody(v);
    if (b.lb && b.lb !== latestLb(d)) setWeight(b.lb);
    update((x) => { if (!x.profile) return; if (b.heightIn) x.profile.heightIn = b.heightIn; else delete x.profile.heightIn; if (b.age) x.profile.age = b.age; else delete x.profile.age; });
  };
  return (
    <section className="card stack-sm">
      <span><b>About you</b><span className="small muted" style={{ display: "block" }}>Optional. Helps Giddit pick starting weights, meal sizes and workouts. Only you see it.</span></span>
      <BodyFields v={v} onChange={setV} />
      {changed && <button className="btn small primary" style={{ alignSelf: "flex-start" }} onClick={save}>Save</button>}
    </section>
  );
}
