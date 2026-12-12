"use client";

// Profile & Account sheet (Master UI, Dec 12): the top-right avatar opens it, and it holds what the More tab used to:
// Light / Gym Dark, body weight ±5 lb, fitness goal, Equipment & preferences, Share profile, then Saved, Journal,
// Friends, Educate and the settings rows. /more still works for old links.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/lib/account";
import { myProfile } from "@/lib/social";
import { blankEntry, setValue, weighIns } from "@/lib/journal";
import { update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import { LESSONS } from "@/lib/content/learn";
import type { Data } from "@/lib/types";
import { ChevronRight, XIcon } from "./Icons";
import { ModeToggle } from "./Brand";

const GOALS = ["Build muscle", "Lose fat", "Get stronger", "Tone up", "Move more", "Learn the basics"];

export function latestWeight(d: Data): number | null {
  const w = weighIns(d);
  return w.length ? w[w.length - 1].y : null;
}

/** Set today's weigh-in (one value a day; ± steppers write it). */
export function setWeight(lb: number) {
  const today = todayKey();
  update((x) => { const e = (x.journal[today] ??= blankEntry(today)); setValue(e, "weight", Math.max(0, Math.round(lb * 10) / 10)); e.updatedAt = Date.now(); });
}

export function ProfileSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const a = useAccount();
  const [admin, setAdmin] = useState(false);
  const [shared, setShared] = useState("");
  useEffect(() => {
    if (!a.user) return;
    void myProfile().then((p) => setAdmin(p?.role === "admin")).catch(() => {});
  }, [a.user]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const name = `${d.profile?.firstName ?? ""} ${d.profile?.lastName ?? ""}`.trim() || "You";
  const lb = latestWeight(d);
  const goal = d.profile?.goals?.[0];
  const pickGoal = (g: string) => update((x) => { if (x.profile) x.profile.goals = [g, ...x.profile.goals.filter((o) => o !== g)]; });
  const share = async () => {
    const url = `${location.origin}/friends`;
    const text = `Train with me on GIDDIT — ${name}`;
    try {
      if (navigator.share) { await navigator.share({ title: "GIDDIT", text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShared("Link copied");
    } catch { /* closed the share sheet */ }
  };
  const rows = [
    { href: "/saved", title: "Saved", sub: `${d.saved.length} workout${d.saved.length === 1 ? "" : "s"} · ${d.favourites.length} exercise${d.favourites.length === 1 ? "" : "s"}` },
    { href: "/journal", title: "Journal", sub: d.journal[todayKey()] ? "Today's entry started" : "How did today go?" },
    { href: "/friends", title: "Friends", sub: a.user ? "Train together, send workouts" : "Sign in to add friends" },
    { href: "/learn", title: "Educate", sub: `${d.learn.read.length} of ${LESSONS.length} lessons read` },
    { href: "/places", title: "Equipment & preferences", sub: "Full gym or bodyweight, and what you have" },
    { href: "/profile", title: "Profile & settings", sub: "Name, training, notifications, privacy" },
    { href: "/theme", title: "App colour", sub: "The colour the whole app uses" },
    { href: "/account", title: "Account", sub: a.user ? "Signed in · sync and sign out" : "Sign in to sync and add friends" },
    ...(admin ? [{ href: "/admin", title: "Admin", sub: "People and requests" }] : []),
  ];
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet profile-sheet" role="dialog" aria-modal="true" aria-label="Profile and account" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <span className="row" style={{ gap: 12 }}>
            <span className="avatar lg" aria-hidden>{(d.profile?.firstName[0] ?? "?").toUpperCase()}</span>
            <span><b style={{ display: "block", fontSize: 18 }}>{name}</b><span className="small muted">{a.user ? "Signed in" : "On this phone only"}</span></span>
          </span>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>

        <ModeToggle d={d} wide />

        <div className="ps-card">
          <span className="label">Body weight</span>
          <div className="row" style={{ gap: 10 }}>
            <button className="step-btn" aria-label="5 lb less" onClick={() => setWeight((lb ?? 160) - 5)}>−5</button>
            <b className="num grow" style={{ textAlign: "center", fontSize: 22 }}>{lb ? `${lb} lb` : "—"}</b>
            <button className="step-btn" aria-label="5 lb more" onClick={() => setWeight((lb ?? 160) + 5)}>+5</button>
          </div>
        </div>

        <div className="ps-card">
          <span className="label">Fitness goal</span>
          <div className="chips">
            {GOALS.map((g) => <button key={g} className={`chip ${goal === g ? "on" : ""}`} aria-pressed={goal === g} onClick={() => pickGoal(g)}>{g}</button>)}
          </div>
        </div>

        <button className="btn block" onClick={share}>Share profile</button>
        {shared && <span className="small accent" role="status">{shared}</span>}

        <div className="card" style={{ gap: 0, padding: "2px 14px" }}>
          {rows.map((s) => (
            <Link key={s.href} href={s.href} className="set-link" onClick={onClose}>
              <span className="grow"><b style={{ display: "block" }}>{s.title}</b><span className="small muted">{s.sub}</span></span>
              <ChevronRight />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
