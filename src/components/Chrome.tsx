"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useData } from "@/lib/store";
import type { Data } from "@/lib/types";
import { CalendarIcon, ChartIcon, ChevronLeft, DumbbellIcon, HomeIcon, PlusIcon } from "./Icons";

/** GIDDIT wordmark: "GIDDI" + a T drawn as a racked barbell (section 2). */
export function Logo() {
  return (
    <span role="img" aria-label="GIDDIT" style={{ display: "inline-flex", alignItems: "flex-end" }}>
      <span aria-hidden style={{ fontFamily: "var(--font-head)", fontWeight: 700, fontSize: 26, letterSpacing: "0.02em", lineHeight: 1 }}>
        GIDDI
      </span>
      <svg aria-hidden width="28" height="24" viewBox="0 0 30 26" style={{ marginLeft: -1, marginBottom: 4 }}>
        <rect x="13" y="7" width="4" height="19" fill="var(--text)" />
        <rect x="10" y="6" width="10" height="3" fill="var(--text-muted)" />
        <rect x="1" y="3.5" width="28" height="2.6" rx="1.3" fill="var(--text)" />
        <rect x="2" y="0" width="3.4" height="9.6" fill="var(--accent)" />
        <rect x="24.6" y="0" width="3.4" height="9.6" fill="var(--accent)" />
        <rect x="5.6" y="1.4" width="2" height="6.8" fill="var(--accent)" />
        <rect x="22.4" y="1.4" width="2" height="6.8" fill="var(--accent)" />
      </svg>
    </span>
  );
}

const TABS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/workout", label: "Workouts", Icon: DumbbellIcon },
  { href: "/calendar", label: "Calendar", Icon: CalendarIcon },
  { href: "/progress", label: "Progress", Icon: ChartIcon },
];
// The + tab (owner, Dec 9): Journal, Friends, Educate, Goals, Badges and Settings live behind it, so each tab does one job.
const MORE = ["/more", "/journal", "/friends", "/learn", "/profile", "/theme", "/account", "/send"];
const PROGRESS = ["/progress", "/goals", "/achievements", "/report"];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(({ href, label, Icon }) => {
        const on = href === "/" ? path === "/" : href === "/progress" ? PROGRESS.some((p) => path.startsWith(p)) : path.startsWith(href);
        return (
          <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            <Icon />
            {label}
          </Link>
        );
      })}
      {(() => {
        const on = MORE.some((m) => path.startsWith(m));
        return (
          <Link href="/more" className={`plus-tab ${on ? "on" : ""}`} aria-current={path === "/more" ? "page" : undefined} aria-label="More: journal, friends, settings">
            <span className="plus-ic"><PlusIcon size={20} /></span>
            More
          </Link>
        );
      })()}
    </nav>
  );
}

export function BackButton({ href, label = "Back" }: { href?: string; label?: string }) {
  const router = useRouter();
  return (
    <button
      className="icon-btn"
      aria-label={label}
      onClick={() => (href ? router.push(href) : window.history.length > 1 ? router.back() : router.push("/"))}
    >
      <ChevronLeft />
    </button>
  );
}

/**
 * Waits for the device's saved data, sends people who haven't set up yet to Welcome, then renders the screen.
 */
export function Screen({
  children,
  tabs = true,
  needsProfile = true,
}: {
  children: (d: Data) => ReactNode;
  tabs?: boolean;
  needsProfile?: boolean;
}) {
  const d = useData();
  const router = useRouter();
  const missing = d !== null && needsProfile && !d.profile;
  useEffect(() => {
    if (missing) router.replace("/welcome");
  }, [missing, router]);
  if (!d || missing) return <div className="screen" aria-busy="true" />;
  return (
    <>
      <main className={tabs ? "screen" : "screen no-tabs"}>{children(d)}</main>
      {tabs && <TabBar />}
    </>
  );
}
