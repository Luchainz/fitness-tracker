"use client";

// You (owner, Dec 12): the last tab, and where the avatar goes. You, what Giddit has done for you, then More: everything
// else in the app in one list. Your progress moved to the Activity tab.
import { giddOn } from "@/lib/helpWith";
import { wants } from "@/lib/helpWith";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { TourButton } from "@/components/Tour";
import { GidDoneCard } from "@/components/GidDone";
import { ChevronRight } from "@/components/Icons";
import { useAccount } from "@/lib/account";
import { myProfile } from "@/lib/social";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

export default function You() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const a = useAccount();
  const [admin, setAdmin] = useState(false);
  useEffect(() => { if (a.user) void myProfile().then((p) => setAdmin(p?.role === "admin")).catch(() => {}); }, [a.user]);
  const name = d.profile?.firstName?.trim() || "You";
  const more = [
    { href: "/gidd", title: "Giddit Trainer", sub: giddOn(d) ? "On · what he does for you" : "Off · what he can do", ic: "✦" },
    ...(!wants(d, "food") && !wants(d, "water") ? [] : [{ href: "/food", title: "Nutrition", sub: "Log food and water, scan, meal plans, your targets", ic: "🍽" }]),
    { href: "/journal", title: "Journal", sub: d.journal[todayKey()] ? "Today's entry started" : "How did today go?", ic: "📓" },
    ...(wants(d, "photos") ? [{ href: "/photos", title: "Photos", sub: "Progress pics, food, anything you took", ic: "📷" }] : []),
    { href: "/friends", title: "Friends", sub: a.user ? "Train together, send workouts" : "Sign in to add friends", ic: "👥" },
    { href: "/learn", title: "Learn", sub: "Short lessons on training, food and recovery", ic: "🎓" },
    { href: "/places", title: "Equipment", sub: "Full gym or bodyweight, and what you have", ic: "🏋️" },
    { href: "/profile", title: "Settings", sub: "Level, light or dark, colour, tour, notifications", ic: "⚙️" },
    { href: "/account", title: "Account", sub: a.user ? "Signed in · sync and sign out" : "Sign in to sync and add friends", ic: "🔐" },
    ...(admin ? [{ href: "/admin", title: "Admin", sub: "People and requests", ic: "🛡️" }] : []),
  ];
  return (
    <>
      <AppHeader d={d} />
      <div className="stack-sm" style={{ gap: 2 }}>
        <h1 className="title">You <TourButton page="you" /></h1>
        <span className="small muted">{name} · {a.user ? "signed in" : "on this phone"}</span>
      </div>
      {giddOn(d) && <GidDoneCard d={d} />}
      <section className="stack-sm" aria-label="More" id="more">
        <h2 className="shelf-title">More</h2>
        <div className="card" style={{ gap: 0, padding: "2px 14px" }}>
          {more.map((s) => (
            <Link key={s.href} href={s.href} className="set-link">
              <span className="more-ic" aria-hidden>{s.ic}</span>
              <span className="grow"><b style={{ display: "block" }}>{s.title}</b><span className="small muted">{s.sub}</span></span>
              <ChevronRight />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
