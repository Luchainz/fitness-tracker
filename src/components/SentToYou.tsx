"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/lib/account";
import { shortDate } from "@/lib/dates";
import { loadInbox, STATUS, type Inbox } from "@/lib/social";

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
  return (
    <section className="stack-sm" aria-label="Sent to you">
      <div className="between">
        <span className="label">Sent to you</span>
        <span className="small"><Link className="link" href="/send">Send a workout</Link> <span className="muted">·</span> <Link className="link" href="/friends">Friends</Link></span>
      </div>
      {open.length === 0 && <span className="small muted">When a friend sends you a workout, it shows here.</span>}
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

/** The top-right avatar: your account when accounts are on, otherwise your details. */
export function AccountLink({ initial }: { initial: string }) {
  const a = useAccount();
  return (
    <Link href={a.backend ? "/account" : "/welcome"} className="avatar" aria-label="My account" style={a.user ? { boxShadow: "0 0 0 2px var(--accent)" } : undefined}>
      {initial}
    </Link>
  );
}
