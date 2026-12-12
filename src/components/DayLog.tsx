"use client";

// Quick log (owner, Dec 10): the same tiles on Home and in the Journal — Meal, Water, Steps, Weight, Mood — and the
// Journal adds Sleep, Notes and Photos. Each opens a small sheet; every log can have a time (optional). From Home,
// "Open in Journal" goes to the same sheet on the Journal page.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MicButton } from "./MicButton";
import { MediaStrip } from "./MediaStrip";
import { mediaWhere } from "@/lib/media";
import { autoCount, macroLine, totals } from "@/lib/food";
import { AddFood, FoodTotals } from "./FoodLog";
import { IconTile, type GymIcon } from "./GymIcons";
import { Tick } from "./Tick";
import { DAY_TAGS, MOODS, blankEntry, logValue, logsOf, parseClock, removeLog, setValue, sleepBetween } from "@/lib/journal";
import { uid, update } from "@/lib/store";
import { nowHM, todayKey } from "@/lib/dates";
import type { Data, JournalEntry, Meal, MealCategory } from "@/lib/types";

export type LogKind = "meal" | "water" | "steps" | "weight" | "mood" | "sleep" | "notes" | "files";
const QUICK: LogKind[] = ["meal", "water", "steps", "weight", "mood"];
const MORE: LogKind[] = ["sleep", "notes", "files"];

export const MEAL_CATS: { k: MealCategory; label: string; emoji: string }[] = [
  { k: "breakfast", label: "Breakfast", emoji: "🍳" },
  { k: "lunch", label: "Lunch", emoji: "🥗" },
  { k: "dinner", label: "Dinner", emoji: "🍽" },
  { k: "snack", label: "Snack", emoji: "🥜" },
  { k: "beverage", label: "Drink", emoji: "☕" },
];
const WAKE = ["Drained", "Tired", "Okay", "Good", "Great"];
const TITLES: Record<LogKind, string> = {
  meal: "What did you eat?", water: "Water", steps: "Steps", weight: "Body weight", mood: "How was today?",
  sleep: "Sleep last night", notes: "Notes", files: "Photos, videos & files",
};

/** Ounces of water today (older entries kept cups). */
export const waterOz = (e?: JournalEntry) => e?.waterOz ?? Math.round((e?.water ?? 0) * 8);
const WATER_ADDS: [number, string][] = [[8, "Cup"], [16, "Bottle"], [32, "Big bottle"]];

/** "14:05" → "2:05p" */
export function hm(t?: string): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}${h < 12 ? "a" : "p"}`;
}

export function DayLog({ d, date = todayKey(), full = false, start, cards = true }: { d: Data; date?: string; full?: boolean; start?: LogKind | null; cards?: boolean }) {
  const e = d.journal[date];
  const [open, setOpen] = useState<LogKind | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => { if (start) setOpen(start); }, [start]);
  // Meals typed without numbers get counted in the background (≈ estimates).
  const uncounted = (e?.meals ?? []).filter((m) => m.text.trim() && m.kcal === undefined && !m.counted).length;
  useEffect(() => { if (uncounted) void autoCount(date); }, [uncounted, date]);
  const set = (fn: (x: JournalEntry) => void, msg?: string) => {
    update((x) => { const j = (x.journal[date] ??= blankEntry(date)); fn(j); j.updatedAt = Date.now(); });
    if (msg) { setSaved(msg); window.setTimeout(() => setSaved(null), 1800); }
  };
  const meals = e?.meals.filter((m) => m.text.trim()) ?? [];
  const mood = MOODS.find((m) => m.v === e?.mood);
  const files = full ? mediaWhere(d, (m) => m.where === "journal" && m.date === date) : [];
  const tile: Record<LogKind, { ic: GymIcon; name: string; sub: string }> = {
    meal: { ic: "meal", name: "Meal", sub: totals(meals).kcal ? `${totals(meals).kcal.toLocaleString()} cal` : meals.length ? `${meals.length} logged` : "" },
    water: { ic: "drop", name: "Water", sub: waterOz(e) ? `${waterOz(e)} oz` : "" },
    steps: { ic: "steps", name: "Steps", sub: e?.steps ? e.steps.toLocaleString() : "" },
    weight: { ic: "scale", name: "Weight", sub: e?.weight ? `${e.weight} lb` : "" },
    mood: { ic: "smile", name: "Mood", sub: mood ? mood.t : e?.tags?.length ? `${e.tags.length} tags` : "" },
    sleep: { ic: "moon", name: "Sleep", sub: e?.sleepMin ? `${Math.floor(e.sleepMin / 60)}h ${e.sleepMin % 60}m` : "" },
    notes: { ic: "note", name: "Notes", sub: e?.notes.trim() ? "Written" : "" },
    files: { ic: "clip", name: "Photos", sub: files.length ? `${files.length} added` : "" },
  };
  const btn = (k: LogKind) => {
    const t = tile[k];
    return (
      <button key={k} className={`ql-btn ${t.sub ? "on" : ""}`} onClick={() => setOpen(k)} aria-label={`${t.name}: ${t.sub || "log it"}`}>
        <IconTile name={t.ic} size={21} box={38} /><b>{t.name}</b><span className="ql-sub num">{t.sub || "Log"}</span>
      </button>
    );
  };
  return (
    <section className="quicklog" aria-label={full ? "Log your day" : "Quick log"}>
      <div className="between">
        <span className="label">{full ? "Log your day" : "Quick log"}</span>
        {saved ? <span className="small accent" role="status">{saved}</span> : !full && <Link className="link small" href="/journal">Journal ›</Link>}
      </div>
      <div className="ql-row">{QUICK.map(btn)}</div>
      {full && <div className="ql-row three">{MORE.map(btn)}</div>}
      {full && cards && (
        // Under the tiles (owner, Dec 10): everything logged today, one card each, tap to keep going on it.
        <div className="day-secs">
          {([...QUICK, ...MORE] as LogKind[]).map((k) => {
            const sec = detail(k, e, files);
            // One older entry with no time just repeats the summary, so it isn't listed again.
            const list = sec.rows.length === 1 && !sec.rows[0].time ? [] : sec.rows;
            const extra = list.length - 5;
            const rows = extra > 1 ? list.slice(0, 5) : list;
            const has = !!sec.summary || list.length > 0 || !!sec.chips?.length;
            return (
              <button key={k} className={`day-sec ${has ? "" : "empty"}`} onClick={() => setOpen(k)} aria-label={`${SEC_NAMES[k]}: ${has ? "add more" : "log it"}`}>
                <span className="ds-head">
                  <IconTile name={tile[k].ic} size={22} box={42} />
                  <span className="ds-titles"><b>{SEC_NAMES[k]}</b><small>{sec.summary || "Nothing yet"}</small></span>
                  <span className="ds-plus" aria-hidden>+</span>
                </span>
                {rows.length > 0 && (
                  <span className="ds-rows">
                    {rows.map((r, i) => (
                      <span key={i} className="ds-row">
                        <span className="ds-time num">{r.time ? hm(r.time) : "—"}</span>
                        <span className="ds-text">{r.text}{r.sub && <small>{r.sub}</small>}</span>
                      </span>
                    ))}
                    {extra > 1 && <span className="ds-more">+{extra} more · tap to see all</span>}
                  </span>
                )}
                {!!sec.chips?.length && <span className="ds-chips">{sec.chips.map((c) => <span key={c}>{c}</span>)}</span>}
              </button>
            );
          })}
        </div>
      )}
      {open && (
        <div className="sheet-back" onClick={() => setOpen(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={TITLES[open]} onClick={(ev) => ev.stopPropagation()}>
            <div className="between">
              <h2 className="h2 row" style={{ margin: 0, gap: 10 }}><IconTile name={tile[open].ic} size={20} box={36} />{TITLES[open]}</h2>
              <button className="icon-btn sm" aria-label="Close" onClick={() => setOpen(null)}>✕</button>
            </div>
            <LogSheet k={open} d={d} date={date} e={e} set={set} close={() => setOpen(null)} />
            {!full && <Link className="link small" style={{ alignSelf: "center" }} href={`/journal?open=${open}`}>Open in Journal ›</Link>}
          </div>
        </div>
      )}
    </section>
  );
}

const ICON_OF: Record<LogKind, GymIcon> = { meal: "meal", water: "drop", steps: "steps", weight: "scale", mood: "smile", sleep: "moon", notes: "note", files: "clip" };

/** One log sheet on its own (Master UI, Dec 12): Home's Fuel card opens "Log Next Meal" straight to it. */
export function LogSheetModal({ d, k, date = todayKey(), onClose }: { d: Data; k: LogKind; date?: string; onClose: () => void }) {
  const e = d.journal[date];
  const set = (fn: (x: JournalEntry) => void) => update((x) => { const j = (x.journal[date] ??= blankEntry(date)); fn(j); j.updatedAt = Date.now(); });
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={TITLES[k]} onClick={(ev) => ev.stopPropagation()}>
        <div className="between">
          <h2 className="h2 row" style={{ margin: 0, gap: 10 }}><IconTile name={ICON_OF[k]} size={20} box={36} />{TITLES[k]}</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <LogSheet k={k} d={d} date={date} e={e} set={set} close={onClose} />
      </div>
    </div>
  );
}

/** Everything logged for one item today, with its time and × (owner, Dec 10). */
function LogList({ e, kind, set, fmt }: { e?: JournalEntry; kind: "steps" | "weight" | "mood" | "notes"; set: SetFn; fmt: (v: number | string) => string }) {
  const rows = logsOf(e, kind);
  if (!rows.length) return null;
  return (
    <div className="stack-sm log-list" aria-label="Logged">
      <span className="label">Logged today</span>
      {rows.map((r) => (
        <div key={r.uid} className="log-item">
          <span className="log-time num">{r.time ? hm(r.time) : "—"}</span>
          <span className="grow log-text" style={{ whiteSpace: kind === "notes" ? "pre-wrap" : undefined }}>{fmt(r.value)}</span>
          <button className="icon-btn sm plain" aria-label={`Remove ${fmt(r.value)}`} onClick={() => set((x) => removeLog(x, kind, r.uid))}>×</button>
        </div>
      ))}
    </div>
  );
}

/** Sleep (owner, Dec 10): when did you go to sleep, when did you wake up → the hours. Type it any way ("1030", "510"). */
function SleepSheet({ e, set, close }: { e?: JournalEntry; set: SetFn; close: () => void }) {
  const [bed, setBed] = useState(e?.bed ? hm(e.bed) : "");
  const [woke, setWoke] = useState(e?.woke ? hm(e.woke) : "");
  const b = parseClock(bed, "bed"), w = parseClock(woke, "wake");
  const mins = b && w ? sleepBetween(b, w) : null;
  const save = () => set((x) => { if (b) x.bed = b; if (w) x.woke = w; if (mins) x.sleepMin = mins; });
  const field = (label: string, v: string, setV: (s: string) => void, parsed: string | null, ph: string) => (
    <label className="sleep-field">
      <span className="label">{label}</span>
      <input className="input" value={v} onChange={(ev) => setV(ev.target.value)} onBlur={() => { if (parsed) setV(hm(parsed)); save(); }} placeholder={ph} aria-label={label} autoComplete="off" />
      <span className={`small ${v && !parsed ? "danger-text" : "muted"}`}>{v ? (parsed ? fullTime(parsed) : "Try 10:30pm or 1030") : " "}</span>
    </label>
  );
  return (
    <div className="stack-sm" style={{ gap: 12 }}>
      <div className="sleep-fields">
        {field("Went to sleep", bed, setBed, b, "10:30pm")}
        {field("Woke up", woke, setWoke, w, "6:15am")}
      </div>
      <div className="sleep-total" aria-live="polite">
        {mins ? <><b className="num">{Math.floor(mins / 60)}h {mins % 60}m</b><span className="small muted"> of sleep{mins < 7 * 60 ? " · most adults need 7–9 hours" : ""}</span></>
          : e?.sleepMin ? <><b className="num">{Math.floor(e.sleepMin / 60)}h {e.sleepMin % 60}m</b><span className="small muted"> saved</span></>
          : <span className="small muted">Type both times and the hours work themselves out.</span>}
      </div>
      <span className="label">How you felt waking up</span>
      <div className="row" style={{ gap: 6 }}>
        {WAKE.map((wk, i) => (
          <button key={wk} className={`chip sq ${e?.wake === i + 1 ? "on" : ""}`} style={{ flex: 1, justifyContent: "center", padding: 0, height: 48, flexDirection: "column", gap: 0, fontSize: 12 }}
            aria-pressed={e?.wake === i + 1} onClick={() => set((x) => { x.wake = x.wake === i + 1 ? undefined : i + 1; })}>
            <b style={{ fontSize: 16.5 }}>{i + 1}</b>{wk}
          </button>
        ))}
      </div>
      <button className="btn primary block" onClick={() => { save(); close(); }}>Done</button>
    </div>
  );
}
const fullTime = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

const SEC_NAMES: Record<LogKind, string> = { meal: "Meals", water: "Water", steps: "Steps", weight: "Weight", mood: "Mood", sleep: "Sleep", notes: "Notes", files: "Photos & files" };

/** What's logged for one item, a line each (Journal's cards under the tiles). */
/** What's logged for one item (owner, Dec 10: every card the same shape): a one-line summary, then a row per entry
 * with its time in a fixed column so wrapped text lines up, earliest first. */
type Sec = { summary: string; rows: { time: string; text: string; sub?: string }[]; chips?: string[] };
function detail(k: LogKind, e: JournalEntry | undefined, files: { createdAt: number; name?: string; kind?: string }[]): Sec {
  const clock = (ms: number) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const byTime = <T extends { time: string }>(xs: T[]) => [...xs].sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  if (k === "files") return { summary: files.length ? `${files.length} added` : "", rows: files.map((f) => ({ time: clock(f.createdAt), text: f.kind === "video" ? "Video" : f.kind === "image" ? "Photo" : "File", sub: f.name })) };
  if (!e) return { summary: "", rows: [] };
  switch (k) {
    case "meal": {
      const ms = byTime(e.meals.filter((m) => m.text.trim()));
      const t = totals(ms);
      const est = ms.some((m) => m.counted === "auto") ? "≈ " : "";
      return { summary: ms.length ? (t.kcal ? `${est}${macroLine(t)}` : `${ms.length} logged`) : "", rows: ms.map((m) => ({ time: m.time, text: m.text, sub: [MEAL_CATS.find((c) => c.k === m.cat)?.label, m.kcal ? `${m.counted === "auto" ? "≈ " : ""}${m.kcal} cal · ${m.protein ?? 0}g protein` : ""].filter(Boolean).join(" · ") })) };
    }
    case "water": {
      const oz = waterOz(e);
      return { summary: oz ? `${oz} oz · ${Math.round((oz / 8) * 10) / 10} cups` : "", rows: byTime(e.waterLog ?? []).map((w) => ({ time: w.time, text: `${w.oz} oz` })) };
    }
    case "steps": return { summary: e.steps ? `${e.steps.toLocaleString()} steps` : "", rows: logsOf(e, "steps").map((r) => ({ time: r.time, text: `${Number(r.value).toLocaleString()} steps` })) };
    case "weight": return { summary: e.weight ? `${e.weight} lb` : "", rows: logsOf(e, "weight").map((r) => ({ time: r.time, text: `${r.value} lb` })) };
    case "mood": {
      const name = (v: number | string) => { const m = MOODS.find((x) => x.v === v); return m ? `${m.e} ${m.t}` : ""; };
      return { summary: e.mood ? name(e.mood) : e.tags?.length ? `${e.tags.length} tag${e.tags.length === 1 ? "" : "s"}` : "", rows: logsOf(e, "mood").map((r) => ({ time: r.time, text: name(r.value) })), chips: e.tags };
    }
    case "sleep": return {
      summary: e.sleepMin ? `${Math.floor(e.sleepMin / 60)}h ${e.sleepMin % 60}m${e.wake ? ` · woke up feeling ${WAKE[e.wake - 1].toLowerCase()}` : ""}` : "",
      rows: e.bed && e.woke ? [{ time: e.bed, text: "Went to sleep" }, { time: e.woke, text: "Woke up" }] : [],
    };
    case "notes": {
      const ns = logsOf(e, "notes");
      return { summary: ns.length ? `${ns.length} note${ns.length === 1 ? "" : "s"}` : "", rows: ns.map((r) => ({ time: r.time, text: String(r.value) })) };
    }
  }
  return { summary: "", rows: [] };
}

type SetFn = (fn: (x: JournalEntry) => void, msg?: string) => void;

/** Time (optional): blank means now for a meal, and no time for the rest. */
function TimeField({ value, onChange, label = "Time (optional)" }: { value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <label className="time-field">
      <span className="small muted">{label}</span>
      <input className="input sm" type="time" value={value} onChange={(ev) => onChange(ev.target.value)} aria-label={label} />
      {value && <button type="button" className="link small" onClick={() => onChange("")}>Clear</button>}
    </label>
  );
}

function LogSheet({ k, d, date, e, set, close }: { k: LogKind; d: Data; date: string; e?: JournalEntry; set: SetFn; close: () => void }) {
  const [time, setTime] = useState("");
  const [cat, setCat] = useState<MealCategory>(() => { const h = new Date().getHours(); return h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 21 ? "dinner" : "snack"; });
  const [num, setNum] = useState(() => (k === "steps" ? String(e?.steps ?? "") : k === "weight" ? String(e?.weight ?? "") : ""));
  const [text, setText] = useState("");
  const [undo, setUndo] = useState<{ meal: Meal; index: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const stamp = (key: keyof NonNullable<JournalEntry["times"]>) => (x: JournalEntry) => { if (time) x.times = { ...(x.times ?? {}), [key]: time }; };

  if (k === "meal") {
    const list = e?.meals ?? [];
    return (
      <>
        <FoodTotals d={d} e={e} />
        <div className="chips">{MEAL_CATS.map((m) => <button type="button" key={m.k} className={`chip sq ${cat === m.k ? "on" : ""}`} aria-pressed={cat === m.k} onClick={() => setCat(m.k)}>{m.emoji} {m.label}</button>)}</div>
        <AddFood cat={cat} time={() => time || nowHM()} set={set} onSaved={() => setTime("")} />
        <TimeField value={time} onChange={setTime} label="Time (optional, else now)" />
        {list.length > 0 && (
          <div className="stack-sm log-list" aria-label="Logged">
            <span className="label">Logged today</span>
            {list.map((m, i) => {
              const c = MEAL_CATS.find((x) => x.k === m.cat)!;
              return (
                <div key={m.uid} className="log-item">
                  <input className="log-time-input num" type="time" value={m.time} aria-label={`${c.label} time`} onChange={(ev) => set((x) => { x.meals[i].time = ev.target.value; })} />
                  <span className="grow log-text">{m.text || "—"}<small>{[c.label, m.serving, m.kcal ? macroLine(m) : ""].filter(Boolean).join(" · ")}</small></span>
                  <button className="icon-btn sm plain" aria-label={`Remove ${c.label}`} onClick={() => { set((x) => { x.meals.splice(i, 1); }); setUndo({ meal: m, index: i }); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setUndo(null), 6000); }}>×</button>
                </div>
              );
            })}
          </div>
        )}
        {undo && (
          <div className="row small" role="status">
            <span className="grow muted">{MEAL_CATS.find((x) => x.k === undo.meal.cat)!.label} removed</span>
            <button className="link" onClick={() => { set((x) => { x.meals.splice(Math.min(undo.index, x.meals.length), 0, undo.meal); }); setUndo(null); }}>Undo</button>
          </div>
        )}
      </>
    );
  }
  if (k === "water") {
    const oz = waterOz(e);
    const add = (n: number) => {
      if (!(n > 0)) return;
      set((j) => { j.waterOz = waterOz(j) + n; delete j.water; j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz: n, time: time || nowHM() }]; stamp("water")(j); }, `+${n} oz ✓`);
      setNum("");
    };
    return (
      <div className="stack-sm" style={{ gap: 12 }}>
        <div className="water-total"><span className="wt-n"><Tick value={oz} /></span> oz<span className="small muted"> · {Math.round((oz / 8) * 10) / 10} cups · about 64 oz a day is a good aim</span></div>
        <div className="water-adds">
          {WATER_ADDS.map(([n, label]) => (
            <button key={n} className="water-add" onClick={() => add(n)} aria-label={`Add ${label.toLowerCase()}, ${n} ounces`}><b>+ {label}</b><span className="small muted">{n} oz</span></button>
          ))}
        </div>
        <form className="row" style={{ gap: 8 }} onSubmit={(ev) => { ev.preventDefault(); add(Number(num)); }}>
          <input className="input sm grow" inputMode="decimal" placeholder="Other amount" value={num} onChange={(ev) => setNum(ev.target.value.replace(/[^\d.]/g, ""))} aria-label="Other amount in ounces" />
          <span className="muted">oz</span>
          <button className="btn small" type="submit" disabled={!(Number(num) > 0)}>Add</button>
        </form>
        <TimeField value={time} onChange={setTime} label="Time (optional, else now)" />
        {!!e?.waterLog?.length && (
          <div className="stack-sm log-list" aria-label="Logged">
            <span className="label">Logged today</span>
            {e.waterLog.map((w) => (
              <div key={w.uid} className="log-item">
                <span className="log-time num">{hm(w.time)}</span><span className="grow log-text">{w.oz} oz</span>
                <button className="icon-btn sm plain" aria-label={`Remove ${w.oz} oz`} onClick={() => set((x) => { x.waterLog = (x.waterLog ?? []).filter((y) => y.uid !== w.uid); x.waterOz = Math.max(0, waterOz(x) - w.oz); })}>×</button>
              </div>
            ))}
          </div>
        )}
        <button className="btn primary block" onClick={close}>Done</button>
      </div>
    );
  }
  if (k === "steps" || k === "weight") {
    // One number for the day, changed when you want; no time (owner, Dec 10).
    const cur = k === "steps" ? e?.steps : e?.weight;
    return (
      <form className="stack-sm" onSubmit={(ev) => { ev.preventDefault(); const n = Number(num); if (!n) return; set((j) => setValue(j, k, n), k === "steps" ? "Steps saved ✓" : "Weight saved ✓"); close(); }}>
        <input className="input" inputMode={k === "steps" ? "numeric" : "decimal"} placeholder={k === "steps" ? "e.g. 6400" : "lb"} value={num} onChange={(ev) => setNum(ev.target.value.replace(k === "steps" ? /[^\d]/g : /[^\d.]/g, ""))} aria-label={k === "steps" ? "Steps today" : "Body weight in pounds"} autoFocus />
        <span className="small muted">{k === "steps" ? "Today's total from your watch or phone. Automatic once there's a GIDDIT iPhone app." : "Only you see this."}</span>
        <button className="btn primary block" type="submit" disabled={!Number(num) || Number(num) === cur}>{cur ? "Update" : "Save"}</button>
        {!!cur && <button type="button" className="link small" style={{ alignSelf: "center", color: "var(--danger-text)" }} onClick={() => { set((j) => setValue(j, k, 0)); close(); }}>Clear today&apos;s {k}</button>}
      </form>
    );
  }
  if (k === "mood") {
    const latest = logsOf(e, "mood").at(-1);
    return (
      <div className="stack-sm" style={{ gap: 12 }}>
        <span className="small muted">Tap how you feel. Tap again later and you&apos;ll see each one with when you logged it.</span>
        <div className="mood-row" role="group" aria-label="How do you feel">
          {MOODS.map((m) => (
            <button key={m.v} className={latest?.value === m.v ? "on" : ""} aria-pressed={latest?.value === m.v} onClick={() => set((x) => logValue(x, "mood", m.v, nowHM()), `${m.t} saved ✓`)}>
              <span aria-hidden>{m.e}</span>{m.t}
            </button>
          ))}
        </div>
        <LogList e={e} kind="mood" set={set} fmt={(v) => { const m = MOODS.find((x) => x.v === v); return m ? `${m.e} ${m.t}` : String(v); }} />
        <span className="small muted">Tap any that fit today</span>
        <div className="chips" style={{ gap: 6 }}>
          {DAY_TAGS.map((t) => {
            const on = !!e?.tags?.includes(t);
            return <button key={t} className={`chip sq ${on ? "on" : ""}`} aria-pressed={on} onClick={() => set((x) => { const cur = x.tags ?? []; x.tags = on ? cur.filter((y) => y !== t) : [...cur, t]; })}>{t}</button>;
          })}
        </div>
        <button className="btn primary block" onClick={close}>Done</button>
      </div>
    );
  }
  if (k === "sleep") return <SleepSheet e={e} set={set} close={close} />;
  if (k === "notes") {
    return (
      <div className="stack-sm">
        <textarea className="textarea" autoFocus value={text} placeholder="How training felt, stress, soreness, wins…" onChange={(ev) => setText(ev.target.value)} aria-label="New note" />
        <div className="row" style={{ gap: 8 }}>
          <MicButton label="Speak a note" onText={(t) => setText((x) => (x ? `${x.trimEnd()} ${t}` : t))} />
          <span className="grow" />
        </div>
        <button className="btn primary block" disabled={!text.trim()} onClick={() => { set((x) => logValue(x, "notes", text, nowHM()), "Note saved ✓"); setText(""); }}>Save note</button>
        <LogList e={e} kind="notes" set={set} fmt={(v) => String(v)} />
        <button className="btn block" onClick={close}>Done</button>
      </div>
    );
  }
  const files = mediaWhere(d, (m) => m.where === "journal" && m.date === date);
  return (
    <div className="stack-sm">
      <MediaStrip items={files} owner={{ where: "journal", date }} accept="*/*" addLabel="📎 Add a photo, video or file" size={72} />
      <span className="small faint">Saved on this phone only, like the rest of your journal&apos;s photos.</span>
      <button className="btn primary block" onClick={close}>Done</button>
    </div>
  );
}
