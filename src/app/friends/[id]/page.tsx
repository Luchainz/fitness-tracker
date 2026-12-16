"use client";

// A friend's page (owner, Dec 10): tap a friend to see their week, their recent workouts with the numbers, what they
// plan, the badges they've earned, and a friendly "you vs them" this month. Each person chooses what they share
// (Profile → Privacy): past workouts, badges, plans. Nothing from the journal or body weight is ever shared.
import { Em } from "@/components/LineIcons";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { Avatar, NeedAccount } from "@/components/NeedAccount";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { badges, streaks } from "@/lib/achievements";
import { cheer, friendPage, fullName, loadFriends, removeFriend, type Activity, type Person } from "@/lib/social";
import type { Data } from "@/lib/types";

export default function FriendPage() {
  return (
    <Screen>
      {(d) => <NeedAccount title="Friend" why="Friends need an account so you can see each other.">{(me) => <Body d={d} me={me} />}</NeedAccount>}
    </Screen>
  );
}

const ICON: Record<Activity["kind"], string> = { workout: "💪", badge: "🏅", program: "🗓", record: "🏆", plan: "📅" };

function Body({ d, me }: { d: Data; me: string }) {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [st, setSt] = useState<{ person: Person | null; acts: Activity[]; isFriend: boolean } | null>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    void (async () => {
      const [{ person, acts }, f] = await Promise.all([friendPage(id), loadFriends()]);
      setSt({ person, acts, isFriend: f.friends.some((x) => x.id === id) });
    })();
  }, [id]);

  if (!st) return <span className="small muted">Loading…</span>;
  const p = st.person;
  if (!p || !st.isFriend) {
    return (
      <>
        <div className="head"><BackButton href="/friends" /><h1 className="title grow">Friend</h1></div>
        <span className="muted">Only friends can see each other&apos;s workouts. <Link className="link" href="/friends">Back to Friends ›</Link></span>
      </>
    );
  }
  const today = todayKey();
  const name = p.first_name || fullName(p);
  const workouts = st.acts.filter((a) => a.kind === "workout");
  const plans = st.acts.filter((a) => a.kind === "plan" && a.day >= today).sort((a, b) => a.day.localeCompare(b.day));
  const earned = st.acts.filter((a) => a.kind === "badge");
  const started = st.acts.filter((a) => a.kind === "program");

  // This week, Monday to Sunday: which days they trained.
  const mon = addDays(today, -((new Date(`${today}T12:00:00`).getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const trained = new Set(workouts.map((w) => w.day));

  // You vs them, this month (friendly).
  const month = today.slice(0, 7);
  const mine = Object.values(d.workouts).filter((w) => w.status === "completed" && w.date.startsWith(month)).length;
  const theirs = workouts.filter((w) => w.day.startsWith(month)).length;
  const myStreak = streaks(d).now;
  const myBadges = badges(d).filter((b) => b.earned).length;

  const toggleCheer = async (a: Activity) => {
    const on = !a.cheers.includes(me);
    await cheer(a.id, on, a.user_id);
    setSt((s) => s && ({ ...s, acts: s.acts.map((x) => (x.id === a.id ? { ...x, cheers: on ? [...x.cheers, me] : x.cheers.filter((c) => c !== me) } : x)) }));
  };

  return (
    <>
      <div className="head"><BackButton href="/friends" /><span className="grow" /></div>

      <section className="friend-hero" style={{ "--fc": p.color } as React.CSSProperties}>
        <Avatar name={fullName(p)} color={p.color} size={72} />
        <h1 className="title" style={{ margin: 0 }}>{fullName(p)}</h1>
        <span className="small muted">{p.last_active ? `Active ${shortDate(p.last_active.slice(0, 10))}` : "On GIDDIT"}{p.streak ? ` · ${p.streak}-day streak` : ""}</span>
        <div className="friend-week" aria-label="This week">
          {week.map((k, i) => (
            <span key={k} className={`fw-day ${trained.has(k) ? "done" : ""} ${k === today ? "today" : ""}`} aria-label={`${shortDate(k)}${trained.has(k) ? ", trained" : ""}`}>
              <small>{"MTWTFSS"[i]}</small><i />
            </span>
          ))}
        </div>
      </section>

      {/* Friendly competition */}
      <section className="card vs-card" aria-label="You and them this month">
        <span className="label">This month</span>
        <div className="vs-grid">
          <span />
          <b className="vs-who">You</b>
          <b className="vs-who">{name}</b>
          {([["Workouts", mine, theirs], ["Streak", myStreak, p.streak ?? 0], ["Badges", myBadges, earned.length]] as const).map(([k, a, b]) => (
            <Row key={k} label={k} a={a} b={b} />
          ))}
        </div>
        <span className="small faint">Friendly numbers only: from what each of you shares.</span>
      </section>

      {plans.length > 0 && (
        <section className="stack-sm">
          <span className="label">Coming up</span>
          {plans.slice(0, 3).map((a) => (
            <div key={a.id} className="card friend-act"><span aria-hidden>{ICON.plan}</span><span className="grow"><b>{a.title}</b><span className="small muted" style={{ display: "block" }}>{a.day === today ? "Today" : shortDate(a.day)} · {a.detail}</span></span></div>
          ))}
        </section>
      )}

      <section className="stack-sm">
        <span className="label">Workouts</span>
        {workouts.length === 0 && <span className="small muted">{name} hasn&apos;t shared a workout yet.</span>}
        {workouts.slice(0, 20).map((a) => {
          const on = a.cheers.includes(me);
          const [count, ...nums] = a.detail.split(" · ");
          return (
            <div key={a.id} className="card friend-act">
              <span aria-hidden>{ICON.workout}</span>
              <span className="grow" style={{ minWidth: 0 }}>
                <b>{a.title}</b>
                <span className="small muted" style={{ display: "block" }}>{a.day === today ? "Today" : shortDate(a.day)} · {count}</span>
                {nums.length > 0 && <span className="small num friend-nums">{nums.join(" · ")}</span>}
              </span>
              <button className={`chip sm ${on ? "on" : ""}`} aria-pressed={on} aria-label={on ? "Take back cheer" : `Cheer ${name}`} onClick={() => toggleCheer(a)}><Em e="👏" size={16} /> {a.cheers.length || ""}</button>
            </div>
          );
        })}
      </section>

      {(earned.length > 0 || started.length > 0) && (
        <section className="stack-sm">
          <span className="label">Badges & programs</span>
          <div className="badge-row">
            {[...earned, ...started].map((a) => (
              <span key={a.id} className="badge-chip" title={a.detail}><span aria-hidden><Em e={ICON[a.kind]} size={15} /></span> {a.title}</span>
            ))}
          </div>
        </section>
      )}

      <div className="row" style={{ gap: 8 }}>
        <Link className="btn primary grow" href={`/send?to=${p.id}`}>Send a workout</Link>
        <Link className="btn grow" href={`/workout/new?with=${p.id}&wname=${encodeURIComponent(name)}&wcolor=${encodeURIComponent(p.color)}`}>Train together</Link>
      </div>
      {confirm ? (
        <div className="confirm">
          <span className="small">Remove {name}? Workouts you already did stay in both histories.</span>
          <div className="row"><button className="btn small grow" onClick={() => setConfirm(false)}>Keep</button><button className="btn small danger grow" onClick={async () => { await removeFriend(p.id); router.replace("/friends"); }}>Remove</button></div>
        </div>
      ) : (
        <button className="link" style={{ alignSelf: "center", color: "var(--danger-text)" }} onClick={() => setConfirm(true)}>Remove friend…</button>
      )}
      <p className="small faint" style={{ margin: 0, textAlign: "center" }}>You only see what {name} chooses to share. Never their journal or body weight.</p>
    </>
  );
}

function Row({ label, a, b }: { label: string; a: number; b: number }) {
  const max = Math.max(1, a, b);
  return (
    <>
      <span className="small muted">{label}</span>
      <span className={`vs-val ${a > b ? "lead" : ""}`}><b className="num">{a}</b><i style={{ width: `${(a / max) * 100}%` }} /></span>
      <span className={`vs-val them ${b > a ? "lead" : ""}`}><b className="num">{b}</b><i style={{ width: `${(b / max) * 100}%` }} /></span>
    </>
  );
}
