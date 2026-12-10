"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { Avatar, NeedAccount } from "@/components/NeedAccount";
import { shortDate } from "@/lib/dates";
import {
  answerRequest, cancelRequest, cheer, findByEmail, friendActivity, fullName, loadFeed, loadFriends, loadSent, PERSON,
  removeFriend, sendRequest, type Activity, type Person, type Request,
} from "@/lib/social";
import { sb } from "@/lib/supabase";

// Friends (3.23).
export default function FriendsPage() {
  return (
    <Screen>
      {() => <NeedAccount title="Friends" why="Friends need an account so you can find each other.">{(me) => <Friends me={me} />}</NeedAccount>}
    </Screen>
  );
}

type State = { friends: Person[]; incoming: Request[]; outgoing: Request[]; feed: Activity[]; coaches: Set<string> };
const ICON: Record<Activity["kind"], string> = { workout: "💪", badge: "🏅", program: "🗓", record: "🏆", plan: "📅" };

function Friends({ me }: { me: string }) {
  const [s, setS] = useState<State | null>(null);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [linkFrom, setLinkFrom] = useState<Person | null>(null);
  const [linkSent, setLinkSent] = useState(false);

  const load = useCallback(async () => {
    const f = await loadFriends();
    const ids = f.friends.map((p) => p.id);
    const feed = await loadFeed(ids);
    // "Coach" tag: friends who have sent you workouts. Seen from your inbox side via assignments you can read.
    const { data: as } = await sb()!.from("assignments").select("sender_id").neq("sender_id", me).limit(100);
    setS({ ...f, feed, coaches: new Set((as ?? []).map((a) => a.sender_id as string)) });
  }, [me]);
  useEffect(() => {
    void load();
  }, [load]);

  // An invite link: /friends?add=<their id>
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("add");
    if (!id || id === me) return;
    void sb()!.from("profiles").select(PERSON).eq("id", id).maybeSingle().then(({ data }) => data && setLinkFrom(data as Person));
  }, [me]);

  if (!s) return <div aria-busy="true" />;
  const isFriend = (id: string) => s.friends.some((f) => f.id === id);

  return (
    <>
      <div className="head">
        <BackButton />
        <h1 className="title grow">Friends</h1>
        <button className="btn small primary" onClick={() => setAdding(!adding)}>{adding ? "Close" : "+ Add"}</button>
      </div>

      {linkFrom && !isFriend(linkFrom.id) && (
        <div className="card friend">
          <span className="row" style={{ gap: 10 }}><Avatar name={fullName(linkFrom)} color={linkFrom.color} /><b className="grow">{fullName(linkFrom)} invited you</b></span>
          {linkSent ? <span className="small accent">Request sent ✓ They&apos;ll see it under Requests.</span> : (
            <button className="btn primary block" onClick={async () => { await sendRequest({ id: linkFrom.id }, "link"); setLinkSent(true); void load(); }}>Add {linkFrom.first_name || "them"} as a friend</button>
          )}
        </div>
      )}

      {adding && <AddPanel me={me} reload={load} known={(id) => isFriend(id) || s.outgoing.some((r) => r.to_id === id)} />}

      {s.incoming.length > 0 && (
        <section className="stack-sm">
          <span className="label">Requests ({s.incoming.length})</span>
          {s.incoming.map((r) => (
            <div key={r.id} className="card" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Avatar name={r.from ? fullName(r.from) : "?"} color={r.from?.color} />
              <span className="grow"><b>{r.from ? fullName(r.from) : "Someone"}</b><span className="small muted" style={{ display: "block" }}>{r.how === "link" ? "Used your invite link" : "Found you by email"}</span></span>
              <button className="btn tiny ghost" onClick={async () => { await answerRequest(r.id, false); void load(); }}>Not now</button>
              <button className="btn tiny primary" onClick={async () => { await answerRequest(r.id, true); void load(); }}>Accept</button>
            </div>
          ))}
        </section>
      )}

      <section className="stack-sm">
        <span className="label">Your friends ({s.friends.length})</span>
        {s.friends.length === 0 && <div className="dashed-box small">No friends yet. Tap + Add to find someone by email, or share your invite link.</div>}
        {s.friends.map((f) => (
          <div key={f.id} className="card">
            <button className="row" style={{ gap: 10, background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left" }} onClick={() => setOpen(open === f.id ? null : f.id)} aria-expanded={open === f.id}>
              <Avatar name={fullName(f)} color={f.color} />
              <span className="grow">
                <b>{fullName(f)}</b> {s.coaches.has(f.id) && <span className="tag blue">Coach</span>}
                <span className="small muted" style={{ display: "block" }}>{f.last_workout ? `Last: ${f.last_workout.split(" · ")[0]}` : "No workouts shared yet"}{f.streak ? ` · ${f.streak}-day streak` : ""}</span>
              </span>
              <span className="link">{open === f.id ? "⌃" : "›"}</span>
            </button>
            {open === f.id && <FriendDetail f={f} reload={load} />}
          </div>
        ))}
      </section>

      {s.outgoing.length > 0 && (
        <section className="stack-sm">
          <span className="label">Waiting for them</span>
          {s.outgoing.map((r) => (
            <div key={r.id} className="list-row between">
              <span className="small">{r.to ? fullName(r.to) : r.to_email} <span className="faint">· {r.to ? "request sent" : "invited, not on GIDDIT yet"}</span></span>
              <button className="link" onClick={async () => { await cancelRequest(r.id); void load(); }}>Cancel</button>
            </div>
          ))}
        </section>
      )}

      <section className="stack-sm">
        <span className="label">This week</span>
        {s.feed.length === 0 && <span className="small muted">When friends finish workouts, earn badges or start programs, it shows here.</span>}
        {s.feed.map((a) => {
          const who = s.friends.find((f) => f.id === a.user_id);
          const mine = a.cheers.includes(me);
          return (
            <div key={a.id} className="card" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <span aria-hidden style={{ fontSize: 22 }}>{ICON[a.kind]}</span>
              <span className="grow">
                <b>{who?.first_name || "A friend"}</b> {a.kind === "workout" ? "finished" : a.kind === "badge" ? "earned" : a.kind === "program" ? "started" : "set"} <b>{a.title}</b>
                <span className="small muted" style={{ display: "block" }}>{shortDate(a.day)}{a.detail ? ` · ${a.detail}` : ""}</span>
              </span>
              <button className={`chip ${mine ? "on" : ""}`} aria-pressed={mine} aria-label={mine ? "Take back cheer" : "Cheer"} onClick={async () => { await cheer(a.id, !mine, a.user_id); void load(); }}>
                👏 {a.cheers.length || ""}
              </button>
            </div>
          );
        })}
      </section>

      <p className="small faint" style={{ margin: 0 }}>Friends see workouts you finish, never your journal or weight. <Link className="link" href="/profile">Privacy ›</Link></p>
    </>
  );
}

function AddPanel({ me, reload, known }: { me: string; reload: () => Promise<void>; known: (id: string) => boolean }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Person | null | undefined>(undefined);
  const [sent, setSent] = useState("");
  const [copied, setCopied] = useState(false);
  const email = q.trim().toLowerCase();
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const search = async () => {
    setSent("");
    setFound(valid ? await findByEmail(email) : undefined);
  };
  const link = typeof window !== "undefined" ? `${location.origin}/friends?add=${me}` : "";

  return (
    <div className="card friend">
      <span className="label">Find by email</span>
      <div className="row" style={{ gap: 8 }}>
        <input className="input grow" type="email" inputMode="email" placeholder="friend@example.com" value={q} onChange={(e) => { setQ(e.target.value); setFound(undefined); }} onKeyDown={(e) => e.key === "Enter" && void search()} />
        <button className="btn small" disabled={!valid} onClick={() => void search()}>Search</button>
      </div>
      {found && (
        <div className="row" style={{ gap: 10 }}>
          <Avatar name={fullName(found)} color={found.color} size={34} />
          <b className="grow">{fullName(found)}</b>
          {sent || known(found.id) ? <span className="small accent">Sent ✓</span> : (
            <button className="btn tiny primary" onClick={async () => { await sendRequest({ id: found.id }); setSent("yes"); void reload(); }}>Add</button>
          )}
        </div>
      )}
      {found === null && (
        sent ? <span className="small accent">Invite saved ✓ When {email} joins GIDDIT, your request is waiting.</span> : (
          <button className="btn small ghost" onClick={async () => { await sendRequest({ email }); setSent("invite"); void reload(); }}>Invite {email} to GIDDIT</button>
        )
      )}
      <button className="btn small ghost" onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ title: "GIDDIT", text: "Add me on GIDDIT", url: link });
          else await navigator.clipboard.writeText(link);
          setCopied(true);
        } catch {}
      }}>{copied ? "Link copied ✓" : "Share my invite link"}</button>
      <span className="small faint">Anyone with the link can send you a request; you still accept it.</span>
    </div>
  );
}

function FriendDetail({ f, reload }: { f: Person; reload: () => Promise<void> }) {
  const [acts, setActs] = useState<Activity[] | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  useEffect(() => {
    void friendActivity(f.id).then(setActs);
    void loadSent().then((ss) => setSentCount(ss.filter((x) => x.recipients.some((r) => r.receiver_id === f.id)).length));
  }, [f.id]);
  return (
    <div className="stack-sm" style={{ borderTop: "1px solid var(--divider)", paddingTop: 10 }}>
      <span className="label">Recent workouts</span>
      {acts === null ? <span className="small faint">Loading…</span> : acts.length === 0 ? <span className="small muted">Nothing shared yet.</span> : acts.map((a) => (
        <span key={a.id} className="small">{a.title} <span className="faint">· {shortDate(a.day)}{a.detail ? ` · ${a.detail}` : ""}</span></span>
      ))}
      {sentCount > 0 && <span className="small faint">You&apos;ve sent {f.first_name || "them"} {sentCount} workout{sentCount === 1 ? "" : "s"}.</span>}
      <div className="row" style={{ gap: 8 }}>
        <Link className="btn small primary grow" href={`/send?to=${f.id}`}>Send a workout</Link>
        <Link className="btn small ghost grow" href={`/workout/new?with=${f.id}&wname=${encodeURIComponent(f.first_name || fullName(f))}&wcolor=${encodeURIComponent(f.color)}`}>Train together</Link>
      </div>
      {confirm ? (
        <div className="row" style={{ gap: 8 }}>
          <span className="small grow">Remove {f.first_name || "them"}? Workouts you already did stay in both histories.</span>
          <button className="btn tiny ghost" onClick={() => setConfirm(false)}>Keep</button>
          <button className="btn tiny danger" onClick={async () => { await removeFriend(f.id); void reload(); }}>Remove</button>
        </div>
      ) : (
        <button className="link" style={{ alignSelf: "flex-start", color: "var(--danger-text)" }} onClick={() => setConfirm(true)}>Remove friend…</button>
      )}
    </div>
  );
}
