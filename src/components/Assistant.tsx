"use client";

// Git, Giddit (Dec 12): one "Ask Giddit" pill bottom-right on every tab screen and on the workout screen
// (also mid-workout), opening a clean chat drawer. New people get a one-time hint that he's there to help. He builds
// workouts and plans of up to 6 months, changes the workout in progress, makes meal plans and logs things.
import { Em } from "@/components/LineIcons";
import { giddOn, wants } from "@/lib/helpWith";
import { findHits } from "@/lib/search";
import { shareLink, shareUrl, workoutPayload } from "@/lib/share";
import { todayKey } from "@/lib/dates";
import { mealAsk } from "@/lib/mealPicks";
import { dayTotals } from "@/lib/dayMeals";
import { targets } from "@/lib/nutrition";
import { QuickLog } from "./food/QuickLog";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  PLACES, applyEdits, applySettings, ask, whereAmI, buildChatPlan, editLine, liveOf, targetOf, planRoutine, planWorkout, removeMove, saveLog, swapSame,
  type AiMeals, type ChatMsg, type ChatPlan,
} from "@/lib/assistant";
import { exerciseById } from "@/lib/coach";
import { encodeLink } from "@/lib/share";
import { getData, onChange, uid, update } from "@/lib/store";
import { phraseKey } from "@/lib/brain";
import type { Data, SentPlan } from "@/lib/types";
import { getRecognition, type Recognition } from "./MicButton";
import { XIcon } from "./Icons";
import { ProgramCard } from "./ProgramCard";

export const Sparkle = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M10 2.5c.5 4.6 2.4 6.5 7 7-4.6.5-6.5 2.4-7 7-.5-4.6-2.4-6.5-7-7 4.6-.5 6.5-2.4 7-7z" fill="currentColor" />
    <path d="M18.5 13.5c.25 2.2 1.1 3.05 3.3 3.3-2.2.25-3.05 1.1-3.3 3.3-.25-2.2-1.1-3.05-3.3-3.3 2.2-.25 3.05-1.1 3.3-3.3z" fill="currentColor" />
  </svg>
);

/** Opens the assistant from anywhere (e.g. Journal's "+ Log via AI Chat"). */
export const openAssistant = (text?: string, listen?: boolean, send = false) => window.dispatchEvent(new CustomEvent("giddit:assistant", { detail: { text, listen, send } }));

const INTRO = "giddit:git-intro";
// The one-time hello (owner picked, Dec 15). Not "trainer": he's Giddit, here to help.
export const INTRO_TEXT = "Hey, I'm Giddit, here to help. I can show you around the app, build workouts and plans, log meals, or make changes mid-workout. Just tap and ask.";

/** "✓ Done · Undo" (owner, Dec 15): when Giddit just does something, no chat, only this for a few seconds. */
export const gidToast = (text: string) => window.dispatchEvent(new CustomEvent("giddit:toast", { detail: text }));
function GidToast() {
  const [t, setT] = useState<{ text: string; n: number } | null>(null);
  useEffect(() => {
    const on = (e: Event) => setT({ text: (e as CustomEvent<string>).detail, n: Date.now() });
    window.addEventListener("giddit:toast", on);
    return () => window.removeEventListener("giddit:toast", on);
  }, []);
  useEffect(() => { if (!t) return; const x = setTimeout(() => setT(null), 4500); return () => clearTimeout(x); }, [t]);
  if (!t) return null;
  return (
    <div className="gid-toast" role="status" key={t.n}>
      <span className="gid-ok" aria-hidden>✓</span><span className="grow">{t.text}</span>
      <button className="gid-undo" onClick={() => { gidUndo(); setT(null); }}>Undo</button>
    </div>
  );
}

export function Assistant({ d, fab }: { d: Data; fab?: boolean }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [listen, setListen] = useState(false);
  const [auto, setAuto] = useState<string | null>(null); // a message to send as soon as the drawer opens (Home goals card)
  useEffect(() => {
    const on = (e: Event) => { if (!giddOn(getData())) { window.location.href = "/gidd"; return; } const det = (e as CustomEvent<{ text?: string; listen?: boolean; send?: boolean }>).detail; setListen(det?.listen ?? !det?.text); /* mic on as soon as the chat opens (owner, Dec 16), unless it opened with words */ setOpen(true); if (det?.send && det.text) setAuto(det.text); else if (det?.text) setDraft(det.text); };
    window.addEventListener("giddit:assistant", on);
    // ?ask=<text> opens it too (old Pick for me / Build my week links land here).
    const q = new URLSearchParams(window.location.search).get("ask");
    if (q !== null && !giddOn(getData())) { window.location.href = "/gidd"; return () => window.removeEventListener("giddit:assistant", on); }
    if (q !== null) {
      setOpen(true);
      if (q) { if (/:\s*$/.test(q)) setDraft(q); else setAuto(q); } // a full question goes straight to Giddit
      const u = new URL(window.location.href); u.searchParams.delete("ask"); window.history.replaceState(null, "", u.toString());
    }
    return () => window.removeEventListener("giddit:assistant", on);
  }, []);
  // First visits (owner, Dec 12): a quiet one-time note that the trainer is here, until they tap it or Got it.
  const [intro, setIntro] = useState(false);
  const path = usePathname();
  useEffect(() => { try { setIntro(!!d.profile && !localStorage.getItem(INTRO)); } catch { /* private mode */ } }, [d.profile]);
  const seen = () => { setIntro(false); try { localStorage.setItem(INTRO, "1"); } catch { /* private mode */ } };
  useEffect(() => { const f = () => seen(); window.addEventListener("giddit:intro-seen", f); return () => window.removeEventListener("giddit:intro-seen", f); }, []);
  return (
    <>
      {/* Giddit lives at the top only (owner, Dec 12: "top header only"). Pages with the app header already have his
          button; every other page (details, builders) gets the same button pinned top right. Mid-workout, it sits in
          the workout's own top bar. */}
      {!fab && path !== "/welcome" && path !== "/gidd" && path !== "/tour" && giddOn(d) && <button className="hdr-btn lg hdr-git-ic gid-pin" onClick={() => { seen(); setListen(false); setOpen(true); }} aria-label="Ask Giddit, your trainer" aria-haspopup="dialog"><Sparkle size={20} /></button>}
      {open && <Drawer d={d} first={intro} draft={draft} setDraft={setDraft} autoListen={listen} auto={auto} onAuto={() => setAuto(null)} onClose={() => setOpen(false)} />}
      <GidToast />
    </>
  );
}

// Kept for the session, so closing and reopening the drawer doesn't lose the conversation.
let session: ChatMsg[] = [];

// Undo anything Giddit did (owner, Dec 12: "you didn't mean to say that? All right, let's do this"). A copy of your data
// is kept before each change Giddit makes or you tap in the chat; Undo puts it back. Last 5, this session only.
const undoStack: string[] = [];
let undoListeners: (() => void)[] = [];
const ping = () => undoListeners.forEach((l) => l());
export function gidSnap() { undoStack.push(JSON.stringify(getData())); if (undoStack.length > 5) undoStack.shift(); ping(); }
export function gidUndo(): boolean { const s = undoStack.pop(); if (!s) return false; update(() => JSON.parse(s)); ping(); return true; }
type GidKind = "workouts" | "plans" | "changes" | "logs";
export function gidCount(k: GidKind) {
  update((x) => { const g = (x.gid ??= { workouts: 0, plans: 0, changes: 0, logs: 0, since: Date.now() }); g[k]++; });
}

function Drawer({ d, first, draft, setDraft, onClose, autoListen, auto, onAuto }: { d: Data; first?: boolean; draft: string; setDraft: (s: string) => void; onClose: () => void; autoListen?: boolean; auto?: string | null; onAuto?: () => void }) {
  const [plus, setPlus] = useState(false);
  const [typing, setTyping] = useState(!!draft);
  useEffect(() => { if (draft) setTyping(true); }, [draft]);
  const router = useRouter();
  const [msgs, setMsgs] = useState<ChatMsg[]>(session);
  // Owner, Dec 12: a smaller sheet so you can still see what you're working on. It grows to full height when Giddit
  // builds something (a workout, plan or meals) or when you tap the handle.
  const built = msgs.some((m) => m.plan || m.meals || m.program) || !!(msgs.length && (msgs[msgs.length - 1].choices || msgs[msgs.length - 1].find)); // and when a reply has taps under it (Dec 15)
  const [big, setBig] = useState(false);
  const tall = big || built;
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    session = msgs;
    if (!msgs.length) return;
    // A reply shows from its top (Dec 15): your question, then what Giddit said, with the taps below it.
    const last = msgs[msgs.length - 1];
    const ask = last.role === "assistant" ? msgs[msgs.length - 2] : undefined;
    const el = ask && document.querySelector(`[data-mid="${ask.id}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); else end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; rec.current?.stop(); };
  }, [onClose]);

  // A tap on a card (Start now, Save, Put it on my calendar, Log it): copy the data first so it can be undone, and count
  // what Giddit helped with once the tap changes something.
  const armed = useRef<{ snap: string; kind: GidKind | null } | null>(null);
  const armTap = (m: ChatMsg) => { armed.current = { snap: JSON.stringify(getData()), kind: m.plan ? "workouts" : m.program ? "plans" : m.log || m.meals ? "logs" : null }; setTimeout(() => { armed.current = null; }, 1500); };
  const [canUndo, setCanUndo] = useState(undoStack.length > 0);
  useEffect(() => {
    const l = () => setCanUndo(undoStack.length > 0);
    undoListeners.push(l);
    const off = onChange(() => {
      const a = armed.current;
      if (!a) return;
      armed.current = null;
      undoStack.push(a.snap); if (undoStack.length > 5) undoStack.shift(); ping();
      if (a.kind) setTimeout(() => gidCount(a.kind!), 0);
    });
    return () => { undoListeners = undoListeners.filter((x) => x !== l); off(); };
  }, []);

  const patch = (id: string, fn: (m: ChatMsg) => ChatMsg) => setMsgs((ms) => ms.map((m) => (m.id === id ? fn(m) : m)));

  const send = async (text = draft) => {
    const t = text.trim();
    if (!t || busy) return;
    setDraft("");
    const mine: ChatMsg = { id: uid(), role: "user", text: t };
    const next = [...msgs, mine];
    setMsgs(next);
    window.dispatchEvent(new Event("giddit:intro-seen"));
    setBusy(true);
    const a = await ask(d, next);
    setBusy(false);
    const reply: ChatMsg = { id: uid(), role: "assistant", text: a.reply };
    if (a.undo && gidUndo()) reply.changed = ["Undone: put back how it was"];
    if (a.settings) {
      const st = a.settings;
      if (st.level || st.waterGoalOz > 0 || st.kcal > 0 || st.protein > 0) { gidSnap(); reply.changed = [...(reply.changed ?? []), ...applySettings(st)]; gidCount("changes"); }
    }
    if (a.workout) reply.plan = buildChatPlan(d, a.workout);
    if (a.meals && a.meals.meals.length) reply.meals = a.meals;
    if (a.log && (a.log.meals.length || a.log.waterOz || a.log.weightLb || a.log.note)) reply.log = a.log;
    if (a.person) reply.person = a.person;
    // Remember what they told Giddit (round 24). Only about them, never about other people (a plan for someone else
    // comes back as person, and its details stay on that card).
    if (!a.person && a.remember?.length) {
      const add = a.remember.map((t) => t.trim()).filter((t) => t && t.length <= 80);
      if (add.length) {
        update((dd) => { const have = dd.giddFacts ?? []; dd.giddFacts = [...have.filter((f) => !add.some((x) => x.toLowerCase() === f.text.toLowerCase())), ...add.map((text) => ({ text, at: todayKey() }))].slice(-20); });
        reply.changed = [...(reply.changed ?? []), ...add.map((t) => `Got it, I'll remember: ${t}`)];
      }
    }
    if (a.go && PLACES[a.go]) reply.go = a.go;
    if (a.find && a.find.trim() && findHits(getData(), a.find).length) reply.find = a.find.trim();
    if (a.program && a.program.phases.length) reply.program = a.program;
    const live = targetOf(d);
    // Live changes happen straight away (owner, Dec 12: "it should be done"); Undo takes them back.
    if (a.edits && a.edits.length && live) { gidSnap(); reply.edits = { list: a.edits, workoutId: live.id, done: applyEdits(getData(), live.id, a.edits) }; gidCount("changes"); }
    if (a.name) { gidSnap(); update((x) => { if (x.profile) x.profile.firstName = a.name!; }); reply.changed = [...(reply.changed ?? []), `Name: ${a.name}`]; }
    // Foods to leave out and areas to work around (Dec 15): saved straight away, Undo puts them back.
    if (a.avoid?.length) { gidSnap(); update((x) => { x.foodAvoid = [...new Set([...(x.foodAvoid ?? []), ...a.avoid!])]; }); reply.changed = [...(reply.changed ?? []), a.reply]; gidCount("changes"); }
    if (a.limits?.length) { gidSnap(); update((x) => { x.limits = [...new Set([...(x.limits ?? []), ...a.limits!])]; }); reply.changed = [...(reply.changed ?? []), a.reply]; gidCount("changes"); }
    if (a.choices?.length) { reply.choices = a.choices.slice(0, 3); if (a.learn) reply.learn = a.learn; }
    // Just do it (owner, Dec 15): when he only had to do something (log, change, swap, take you somewhere), close and
    // show "✓ Done · Undo". The chat stays only when he has picks for you or needs to ask.
    const picks = reply.plan || reply.meals || reply.program || reply.find || reply.person || reply.choices;
    if (!picks && (reply.log || reply.changed || reply.edits || reply.go)) {
      if (reply.log) { gidSnap(); saveLog(reply.log); gidCount("logs"); }
      window.dispatchEvent(new Event("giddit:intro-seen"));
      const line = reply.go ? "" : reply.edits ? (reply.edits.done ?? []).join(" · ") || a.reply : reply.log ? logLine(reply.log) : (reply.changed ?? []).join(" · ") || a.reply;
      onClose();
      if (reply.go) router.push(PLACES[reply.go].href);
      if (line) gidToast(line);
      return;
    }
    setMsgs((ms) => [...ms, reply]);
  };  useEffect(() => { if (auto) { onAuto?.(); void send(auto); } }, [auto]); // eslint-disable-line react-hooks/exhaustive-deps


  const mic = () => {
    if (listening) { rec.current?.stop(); return; }
    const R = getRecognition();
    if (!R) { setDraft(draft || ""); return; }
    const r = new R();
    r.lang = navigator.language || "en-US";
    r.continuous = false;
    r.interimResults = false;
    let heard = "";
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) heard += ` ${e.results[i][0].transcript}`; };
    r.onend = () => { setListening(false); if (heard.trim()) void send(heard.trim()); };
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  // Opened from the mic: start listening right away (once).
  const started = useRef(false);
  useEffect(() => { if (autoListen && !started.current) { started.current = true; mic(); } });

  return (
    <div className="ai-back" onClick={onClose}>
      <section className={`ai-drawer ${tall ? "" : "half"} ${plus ? "plus-open" : ""}`} role="dialog" aria-modal="true" aria-label="Giddit" onClick={(e) => e.stopPropagation()}>
        <button className="ai-handle" aria-label={tall ? "Make smaller" : "Make bigger"} onClick={() => setBig(!tall)}><i /></button>
        <header className="ai-head">
          <span className="ai-mark" aria-hidden><Sparkle size={18} /></span>
          <span className="grow ai-name"><b>Giddit</b></span>
          {msgs.length > 0 && <button className="link small" onClick={() => setMsgs([])}>New chat</button>}
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </header>
        {/* Chat like a messaging app (owner, Dec 12): just the conversation, one rounded box at the bottom
            with + (quick asks), mic and send. */}
        <div className="ai-scroll">
          {msgs.length === 0 && (
            <div className="ai-hello">
              <span className="ai-mark lg" aria-hidden><Sparkle size={26} /></span>
              {/* No intro here (owner, Dec 15: "annoying and in the way"): the tour says what Giddit is for, so the
                  chat just asks how it can help, with up to 4 starter asks for this screen. */}
              <b>{d.profile?.firstName ? `Hey ${d.profile.firstName}, how can I help?` : "How can I help?"}</b>
              {/* Ready-made asks for this screen (owner, Dec 12: not everyone wants the mic). */}
              <div className="ai-sugs">{suggestFor(d).map((t) => <button key={t} className="ai-sug" onClick={() => void send(t === FIND_MEAL ? findMealAsk(d) : t)}>{t}</button>)}</div>
            </div>
          )}
          {msgs.map((m) => (
            <div key={m.id} data-mid={m.id} className={`ai-msg ${m.role}`} onClickCapture={(ev) => { if ((ev.target as HTMLElement).closest("button")) armTap(m); }}>
              {m.text && <div className={`ai-bubble ${m.role === "user" ? "me" : "bot"}`}>{m.text}</div>}
              {m.plan && <PlanCard d={d} p={m.plan} onChange={(p) => patch(m.id, (x) => ({ ...x, plan: p }))} onClose={onClose} />}
              {m.meals && <MealsCard m={m.meals} />}
              {m.log && <LogCard msg={m} onSave={() => { saveLog({ ...m.log!, meals: [] }); patch(m.id, (x) => ({ ...x, log: { ...x.log!, saved: true } })); }} />}
              {m.program && <ProgramCard d={d} p={m.program} startedId={m.program.startedId} onStarted={(id) => patch(m.id, (x) => ({ ...x, program: { ...x.program!, startedId: id } }))} onDone={onClose} />}
              {m.changed && <div className="ai-card"><b>Done ✓</b><ul className="ai-caps">{m.changed.map((t) => <li key={t}>{t}</li>)}</ul></div>}
              {m.edits && <EditsCard d={d} e={m.edits} onDone={(done) => patch(m.id, (x) => ({ ...x, edits: { ...x.edits!, done } }))} />}
              {m.find && <FindCards d={d} q={m.find} onOpen={(href) => { onClose(); router.push(href); }} />}
              {m.go && PLACES[m.go] && <button className="btn small primary ai-go" onClick={() => { onClose(); router.push(PLACES[m.go!].href); }}>Open {PLACES[m.go].name} ›</button>}
              {m.choices && <div className="ai-choices">{m.choices.map((c) => (
                <button key={c.label} className="ai-choice" onClick={() => {
                  // "Which one?" (Dec 15): the pick is learned, so next time the same words go straight there.
                  if (m.learn && c.say) learnPhrase(m.learn, c.say);
                  if (c.href) { onClose(); router.push(c.href); } else if (c.say) void send(c.say);
                }}>{c.label}</button>
              ))}</div>}
              {m.person && <PersonCard msg={m} d={d} onSaved={(id) => patch(m.id, (x) => ({ ...x, sharedId: id }))} />}
            </div>
          ))}
          {busy && <div className="ai-bubble bot ai-typing" aria-label="Thinking"><i /><i /><i /></div>}
          <div ref={end} />
        </div>
        {plus && (
          <div className="ai-plus" role="menu">
            {liveOf(d) ? <LiveChips onSend={(t) => { setPlus(false); void send(t); }} /> : <QuickPick food={wants(d, "food")} onSend={(t) => { setPlus(false); void send(t); }} onGo={(href) => { setPlus(false); onClose(); router.push(href); }} />}
          </div>
        )}
        {canUndo && <button className="ai-undo" onClick={() => { if (gidUndo()) setMsgs((ms) => [...ms, { id: uid(), role: "assistant", text: "Done, I put it back how it was. What would you like instead?" }]); }}>↺ Undo last change</button>}
        {/* One chat box (owner, Dec 15, from his screenshot): a rounded box with the words on top, + on the left and a
            thin outline mic + send arrow on the right. The keyboard stays down until they tap the box. */}
        <form className={`ai-compose ai-box ${typing ? "typing" : ""}`} onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <textarea className="ai-field" rows={1} placeholder="Ask Giddit…" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Type to Giddit"
            onFocus={() => { setPlus(false); setTyping(true); }} onBlur={() => setTyping(false)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} />
          <div className="ai-row">
            <button type="button" className={`ai-round ${plus ? "on" : ""}`} aria-label={plus ? "Close quick asks" : "Quick asks"} aria-expanded={plus} onClick={() => setPlus(!plus)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden><path d={plus ? "M6 6l12 12M18 6L6 18" : "M12 4.5v15M4.5 12h15"} /></svg>
            </button>
            <span className="grow" />
            <button type="button" className={`ai-round mic ${listening ? "on" : ""}`} aria-label={listening ? "Stop listening" : "Speak"} aria-pressed={listening} onClick={() => mic()}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" /></svg>
            </button>
            <button type="submit" className="ai-round send" aria-label="Send" disabled={busy || !draft.trim()}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19.5V4.5M6 10.5l6-6 6 6" /></svg>
            </button>
          </div>
        </form>
        <span className="ai-note">Fitness and food guidance, not medical advice. Food numbers come from USDA and Open Food Facts.</span>
      </section>
    </div>
  );
}

/** Their own words (Dec 15): what they picked after "Which one?" is what those words mean from now on. Last 50. */
export function learnPhrase(words: string, means: string) {
  const k = phraseKey(words);
  if (!k || k.length > 80) return;
  update((x) => { const all = { ...(x.gidPhrases ?? {}) }; delete all[k]; all[k] = means; const keys = Object.keys(all); for (const old of keys.slice(0, Math.max(0, keys.length - 50))) delete all[old]; x.gidPhrases = all; });
}

function logLine(l: { meals: { text: string; cat: string }[]; waterOz: number; weightLb: number; note: string }): string {
  return [
    ...l.meals.map((m) => `${m.cat.charAt(0).toUpperCase() + m.cat.slice(1)}: ${m.text}`),
    l.waterOz ? `+${l.waterOz} oz water` : "", l.weightLb ? `Weight ${l.weightLb} lb` : "", l.note ? "Note saved" : "",
  ].filter(Boolean).join(" · ");
}

const FIND_MEAL = "Find a meal for my goal";
/** "Find a meal for my goal" carries what's left today, what you avoid and the time of day (same as the Find a meal button). */
function findMealAsk(d: Data): string {
  const g = targets(d);
  const t = dayTotals(d, todayKey());
  return mealAsk(d, g.kcal - t.eaten.kcal, g.protein - t.eaten.protein);
}

/** 3 asks that fit the screen you opened Giddit from. */
export function suggestFor(d: Data, where = whereAmI()): string[] {
  // Up to 4 starter asks (owner, Dec 15): what you'd likely want next here. Food asks only when food is on.
  const food = wants(d, "food");
  const pick = (xs: (string | false)[]) => xs.filter(Boolean).slice(0, 4) as string[];
  if (liveOf(d)) return pick(["Swap this exercise", "Set my rest to 90 seconds", "Add 5 lb to my next sets", "Make the rest of it shorter"]);
  const part = /^(.+) section$/.exec(where)?.[1];
  if (part) return pick([`Build me a ${part.toLowerCase()} workout`, `${part} plus another body part`, `${part} with supersets`, `A quick ${part.toLowerCase()} workout`]);
  if (where.startsWith("workout page")) return pick(["Make this one shorter", "Make it easier for me", "Put this on my week", food && "What should I eat after?"]);
  if (where === "Workouts") return pick(["Build a workout by body part", "Build a workout by type (HIIT, yoga, strength…)", "Plan my whole week", "Something quick, 20 minutes"]);
  // Home and Nutrition (Dec 16): the two things people reach for most lead. "Find a meal for my goal" only with food on.
  if (where === "Nutrition") return pick([food && FIND_MEAL, "Adjust today's workout", "Log a meal", "Plan my meals for the week"]);
  if (where === "Home") return pick([food && FIND_MEAL, "Adjust today's workout", "Build me a workout", "Plan my week"]);
  if (where === "You") return pick(["How am I doing?", "Change my goals", "Plan my next month", food && "Help me find what to eat"]);
  if (where === "Train") return pick(["Build my workout for today", "Something quick, 20 minutes", "I don't have a machine, swap it", "Plan my whole week"]);
  if (where === "Running") return pick(["Plan a run for me", "Help me run a faster mile", "Build me a 5K plan", "A warm-up before I run"]);
  if (where === "Saved") return pick(["Plan my week with my saved workouts", "Mix my saved exercises into a workout", food && "Build a meal plan", "Show me around the app"]);
  return pick(["Build me a workout", food && "Help me find what to eat", "Plan my week", "Show me around the app"]);
}

/** Pick for me, folded in (owner, Dec 12): two taps (what and how long) and Giddit builds it; no typing needed.
 *  Plus the other common asks as one-tap chips. */
// + in Giddit's chat (owner, Dec 15): a short list of what he can help with. Tap one for its asks. Food ones only
// when food is on. Scan goes straight to the barcode scanner.
const QP_CATS: { k: string; name: string; ic: string; food?: boolean; asks?: string[]; href?: string }[] = [
  { k: "w", name: "Workouts", ic: "🏋", asks: ["Build me a 30 min full body workout", "Find me a quick workout", "I don't know where to start"] },
  { k: "p", name: "Plans", ic: "📅", asks: ["Plan my week of workouts", "Make me a 4-week plan", "Put my workouts on my calendar"] },
  { k: "n", name: "Nutrition", ic: "🍽", food: true, asks: ["What should I eat after training?", "Make me a 5-day meal plan", "Log my lunch"] },
  { k: "s", name: "Scan food", ic: "📷", food: true, href: "/food?scan=1" },
];
function QuickPick({ food, onSend, onGo }: { food: boolean; onSend: (t: string) => void; onGo: (href: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const cats = QP_CATS.filter((c) => !c.food || food);
  const cat = cats.find((c) => c.k === open);
  return (
    <div className="ai-quick ai-cats">
      {cat ? <>
        <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setOpen(null)}>‹ {cat.name}</button>
        <div className="ai-chips">{cat.asks!.map((t) => <button key={t} className="chip" onClick={() => onSend(t)}>{t}</button>)}</div>
      </> : cats.map((c) => (
        <button key={c.k} className="ai-cat" onClick={() => (c.href ? onGo(c.href) : setOpen(c.k))}>
          <span aria-hidden><Em e={c.ic} /></span><b className="grow">{c.name}</b><span className="muted" aria-hidden>›</span>
        </button>
      ))}
    </div>
  );
}

/** Mid-workout (owner, Dec 12): the common changes, one tap each. */
function LiveChips({ onSend }: { onSend: (t: string) => void }) {
  return (
    <div className="ai-quick">
      <span className="label">Change this workout</span>
      <div className="ai-chips">
        {["Swap the exercise I'm on", "This hurts, give me something easier", "Make the rest of it shorter", "Add a core finisher", "Go heavier with fewer reps"].map((t) => <button key={t} className="chip" onClick={() => onSend(t)}>{t}</button>)}
      </div>
    </div>
  );
}

/** Changes to the workout in progress: listed in words, made with one tap. Finished sets are never touched. */
function EditsCard({ d, e, onDone }: { d: Data; e: NonNullable<ChatMsg["edits"]>; onDone: (done: string[]) => void }) {
  if (e.done) return <div className="ai-card"><b>Done ✓</b><ul className="ai-caps">{(e.done.length ? e.done : ["Nothing matched in this workout"]).map((t) => <li key={t}>{t}</li>)}</ul></div>;
  return (
    <div className="ai-card">
      <b>Change this workout</b>
      <ul className="ai-caps">{e.list.map((x, i) => <li key={i}>{editLine(x)}</li>)}</ul>
      <button className="btn small primary" onClick={() => onDone(applyEdits(d, e.workoutId, e.list))}>Make the changes</button>
    </div>
  );
}

/** A long plan (up to 6 months): its phases, then Put it on my calendar. Every day becomes a normal planned workout,
 *  so each one can be changed, swapped or skipped like any other. */
/** A built workout: every move has Swap <part>, Change exercise and Remove; then Start now or Save to routines. */
function PlanCard({ d, p, onChange, onClose }: { d: Data; p: ChatPlan; onChange: (p: ChatPlan) => void; onClose: () => void }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [sent, setSent] = useState("");
  const [openIdx, setOpenIdx] = useState(-1);
  const mins = Math.round(p.items.reduce((t, it) => t + it.sets * ((it.timed ? it.reps : it.reps * 4) + 75) + 30, 0) / 60);
  const start = () => {
    const w = planWorkout(d, p, "in_progress");
    update((x) => { x.workouts[w.id] = w; });
    onClose();
    router.push(`/workout/${w.id}`);
  };
  const save = () => { const r = planRoutine(d, p); update((x) => { x.routines[r.id] = r; }); setSaved(true); };
  // Edit first (Dec 12): put it on today as a planned workout you can change move by move before starting.
  const edit = () => {
    const w = planWorkout(d, p, "planned");
    update((x) => { x.workouts[w.id] = w; });
    onClose();
    router.push(`/workout/${w.id}`);
  };
  return (
    <div className="ai-card">
      <div className="between"><b>{p.name}</b><span className="small muted num">{p.items.length} exercises · ~{mins} min</span></div>
      {p.items.map((it, i) => {
        const e = exerciseById(it.exId);
        return (
          <div key={`${it.exId}-${i}`} className="ai-ex">
            {/* Tap a move for its options (Dec 12: same pattern as the builder, nothing extra until you tap). */}
            <button className="between ai-ex-top" aria-expanded={openIdx === i} onClick={() => setOpenIdx(openIdx === i ? -1 : i)}>
              <span><b style={{ display: "block" }}>{e.name}</b><span className="small muted num">{e.body_part} · {it.sets} × {it.timed ? `${it.reps}s` : it.reps}{it.weight ? ` · ${it.weight} lb` : ""}</span></span>
              <span className="open-ic" aria-hidden>{openIdx === i ? "−" : "+"}</span>
            </button>
            {openIdx === i && (
              <div className="ai-ex-btns">
                <button onClick={() => onChange(swapSame(d, p, i))}>Swap</button>
                <button className="danger" onClick={() => { onChange(removeMove(p, i)); setOpenIdx(-1); }}>Remove</button>
              </div>
            )}
          </div>
        );
      })}
      <div className="row" style={{ gap: 8 }}>
        <button className="btn small grow" onClick={edit} disabled={!p.items.length}>Edit first</button>
        <button className="btn small grow" onClick={save} disabled={saved || !p.items.length}>{saved ? "Saved ✓" : "Save"}</button>
        <button className="btn small" aria-label="Send to someone" onClick={async () => { const w = planWorkout(d, p, "planned"); setSent(await shareLink(w.name, shareUrl(workoutPayload(w, d.profile?.firstName)))); }} disabled={!p.items.length}>↗ Send</button>
        <button className="btn small primary grow" onClick={start} disabled={!p.items.length}>Start now</button>
      </div>
      {sent && <span className="small accent" role="status">{sent} They open it to start it or put it on a day. Only the workout and your first name are in the link.</span>}
    </div>
  );
}

function MealsCard({ m }: { m: AiMeals }) {
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const [logging, setLogging] = useState(false);
  return (
    <div className="ai-card">
      <b>{m.days}-day meal prep</b>
      {m.meals.map((x, i) => (
        <div key={i} className="ai-meal"><span className="label">{x.label}</span><span>{x.items}</span><span className="small muted num">about {x.kcal} cal · {x.protein}g protein (estimate)</span></div>
      ))}
      {m.shopping.length > 0 && (
        <details className="ai-shop">
          <summary><b>Shopping list</b></summary>
          {m.shopping.map((s) => <div key={s.aisle}><span className="label">{s.aisle}</span><ul>{s.items.map((it) => <li key={it}>{it}</li>)}</ul></div>)}
        </details>
      )}
      <button className="btn small primary" disabled={added} onClick={() => { update((x) => { x.mealPlan = { createdAt: Date.now(), days: m.days, name: `${m.days}-day meal prep`, meals: m.meals, shopping: m.shopping, by: "ai" }; }); setAdded(true); }}>{added ? "Saved ✓" : "Use as My Meal Plan"}</button>
      {added && <button className="btn small" onClick={() => router.push("/food/plan?check=1")}>Check the real numbers &amp; edit it</button>}
      <button className="btn small" onClick={() => setLogging(true)}>Log a day of it to today</button>
      {logging && <QuickLog date={todayKey()} initialText={m.meals.map((x) => x.items.replace(/\s\+\s/g, ", ")).join(", ")} onClose={() => setLogging(false)} />}
    </div>
  );
}

function LogCard({ msg, onSave }: { msg: ChatMsg; onSave: () => void }) {
  // Food numbers always come from the food databases, never from Git's own guess (owner, Dec 12): the foods open in
  // the log sheet, which fills them in from USDA / Open Food Facts for you to check.
  const l = msg.log!;
  const [check, setCheck] = useState(false);
  const other = [l.waterOz ? `Water +${l.waterOz} oz` : "", l.weightLb ? `Scale ${l.weightLb} lb` : "", l.note ? `Note: ${l.note}` : ""].filter(Boolean);
  return (
    <div className="ai-card">
      <b>Log to today</b>
      {l.meals.length > 0 && (
        <>
          <ul className="ai-caps">{l.meals.map((m) => <li key={m.text}>{m.text}</li>)}</ul>
          <button className="btn small primary" onClick={() => setCheck(true)}>Fill in real numbers &amp; log</button>
        </>
      )}
      {other.length > 0 && (
        <>
          <ul className="ai-caps">{other.map((t) => <li key={t}>{t}</li>)}</ul>
          <button className="btn small" onClick={onSave} disabled={l.saved}>{l.saved ? "Logged ✓" : "Save"}</button>
        </>
      )}
      {check && <QuickLog date={todayKey()} initialText={l.meals.map((m) => m.text).join(", ")} onClose={() => setCheck(false)} />}
    </div>
  );
}

/** A plan for someone else: save it under Workouts → Sent & Shared and get a Guided Answers link. */
function PersonCard({ msg, d, onSaved }: { msg: ChatMsg; d: Data; onSaved: (id: string) => void }) {
  const p = msg.person!;
  const [link, setLink] = useState("");
  const save = async () => {
    const w = msg.plan ? planWorkout(d, msg.plan, "planned") : null;
    const plan: SentPlan = {
      id: uid(), name: p.name, summary: p.summary, createdAt: Date.now(), weightLb: p.weightLb || undefined, goalLb: p.goalLb || undefined,
      diet: p.diet || undefined, limits: p.limits || undefined,
      workout: w ? { name: w.name, blocks: w.blocks } : undefined, meals: msg.meals?.meals,
    };
    update((x) => { x.sentPlans = [plan, ...(x.sentPlans ?? [])]; });
    onSaved(plan.id);
    const url = guidedUrl(plan, d.profile?.firstName);
    setLink(url);
    try { if (navigator.share) await navigator.share({ title: `${p.name}'s plan`, url }); else await navigator.clipboard.writeText(url); } catch { /* closed */ }
  };
  return (
    <div className="ai-card">
      <b>For {p.name}</b>
      <span className="small muted">{p.summary}{p.limits ? ` · Careful: ${p.limits}` : ""}</span>
      {msg.sharedId
        ? <span className="small accent" style={{ wordBreak: "break-all" }}>Saved to Workouts → Sent &amp; Shared ✓{link ? ` Link: ${link}` : ""}</span>
        : <button className="btn small primary" onClick={save}>Save &amp; share Guided Answers link</button>}
    </div>
  );
}

export function guidedUrl(p: SentPlan, from?: string) {
  const ex = (p.workout?.blocks ?? []).flatMap((b) => b.exercises.map((e) => [e.name, e.sets.length, e.sets[0]?.target ?? 10, e.sets[0]?.weight ?? "", e.kind === "timed" ? 1 : 0] as const));
  const payload = { v: 1, t: "g", n: p.name, s: p.summary, f: from, w: p.workout?.name, x: ex, m: (p.meals ?? []).map((m) => [m.label, m.items, m.kcal, m.protein]) };
  return `${window.location.origin}/guided#${encodeLink(payload)}`;
}

/** What Giddit points you to (owner, Dec 12: "our talking should bring us somewhere"): up to 3 things in the app, tap to open. */
function FindCards({ d, q, onOpen }: { d: Data; q: string; onOpen: (href: string) => void }) {
  const hits = findHits(d, q, 2); // 2 picks (owner, Dec 15), See more for the rest
  if (!hits.length) return null;
  return (
    <div className="ai-finds">
      {hits.map((h) => (
        <button key={h.href} className="ai-find" onClick={() => onOpen(h.href)}>
          <span className="grow" style={{ minWidth: 0 }}><small>{h.group}</small><b>{h.title}</b><span>{h.sub}</span></span>
          <span aria-hidden>›</span>
        </button>
      ))}
      <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => onOpen(`/search?q=${encodeURIComponent(q)}`)}>See more ›</button>
    </div>
  );
}
