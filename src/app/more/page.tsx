"use client";

import Link from "next/link";
import { Screen } from "@/components/Chrome";
import { ChevronRight } from "@/components/Icons";
import { useAccount } from "@/lib/account";
import { LESSONS } from "@/lib/content/learn";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

// More (the + tab, owner Dec 9): everything that isn't Home, Workouts, Calendar or Progress, in one place.
// Big tiles for the things you open often, then Settings: app colour, your name, account, notifications, privacy.
export default function More() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

const ic = (d: string) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

function Body({ d }: { d: Data }) {
  const a = useAccount();
  const name = `${d.profile?.firstName ?? ""} ${d.profile?.lastName ?? ""}`.trim() || "You";
  const today = todayKey();
  const wrote = !!d.journal[today];
  const tiles = [
    { href: "/journal", name: "Journal", sub: wrote ? "Today's entry started" : "How did today go?", bg: "linear-gradient(140deg,#f0a830,#e8364a)", d: "M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3V4zM5 17a3 3 0 013-3h10" },
    { href: "/friends", name: "Friends", sub: a.user ? "Train together, send workouts" : "Sign in to add friends", bg: "linear-gradient(140deg,#2f8cff,#18b6a4)", d: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0112 0v1M16 3.5a4 4 0 010 7.5M22 21v-1a6 6 0 00-4-5.6" },
    { href: "/learn", name: "Educate", sub: `${d.learn.read.length} of ${LESSONS.length} lessons read`, bg: "linear-gradient(140deg,#8a4fd8,#2f8cff)", d: "M2 7l10-4 10 4-10 4zM6 9v5c0 1.7 2.7 3 6 3s6-1.3 6-3V9" },
    { href: "/goals", name: "Goals", sub: d.goals.length || d.weightGoal ? `${d.goals.length + (d.weightGoal ? 1 : 0)} set` : "Set your first goal", bg: "linear-gradient(140deg,#18b6a4,#7fae1f)", d: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01" },
    { href: "/achievements", name: "Badges", sub: "Streaks and milestones", bg: "linear-gradient(140deg,#e267b8,#8a4fd8)", d: "M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 14l-1.5 7 5-3 5 3-1.5-7" },
    { href: "/report", name: "Monthly report", sub: "Your month at a glance", bg: "linear-gradient(140deg,#5a6360,#242a26)", d: "M4 19h16M7 16V9M12 16V5M17 16v-4" },
  ];
  const settings = [
    { href: "/profile", title: "Profile & settings", sub: `${name} · change your name, training, notifications, privacy` },
    { href: "/theme", title: "App colour", sub: "Pick the colour the whole app uses" },
    { href: "/account", title: "Account", sub: a.user ? "Signed in · sync and sign out" : "Sign in to sync and add friends" },
  ];
  return (
    <>
      <h1 className="title">More</h1>
      <div className="more-grid">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className="more-tile">
            <span className="ic" style={{ background: t.bg }}>{ic(t.d)}</span>
            <span><b style={{ display: "block" }}>{t.name}</b><span className="small muted">{t.sub}</span></span>
          </Link>
        ))}
      </div>
      <section className="stack-sm">
        <span className="label">Settings</span>
        <div className="card" style={{ gap: 0, padding: "4px 16px" }}>
          {settings.map((s) => (
            <Link key={s.href} href={s.href} className="coming-row">
              <span className="grow"><b style={{ display: "block" }}>{s.title}</b><span className="small muted">{s.sub}</span></span>
              <ChevronRight />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
