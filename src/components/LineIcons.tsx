// Thin line icons for the stone look (Luchainz's mockups, Dec 16): one stroke weight, round ends, each drawn to look
// like the thing it names (a kettlebell is a kettlebell, a mat is a rolled mat). 24×24, currentColor.
import type { ReactNode } from "react";

const P: Record<string, ReactNode> = {
  stopwatch: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5" /></>,
  venus: <><circle cx="12" cy="9" r="5.5" /><path d="M12 14.5V22M8.5 18.5h7" /></>,
  mars: <><circle cx="10" cy="14" r="6" /><path d="M14.5 9.5L20 4M15 4h5v5" /></>,
  dumbbell: <g transform="rotate(-45 12 12)"><path d="M7 12h10" /><rect x="3.5" y="8" width="3.5" height="8" rx="1.2" /><rect x="17" y="8" width="3.5" height="8" rx="1.2" /><path d="M1.8 10.5v3M22.2 10.5v3" /></g>,
  athlete: <><circle cx="15" cy="4.5" r="2" /><path d="M10 21l2.5-5.5L10 12l3.5-4 3 3.5H20M12.5 15.5l3 1.5 1 4.5M13.5 8H9l-3 3" /></>,
  bandage: <><rect x="2.8" y="8" width="18.4" height="8" rx="4" transform="rotate(-45 12 12)" /><path d="M10.5 10.5h.01M13.5 13.5h.01M13.5 10.5h.01M10.5 13.5h.01" /></>,
  yoga: <><circle cx="12" cy="4.5" r="2" /><path d="M12 7.5v6M12 9.5l-5 2.5M12 9.5l5 2.5M12 13.5l-4.5 4 3 3M12 13.5l4.5 4-3 3" /></>,
  heartPulse: <><path d="M20.4 12.6A5 5 0 0012 6.1a5 5 0 00-8.4 6.5L12 21z" /><path d="M3.5 12.5h4l1.5-3 3 6 1.5-3h7" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  star: <path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z" />,
  sparkle: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" /></>,
  list: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r=".6" /><circle cx="4.5" cy="12" r=".6" /><circle cx="4.5" cy="18" r=".6" /></>,
  bowl: <><path d="M3.5 11h17a8.5 8.5 0 01-17 0z" /><path d="M8 20h8" /></>,
  camera: <><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  book: <><path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3z" /><path d="M5 17a3 3 0 013-3h10" /></>,
  people: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0111 0" /><circle cx="17" cy="9" r="2.4" /><path d="M15.5 14.2A4.5 4.5 0 0121 18.5" /></>,
  cap: <><path d="M2.5 9.5L12 5l9.5 4.5L12 14z" /><path d="M6.5 11.5V16c3 2 8 2 11 0v-4.5" /></>,
  trophy: <><path d="M8 4h8v5a4 4 0 01-8 0z" /><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4" /></>,
  medal: <><circle cx="12" cy="15" r="5" /><path d="M9 4l3 6 3-6M8 4h8" /></>,
  bookmark: <path d="M7 4h10v16l-5-3.5L7 20z" />,
  repeat: <><path d="M4 11V9a3 3 0 013-3h12l-3-3M20 13v2a3 3 0 01-3 3H5l3 3" /></>,
  chat: <path d="M5 5h14v10H10l-4 4v-4H5z" />,
  pin: <><path d="M12 21s6-6 6-11a6 6 0 00-12 0c0 5 6 11 6 11z" /><circle cx="12" cy="10" r="2.2" /></>,
  headphones: <><path d="M4 15v-3a8 8 0 0116 0v3" /><rect x="3.5" y="14" width="4" height="6" rx="1.5" /><rect x="16.5" y="14" width="4" height="6" rx="1.5" /></>,
  music: <><path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>,
  file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /></>,
  clip: <path d="M8 12.5l6-6a3 3 0 014 4l-7.5 7.5a5 5 0 01-7-7L11 4.5" />,
  map: <><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".8" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M3 20h18" />,
  trend: <><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  sprout: <><path d="M12 21v-9" /><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 10c0-3 2.5-5 6-5 0 3-2.5 5-6 5z" /></>,
  flag: <><path d="M5 21V4" /><path d="M5 4h12l-2 4 2 4H5" /></>,
  shoe: <path d="M3 16v-4l5-6 2 3 3 1 7 3v3zM3 19h18" />,
  road: <path d="M8 3L4 21M16 3l4 18M12 4v3M12 10v3M12 16v3" />,
  flame: <path d="M12 3c1 3 5 5 5 10a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z" />,
  stretch: <><circle cx="12" cy="4.5" r="1.8" /><path d="M4 9l8 1.5L20 9M12 10.5V15l-4 6M12 15l4 6" /></>,
  lotus: <><circle cx="12" cy="5" r="1.8" /><path d="M12 8v5M7 10l5 3 5-3M4 19c2-3 5-4 8-4s6 1 8 4z" /></>,
  hand: <path d="M8 13V6a1.5 1.5 0 013 0v5V4.5a1.5 1.5 0 013 0V11V6a1.5 1.5 0 013 0v8a7 7 0 01-7 7h-.5a6 6 0 01-5-2.7L3 14.5a1.6 1.6 0 012.5-2z" />,
  lockKey: <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></>,
  scale: <><path d="M12 4v16M7 20h10M5 7h14" /><path d="M5 7l-2.5 6a2.5 2.5 0 005 0zM19 7l-2.5 6a2.5 2.5 0 005 0z" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M5.2 18.8l1.4-1.4M17.4 6.6l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" />,
  coffee: <><path d="M4 9h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5z" /><path d="M17 11h1.5a2.5 2.5 0 010 5H17M8 3v3M12 3v3" /></>,
  cart: <><path d="M3 4h2.5l2 11h11l2-8H6.5" /><circle cx="9" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></>,
  run: <><circle cx="14" cy="4.5" r="1.6" /><path d="M8 21l3-6 3 2 1 4M6 12l3-3 4 1 2 3 3 1M11 15l2-5" /></>,
  pencil: <><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19z" /><path d="M14.5 6.5l3 3" /></>,
  drop: <path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" />,
  fork: <><path d="M7 3v7a2 2 0 002 2M11 3v7a2 2 0 01-2 2v9M9 3v6" /><path d="M17 21V3c-2 0-3 3-3 7 0 2 1 3 3 3" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" /></>,
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />,
  playCircle: <><circle cx="12" cy="12" r="9" /><path d="M10 8.5v7l5.5-3.5z" /></>,
  clock: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M10 2.5h4" /></>,
  bars: <path d="M6 19v-4M12 19V9M18 19V5" />,
  noGear: <path d="M9 6a3 3 0 10-3 3h12a3 3 0 10-3-3v12a3 3 0 103-3H6a3 3 0 103 3z" />,
  kettlebell: <><path d="M8.5 9.5a3.5 3.5 0 117 0" /><path d="M7 11.5a6.5 6.5 0 1010 0c-.8-1-1.8-2-5-2s-4.2 1-5 2z" fill="currentColor" /></>,
  barbell: <><path d="M3 12h18" /><rect x="5" y="7.5" width="3" height="9" rx="1" /><rect x="16" y="7.5" width="3" height="9" rx="1" /><path d="M3 10v4M21 10v4" /></>,
  bench: <><path d="M3 11.5l12 3M5 12v6M13 14v4M3.5 18h3M11.5 18h3" /><path d="M15 14.5l5.5-6" /><circle cx="18.5" cy="6.5" r="1.5" /></>,
  band: <><path d="M5 18c0-6 4-12 7-12s7 6 7 12" /><path d="M3.5 18h3M17.5 18h3" /></>,
  pullup: <><path d="M3 4h18M6 4v16M18 4v16" /><path d="M10 4v3a2 2 0 004 0V4" /></>,
  jumprope: <><path d="M6 3.5h2.5v5.5H6zM15.5 3.5H18v5.5h-2.5z" /><path d="M7.2 9v4.5a4.8 4.8 0 009.6 0V9" /></>,
  mat: <><path d="M3 16.5c0-2.5 2-4.5 4.5-4.5H20v5H7.5A2.5 2.5 0 013 16.5z" /><circle cx="7.5" cy="14.5" r="2.5" /><path d="M10 12l6-6 3 3-3 3" /></>,
  roller: <><rect x="3" y="9" width="18" height="6" rx="3" /><path d="M7 9v6M17 9v6" /></>,
  box: <><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></>,
  machine: <><path d="M5 21V3h4v18M5 8h4M9 6h8l2 4v11" /><path d="M13 14h6M13 14v7" /></>,
  ball: <><circle cx="12" cy="12" r="8.5" /><path d="M4 9.5c5 2 11 2 16 0M5 16c4-1.5 10-1.5 14 0" /></>,
  strap: <path d="M4 7c4 0 4 10 8 10s4-10 8-10M4 7v0M20 7v0" />,
  cardio: <><path d="M3 12h4l2-5 4 10 2-5h6" /></>,
  bookOpen: <><path d="M3 5.5c3-1.2 6-1 9 1 3-2 6-2.2 9-1v13c-3-1.2-6-1-9 1-3-2-6-2.2-9-1zM12 6.5v13" /></>,
  shield: <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" />,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8.5 10.5V7.5a3.5 3.5 0 017 0v3" /></>,
  atom: <><circle cx="8" cy="8" r="3.5" /><circle cx="16" cy="8" r="3.5" /><circle cx="12" cy="15.5" r="3.5" /></>,
  sliders: <path d="M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" />,
  dots: <><circle cx="12" cy="12" r="9" /><path d="M8 12h.01M12 12h.01M16 12h.01" strokeWidth="2.6" /></>,
  swap: <path d="M7 4L3.5 7.5 7 11M3.5 7.5H18M17 13l3.5 3.5L17 20M20.5 16.5H6" />,
  wave: <path d="M3 12h1.5M6.5 9v6M9.5 5.5v13M12.5 8v8M15.5 4.5v15M18.5 9v6M21 12h0" />,
};

export function Li({ k, size = 20, sw = 1.7 }: { k: string; size?: number; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="li">
      {P[k] ?? P.dumbbell}
    </svg>
  );
}

/** Gear id (lib/places GEAR) → the icon that looks like it. */
export const GEAR_ICON: Record<string, string> = {
  dumbbells: "dumbbell", kettlebells: "kettlebell", barbell: "barbell", bench: "bench", medball: "ball", ball: "ball",
  bands: "band", minibands: "band", jumprope: "jumprope", battleropes: "strap", dipbars: "pullup", pullupbar: "pullup",
  mat: "mat", strap: "strap", foamroller: "roller", abwheel: "roller", box: "box", cable: "machine", treadmill: "cardio",
  bike: "cardio", rower: "cardio", stairmaster: "cardio",
};
export const gearIcon = (id: string) => GEAR_ICON[id] ?? (id.startsWith("m-") ? "machine" : "dumbbell");

/** Curated category → its line icon and one-word subtitle (mockup). */
export const CURATED_LOOK: Record<string, { ic: string; sub: string; tint: string; short?: string }> = {
  quick: { ic: "stopwatch", sub: "15-20 min", tint: "quick" },
  women: { ic: "venus", sub: "Targeted programs", tint: "women" },
  men: { ic: "mars", sub: "Hypertrophy", tint: "men" },
  athlete: { ic: "athlete", sub: "Performance", tint: "athlete" },
  rehab: { ic: "bandage", sub: "Mobility", tint: "rehab" },
  stretch: { ic: "yoga", sub: "Flexibility", tint: "stretch", short: "Stretch & Yoga" },
  cardio: { ic: "heartPulse", sub: "Endurance", tint: "cardio", short: "Cardio" },
};


/** Old emoji badges → line icons (stone look, Dec 16: "monochrome icons, no emoji"). */
const EMOJI: Record<string, string> = {
  "★": "star", "⭐": "star", "✨": "sparkle", "📋": "list", "✏️": "pencil", "✍️": "pencil", "🕑": "clock", "🕘": "clock", "⏱️": "clock", "⏱": "clock",
  "📅": "calendar", "🗓": "calendar", "🗓️": "calendar", "💪": "dumbbell", "🏋": "dumbbell", "🏋️": "dumbbell", "🏃": "run", "👟": "shoe", "💧": "drop",
  "🔥": "flame", "🎯": "target", "📷": "camera", "📓": "book", "👥": "people", "🎓": "cap", "🔐": "lockKey", "🛡️": "shield", "🛡": "shield",
  "🏆": "trophy", "🏅": "medal", "🔖": "bookmark", "🔁": "repeat", "💬": "chat", "📍": "pin", "🎧": "headphones", "🎵": "music", "📄": "file",
  "📎": "clip", "🗺️": "map", "🗺": "map", "📊": "chart", "📈": "trend", "🌱": "sprout", "🏁": "flag", "🛣️": "road", "🛣": "road", "🤸": "stretch",
  "🧘": "lotus", "👏": "hand", "🙌": "hand", "🤝": "hand", "🧠": "atom", "🛒": "cart", "☕": "coffee", "☀️": "sun", "⚙️": "sliders", "⚙": "sliders", "⚖️": "scale", "⚖": "scale", "❤️": "heartPulse", "⚡": "flame", "🌙": "moon", "🎉": "sparkle", "👋": "hand",
};
const FOOD = /[\u{1F345}-\u{1F37F}\u{1F950}-\u{1F96F}\u{1F9C0}-\u{1F9CB}\u{1FAD0}-\u{1FADB}]|🍽|🥜|🥛|🫐/u;
export function emIcon(e: string): string | null {
  const k = EMOJI[e] ?? EMOJI[e.replace(/\uFE0F/g, "")];
  return k ?? (FOOD.test(e) ? "fork" : null);
}
export function Em({ e, size = 20 }: { e: string; size?: number }) {
  const k = emIcon(e);
  return k ? <Li k={k} size={size} /> : <>{e}</>;
}
/** Text with emoji in it ("🔥 3-day streak", "Goal hit 🎉"): the emoji drop out, the words stay. */
export const noEmoji = (t: string) => t.replace(/\p{Extended_Pictographic}\uFE0F?(\u200D\p{Extended_Pictographic}\uFE0F?)*/gu, "").replace(/\s{2,}/g, " ").trim();
