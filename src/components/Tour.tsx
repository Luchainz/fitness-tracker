"use client";

// Tours (owner, Dec 12): for people who'd rather not talk to their phone, every main page has a small "?" by its
// title. Tap it and Giddit explains, in plain words, what the page has and how to use it, with a tap to each thing. No
// pop-ups: it only opens when you tap it, or when you start the full tour from Settings (then Next walks every page).
import { giddOn } from "@/lib/helpWith";
import { getData } from "@/lib/store";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { openAssistant } from "./Assistant";
import { XIcon } from "./Icons";

export type TourKey = "home" | "workouts" | "train" | "activity" | "nutrition" | "you" | "saved";
type Stop = { title: string; href: string; intro: string; items: [string, string][] };

export const TOURS: Record<TourKey, Stop> = {
  home: { title: "Home", href: "/", intro: "Your day at a glance. I sit at the top and tell you what's on.", items: [
    ["My card (Giddit)", "Today's workout, water, your next meal and how much to eat. Tap a button on any row to do it."],
    ["This week", "Your 7 days. Tap a day to see it, + to add a workout, swipe for other weeks."],
    ["Today's workout", "Start it, or pick another."],
    ["Edit Home", "At the bottom: choose which cards show here."]] },
  workouts: { title: "Workouts", href: "/workout", intro: "Find a workout at your level, or an exercise for one body part.", items: [
    ["Your level", "Beginner, Intermediate or Advanced. Switch it any time and the workouts change."],
    ["Workouts at your level", "Tap one to see every exercise, the time, and Start."],
    ["Want something else?", "Tell me what you want and I'll build it. Or build one yourself."],
    ["Browse by body part", "Every exercise for chest, back, arms and more, with how-to videos."]] },
  train: { title: "Train", href: "/train", intro: "Where you start moving.", items: [
    ["Today's workout", "If one's planned, it's here to start."],
    ["Nothing planned?", "Tell me what you feel like and how long you've got, and I'll build it. Or pick one yourself, or go again on a past one."],
    ["Runs", "Running workouts are in Workouts. Start one to track GPS miles or a treadmill run."],
    ["During a workout", "Check off sets, the rest timer runs by itself. − shrinks it, X stops the timer."]] },
  nutrition: { title: "Nutrition", href: "/food", intro: "What you eat and drink, with real food numbers.", items: [
    ["Your day", "Calories left and each meal: ✓ eaten, ○ planned. ‹ › to see another day or plan ahead."],
    ["+ Log food", "Type it, say it, scan it, or pick from your meals. Numbers come from USDA and Open Food Facts."],
    ["⚒ Plan", "A meal plan from your meals, one you have, a ready-made one, or from scratch."],
    ["⋯", "Goals, water goal and what to eat & why."]] },
  activity: { title: "Activity", href: "/progress", intro: "How you're doing, at a glance.", items: [
    ["My read on your week", "How many workouts you've done, what's waited too long, and one tap to plan it."],
    ["This week and your plan", "Your 7 days, and where you are in your plan. Tap a week or month to see it."],
    ["Food & water", "Today's numbers, +8 oz, and Open Nutrition for logging, scanning and meal plans."],
    ["Lifts, Body, History, Goals", "Tap + on any to open it."]] },
  you: { title: "You", href: "/you", intro: "You, your settings, and everything else in the app.", items: [
    ["With Giddit", "What I've built and changed for you."],
    ["More", "Nutrition, Journal, Friends, Learn, Equipment, Settings and Account."]] },
  saved: { title: "Saved", href: "/saved", intro: "Everything you kept, in one place.", items: [
    ["Workouts and Exercises", "Tap the bookmark on any workout or exercise to keep it here."],
    ["My workouts & plans, Sent & shared, Meal plan", "Everything you built (use it again, change it, copy it, send it), ones you sent, and your meal plan."]] },
};
const ORDER: TourKey[] = ["home", "workouts", "train", "activity", "you", "saved"];
const KEY = "giddit:tour"; // set while the full tour is running

export function startFullTour(go: (href: string) => void) {
  try { localStorage.setItem(KEY, "home"); } catch { /* private mode */ }
  go("/");
}

/** The small "?" by a page title. */
export function TourButton({ page }: { page: TourKey }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { try { if (localStorage.getItem(KEY) === page) setOpen(true); } catch { /* */ } }, [page]);
  return (
    <>
      <button className="tour-btn" aria-label={`What's on ${TOURS[page].title}?`} onClick={() => setOpen(true)}>?</button>
      {open && <TourSheet page={page} onClose={() => setOpen(false)} />}
    </>
  );
}

function TourSheet({ page, onClose }: { page: TourKey; onClose: () => void }) {
  const router = useRouter();
  const t = TOURS[page];
  const full = (() => { try { return localStorage.getItem(KEY) === page; } catch { return false; } })();
  const i = ORDER.indexOf(page), next = ORDER[i + 1];
  const stop = () => { try { localStorage.removeItem(KEY); } catch { /* */ } onClose(); };
  const goNext = () => { try { localStorage.setItem(KEY, next); } catch { /* */ } onClose(); router.push(TOURS[next].href); };
  return (
    <div className="sheet-back" onClick={full ? stop : onClose}>
      <div className="sheet tour-sheet" role="dialog" aria-modal="true" aria-label={`${t.title} tour`} onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <span className="gid-top"><span className="gid-av" aria-hidden>✦</span><span><b>{t.title}</b> <small>{full ? `· tour ${i + 1} of ${ORDER.length}` : "· what's here"}</small></span></span>
          <button className="icon-btn sm" aria-label="Close" onClick={full ? stop : onClose}><XIcon size={18} /></button>
        </div>
        <p className="gid-say" style={{ fontWeight: 500 }}>{t.intro}</p>
        <ol className="tour-list">{t.items.map(([h, s]) => <li key={h}><b>{h}</b><span>{s}</span></li>)}</ol>
        {full ? (
          <div className="row" style={{ gap: 8 }}>
            <button className="btn grow" onClick={stop}>End tour</button>
            {next ? <button className="btn primary grow" onClick={goNext}>Next: {TOURS[next].title} ›</button> : <button className="btn primary grow" onClick={stop}>Done</button>}
          </div>
        ) : (
          <div className="row" style={{ gap: 8 }}>
            {giddOn(getData()) && <button className="btn grow" onClick={() => { onClose(); openAssistant(`Tell me more about the ${t.title} page`, false, true); }}>Ask Giddit more</button>}
            <button className="btn primary grow" onClick={onClose}>Got it</button>
          </div>
        )}
      </div>
    </div>
  );
}
