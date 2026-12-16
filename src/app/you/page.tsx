"use client";

// You (owner, Dec 12): the last tab, and where the avatar goes. You, what Giddit has done for you, then More: everything
// else in the app in one list. Your progress moved to the Activity tab.
import { Em } from "@/components/LineIcons";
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
    { href: "/gidd", title: "Giddit", sub: giddOn(d) ? "On" : "Off", ic: "✦" },
    ...(!wants(d, "food") && !wants(d, "water") ? [] : [{ href: "/food", title: "Nutrition", sub: "", ic: "🍽" }]),
    { href: "/journal", title: "Journal", sub: "", ic: "📓" },
    ...(wants(d, "photos") ? [{ href: "/photos", title: "Photos", sub: "", ic: "📷" }] : []),
    { href: "/friends", title: "Friends", sub: "", ic: "👥" },
    { href: "/learn", title: "Learn", sub: "", ic: "🎓" },
    { href: "/places", title: "Equipment", sub: "", ic: "🏋️" },
    { href: "/profile", title: "Settings", sub: "", ic: "⚙️" },
    { href: "/account", title: "Account", sub: a.user ? "Signed in" : "", ic: "🔐" },
    ...(admin ? [{ href: "/admin", title: "Admin", sub: "", ic: "🛡️" }] : []),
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
              <span className="more-ic" aria-hidden><Em e={s.ic} /></span>
              <span className="grow"><b style={{ display: "block" }}>{s.title}</b>{s.sub && <span className="small muted">{s.sub}</span>}</span>
              <ChevronRight />
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
