"use client";

// Journal & Fuel (Master UI, Dec 12): the date bar shared with Home (‹ Thu, Dec 10 | Fri, Dec 11 (Today) ›), the
// daily summary, hands-free voice & text entry (spoken meals, weigh-ins and soreness notes become timeline cards),
// every entry editable and deletable, and a food bank: tick foods, Log Meal.
import { Em } from "@/components/LineIcons";
import { giddOn } from "@/lib/helpWith";
import { OpenClose } from "./Icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ask, saveLog, localAnswer, type ChatMsg } from "@/lib/assistant";
import { addDays, shortDate, todayKey, nowHM } from "@/lib/dates";
import { totals } from "@/lib/food";
import { blankEntry } from "@/lib/journal";
import { getData, uid, update } from "@/lib/store";
import type { Data, JournalEntry, Meal } from "@/lib/types";
import { waterOz, hm, MEAL_CATS } from "./DayLog";
import { getRecognition } from "./MicButton";
import { openAssistant } from "./Assistant";
import { foodEmoji } from "./HomeToday";
import { addMedia, mediaWhere, removeMedia, useBlobUrl } from "@/lib/media";

export function DateBar({ date, base = "/journal", ahead = 0 }: { date: string; base?: string; ahead?: number /* days past today you can move to (Nutrition plans ahead) */ }) {
  const router = useRouter();
  const today = todayKey();
  const go = (k: string) => router.push(k === today ? base : `${base}?date=${k}`);
  return (
    <div className="card date-bar">
      <button className="date-arrow" aria-label={`Previous day, ${shortDate(addDays(date, -1))}`} onClick={() => go(addDays(date, -1))}>‹</button>
      <b className="grow" style={{ textAlign: "center" }}>{date === today ? `Today, ${shortDate(date).replace(/^\w+, /, "")}` : shortDate(date)}</b>
      <button className="date-arrow" aria-label={`Next day, ${shortDate(addDays(date, 1))}`} disabled={date >= addDays(today, ahead)} onClick={() => go(addDays(date, 1))}>›</button>
    </div>
  );
}

export function DailySummary({ d, date }: { d: Data; date: string }) {
  const e = d.journal[date];
  const t = totals(e?.meals ?? []);
  const g = { kcal: d.foodGoal?.kcal, protein: d.foodGoal?.protein, water: d.waterGoal ?? 100 };
  return (
    <section className="card">
      <span className="sec-label">Daily summary</span>
      <b className="num" style={{ fontSize: 20, lineHeight: 1.25 }}>
        {t.kcal.toLocaleString()}{g.kcal ? ` / ${g.kcal.toLocaleString()}` : ""} cal · {t.protein}g{g.protein ? ` / ${g.protein}g` : ""} protein
      </b>
      <span className="muted num">Water: {waterOz(e)} / {g.water} oz{e?.weight ? ` · Weight: ${e.weight} lb` : ""}</span>
    </section>
  );
}

/** Tap to Speak / type: "3 eggs and oatmeal, weighed 185.4, quads sore" → saved as timeline cards. */
export function VoiceLog({ d, date }: { d: Data; date: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [msg, setMsg] = useState("");
  const submit = async (t = text) => {
    const said = t.trim();
    if (!said || busy) return;
    setBusy(true); setMsg("");
    const history: ChatMsg[] = [{ id: uid(), role: "user", text: `Log this for me: ${said}` }];
    const a = await ask(d, history);
    const log = a.log ?? localAnswer(said).log ?? { meals: [], waterOz: 0, weightLb: 0, note: said };
    if (!log.meals.length && !log.waterOz && !log.weightLb && !log.note) log.note = said;
    saveLog(log, date);
    setBusy(false); setText("");
    setMsg(`Logged ${[log.meals.length ? `${log.meals.length} meal${log.meals.length > 1 ? "s" : ""}` : "", log.waterOz ? `${log.waterOz} oz water` : "", log.weightLb ? `${log.weightLb} lb` : "", log.note ? "a note" : ""].filter(Boolean).join(", ")} ✓`);
  };
  const speak = () => {
    const R = getRecognition();
    if (!R) { setMsg("Voice isn't available in this browser. Type it instead."); return; }
    const r = new R();
    r.lang = navigator.language || "en-US"; r.continuous = false; r.interimResults = false;
    let heard = "";
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) heard += ` ${e.results[i][0].transcript}`; };
    r.onend = () => { setListening(false); if (heard.trim()) { setText(heard.trim()); void submit(heard.trim()); } };
    r.onerror = () => setListening(false);
    setListening(true); r.start();
  };
  return (
    <section className="card voice-log">
      <button className={`speak-btn ${listening ? "on" : ""}`} onClick={speak} aria-pressed={listening}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></svg>
        {listening ? "Listening… tap to stop" : "Tap to talk"}
      </button>
      <form className="row" style={{ gap: 8 }} onSubmit={(ev) => { ev.preventDefault(); void submit(); }}>
        <input className="input grow" value={text} onChange={(ev) => setText(ev.target.value)} placeholder="Meals, weigh-in, soreness…" aria-label="What to log" />
        <button className="btn small primary" disabled={!text.trim() || busy}>{busy ? "…" : "Log"}</button>
      </form>
      {msg && <span className="small accent" role="status">{msg}</span>}
    </section>
  );
}

type Row = { kind: "meal" | "note"; uid: string; time: string; title: string; text: string; meal?: Meal };

/** Food diary (Dec 12, from the owner's reference apps): meals grouped Breakfast / Lunch / Dinner / Snacks with a
 * total each, every food a clean row with its photo (or a food picture), portion and calories; tap a row to edit it,
 * add a photo, or remove it. "Goal − Food = Left" on top when there's a calorie goal. */
/** On the Journal: the day's food in one line, opening the Food tab (where meals are logged and planned). */
export function FoodLink({ d, date }: { d: Data; date: string }) {
  const ms = (d.journal[date]?.meals ?? []).filter((m) => m.text.trim());
  const t = totals(ms);
  return (
    <Link href={`/food${date !== todayKey() ? `?date=${date}` : ""}`} className="card food-link">
      <span className="dc-ic" aria-hidden><Em e="🍽️" /></span>
      <span className="grow"><b>Food</b><span className="small muted" style={{ display: "block" }}>{ms.length ? `${ms.length} logged · ${t.kcal.toLocaleString()} cal · ${t.protein}g protein` : "Nothing logged yet"}</span></span>
      <span className="sec-link">Open ›</span>
    </Link>
  );
}

export function MealDiary({ d, date }: { d: Data; date: string }) {
  const e = d.journal[date];
  const meals = (e?.meals ?? []).filter((m) => m.text.trim());
  const t = totals(meals);
  const goal = d.foodGoal?.kcal;
  const [adding, setAdding] = useState<Meal["cat"] | null>(null);
  const cats = MEAL_CATS.filter((c) => c.k !== "beverage" || meals.some((m) => m.cat === "beverage"));
  return (
    <section className="stack-sm diary" aria-label="Food diary">
      <div className="between">
        <span className="sec-label muted-label">Food</span>
        {giddOn(getData()) && <button className="sec-link" style={{ background: "none", border: 0, padding: 0 }} onClick={() => openAssistant()}>+ Log by telling Giddit</button>}
      </div>
      {goal ? (
        <div className="card diary-sum num">
          <span><b>{goal.toLocaleString()}</b><small>Goal</small></span><i>−</i>
          <span><b>{t.kcal.toLocaleString()}</b><small>Food</small></span><i>=</i>
          <span className={goal - t.kcal < 0 ? "over" : "left"}><b>{(goal - t.kcal).toLocaleString()}</b><small>{goal - t.kcal < 0 ? "Over" : "Left"}</small></span>
        </div>
      ) : null}
      {cats.map((c) => {
        const ms = meals.filter((m) => m.cat === c.k);
        const kc = totals(ms).kcal;
        return (
          <div key={c.k} className="card diary-meal">
            <div className="between diary-head"><b>{c.k === "snack" ? "Snacks" : c.label}</b><span className="num muted">{kc ? `${kc.toLocaleString()} kcal` : ""}</span></div>
            {ms.map((m) => <FoodRow key={m.uid} d={d} m={m} date={date} />)}
            {adding === c.k
              ? <AddFood date={date} cat={c.k} onDone={() => setAdding(null)} />
              : <button className="diary-add" onClick={() => setAdding(c.k)}>+ Add food</button>}
          </div>
        );
      })}
    </section>
  );
}

/** Where a food's numbers came from, in a word or two. */
export function srcOf(m: Meal): string {
  if (m.src) return m.src;
  if (m.counted === "none") return "Not in the food databases · tap Edit to add numbers";
  if (m.counted === "auto") return "Older estimate · tap Edit to check";
  if (m.kcal === undefined) return "Looking up numbers…";
  return "You entered";
}

export function FoodRow({ d, m, date }: { d: Data; m: Meal; date: string }) {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const photo = mediaWhere(d, (x) => x.mealUid === m.uid && x.kind === "photo").pop();
  const set = (fn: (j: JournalEntry) => void) => update((x) => { const j = (x.journal[date] ??= blankEntry(date)); fn(j); j.updatedAt = Date.now(); });
  if (edit) {
    return <EditRow r={{ kind: "meal", uid: m.uid, time: m.time, title: "food", text: m.text, meal: m }} onCancel={() => setEdit(false)} onSave={(text, kcal, protein) => { set((j) => { j.meals = j.meals.map((x) => (x.uid === m.uid ? { ...x, text, kcal: kcal ?? x.kcal, protein: protein ?? x.protein, counted: kcal !== undefined ? undefined : x.counted, src: kcal !== undefined || protein !== undefined ? "You entered" : x.src } : x)); }); setEdit(false); setOpen(false); }} />;
  }
  return (
    <div className={`food-row ${open ? "open" : ""}`}>
      <button className="food-main" aria-expanded={open} onClick={() => setOpen(!open)}>
        {photo ? <FoodPhoto id={photo.id} /> : <span className="food-pic" aria-hidden><Em e={foodEmoji(m.text)} /></span>}
        <span className="grow" style={{ minWidth: 0, textAlign: "left" }}>
          <b className="food-name">{m.text}</b>
          <span className="small muted">{[m.serving, m.time ? hm(m.time).replace(/a$/, " AM").replace(/p$/, " PM") : "", m.protein ? `${m.protein}g protein` : ""].filter(Boolean).join(" · ") || "Tap to edit"}</span>
          {/* Where the numbers came from (accuracy, Dec 12). */}
          <span className={`src-tag ${m.counted === "none" ? "miss" : ""}`}>{m.planned ? "Planned · " : ""}{srcOf(m)}</span>
        </span>
        <span className="food-kcal num">{m.kcal ? `${m.counted === "auto" && !m.src ? "≈" : ""}${m.kcal}` : "–"}</span>
      </button>
      {open && (
        <div className="food-acts">
          {m.planned && <button onClick={() => { set((j) => { j.meals = j.meals.map((x) => (x.uid === m.uid ? { ...x, planned: undefined } : x)); }); setOpen(false); }}>Ate it ✓</button>}
          <button onClick={() => setEdit(true)}>Edit</button>
          <button onClick={() => file.current?.click()}>{photo ? "Change photo" : "Add photo"}</button>
          <button className="danger" onClick={() => { set((j) => { j.meals = j.meals.filter((x) => x.uid !== m.uid); }); if (photo) void removeMedia(photo.id); }}>Remove</button>
          <input ref={file} type="file" accept="image/*" hidden onChange={async (ev) => { const f = ev.target.files; if (!f?.length) return; if (photo) await removeMedia(photo.id); await addMedia(f, { where: "journal", date, mealUid: m.uid }); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}

function FoodPhoto({ id }: { id: string }) {
  const { url } = useBlobUrl(id);
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img className="food-pic" src={url} alt="" /> : <span className="food-pic" aria-hidden />;
}

function AddFood({ date, cat, onDone }: { date: string; cat: Meal["cat"]; onDone: () => void }) {
  const [text, setText] = useState("");
  const add = () => {
    const t = text.trim();
    if (!t) return onDone();
    update((x) => { const j = (x.journal[date] ??= blankEntry(date)); j.meals = [...j.meals, { uid: uid(), cat, time: date === todayKey() ? nowHM() : "", text: t }]; j.updatedAt = Date.now(); });
    onDone();
  };
  return (
    <form className="row" style={{ gap: 8, paddingTop: 8 }} onSubmit={(ev) => { ev.preventDefault(); add(); }}>
      <input className="input grow" value={text} onChange={(ev) => setText(ev.target.value)} placeholder="e.g. 2 eggs and toast" aria-label="What you had" autoFocus />
      <button className="btn small primary">Add</button>
    </form>
  );
}

export function Timeline({ d, date }: { d: Data; date: string }) {
  const e = d.journal[date];
  const [editing, setEditing] = useState<string | null>(null);
  const notes: Row[] = (e?.noteLog ?? []).map((n) => ({ kind: "note", uid: n.uid, time: n.time, title: "Note", text: n.text }));
  const rows = [...notes].sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  const set = (fn: (j: JournalEntry) => void) => update((x) => { const j = (x.journal[date] ??= blankEntry(date)); fn(j); j.updatedAt = Date.now(); });
  const del = (r: Row) => set((j) => {
    if (r.kind === "meal") j.meals = j.meals.filter((m) => m.uid !== r.uid);
    else { j.noteLog = (j.noteLog ?? []).filter((n) => n.uid !== r.uid); j.notes = (j.noteLog ?? []).map((n) => n.text).join("\n"); }
  });
  if (!rows.length) return null;
  return (
    <section className="stack-sm" aria-label="Notes">
      <div className="between">
        <span className="sec-label muted-label">Notes ({rows.length})</span>
      </div>
      {rows.map((r) => editing === r.uid
        ? <EditRow key={r.uid} r={r} onCancel={() => setEditing(null)} onSave={(text, kcal, protein) => { set((j) => {
            if (r.kind === "meal") j.meals = j.meals.map((m) => (m.uid === r.uid ? { ...m, text, kcal: kcal ?? m.kcal, protein: protein ?? m.protein, counted: kcal !== undefined ? undefined : m.counted, src: kcal !== undefined || protein !== undefined ? "You entered" : m.src } : m));
            else { j.noteLog = (j.noteLog ?? []).map((n) => (n.uid === r.uid ? { ...n, text } : n)); j.notes = (j.noteLog ?? []).map((n) => n.text).join("\n"); }
          }); setEditing(null); }} />
        : (
          <div key={r.uid} className="card tl-card">
            <div className="between">
              <span className="sec-label">{r.title}{r.time ? ` · ${hm(r.time).replace(/a$/, " AM").replace(/p$/, " PM")}` : ""}</span>
              <span className="row" style={{ gap: 4 }}>
                <button className="tl-ic" aria-label={`Edit ${r.title}`} onClick={() => setEditing(r.uid)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" /></svg></button>
                <button className="tl-ic danger" aria-label={`Delete ${r.title}`} onClick={() => del(r)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" /></svg></button>
              </span>
            </div>
            <b className="tl-text">{r.text}{r.meal?.kcal ? <span className="num"> ({r.meal.kcal} cal · {r.meal.protein ?? 0}g protein)</span> : null}</b>
          </div>
        ))}
    </section>
  );
}

function EditRow({ r, onSave, onCancel }: { r: Row; onSave: (text: string, kcal?: number, protein?: number) => void; onCancel: () => void }) {
  const [text, setText] = useState(r.text);
  const [kcal, setKcal] = useState(r.meal?.kcal ? String(r.meal.kcal) : "");
  const [protein, setProtein] = useState(r.meal?.protein ? String(r.meal.protein) : "");
  return (
    <form className="card tl-card" onSubmit={(ev) => { ev.preventDefault(); onSave(text.trim() || r.text, kcal ? Number(kcal) : undefined, protein ? Number(protein) : undefined); }}>
      <span className="sec-label">Edit {r.title.toLowerCase()}</span>
      <textarea className="textarea" value={text} onChange={(ev) => setText(ev.target.value)} aria-label="What you had" autoFocus />
      {r.kind === "meal" && (
        <div className="row" style={{ gap: 8 }}>
          <input className="input grow" inputMode="numeric" placeholder="kcal" value={kcal} onChange={(ev) => setKcal(ev.target.value.replace(/\D/g, ""))} aria-label="Calories" />
          <input className="input grow" inputMode="numeric" placeholder="Protein g" value={protein} onChange={(ev) => setProtein(ev.target.value.replace(/\D/g, ""))} aria-label="Protein grams" />
        </div>
      )}
      <div className="row"><button type="button" className="btn small grow" onClick={onCancel}>Cancel</button><button className="btn small primary grow">Save</button></div>
    </form>
  );
}

type Food = { name: string; portion: string; kcal: number; protein: number; cat: "Proteins" | "Carbs" | "Fats & Produce" };
const BANK: Food[] = [
  { name: "Chicken breast", portion: "6 oz", kcal: 280, protein: 52, cat: "Proteins" },
  { name: "Eggs", portion: "3 whole", kcal: 210, protein: 18, cat: "Proteins" },
  { name: "Greek yogurt", portion: "1 cup", kcal: 150, protein: 23, cat: "Proteins" },
  { name: "Lean ground turkey", portion: "5 oz", kcal: 240, protein: 32, cat: "Proteins" },
  { name: "Whey scoop", portion: "1 scoop", kcal: 120, protein: 24, cat: "Proteins" },
  { name: "Lentils", portion: "1 cup cooked", kcal: 230, protein: 18, cat: "Proteins" },
  { name: "Jasmine rice", portion: "1 cup cooked", kcal: 205, protein: 4, cat: "Carbs" },
  { name: "Oats", portion: "1 cup cooked", kcal: 165, protein: 6, cat: "Carbs" },
  { name: "Sweet potato", portion: "1 medium", kcal: 115, protein: 2, cat: "Carbs" },
  { name: "Quinoa", portion: "1 cup cooked", kcal: 220, protein: 8, cat: "Carbs" },
  { name: "Banana", portion: "1 medium", kcal: 105, protein: 1, cat: "Carbs" },
  { name: "Avocado", portion: "1/2", kcal: 120, protein: 1, cat: "Fats & Produce" },
  { name: "Spinach", portion: "2 cups", kcal: 15, protein: 2, cat: "Fats & Produce" },
  { name: "Broccoli", portion: "1 cup", kcal: 30, protein: 3, cat: "Fats & Produce" },
  { name: "Blueberries", portion: "1 cup", kcal: 85, protein: 1, cat: "Fats & Produce" },
  { name: "Olive oil", portion: "1 tbsp", kcal: 120, protein: 0, cat: "Fats & Produce" },
];

export function FoodBank({ d, date }: { d: Data; date: string }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [open, setOpen] = useState(false);
  const all: Food[] = [...BANK, ...(d.foodBank ?? [])];
  const sel = all.filter((f) => picked.includes(f.name));
  const t = sel.reduce((a, f) => ({ kcal: a.kcal + f.kcal, protein: a.protein + f.protein }), { kcal: 0, protein: 0 });
  const log = () => {
    const h = new Date().getHours();
    const cat = h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 21 ? "dinner" : "snack";
    update((x) => {
      const j = (x.journal[date] ??= blankEntry(date));
      j.meals = [...j.meals, { uid: uid(), cat, time: date === todayKey() ? nowHM() : "", text: sel.map((f) => `${f.portion} ${f.name}`).join(" + "), kcal: t.kcal, protein: t.protein }];
      j.updatedAt = Date.now();
    });
    setPicked([]);
  };
  const addCustom = () => {
    const m = /^(.*?)(?:,\s*(\d+)\s*kcal)?(?:,\s*(\d+)\s*g?)?$/i.exec(custom.trim());
    const name = (m?.[1] ?? custom).trim();
    if (!name) return;
    update((x) => { x.foodBank = [...(x.foodBank ?? []), { name, portion: "1 serving", kcal: Number(m?.[2] ?? 0), protein: Number(m?.[3] ?? 0), cat: "Proteins" }]; });
    setPicked((p) => [...p, name]); setCustom("");
  };
  return (
    <section className="card food-bank">
      <button className="between" style={{ background: "none", border: 0, padding: 0, color: "inherit" }} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="sec-label">Food bank</span><OpenClose open={open} />
      </button>
      {open && (["Proteins", "Carbs", "Fats & Produce"] as const).map((c) => (
        <div key={c} className="stack-sm">
          <span className="label">{c}</span>
          <div className="chips">
            {all.filter((f) => f.cat === c).map((f) => (
              <button key={f.name} className={`chip ${picked.includes(f.name) ? "on" : ""}`} aria-pressed={picked.includes(f.name)} onClick={() => setPicked((p) => (p.includes(f.name) ? p.filter((x) => x !== f.name) : [...p, f.name]))}>
                {picked.includes(f.name) ? "✓ " : ""}{f.name} <span className="muted num">{f.portion}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {open && (
        <form className="row" style={{ gap: 8 }} onSubmit={(ev) => { ev.preventDefault(); addCustom(); }}>
          <input className="input grow" value={custom} onChange={(ev) => setCustom(ev.target.value)} placeholder="+ Add custom food (e.g. Tofu, 180 kcal, 20 g)" aria-label="Add custom food" />
          <button className="btn small" disabled={!custom.trim()}>Add</button>
        </form>
      )}
      {sel.length > 0 && <button className="btn primary block" onClick={log}>Log meal · <span className="num">{t.kcal} cal · {t.protein}g protein</span></button>}
    </section>
  );
}
