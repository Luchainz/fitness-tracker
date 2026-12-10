"use client";

// Quick log (owner, Dec 10): the same tiles on Home and in the Journal — Meal, Water, Steps, Weight, Mood — and the
// Journal adds Sleep, Notes and Photos. Each opens a small sheet; every log can have a time (optional). From Home,
// "Open in Journal" goes to the same sheet on the Journal page.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MicButton } from "./MicButton";
import { MediaStrip } from "./MediaStrip";
import { mediaWhere } from "@/lib/media";
import { DAY_TAGS, MOODS, blankEntry } from "@/lib/journal";
import { uid, update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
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

const nowHM = () => { const t = new Date(); return `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; };
/** "14:05" → "2:05p" */
export function hm(t?: string): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}${h < 12 ? "a" : "p"}`;
}

export function DayLog({ d, date = todayKey(), full = false, start }: { d: Data; date?: string; full?: boolean; start?: LogKind | null }) {
  const e = d.journal[date];
  const [open, setOpen] = useState<LogKind | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => { if (start) setOpen(start); }, [start]);
  const set = (fn: (x: JournalEntry) => void, msg?: string) => {
    update((x) => { const j = (x.journal[date] ??= blankEntry(date)); fn(j); j.updatedAt = Date.now(); });
    if (msg) { setSaved(msg); window.setTimeout(() => setSaved(null), 1800); }
  };
  const meals = e?.meals.filter((m) => m.text.trim()) ?? [];
  const mood = MOODS.find((m) => m.v === e?.mood);
  const files = full ? mediaWhere(d, (m) => m.where === "journal" && m.date === date) : [];
  const tile: Record<LogKind, { ic: string; name: string; sub: string }> = {
    meal: { ic: "🍽", name: "Meal", sub: meals.length ? `${meals.length} logged` : "" },
    water: { ic: "💧", name: "Water", sub: waterOz(e) ? `${waterOz(e)} oz` : "" },
    steps: { ic: "👣", name: "Steps", sub: e?.steps ? e.steps.toLocaleString() : "" },
    weight: { ic: "⚖️", name: "Weight", sub: e?.weight ? `${e.weight} lb` : "" },
    mood: { ic: mood?.e ?? "😊", name: "Mood", sub: mood ? mood.t : e?.tags?.length ? `${e.tags.length} tags` : "" },
    sleep: { ic: "😴", name: "Sleep", sub: e?.sleepMin ? `${Math.floor(e.sleepMin / 60)}h ${e.sleepMin % 60}m` : "" },
    notes: { ic: "📝", name: "Notes", sub: e?.notes.trim() ? "Written" : "" },
    files: { ic: "📎", name: "Photos", sub: files.length ? `${files.length} added` : "" },
  };
  const btn = (k: LogKind) => {
    const t = tile[k];
    return (
      <button key={k} className={`ql-btn ${t.sub ? "on" : ""}`} onClick={() => setOpen(k)} aria-label={`${t.name}: ${t.sub || "log it"}`}>
        <span className="ql-ic" aria-hidden>{t.ic}</span><b>{t.name}</b><span className="ql-sub num">{t.sub || "Log"}</span>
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
      {full && (
        // Under the tiles (owner, Dec 10): everything logged today, one card each, tap to keep going on it.
        <div className="day-secs">
          {([...QUICK, ...MORE] as LogKind[]).map((k) => {
            const lines = detail(k, e, files.length);
            return (
              <button key={k} className={`day-sec ${lines.length ? "" : "empty"}`} onClick={() => setOpen(k)} aria-label={`${tile[k].name}: ${lines.length ? "add or change" : "log it"}`}>
                <span className="day-sec-ic" aria-hidden>{tile[k].ic}</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <b>{SEC_NAMES[k]}</b>
                  {lines.length ? lines.map((l, i) => <span key={i} className="day-sec-line">{l}</span>) : <span className="day-sec-line muted">Nothing yet</span>}
                </span>
                <span className="link small">{lines.length ? (k === "meal" || k === "water" || k === "files" ? "+ Add" : "Edit") : "+ Log"}</span>
              </button>
            );
          })}
        </div>
      )}
      {open && (
        <div className="sheet-back" onClick={() => setOpen(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={TITLES[open]} onClick={(ev) => ev.stopPropagation()}>
            <div className="between">
              <h2 className="h2" style={{ margin: 0 }}>{tile[open].ic} {TITLES[open]}</h2>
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

const SEC_NAMES: Record<LogKind, string> = { meal: "Meals", water: "Water", steps: "Steps", weight: "Weight", mood: "Mood", sleep: "Sleep", notes: "Notes", files: "Photos & files" };

/** What's logged for one item, a line each (Journal's cards under the tiles). */
function detail(k: LogKind, e: JournalEntry | undefined, files: number): string[] {
  if (!e) return [];
  const t = (key: keyof NonNullable<JournalEntry["times"]>) => (e.times?.[key] ? ` · ${hm(e.times[key])}` : "");
  switch (k) {
    case "meal": return e.meals.filter((m) => m.text.trim()).map((m) => `${MEAL_CATS.find((c) => c.k === m.cat)?.emoji ?? ""} ${m.time ? `${hm(m.time)} · ` : ""}${m.text}`);
    case "water": {
      const oz = waterOz(e);
      if (!oz) return [];
      const log = e.waterLog ?? [];
      return [`${oz} oz today`, ...(log.length ? [log.map((w) => `${w.oz} oz ${hm(w.time)}`).join(" · ")] : [])];
    }
    case "steps": return e.steps ? [`${e.steps.toLocaleString()} steps${t("steps")}`] : [];
    case "weight": return e.weight ? [`${e.weight} lb${t("weight")}`] : [];
    case "mood": {
      const m = MOODS.find((x) => x.v === e.mood);
      return [...(m ? [`${m.e} ${m.t}${t("mood")}`] : []), ...(e.tags?.length ? [e.tags.join(" · ")] : [])];
    }
    case "sleep": return e.sleepMin ? [`${Math.floor(e.sleepMin / 60)}h ${e.sleepMin % 60}m${e.wake ? ` · woke up ${WAKE[e.wake - 1].toLowerCase()}` : ""}`] : [];
    case "notes": return e.notes.trim() ? [e.notes.trim()] : [];
    case "files": return files ? [`${files} added`] : [];
  }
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
  const [text, setText] = useState("");
  const [time, setTime] = useState("");
  const [cat, setCat] = useState<MealCategory>(() => { const h = new Date().getHours(); return h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 21 ? "dinner" : "snack"; });
  const [num, setNum] = useState(() => (k === "steps" ? String(e?.steps ?? "") : k === "weight" ? String(e?.weight ?? "") : ""));
  const [undo, setUndo] = useState<{ meal: Meal; index: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const stamp = (key: keyof NonNullable<JournalEntry["times"]>) => (x: JournalEntry) => { if (time) x.times = { ...(x.times ?? {}), [key]: time }; };

  if (k === "meal") {
    const list = e?.meals ?? [];
    return (
      <>
        <form className="stack-sm" onSubmit={(ev) => { ev.preventDefault(); if (!text.trim()) return; set((j) => { j.meals.push({ uid: uid(), cat, time: time || nowHM(), text: text.trim() }); }, `${MEAL_CATS.find((m) => m.k === cat)!.label} saved ✓`); setText(""); setTime(""); }}>
          <div className="chips">{MEAL_CATS.map((m) => <button type="button" key={m.k} className={`chip sq ${cat === m.k ? "on" : ""}`} aria-pressed={cat === m.k} onClick={() => setCat(m.k)}>{m.emoji} {m.label}</button>)}</div>
          <input className="input" placeholder={cat === "beverage" ? "Coffee, tea, a shake…" : "Chicken, rice and broccoli"} value={text} onChange={(ev) => setText(ev.target.value)} aria-label="What you ate" autoFocus />
          <TimeField value={time} onChange={setTime} label="Time (optional, else now)" />
          <button className="btn primary block" type="submit" disabled={!text.trim()}>Save</button>
        </form>
        {list.length > 0 && (
          <div className="stack-sm log-list" aria-label="Logged">
            <span className="label">Logged</span>
            {list.map((m, i) => {
              const c = MEAL_CATS.find((x) => x.k === m.cat)!;
              return (
                <div key={m.uid} className="log-item">
                  <span aria-hidden>{c.emoji}</span>
                  <span className="grow" style={{ minWidth: 0 }}><b>{c.label}</b> <span className="muted">{m.text || "—"}</span></span>
                  <input className="input sm" type="time" value={m.time} aria-label={`${c.label} time`} onChange={(ev) => set((x) => { x.meals[i].time = ev.target.value; })} style={{ width: 104 }} />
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
        <div className="water-total"><span className="num">{oz}</span> oz<span className="small muted"> · {Math.round((oz / 8) * 10) / 10} cups · about 64 oz a day is a good aim</span></div>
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
            <span className="label">Logged</span>
            {e.waterLog.map((w) => (
              <div key={w.uid} className="log-item">
                <span aria-hidden>💧</span><span className="grow"><b>{w.oz} oz</b> <span className="muted">{hm(w.time)}</span></span>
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
    return (
      <form className="stack-sm" onSubmit={(ev) => { ev.preventDefault(); const n = Number(num); if (!n) return; set((j) => { if (k === "steps") j.steps = Math.round(n); else j.weight = Math.round(n * 10) / 10; stamp(k)(j); }, k === "steps" ? "Steps saved ✓" : "Weight saved ✓"); close(); }}>
        <input className="input" inputMode={k === "steps" ? "numeric" : "decimal"} placeholder={k === "steps" ? "e.g. 6400" : "lb"} value={num} onChange={(ev) => setNum(ev.target.value.replace(k === "steps" ? /[^\d]/g : /[^\d.]/g, ""))} aria-label={k === "steps" ? "Steps today" : "Body weight in pounds"} autoFocus />
        {k === "steps" && <span className="small muted">From your watch or phone&apos;s Health app. Automatic once there&apos;s a GIDDIT iPhone app.</span>}
        {k === "weight" && <span className="small muted">Only you see this. Same time each day (say, after waking) gives the truest trend.</span>}
        <TimeField value={time} onChange={setTime} />
        <button className="btn primary block" type="submit" disabled={!Number(num)}>Save</button>
      </form>
    );
  }
  if (k === "mood") {
    return (
      <div className="stack-sm" style={{ gap: 12 }}>
        <div className="mood-row" role="group" aria-label="How was today">
          {MOODS.map((m) => (
            <button key={m.v} className={e?.mood === m.v ? "on" : ""} aria-pressed={e?.mood === m.v} onClick={() => set((x) => { x.mood = x.mood === m.v ? undefined : m.v; stamp("mood")(x); }, "Mood saved ✓")}>
              <span aria-hidden>{m.e}</span>{m.t}
            </button>
          ))}
        </div>
        <span className="small muted">Tap any that fit</span>
        <div className="chips" style={{ gap: 6 }}>
          {DAY_TAGS.map((t) => {
            const on = !!e?.tags?.includes(t);
            return <button key={t} className={`chip sq ${on ? "on" : ""}`} aria-pressed={on} onClick={() => set((x) => { const cur = x.tags ?? []; x.tags = on ? cur.filter((y) => y !== t) : [...cur, t]; })}>{t}</button>;
          })}
        </div>
        <TimeField value={time} onChange={setTime} />
        <button className="btn primary block" onClick={() => { if (time) set(stamp("mood")); close(); }}>Done</button>
      </div>
    );
  }
  if (k === "sleep") {
    const h = e?.sleepMin ? Math.floor(e.sleepMin / 60) : "";
    const m = e?.sleepMin ? e.sleepMin % 60 : "";
    const n = (v: string) => (v.trim() === "" ? undefined : Math.max(0, Number(v.replace(/[^\d]/g, "")) || 0));
    return (
      <div className="stack-sm" style={{ gap: 12 }}>
        <div className="row" style={{ gap: 8, alignItems: "center" }}>
          <input className="input" style={{ width: 72 }} inputMode="numeric" placeholder="7" aria-label="Hours slept" value={h}
            onChange={(ev) => set((x) => { const hh = n(ev.target.value); x.sleepMin = hh === undefined && !m ? undefined : (hh ?? 0) * 60 + Number(m || 0); })} />
          <span className="muted">h</span>
          <input className="input" style={{ width: 72 }} inputMode="numeric" placeholder="30" aria-label="Minutes slept" value={m}
            onChange={(ev) => set((x) => { const mm = Math.min(59, n(ev.target.value) ?? 0); x.sleepMin = Number(h || 0) * 60 + mm || undefined; })} />
          <span className="muted">m</span>
        </div>
        <span className="label">How you felt waking up</span>
        <div className="row" style={{ gap: 6 }}>
          {WAKE.map((w, i) => (
            <button key={w} className={`chip sq ${e?.wake === i + 1 ? "on" : ""}`} style={{ flex: 1, justifyContent: "center", padding: 0, height: 48, flexDirection: "column", gap: 0, fontSize: 11 }}
              aria-pressed={e?.wake === i + 1} onClick={() => set((x) => { x.wake = x.wake === i + 1 ? undefined : i + 1; })}>
              <b style={{ fontSize: 15 }}>{i + 1}</b>{w}
            </button>
          ))}
        </div>
        <button className="btn primary block" onClick={close}>Done</button>
      </div>
    );
  }
  if (k === "notes") {
    return (
      <div className="stack-sm">
        <textarea className="textarea" autoFocus value={e?.notes ?? ""} placeholder="How training felt, stress, soreness, wins…" onChange={(ev) => set((x) => { x.notes = ev.target.value; })} aria-label="Notes" />
        <MicButton label="Speak a note" onText={(t) => set((x) => { x.notes = x.notes ? `${x.notes.trimEnd()} ${t}` : t; })} />
        <button className="btn primary block" onClick={close}>Done</button>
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
