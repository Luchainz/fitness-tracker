"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAccount } from "@/lib/account";
import { shareLearning } from "@/lib/learn";
import { useData } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { YouIcon, ActivityIcon, ChevronLeft, DumbbellIcon, HomeIcon, PlayIcon } from "./Icons";
import { Assistant } from "./Assistant";
import { timerMs, useNow, useSharedTimer } from "./workout/timer";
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

/** The glass tab bar stays docked (owner, Dec 12). Only on pages long enough to scroll, scrolling down tucks it into a
 *  slimmer, icon-only pill so you see more; any scroll up, or the top of the page, brings the labels back. */
function useCompactOnScroll(path: string) {
  useEffect(() => {
    const html = document.documentElement;
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room < 240 || y < 80) delete html.dataset.scroll;
      else if (y > last + 6) html.dataset.scroll = "down";
      else if (y < last - 6) delete html.dataset.scroll;
      last = y;
    };
    delete html.dataset.scroll;
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); delete html.dataset.scroll; };
  }, [path]);
}

export function TabBar({ d }: { d: Data }) {
  const path = usePathname();
  const t = trainTarget(d);
  useCompactOnScroll(path);
  const onTrain = path === t.href || (t.href === "/train" && (path.startsWith("/train") || path.startsWith("/run"))) || (path.startsWith("/workout/") && !path.startsWith("/workout/browse") && !path.startsWith("/workout/new"));
  const tab = (href: string, label: string, Icon: (p: { size?: number }) => ReactNode, on: boolean) => (
    <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}><Icon /><span className="tab-lbl">{label}</span></Link>
  );
  return (
    <nav className="tabbar" aria-label="Main">
      {tab("/", "Home", HomeIcon, path === "/")}
      {tab("/workout", "Workouts", DumbbellIcon, path === "/workout" || path.startsWith("/workout/browse") || path.startsWith("/workout/new") || path.startsWith("/exercises") || path.startsWith("/programs") || path.startsWith("/moves"))}
      <Link href={t.href} className={`train-tab ${onTrain ? "on" : ""} ${t.live ? "live" : ""}`} aria-label={t.live ? "Back to your workout in progress" : t.label === "Today" ? "Train: today's workout" : "Train: build a workout or follow a program"}>
        {t.w ? <LiveTab w={t.w} here={path === t.href} /> : <><span className="train-ic"><PlayIcon size={22} /></span><span className="train-label">{t.label}</span></>}
      </Link>
      {tab("/progress", "Activity", ActivityIcon, ACTIVITY.some((p) => path.startsWith(p)))}
      {tab("/you", "You", YouIcon, YOU.some((p) => path.startsWith(p)))}
    </nav>
  );
}

/**
 * The middle button during a workout (owner, Dec 12: no doubled-up timers). The workout clock lives only in the
 * workout's top bar. Here: the play icon with a red dot, the one way back from anywhere. Away from the workout while
 * you rest, it shows the rest countdown instead, so you know when to head back. No mini player.
 */
function LiveTab({ w, here }: { w: Workout; here: boolean }) {
  const [timer] = useSharedTimer(w.id);
  const resting = !here && !!timer && timer.mode === "down";
  const now = useNow(resting);
  const left = resting ? Math.max(0, Math.ceil(timerMs(timer!, now) / 1000)) : 0;
  return (
    <>
      <span className="train-ic"><span className="live-dot" aria-hidden />{resting ? <span className="live-clock">{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "Go"}</span> : <PlayIcon size={22} />}</span>
      <span className="train-label">{resting ? "Rest" : w.status === "paused" ? "Paused" : "Live"}</span>
    </>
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
  // Giddit learns from everyone, anonymously (Settings → Help Giddit learn). Once per app open, after sign-in is known.
  const signedIn = !!useAccount().user;
  useEffect(() => { if (d && signedIn) void shareLearning(d, true); }, [signedIn]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d || missing) return <div className="screen" aria-busy="true" />;
  return (
    <>
      <main className={tabs ? "screen" : "screen no-tabs"}>{children(d)}</main>
      {tabs && <GymBag d={d} />}
      {/* Git, Giddit: the pill on every tab screen (also mid-workout); on full-screen pages only his
          drawer, opened by their own Git button (openAssistant). */}
      <Assistant d={d} fab={!!tabs} />
      {tabs && <TabBar d={d} />}
    </>
  );
}
