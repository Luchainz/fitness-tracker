"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/lib/account";
import { shortDate } from "@/lib/dates";
import { loadInbox, myProfile, STATUS, type Inbox } from "@/lib/social";

/** Home: "Sent to you" (3.13 receiver side) and the Send pill. Only for people signed in. */
export function SentToYou() {
  const a = useAccount();
  const [inbox, setInbox] = useState<Inbox[]>([]);
  useEffect(() => {
    if (!a.user) return;
    void loadInbox().then(setInbox).catch(() => setInbox([]));
  }, [a.user]);
  if (!a.user) return null;
  const open = inbox.filter((x) => x.status !== "declined" && x.status !== "completed").slice(0, 4);
  // Nothing sent yet: say nothing (Dec 12 clean-up). Sending lives on each workout's Share button.
  if (!open.length) return null;
  return (
    <section className="stack-sm" aria-label="Sent to you">
      <div className="between">
        <span className="label">Sent to you</span>
        <span className="small"><Link className="link" href="/send">Send a workout</Link> <span className="muted">·</span> <Link className="link" href="/friends">Friends</Link></span>
      </div>
      {open.map((x) => {
        const st = STATUS[x.status] ?? STATUS.pending;
        const n = x.a.options.length;
        return (
          <Link key={x.id} href={`/sent/${x.id}`} className="card friend">
            <span className="between">
              <span className="label" style={{ color: "var(--friend-text)" }}>From {x.a.from_name}</span>
              <span className="tag" style={{ color: st.color }}>{st.text}</span>
            </span>
            <b>{n > 1 ? `${n} workouts to choose from` : x.a.options[0]?.name}</b>
            <span className="small muted">{shortDate(x.a.day)}{n > 1 ? ` · do 1, 2 or ${Math.min(n, 3)}${x.a.mixing ? " · or mix the pieces" : ""}` : ""}</span>
          </Link>
        );
      })}
    </section>
  );
}

/** Home top right (3.1): Send pill (signed in), the rainbow-ring Theme button, and the avatar → Profile. */
export function AccountLink({ initial }: { initial: string }) {
  const a = useAccount();
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (!a.user) return setAdmin(false);
    void myProfile().then((p) => setAdmin(p?.role === "admin")).catch(() => {});
  }, [a.user]);
  return (
    <span className="row" style={{ gap: 8 }}>
      {a.user && <Link href="/send" className="pill-btn">Send</Link>}
      <Link href="/theme" className="ring-btn" aria-label="Theme colour"><i /></Link>
      <Link href="/profile" className="avatar-wrap" aria-label="Profile and settings">
        <span className="avatar" style={a.user ? { boxShadow: "0 0 0 2px var(--bg), 0 0 0 3px var(--accent)" } : undefined}>{initial}</span>
        {admin && <span className="badge">ADMIN</span>}
      </Link>
    </span>
  );
}
