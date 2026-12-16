"use client";

// The live bar (owner, Dec 16): everything for the workout in ONE compact bar at the top, out of the way, so the
// screen is free to see your sets. The clock with sets and time left (tap = pause / resume; "Start clock" while
// warming up), ‹ › to go to the previous or next part, and one ⋯ that holds every option: Save, Timer, Add a part,
// Finish later, Can't finish, End workout. No bar at the bottom (it was "all over the place"). Giddit stays in the
// middle of the tab bar.
import { ActionMenu, MI } from "../ActionMenu";
import { PauseIcon, PlayIcon } from "../Icons";
import { TimerIcon } from "./ExtrasCard";

export function LiveDock({ paused, waiting, clock, line, allDone, saved, name, onPrev, onNext, onToggle, onStartClock, onSave, onTimer, onAddPart, onLater, onStop, onEnd }: {
  paused: boolean; waiting: boolean; clock: string; line: string; allDone: boolean; saved: boolean; name: string;
  onPrev: (() => void) | null; onNext: (() => void) | null;
  onToggle: () => void; onStartClock: () => void; onSave: () => unknown; onTimer: () => void; onAddPart: () => void;
  onLater: () => void; onStop: () => void; onEnd: () => void;
}) {
  // Stone mockup (Dec 16): one quiet line, a green dot (grey when paused) and "8 of 20 sets · ~25 min left". Tap it to
  // pause or go on; the ⋯ at the end holds everything else. No big clock, no ‹ › squares.
  return (
    <div className={`live-top st-status ${paused ? "paused" : ""}`} role="group" aria-label="Workout controls">
      {waiting ? (
        <button className="st-line" onClick={onStartClock}><i aria-hidden /><PlayIcon size={13} /> Start clock · warm up first</button>
      ) : (
        <button className="st-line" onClick={onToggle} aria-label={`${paused ? "Paused" : clock}. ${line}. Tap to ${paused ? "go on" : "pause"}`}>
          <i aria-hidden />{paused ? <>Paused · tap to go on</> : <>{line}</>}
          {!paused && <span className="st-pause" aria-hidden><PauseIcon size={11} /></span>}
        </button>
      )}
      <span className={`lt-more ${allDone ? "done" : ""}`}>
        <ActionMenu label={name}
          top={[
            { icon: MI.bookmark(saved), label: saved ? "Saved" : "Save", on: saved, onClick: onSave },
            { icon: <TimerIcon size={22} />, label: "Timer", close: true, onClick: onTimer },
            { icon: MI.add, label: "Add a part", close: true, onClick: onAddPart },
          ]}
          groups={[[
            { icon: <PauseIcon size={20} />, label: "Finish later", sub: "Pause and pick up where you left off", onClick: onLater },
            { icon: <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="12" r="9" /><rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" stroke="none" /></svg>, label: "Can't finish", sub: "Save what you did and stop here", onClick: onStop },
            { icon: <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>, label: "End workout", sub: allDone ? "Every set done. Save it." : "Save it as done", onClick: onEnd },
          ]]} />
      </span>
    </div>
  );
}
