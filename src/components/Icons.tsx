// Simple line icons, 2px stroke (section 2: no emoji in the interface).
type P = { size?: number };
const base = (size = 22) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2,
  strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const HomeIcon = ({ size }: P) => (<svg {...base(size)}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></svg>);
export const DumbbellIcon = ({ size }: P) => (<svg {...base(size)}><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></svg>);
export const CalendarIcon = ({ size }: P) => (<svg {...base(size)}><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>);
export const ChartIcon = ({ size }: P) => (<svg {...base(size)}><path d="M4 19h16" /><path d="M5 15l4-5 4 3 6-7" /></svg>);
export const YouIcon = ({ size }: P) => (<svg {...base(size)}><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0116 0v1" /></svg>);
export const ChevronLeft = ({ size }: P) => (<svg {...base(size)}><path d="M15 5l-7 7 7 7" /></svg>);
export const ChevronRight = ({ size }: P) => (<svg {...base(size)}><path d="M9 5l7 7-7 7" /></svg>);
export const ChevronDown = ({ size }: P) => (<svg {...base(size)}><path d="M5 9l7 7 7-7" /></svg>);
export const SearchIcon = ({ size }: P) => (<svg {...base(size)}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></svg>);
export const PlusIcon = ({ size }: P) => (<svg {...base(size)}><path d="M12 5v14M5 12h14" /></svg>);
export const ForkIcon = ({ size }: P) => (<svg {...base(size)}><path d="M7 3v8M4.5 3v5a2.5 2.5 0 005 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7v3H17" /></svg>);
export const BarcodeIcon = ({ size }: P) => (<svg {...base(size)}><path d="M4 7V5a1 1 0 011-1h2M17 4h2a1 1 0 011 1v2M20 17v2a1 1 0 01-1 1h-2M7 20H5a1 1 0 01-1-1v-2M8 8v8M11 8v8M14 8v8M17 8v8" /></svg>);
export const CheckIcon = ({ size }: P) => (<svg {...base(size)} strokeWidth={3}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>);
export const XIcon = ({ size }: P) => (<svg {...base(size)}><path d="M6 6l12 12M18 6L6 18" /></svg>);
// Three solid, evenly spaced dots (owner, Dec 15: like the music app, clearly a menu).
export const DotsIcon = ({ size }: P) => (<svg {...base(size)}><circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none" /></svg>);
export const TimerIcon = ({ size }: P) => (<svg {...base(size)}><circle cx="12" cy="13" r="7.5" /><path d="M12 9v4l2.5 2M10 2.5h4" /></svg>);
export const PlayIcon = ({ size }: P) => (<svg {...base(size)} fill="currentColor"><path d="M8 5.5v13l10.5-6.5z" /></svg>);
export const PauseIcon = ({ size }: P) => (<svg {...base(size)}><path d="M9 5v14M15 5v14" /></svg>);
export const StarIcon = ({ size, filled }: P & { filled?: boolean }) => (
  <svg {...base(size)} fill={filled ? "currentColor" : "none"}><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></svg>
);
export const RepeatIcon = ({ size }: P) => (<svg {...base(size)}><path d="M4 11V9a3 3 0 013-3h12l-3-3M20 13v2a3 3 0 01-3 3H5l3 3" /></svg>);

/**
 * GIDDIT's repeat emblem (owner, Dec 9): a circular arrow with the number of times inside, like a music app's
 * "repeat one" — our own shape, not the two-arrow loop other fitness apps use.
 */
export const RepeatTimes = ({ n, size = 30 }: { n: number; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
    <path d="M26.5 16a10.5 10.5 0 1 1-3.1-7.4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M24.6 3.6v5.6h-5.6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <text x="16" y="16" textAnchor="middle" dominantBaseline="central" fontSize={n > 9 ? 10 : 13} fontWeight="800" fill="currentColor" fontFamily="inherit">{n}</text>
  </svg>
);
/** Gym duffel bag: the queue (owner, Dec 11). */
export const BagIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M9 8V6.5A1.5 1.5 0 0110.5 5h3A1.5 1.5 0 0115 6.5V8" /><rect x="3" y="8" width="18" height="11" rx="3.5" /><path d="M3 12.5h18M9.5 12.5v2M14.5 12.5v2" /></svg>
);

/** Open / close (owner, Dec 12): one icon everywhere a section, bar or screen folds. − when open (tap to close),
 *  + when closed (tap to open), in a small circle so it reads as a button. */
export function OpenClose({ open, size = 18 }: { open: boolean; size?: number }) {
  return (
    <span className={`oc ${open ? "is-open" : ""}`} aria-hidden>
      {/* Stone look (owner's mockups, Dec 16): a quiet chevron, › when shut, turned down when open. */}
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 6l6 6-6 6" /></svg>
    </span>
  );
}

/** Activity tab: a pulse line. */
export function ActivityIcon({ size = 24 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 12h4l3-7 4 14 3-7h4" /></svg>;
}

/** "Add exercise" (owner, Dec 15: plain words, no icon), the same label everywhere. */
export function AddEx({ size = 16 }: { size?: number }) {
  void size; return <span className="addx">Add exercise</span>;
}
export const MicIcon = ({ size }: P) => (<svg {...base(size)}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" /></svg>);
export const DropIcon = ({ size }: P) => (<svg {...base(size)}><path d="M12 3.5s6 6.4 6 10.6a6 6 0 01-12 0c0-4.2 6-10.6 6-10.6z" /></svg>);
