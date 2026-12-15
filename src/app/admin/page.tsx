"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { Avatar, NeedAccount } from "@/components/NeedAccount";
import type { AdminUser } from "@/app/api/admin/route";
import { sendReset } from "@/lib/account";
import { api } from "@/lib/api";
import { KIND_WORD, loadReview, openHref, review, takeDown } from "@/lib/members";

// Admin (3.16; admins only). The server checks the role on every call; this screen only shows what it returns.
export default function AdminPage() {
  return (
    <Screen tabs={false}>
      {() => <NeedAccount title="Admin" why="Admin is for signed-in admins.">{() => <Admin />}</NeedAccount>}
    </Screen>
  );
}

type Res = { me: string; stats: { users: number; activeWeek: number; sent: number }; users: AdminUser[] };
const FILTERS = ["All", "Admins", "Google", "Email", "Disabled or invited"] as const;

function ago(iso: string | null) {
  if (!iso) return "Never";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 2) return "Just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  return days < 30 ? `${days} day${days === 1 ? "" : "s"} ago` : new Date(iso).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

function Admin() {
  const [r, setR] = useState<Res | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [f, setF] = useState<(typeof FILTERS)[number]>("All");
  const [open, setOpen] = useState<string | null>(null);
  const [invite, setInvite] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const x = await api<Res>("/api/admin");
    if (x.error) setErr(x.error);
    else setR(x);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const act = async (body: Record<string, string>, ok: string) => {
    setNote("");
    const x = await api<{ message?: string }>("/api/admin", body);
    setNote(x.error ? x.error : x.message ?? ok);
    if (!x.error) await load();
    return !x.error;
  };

  if (err)
    return (
      <>
        <div className="head"><BackButton /><h1 className="title grow">Admin</h1></div>
        <div className="card"><b>{err}</b><span className="small muted">Admin is only for accounts with the admin role.</span></div>
        <Link className="btn block" href="/">My app</Link>
      </>
    );
  if (!r) return <div aria-busy="true" />;

  const term = q.trim().toLowerCase();
  const list = r.users.filter((u) => {
    if (term && !`${u.name} ${u.email}`.toLowerCase().includes(term)) return false;
    if (f === "Admins") return u.role === "admin";
    if (f === "Google") return u.provider === "google";
    if (f === "Email") return u.provider === "email";
    if (f === "Disabled or invited") return u.status !== "active";
    return true;
  });
  const validInvite = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invite.trim());

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow"><h1 className="title">Admin</h1><span className="small muted">You use GIDDIT too · <Link className="link" href="/">My app ›</Link></span></div>
      </div>

      <div className="stats">
        <div className="stat"><span className="big-num">{r.stats.users}</span><span className="label">Users</span></div>
        <div className="stat"><span className="big-num">{r.stats.activeWeek}</span><span className="label">Active this week</span></div>
        <div className="stat"><span className="big-num">{r.stats.sent}</span><span className="label">Workouts sent</span></div>
      </div>

      <MembersReview />

      <section className="card">
        <span className="label">Invite by email</span>
        <div className="row">
          <input className="input sm grow" type="email" inputMode="email" placeholder="name@example.com" value={invite} onChange={(e) => setInvite(e.target.value)} />
          <button className="btn small primary" disabled={!validInvite} onClick={async () => { if (await act({ action: "invite", email: invite.trim() }, `Added ${invite.trim()} ✓`)) setInvite(""); }}>Invite</button>
        </div>
      </section>

      {note && <span className="small accent" role="status">{note}</span>}

      <input className="input" type="search" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
      <div className="chips">
        {FILTERS.map((x) => <button key={x} className={`chip ${f === x ? "on" : ""}`} onClick={() => setF(x)}>{x}</button>)}
      </div>

      <section className="stack-sm">
        <span className="label">{list.length} user{list.length === 1 ? "" : "s"}</span>
        {list.map((u) => (
          <div key={u.id} className="card" style={{ gap: 8 }}>
            <button className="row" style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left" }} aria-expanded={open === u.id} onClick={() => setOpen(open === u.id ? null : u.id)}>
              <Avatar name={u.name || u.email} color={u.role === "admin" ? "var(--accent)" : undefined} />
              <span className="grow">
                <b>{u.name || u.email.split("@")[0]}</b>
                <span className="small muted" style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>{u.email}</span>
                <span className="row wrap" style={{ gap: 4, marginTop: 4 }}>
                  {u.id === r.me && <span className="tag">You</span>}
                  {u.role === "admin" && <span className="tag green">Admin</span>}
                  <span className="tag blue">{u.provider === "google" ? "Google" : u.provider === "apple" ? "Apple" : "Email"}</span>
                  {u.status === "off" && <span className="tag red">Disabled</span>}
                  {u.status === "invited" && <span className="tag orange">Invited</span>}
                </span>
              </span>
              <span className="small faint" style={{ textAlign: "right" }}>{ago(u.lastActive)}</span>
            </button>
            {open === u.id && <UserDetail u={u} self={u.id === r.me} act={act} say={setNote} />}
          </div>
        ))}
      </section>
    </>
  );
}

function UserDetail({ u, self, act, say }: { u: AdminUser; self: boolean; act: (b: Record<string, string>, ok: string) => Promise<boolean>; say: (m: string) => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="stack-sm" style={{ borderTop: "1px solid var(--divider)", paddingTop: 10 }}>
      <div className="stats">
        <div className="stat"><span className="big-num">{u.workouts}</span><span className="label">Logged</span></div>
        <div className="stat"><span className="big-num">{u.sent}</span><span className="label">Sent</span></div>
        <div className="stat"><span className="big-num">{u.joined}</span><span className="label">Together</span></div>
      </div>
      {u.sendAs && <span className="small muted">Sends workouts as <b>From {u.sendAs}</b></span>}
      <span className="small faint">Joined {new Date(u.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}</span>
      {!self && (
        <div className="between">
          <span style={{ fontWeight: 600 }}>Role</span>
          <div className="seg">
            <button className={u.role === "member" ? "on" : ""} onClick={() => u.role !== "member" && void act({ action: "role", id: u.id, role: "member" }, `${u.name || u.email} is a member now ✓`)}>Member</button>
            <button className={u.role === "admin" ? "on" : ""} onClick={() => u.role !== "admin" && void act({ action: "role", id: u.id, role: "admin" }, `${u.name || u.email} is an admin now ✓`)}>Admin</button>
          </div>
        </div>
      )}
      <div className="row wrap" style={{ gap: 8 }}>
        {u.status === "invited" ? (
          <button className="btn small" onClick={() => void act({ action: "resend", email: u.email }, `Invite sent again to ${u.email} ✓`)}>Resend invite</button>
        ) : u.provider === "email" ? (
          <span className="stack-sm">
            <button className="btn small" onClick={() => void sendReset(u.email).then(({ error }) => say(error ? error.message : `Password reset sent to ${u.email} ✓`))}>Send password reset</button>
          </span>
        ) : (
          <span className="small muted">Signs in with {u.provider === "google" ? "Google" : "Apple"}</span>
        )}
        {!self && (
          <button className="btn small ghost" onClick={() => void act({ action: u.status === "off" ? "on" : "off", id: u.id }, u.status === "off" ? "Account turned back on ✓" : "Account turned off ✓ They can't use GIDDIT now.")}>
            {u.status === "off" ? "Turn account on" : "Turn account off"}
          </button>
        )}
      </div>
      {!self && (confirm ? (
        <div className="confirm">
          <b>Delete {u.name || u.email}?</b>
          <span className="small">Their workouts, journal, plans and badges are removed for good. Workouts they sent stay with the people who got them.</span>
          <div className="row">
            <button className="btn small grow" onClick={() => setConfirm(false)}>Keep</button>
            <button className="btn small danger grow" onClick={() => void act({ action: "delete", id: u.id }, "Account deleted.")}>Delete</button>
          </div>
        </div>
      ) : (
        <button className="link" style={{ alignSelf: "flex-start", color: "var(--danger-text)" }} onClick={() => setConfirm(true)}>Delete…</button>
      ))}
    </div>
  );
}

/** Made by members (owner, Dec 15): approve new items before members see them; reported ones come back here hidden. */
function MembersReview() {
  const [items, setItems] = useState<Awaited<ReturnType<typeof loadReview>>>([]);
  const load = useCallback(() => { void loadReview().then(setItems).catch(() => setItems([])); }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <section className="card">
      <span className="label">Made by members · {items.length} to check</span>
      {!items.length && <span className="small muted">Nothing waiting.</span>}
      {items.map((x) => (
        <div key={x.id} className="stack-sm" style={{ borderTop: "1px solid var(--divider)", paddingTop: 8 }}>
          <a className="link" href={openHref(x)} target="_blank" rel="noreferrer"><b>{x.title}</b></a>
          <span className="small muted">{KIND_WORD[x.kind]} · by {x.from_name} · {x.status === "hidden" ? `hidden${x.reports ? ` · ${x.reports} report${x.reports === 1 ? "" : "s"}` : ""}` : "waiting"}</span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small primary grow" onClick={async () => { await review(x.id, "approved"); load(); }}>Approve</button>
            {x.status !== "hidden" && <button className="btn small grow" onClick={async () => { await review(x.id, "hidden"); load(); }}>Hide</button>}
            <button className="btn small danger grow" onClick={async () => { await takeDown(x.id); load(); }}>Delete</button>
          </div>
        </div>
      ))}
    </section>
  );
}
