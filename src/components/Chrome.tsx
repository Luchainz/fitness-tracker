"use client";

import { Li } from "./LineIcons";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAccount } from "@/lib/account";
import { loadSimilar, shareLearning } from "@/lib/learn";
import { useData } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { YouIcon, ActivityIcon, ChevronLeft, DumbbellIcon, HomeIcon, MicIcon, PlayIcon } from "./Icons";
import { Assistant, Sparkle, openAssistant } from "./Assistant";
import { giddOn } from "@/lib/helpWith";
import { update } from "@/lib/store";
import { timerMs, useNow, useSharedTimer } from "./workout/timer";
import { elapsedSeconds } from "@/lib/workouts";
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
  if (live) return { href: `/workout/${live.id}`, live: true, label: "Train", w: live };
  // Train is navigation only (owner, Dec 15): it opens the Train page (next workout + its one Start). The Start bar on
  // a workout page is the only way to start it, so the tab never looks like a second Start.
  return { href: "/train", live: false, label: "Train" };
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

const WorkoutsIc = () => <Li k="dumbbell" size={22} />;
/** You: an outlined person in a circle (mockup). */
const YouIc = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden><circle cx="12" cy="12" r="9.2" /><circle cx="12" cy="10" r="3.2" /><path d="M6.2 18.4a6.6 6.6 0 0111.6 0" /></svg>;

export function TabBar({ d }: { d: Data }) {
  const path = usePathname();
  const t = trainTarget(d);
  useCompactOnScroll(path);
  const onTrain = t.live ? path === t.href : path.startsWith("/train") || path.startsWith("/run");
  const tab = (href: string, label: string, Icon: (p: { size?: number }) => ReactNode, on: boolean) => (
    <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}><Icon /><span className="tab-lbl">{label}</span></Link>
  );
  return (
    <nav className="tabbar" aria-label="Main">
      {tab("/", "Home", HomeIcon, path === "/")}
      {tab("/workout", "Workouts", WorkoutsIc, path.startsWith("/workout") || path.startsWith("/workout/browse") || path.startsWith("/workout/new") || path.startsWith("/exercises") || path.startsWith("/programs") || path.startsWith("/moves"))}
      {giddOn(d) ? (
        // Giddit is the middle button when he's on (owner, Dec 15): tap and talk. The workout in progress lives in the
        // Live pill at the top instead. With Giddit off, the middle button stays Train / Live as before.
        <button className="train-tab gidd-tab" aria-label="Talk to Giddit" aria-haspopup="dialog" onClick={() => openAssistant(undefined, true)}>
          <span className="train-ic"><Li k="wave" size={26} sw={2} /></span><span className="train-label">Giddit</span>
        </button>
      ) : (
      <Link href={t.href} className={`train-tab ${onTrain ? "on" : ""} ${t.live ? (t.w?.status === "paused" ? "live paused" : "live") : ""}`} aria-label={t.live ? "Back to your workout in progress" : "Train: your next workout"}>
        {t.w ? <LiveTab w={t.w} here={path === t.href} /> : <><span className="train-ic"><PlayIcon size={22} /></span><span className="train-label">{t.label}</span></>}
      </Link>
      )}
      {tab("/progress", "Activity", ActivityIcon, ACTIVITY.some((p) => path.startsWith(p)))}
      {tab("/you", "You", YouIc, YOU.some((p) => path.startsWith(p)))}
    </nav>
  );
}

/**
 * The middle button during a workout (owner, Dec 15: "choose one"). It is the only workout clock: it pulses and shows
 * the running time (or "Paused"), and tap it from anywhere to get back. Away from the workout while you rest, it shows
 * the rest countdown instead, so you know when to head back.
 */
function LiveTab({ w, here }: { w: Workout; here: boolean }) {
  const [timer] = useSharedTimer(w.id);
  const now = useNow(w.status === "in_progress" || (!!timer && timer.mode === "down"));
  // "Go" shows for a minute after rest ends, then the button goes back to the workout clock (no stale "Go").
  const resting = !here && !!timer && timer.mode === "down" && !(timer.running && now - timer.ref > 60_000) && !(!timer.running && timer.stored <= 0);
  const left = resting ? Math.max(0, Math.ceil(timerMs(timer!, now) / 1000)) : 0;
  const t = Math.floor(elapsedSeconds(w, now));
  const run = t >= 3600 ? `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}h` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  return (
    <>
      <span className="train-ic"><span className="live-dot" aria-hidden /><span className="live-clock">{resting ? (left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "Go") : w.status === "paused" ? "❚❚" : run}</span></span>
      {/* One steady label (owner, Dec 15): the state (rest countdown, Go, paused, clock) sits on the button itself. */}
      <span className="train-label">Train</span>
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

/** The Live pill (owner, Dec 15): with Giddit as the middle button, a workout in progress shows as a small pill at the
 *  top of every screen: name, clock, pause / play. Tap it to open your workout; it goes away when you end it. */
function LivePill({ d }: { d: Data }) {
  const path = usePathname();
  const router = useRouter();
  const w = Object.values(d.workouts).find((x) => x.status === "in_progress" || x.status === "paused");
  const now = useNow(!!w && w.status === "in_progress");
  if (!w || path === `/workout/${w.id}`) return null;
  const t = Math.floor(elapsedSeconds(w, now));
  const clock = t >= 3600 ? `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}h` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
  const paused = w.status === "paused";
  const toggle = () => update((dd) => {
    const x = dd.workouts[w.id];
    if (!x) return;
    if (x.status === "paused") { x.status = "in_progress"; x.runningSince = Date.now(); x.waiting = false; x.clockOn = true; }
    else { if (x.runningSince) { x.elapsedMs += Date.now() - x.runningSince; x.runningSince = undefined; } x.status = "paused"; }
  });
  return (
    <div className={`live-pill ${paused ? "paused" : ""}`} role="status">
      <button className="lp-open" onClick={() => router.push(`/workout/${w.id}`)} aria-label={`Open ${w.name || "your workout"}`}>
        <span className="lp-dot" aria-hidden /><span className="lp-name">{w.name || "Workout"}</span><b className="num">{paused ? "Paused" : w.waiting ? "Warm-up" : clock}</b>
      </button>
      <button className="lp-btn" aria-label={paused ? "Resume" : "Pause"} onClick={toggle}>
        {paused ? <PlayIcon size={14} /> : <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>}
      </button>
    </div>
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
  useEffect(() => { if (d && signedIn) { void shareLearning(d, true); void loadSimilar(d, true); } }, [signedIn]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d || missing) return <div className="screen" aria-busy="true" />;
  return (
    <>
      <main className={tabs ? "screen" : "screen no-tabs"}>{children(d)}</main>
      {tabs && <GymBag d={d} />}
      {/* Git, Giddit: the pill on every tab screen (also mid-workout); on full-screen pages only his
          drawer, opened by their own Git button (openAssistant). */}
      <Assistant d={d} fab={!!tabs} />
      {tabs && <TabBar d={d} />}
      {tabs && giddOn(d) && <LivePill d={d} />}
    </>
  );
}
