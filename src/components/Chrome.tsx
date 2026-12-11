"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useData } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { elapsedSeconds } from "@/lib/workouts";
import { ChartIcon, ChevronLeft, DotsIcon, DumbbellIcon, HomeIcon, PlayIcon } from "./Icons";
import { todayKey } from "@/lib/dates";
import { GymBag } from "./GymBag";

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

// Tabs (owner, Dec 10): Home · Workouts · Train · Progress · More. Train in the middle always goes to the workout
// that matters right now: the one running, else today's planned one, else Train (Build a workout or Programs). Calendar lives inside
// Progress. More holds Journal, Friends, Educate, Equipment and Settings.
const MORE = ["/more", "/saved", "/journal", "/friends", "/learn", "/profile", "/theme", "/account", "/send", "/places"];
const PROGRESS = ["/progress", "/goals", "/achievements", "/report", "/calendar"];

function trainTarget(d: Data): { href: string; live: boolean; label: string; w?: Workout } {
  const ws = Object.values(d.workouts);
  const live = ws.find((w) => w.status === "in_progress" || w.status === "paused");
  if (live) return { href: `/workout/${live.id}`, live: true, label: "Live", w: live };
  const today = todayKey();
  // A workout planned today: the middle button opens it (owner, Dec 10), so Train itself is just build or follow a program.
  const planned = ws.find((w) => w.date === today && w.status === "planned");
  return { href: planned ? `/workout/${planned.id}` : "/train", live: false, label: planned ? "Today" : "Train" };
}

export function TabBar({ d }: { d: Data }) {
  const path = usePathname();
  const t = trainTarget(d);
  const onTrain = path === t.href || (t.href === "/train" && (path.startsWith("/train") || path.startsWith("/coach") || path.startsWith("/programs") || path.startsWith("/plan"))) || (path.startsWith("/workout/") && !path.startsWith("/workout/browse") && !path.startsWith("/workout/new"));
  const tab = (href: string, label: string, Icon: (p: { size?: number }) => ReactNode, on: boolean) => (
    <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}><Icon />{label}</Link>
  );
  return (
    <nav className="tabbar" aria-label="Main">
      {tab("/", "Home", HomeIcon, path === "/")}
      {tab("/workout", "Workouts", DumbbellIcon, path === "/workout" || path.startsWith("/workout/browse") || path.startsWith("/workout/new") || path.startsWith("/exercises"))}
      <Link href={t.href} className={`train-tab ${onTrain ? "on" : ""} ${t.live ? "live" : ""}`} aria-label={t.live ? "Back to your workout in progress" : t.label === "Today" ? "Train: today's workout" : "Train: build a workout or follow a program"}>
        <span className="train-ic">{t.w ? <><span className="live-dot" aria-hidden /><LiveClock w={t.w} /></> : <PlayIcon size={22} />}</span>
        <span className="train-label">{t.w ? (t.w.status === "paused" ? "Paused" : "Live") : t.label}</span>
      </Link>
      {tab("/progress", "Progress", ChartIcon, PROGRESS.some((p) => path.startsWith(p)))}
      {tab("/more", "More", DotsIcon, MORE.some((m) => path.startsWith(m)))}
    </nav>
  );
}

/** The live workout's clock on the middle button: keeps counting wherever you are, until you finish. */
function LiveClock({ w }: { w: Workout }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const s = Math.floor(elapsedSeconds(w));
  const m = Math.floor(s / 60), h = Math.floor(m / 60);
  return <span className="live-clock">{h ? `${h}:${String(m % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`}</span>;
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
      {tabs && <GymBag d={d} />}
      {tabs && <TabBar d={d} />}
    </>
  );
}
