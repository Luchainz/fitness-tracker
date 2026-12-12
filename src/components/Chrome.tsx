"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAccount } from "@/lib/account";
import { shareLearning } from "@/lib/learn";
import { useData } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { elapsedSeconds } from "@/lib/workouts";
import { YouIcon, ActivityIcon, ChevronLeft, DumbbellIcon, HomeIcon, PlayIcon } from "./Icons";
import { Assistant } from "./Assistant";
import { MiniPlayer } from "./MiniPlayer";
import { todayKey } from "@/lib/dates";
import { GymBag } from "./GymBag";

/** GIDDIT badge + wordmark (Master UI, Dec 12): see Brand.tsx. */
export { Logo } from "./Brand";

// Tabs (Master UI, Dec 12): exactly four, Home · Workouts · Train · Progress. More folded into the avatar's
// Profile & Account sheet (ProfileSheet.tsx); /more still opens for old links.
// Before (owner, Dec 10): Home · Workouts · Train · Progress · More. Train in the middle always goes to the workout
// that matters right now: the one running, else today's planned one, else Train (Build a workout or Programs). Calendar lives inside
// You (was Progress, Dec 12): your progress, then More (Journal, Friends, Learn, Equipment, Settings, Account).
const ACTIVITY = ["/progress", "/goals", "/achievements", "/report", "/calendar"];
const YOU = ["/you", "/food", "/journal", "/friends", "/learn", "/places", "/profile", "/theme", "/account", "/admin", "/more"];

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
  const onTrain = path === t.href || (t.href === "/train" && (path.startsWith("/train") || path.startsWith("/run"))) || (path.startsWith("/workout/") && !path.startsWith("/workout/browse") && !path.startsWith("/workout/new"));
  const tab = (href: string, label: string, Icon: (p: { size?: number }) => ReactNode, on: boolean) => (
    <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}><Icon />{label}</Link>
  );
  return (
    <nav className="tabbar" aria-label="Main">
      {tab("/", "Home", HomeIcon, path === "/")}
      {tab("/workout", "Workouts", DumbbellIcon, path === "/workout" || path.startsWith("/workout/browse") || path.startsWith("/workout/new") || path.startsWith("/exercises") || path.startsWith("/programs") || path.startsWith("/moves"))}
      <Link href={t.href} className={`train-tab ${onTrain ? "on" : ""} ${t.live ? "live" : ""}`} aria-label={t.live ? "Back to your workout in progress" : t.label === "Today" ? "Train: today's workout" : "Train: build a workout or follow a program"}>
        <span className="train-ic">{t.w ? <><span className="live-dot" aria-hidden /><LiveClock w={t.w} /></> : <PlayIcon size={22} />}</span>
        <span className="train-label">{t.w ? (t.w.status === "paused" ? "Paused" : "Live") : t.label}</span>
      </Link>
      {tab("/progress", "Activity", ActivityIcon, ACTIVITY.some((p) => path.startsWith(p)))}
      {tab("/you", "You", YouIcon, YOU.some((p) => path.startsWith(p)))}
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
  // Gid learns from everyone, anonymously (Settings → Help Gid learn). Once per app open, after sign-in is known.
  const signedIn = !!useAccount().user;
  useEffect(() => { if (d && signedIn) void shareLearning(d, true); }, [signedIn]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d || missing) return <div className="screen" aria-busy="true" />;
  return (
    <>
      <main className={tabs ? "screen" : "screen no-tabs"}>{children(d)}</main>
      {tabs && <GymBag d={d} />}
      {tabs && <MiniPlayer d={d} />}
      {/* Git, Gid: the pill on every tab screen (also mid-workout); on full-screen pages only his
          drawer, opened by their own Git button (openAssistant). */}
      <Assistant d={d} fab={!!tabs} />
      {tabs && <TabBar d={d} />}
    </>
  );
}
