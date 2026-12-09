"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BackButton, Logo, Screen } from "@/components/Chrome";
import { sendReset, setPassword, signIn, signInWithGoogle, signOut, signUp, useAccount } from "@/lib/account";
import { myProfile, saveProfile } from "@/lib/social";
import type { Data } from "@/lib/types";

// Sign in / Create account (3.15), and once signed in: the account, sync, privacy and sign out.
export default function AccountPage() {
  return (
    <Screen tabs={false} needsProfile={false}>
      {(d) => (
        <Suspense>
          <Account d={d} />
        </Suspense>
      )}
    </Screen>
  );
}

const looksLikeEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

function Account({ d }: { d: Data }) {
  const a = useAccount();
  const [reset, setReset] = useState(false);
  useEffect(() => {
    if (location.search.includes("reset=1") || location.hash.includes("type=recovery")) setReset(true);
  }, []);
  if (!a.ready) return <div aria-busy="true" />;
  if (!a.backend)
    return (
      <>
        <div className="head"><BackButton /><h1 className="title grow">Account</h1></div>
        <p className="muted">Accounts aren&apos;t switched on in this copy of the app. Everything stays on this device.</p>
      </>
    );
  if (a.user && reset) return <NewPassword done={() => setReset(false)} />;
  if (a.user) return <SignedIn d={d} email={a.user.email ?? ""} sync={a.sync} />;
  return <SignInForm hasProfile={!!d.profile} />;
}

function SignInForm({ hasProfile }: { hasProfile: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<"in" | "new" | "forgot">("new");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<"" | "confirm" | "reset">("");

  const emailBad = tried && !looksLikeEmail(email);
  const pwBad = tried && tab !== "forgot" && pw.length < 8;
  const nameBad = tried && tab === "new" && !name.trim();

  const go = async () => {
    setTried(true);
    setErr("");
    if (!looksLikeEmail(email) || (tab !== "forgot" && pw.length < 8) || (tab === "new" && !name.trim())) return;
    setBusy(true);
    try {
      if (tab === "forgot") {
        const { error } = await sendReset(email.trim());
        if (error) throw error;
        setDone("reset");
      } else if (tab === "new") {
        const { data, error } = await signUp(name, email.trim(), pw);
        if (error) throw error;
        if (data.session) router.push(hasProfile ? "/" : "/welcome");
        else setDone("confirm");
      } else {
        const { error } = await signIn(email.trim(), pw);
        if (error) throw error;
        router.push(hasProfile ? "/" : "/welcome");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <>
        <Logo />
        <div className="card featured">
          <h1 className="h2">Check your email</h1>
          <p className="muted" style={{ margin: 0 }}>
            {done === "confirm" ? <>We sent a link to <b>{email}</b>. Tap it to confirm your email and finish setting up.</> : <>We sent a link to <b>{email}</b> to reset your password.</>}
          </p>
        </div>
        <button className="link" onClick={() => setDone("")}>Use a different email</button>
      </>
    );

  return (
    <>
      <div className="between"><BackButton /><span /></div>
      <Logo />
      <p className="muted" style={{ margin: 0 }}>Train, track and share your workouts.</p>
      {tab !== "forgot" && (
        <div className="seg" role="tablist" style={{ alignSelf: "flex-start" }}>
          <button role="tab" aria-selected={tab === "in"} className={tab === "in" ? "on" : ""} onClick={() => setTab("in")}>Sign in</button>
          <button role="tab" aria-selected={tab === "new"} className={tab === "new" ? "on" : ""} onClick={() => setTab("new")}>Create account</button>
        </div>
      )}
      {tab !== "forgot" && (
        <>
          <button className="btn block" style={{ background: "#fff", color: "#1f1f1f" }} onClick={() => void signInWithGoogle()}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
            Continue with Google
          </button>
          <div className="between small faint"><hr style={{ flex: 1, borderColor: "var(--divider)" }} /><span style={{ padding: "0 10px" }}>or with email</span><hr style={{ flex: 1, borderColor: "var(--divider)" }} /></div>
        </>
      )}
      {tab === "forgot" && <h1 className="title">Reset your password</h1>}
      {tab === "new" && (
        <label className="field"><span className="label">Name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          {nameBad && <span className="error">Add your name</span>}
        </label>
      )}
      <label className="field"><span className="label">Email</span>
        <input className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {emailBad && <span className="error">That doesn&apos;t look like an email</span>}
      </label>
      {tab !== "forgot" && (
        <label className="field"><span className="between"><span className="label">Password</span><button type="button" className="link" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></span>
          <input className="input" type={show ? "text" : "password"} autoComplete={tab === "new" ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void go()} />
          {pwBad && <span className="error">At least 8 characters</span>}
        </label>
      )}
      {tab === "in" && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => setTab("forgot")}>Forgot password?</button>}
      {err && <p className="error" role="alert" style={{ margin: 0 }}>{err}</p>}
      <button className="btn primary block" disabled={busy} onClick={() => void go()}>
        {busy ? "One moment…" : tab === "forgot" ? "Send me a link" : tab === "new" ? "Create account" : "Sign in"}
      </button>
      {tab === "forgot" && <button className="link" onClick={() => setTab("in")}>Back to sign in</button>}
      <p className="small faint" style={{ margin: 0 }}>
        {hasProfile ? "What's on this device joins your account when you sign in." : "Signing in brings back your workouts from your other devices."}
      </p>
    </>
  );
}

function NewPassword({ done }: { done: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  return (
    <>
      <Logo />
      <h1 className="title">Pick a new password</h1>
      <input className="input" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      {err && <span className="error">{err}</span>}
      <button className="btn primary block" onClick={async () => {
        if (pw.length < 8) return setErr("At least 8 characters");
        const { error } = await setPassword(pw);
        if (error) setErr(error.message);
        else done();
      }}>Save password</button>
    </>
  );
}

const WHO = [
  { v: "me", t: "Only me" },
  { v: "friends", t: "Friends" },
  { v: "friends_coach", t: "Friends + coaches" },
];

function SignedIn({ d, email, sync }: { d: Data; email: string; sync: string }) {
  const router = useRouter();
  const [who, setWho] = useState("friends");
  useEffect(() => {
    void myProfile().then((p) => p && setWho(p.who_sees));
  }, []);
  const name = `${d.profile?.firstName ?? ""} ${d.profile?.lastName ?? ""}`.trim();
  return (
    <>
      <div className="head"><BackButton /><h1 className="title grow">Account</h1></div>
      <div className="card">
        <b>{name || "Signed in"}</b>
        <span className="small muted">{email}</span>
        <span className="small" style={{ color: sync === "error" ? "var(--danger-text)" : "var(--text-muted)" }}>
          {sync === "syncing" ? "Saving to your account…" : sync === "error" ? "Couldn't reach your account. We'll try again." : "✓ Saved to your account, on every device you sign in on"}
        </span>
      </div>
      {!d.profile && <Link className="btn primary block" href="/welcome">Set up in 1 minute ›</Link>}
      <div className="stack-sm">
        <Link href="/friends" className="card between" style={{ flexDirection: "row" }}><b>Friends</b><span className="link">›</span></Link>
        <Link href="/send" className="card between" style={{ flexDirection: "row" }}><b>Send a workout</b><span className="link">›</span></Link>
        <Link href="/welcome" className="card between" style={{ flexDirection: "row" }}><b>My details</b><span className="link">›</span></Link>
      </div>
      <section className="card">
        <span className="label">Privacy · who sees my workouts</span>
        <div className="chips">
          {WHO.map((w) => (
            <button key={w.v} className={`chip ${who === w.v ? "on" : ""}`} onClick={() => { setWho(w.v); void saveProfile({ who_sees: w.v }); }}>{w.t}</button>
          ))}
        </div>
        <span className="small muted">Friends see workouts you finish, badges and programs. Never your journal or weight.</span>
      </section>
      <button className="btn ghost block" onClick={async () => { await signOut(); router.push("/"); }}>Sign out</button>
      <p className="small faint" style={{ margin: 0 }}>Signing out keeps this device&apos;s copy. Your account keeps everything too.</p>
    </>
  );
}
