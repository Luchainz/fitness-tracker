import type { Data, Notify, Settings, Theme } from "./types";

// Theme colour (handoff section 2, "Theme colour"). Everything that uses the accent follows one hue / strength /
// brightness. Colours that carry meaning (options A–D, muscles, lesson topics, friend-blue, status) never change.

/** The GIDDIT brand look (Luchainz's stone mockups, Dec 16): black buttons on warm off-white, green for done and
 *  progress. Kept under the old name so saved settings still match. */
export const GREEN: Theme = { h: 150, s: 75, l: 29, name: "Ink & green" };
/** Saved before Dec 16's stone look: the calm teal brand. Treated as the brand so nobody is left on a stray teal. */
const OLD_BRAND = { h: 173, s: 80, l: 30 };

export const QUICK_PICKS: Theme[] = [
  GREEN,
  { h: 173, s: 80, l: 40, name: "Teal" },
  { h: 80, s: 89, l: 60, name: "Lime" },
  { h: 322, s: 85, l: 68, name: "Pink" },
  { h: 268, s: 85, l: 68, name: "Purple" },
  { h: 212, s: 95, l: 62, name: "Blue" },
  { h: 28, s: 100, l: 60, name: "Orange" },
  { h: 2, s: 90, l: 62, name: "Red" },
  { h: 46, s: 95, l: 55, name: "Gold" },
  { h: 195, s: 60, l: 72, name: "Ice" },
  { h: 0, s: 0, l: 68, name: "Grey" },
];

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** hsl → [r, g, b] in 0–1. */
function rgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
const hex = (h: number, s: number, l: number) =>
  "#" + rgb(h, s, l).map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("");

function luminance(h: number, s: number, l: number) {
  const [r, g, b] = rgb(h, s, l).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export type Mode = "light" | "dark";

/** The accent tokens for a theme, as CSS custom properties. In light mode `--accent` is the deeper shade for text and
 * lines on white, and `--accent-fill` the bright one buttons are filled with; in dark mode they're the same. */
export function themeVars(t: Theme, mode: Mode = "light"): Record<string, string> {
  // The brand colour is checked before clamping: its lightness (30) sits below the range picked colours use.
  const brand = [GREEN, OLD_BRAND].some((b) => t.h === b.h && t.s === b.s && t.l === b.l);
  const h = clamp(t.h, 0, 360), s = clamp(t.s, 0, 100), l = clamp(t.l, 45, 75);
  if (mode === "light") {
    if (brand) {
      return {
        "--accent": "#0a7c56", "--accent-fill": "#141518", "--accent-hover": "#26282e", "--on-accent": "#ffffff",
        "--accent-soft-bg": "rgba(16, 185, 129, .12)", "--accent-border": "#b5e3d1", "--accent-done-bg": "#eef8f3",
      };
    }
    return {
      "--accent": hex(h, Math.min(s, 85), s < 10 ? 32 : 34),
      "--accent-fill": hex(h, s, l),
      "--accent-hover": hex(h, s, Math.max(40, l - 6)),
      "--on-accent": luminance(h, s, l) > 0.18 ? hex(h, s, 5) : "#ffffff",
      "--accent-soft-bg": hex(h, Math.min(100, s), 94),
      "--accent-border": hex(h, 0.8 * s, 78),
      "--accent-done-bg": hex(h, 0.6 * s, 97),
    };
  }
  // The brand look keeps its exact hexes: light buttons on a near-black page in dark mode.
  if (brand) {
    return {
      "--accent": "#34d399", "--accent-fill": "#f2efe9", "--accent-hover": "#ffffff", "--on-accent": "#141518",
      "--accent-soft-bg": "#14261c", "--accent-border": "#244a33", "--accent-done-bg": "#101a14",
    };
  }
  return {
    "--accent": hex(h, s, l),
    "--accent-fill": hex(h, s, l),
    "--accent-hover": hex(h, Math.min(100, s + 5), Math.min(82, l + 10)),
    "--on-accent": luminance(h, s, l) > 0.18 ? hex(h, s, 5) : "#ffffff",
    "--accent-soft-bg": hex(h, 0.45 * s, 13),
    "--accent-border": hex(h, 0.4 * s, 22),
    "--accent-done-bg": hex(h, 0.3 * s, 9),
  };
}

export function themeName(t: Theme): string {
  const q = QUICK_PICKS.find((p) => p.h === t.h);
  return t.name ?? q?.name ?? "Your colour";
}

/** Put a theme on the page (the whole app, or one element for a preview). */
export function applyTheme(t: Theme | undefined, el: HTMLElement = document.documentElement, mode?: Mode) {
  const root = el === document.documentElement;
  const m: Mode = mode ?? (document.documentElement.dataset.mode === "dark" ? "dark" : "light");
  if (root) document.documentElement.dataset.mode = m;
  const vars = themeVars(t ?? GREEN, m);
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  if (root) {
    try { localStorage.setItem(THEME_CACHE, JSON.stringify({ mode: m, vars })); } catch {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", m === "dark" ? "#121211" : "#F5F4F0");
  }
}

// Settings (3.22) ---------------------------------------------------------------------------------------------------
export const DEFAULT_NOTIFY: Notify = { reminders: true, sent: true, requests: true, cheers: true, tips: false };
export const DEFAULT_SETTINGS: Settings = { weekStart: "mon", rest: 90, notify: DEFAULT_NOTIFY };
export const settingsOf = (d: Data | null): Settings => ({ ...DEFAULT_SETTINGS, ...(d?.settings ?? {}), notify: { ...DEFAULT_NOTIFY, ...(d?.settings?.notify ?? {}) } });

/** The last theme's CSS values, kept so the next visit can paint it before the app loads (see THEME_BOOT). */
export const THEME_CACHE = "giddit:theme";

/** Run before the page paints, so a saved theme shows without a flash of the wrong colour. */
export const THEME_BOOT = `try{var c=JSON.parse(localStorage.getItem("${THEME_CACHE}")||"null"),r=document.documentElement;if(c&&c.vars){r.dataset.mode=c.mode==="dark"?"dark":"light";for(var k in c.vars)r.style.setProperty(k,c.vars[k])}}catch(e){}`;
