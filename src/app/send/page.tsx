"use client";

import { myRoutines } from "@/lib/mine";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { Avatar, NeedAccount } from "@/components/NeedAccount";
import { shortDate, todayKey, addDays } from "@/lib/dates";
import { fullName, LETTER_COLORS, loadFriends, loadSent, myProfile, saveProfile, sendAssignment, STATUS, type Meal, type Person, type Sent, type SentOption } from "@/lib/social";
import type { Block, Data } from "@/lib/types";
import { countExercises, sortedWorkouts } from "@/lib/workouts";

// Send a workout (3.13). Anyone can build workouts and send them to friends, or invite someone by email.
export default function SendPage() {
  return (
    <Screen>
      {(d) => <NeedAccount title="Send a workout" why="Sending needs an account so your friend can get it.">{() => <Send d={d} />}</NeedAccount>}
    </Screen>
  );
}

const MEAL_CATS = ["Breakfast", "Brunch", "Lunch", "Snack", "Dinner", "Other"];
const MEAL_TIME: Record<string, string> = { Breakfast: "07:30", Brunch: "10:30", Lunch: "12:30", Snack: "15:30", Dinner: "18:30", Other: "" };
const strip = (blocks: Block[]): Block[] => blocks.map((b) => ({ ...b, exercises: b.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, done: false })) })) }));

function Send({ d }: { d: Data }) {
  const first = d.profile?.firstName || "Me";
  const [friends, setFriends] = useState<Person[]>([]);
  const [sendAs, setSendAs] = useState(first);
  const [custom, setCustom] = useState("");
  const [to, setTo] = useState<string[]>([]);
  const [emails, setEmails] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [day, setDay] = useState(addDays(todayKey(), 1));
  const [picked, setPicked] = useState<string[]>([]);
  const [mixing, setMixing] = useState(true);
  const [mealsOn, setMealsOn] = useState(true);
  const [meals, setMeals] = useState<(Meal & { k: number })[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState<Sent[]>([]);

  const reloadSent = useCallback(() => void loadSent().then(setSent), []);
  useEffect(() => {
    void loadFriends().then((f) => {
      setFriends(f.friends);
      const want = new URLSearchParams(location.search).get("to");
      if (want && f.friends.some((p) => p.id === want)) setTo([want]);
    });
    void myProfile().then((p) => {
      if (!p?.send_as) return;
      if (p.send_as === first || p.send_as === `Coach ${first}`) setSendAs(p.send_as);
      else { setSendAs("custom"); setCustom(p.send_as); }
    });
    reloadSent();
  }, [first, reloadSent]);

  // What you can send: your saved routines, then recent workouts not already covered by a routine.
  const options = useMemo(() => {
    const list: (SentOption & { key: string })[] = myRoutines(d).sort((a, b) => b.createdAt - a.createdAt).map((r) => ({ key: `r:${r.id}`, name: r.name, kind: r.kind, blocks: r.blocks }));
    const seen = new Set(list.map((o) => o.name));
    for (const w of sortedWorkouts(d).reverse()) {
      if (list.length >= 12) break;
      if (seen.has(w.name) || !w.blocks.length) continue;
      seen.add(w.name);
      list.push({ key: `w:${w.id}`, name: w.name || "Workout", kind: w.kind, blocks: w.blocks });
    }
    return list;
  }, [d]);

  const name = sendAs === "custom" ? custom.trim() || first : sendAs;
  const allOn = friends.length > 0 && to.length === friends.length;
  const everyone = friends.length > 1 && to.length === friends.length && emails.length === 0;
  const whoText = everyone ? "everyone" : [...to.map((id) => friends.find((f) => f.id === id)?.first_name || "a friend"), ...emails].join(", ");
  const ready = (to.length > 0 || emails.length > 0) && picked.length > 0;

  const addEmail = () => {
    const e = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return setErr("That doesn't look like an email");
    setErr("");
    if (!emails.includes(e)) setEmails([...emails, e]);
    setEmail("");
  };

  const send = async () => {
    setBusy(true);
    setErr("");
    const chosen = picked.map((k) => options.find((o) => o.key === k)!).map(({ name, kind, blocks }) => ({ name, kind, blocks: strip(blocks) }));
    const { error } = await sendAssignment(
      { from_name: name, day, options: chosen, mixing: chosen.length > 1 ? mixing : false, meals: mealsOn ? meals.filter((m) => m.text.trim()).map(({ cat, time, text }) => ({ cat, time, text })) : [], note: note.trim() },
      { ids: to, emails },
    );
    setBusy(false);
    if (error) return setErr(error.message || "Couldn't send. Try again.");
    void saveProfile({ send_as: name });
    setDone(`Sent ✓ It shows as ${chosen.length > 1 ? "Your pick" : "Pending"} on ${everyone ? "everyone's" : `${whoText}'s`} home screen.`);
    setPicked([]);
    setNote("");
    setMeals([]);
    setTo([]);
    setEmails([]);
    reloadSent();
  };

  return (
    <>
      <div className="head">
        <BackButton />
        <span className="grow"><span className="label" style={{ color: "var(--friend-text)" }}>Send a workout</span><h1 className="title">Build it, send it</h1></span>
      </div>

      <section className="stack-sm">
        <span className="label">Send it as</span>
        <div className="chips">
          {[first, `Coach ${first}`].map((v) => <button key={v} className={`chip ${sendAs === v ? "on" : ""}`} onClick={() => setSendAs(v)}>{v}</button>)}
          <button className={`chip ${sendAs === "custom" ? "on" : ""}`} onClick={() => setSendAs("custom")}>+ Custom</button>
        </div>
        {sendAs === "custom" && <input className="input" placeholder="Trainer L, Big Bro…" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={30} />}
        <span className="small muted">They&apos;ll see <b>From {name}</b></span>
      </section>

      <Step n={1} title="Who is it for?">
        {friends.length === 0 && <span className="small muted">No friends yet. <Link className="link" href="/friends">Add friends ›</Link> or invite by email below.</span>}
        {friends.length > 0 && (
          <div className="chips">
            <button className={`chip ${allOn ? "on" : ""}`} onClick={() => setTo(allOn ? [] : friends.map((f) => f.id))}>Everyone</button>
            {friends.map((f) => {
              const on = to.includes(f.id);
              return <button key={f.id} className={`chip ${on ? "on" : ""}`} onClick={() => setTo(on ? to.filter((x) => x !== f.id) : [...to, f.id])}>{on ? "✓ " : ""}{fullName(f)}</button>;
            })}
          </div>
        )}
        <span className="label">Invite by email</span>
        <div className="row" style={{ gap: 8 }}>
          <input className="input grow" type="email" inputMode="email" placeholder="them@example.com" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addEmail()} />
          <button className="btn small" onClick={addEmail}>Invite</button>
        </div>
        {emails.length > 0 && <div className="chips">{emails.map((e) => <button key={e} className="chip on" onClick={() => setEmails(emails.filter((x) => x !== e))}>{e} ×</button>)}</div>}
        {emails.length > 0 && <span className="small faint">They get the workout once they sign up with that email.</span>}
      </Step>

      <Step n={2} title="Which day?">
        <input className="input" type="date" value={day} min={todayKey()} onChange={(e) => setDay(e.target.value || day)} />
      </Step>

      <Step n={3} title="The workouts">
        <span className="small muted">Pick one, or several to let them choose. They can do one, two or three, on one day or spread out.</span>
        {options.length === 0 && <span className="small muted">Nothing saved yet.</span>}
        {options.map((o) => {
          const i = picked.indexOf(o.key);
          const on = i >= 0;
          return (
            <div key={o.key} className="stack-sm" style={{ borderTop: "1px solid var(--divider)", paddingTop: 10 }}>
              <button className="row" style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left" }} aria-pressed={on}
                onClick={() => setPicked(on ? picked.filter((k) => k !== o.key) : picked.length >= 4 ? picked : [...picked, o.key])}>
                <span aria-hidden style={{ width: 26, height: 26, borderRadius: 7, border: `2px solid ${on ? LETTER_COLORS[i] : "var(--surface-3)"}`, background: on ? LETTER_COLORS[i] : "transparent", color: "#0a0c0a", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}>
                  {on ? "ABCD"[i] : ""}
                </span>
                <span className="grow"><b>{o.name}</b><span className="small muted" style={{ display: "block" }}>{countExercises(o)} exercises{on ? ` · option ${"ABCD"[i]}` : ""}</span></span>
              </button>
              {on && <span className="small faint" style={{ paddingLeft: 36 }}>{o.blocks.flatMap((b) => b.exercises.map((e) => e.name)).join(" · ")}</span>}
            </div>
          );
        })}
        {picked.length > 1 && (
          <label className="row" style={{ gap: 10 }}>
            <input type="checkbox" checked={mixing} onChange={(e) => setMixing(e.target.checked)} />
            <span className="grow"><b>Let them mix pieces</b><span className="small muted" style={{ display: "block" }}>{mixing ? "They can take blocks from any option and build their own" : "They do the workouts as you built them"}</span></span>
          </label>
        )}
        <Link className="btn dashed" href="/workout/categories">+ Build a new one from scratch</Link>
      </Step>

      <Step n={4} title="Meals for the day">
        <label className="row" style={{ gap: 10 }}>
          <input type="checkbox" checked={mealsOn} onChange={(e) => setMealsOn(e.target.checked)} />
          <span className="small muted">{mealsOn ? "Optional: add what to eat or drink" : "They only get the workout"}</span>
        </label>
        {mealsOn && (
          <>
            {meals.map((m) => (
              <div key={m.k} className="card" style={{ background: "var(--surface-2)", gap: 8 }}>
                <div className="between"><b>{m.cat}</b><button className="link" aria-label={`Remove ${m.cat}`} onClick={() => setMeals(meals.filter((x) => x.k !== m.k))}>×</button></div>
                <input className="input sm" type="time" value={m.time} onChange={(e) => setMeals(meals.map((x) => (x.k === m.k ? { ...x, time: e.target.value } : x)))} />
                <input className="input sm" placeholder="Oats + 3 eggs" value={m.text} onChange={(e) => setMeals(meals.map((x) => (x.k === m.k ? { ...x, text: e.target.value } : x)))} />
              </div>
            ))}
            <div className="chips">{MEAL_CATS.map((c) => <button key={c} className="chip" onClick={() => setMeals([...meals, { k: Date.now(), cat: c, time: MEAL_TIME[c], text: "" }])}>+ {c}</button>)}</div>
          </>
        )}
      </Step>

      <Step n={5} title="A note (optional)">
        <textarea className="textarea" placeholder="Go easy on the last set if your shoulder's sore." value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </Step>

      {err && <p className="error" role="alert" style={{ margin: 0 }}>{err}</p>}
      {done && <div className="card featured"><b>{done}</b></div>}
      <button className="btn primary block" disabled={!ready || busy} onClick={() => void send()}>
        {busy ? "Sending…" : !(to.length || emails.length) ? "Pick who it's for" : !picked.length ? "Pick at least one workout" : picked.length > 1 ? `Send ${picked.length} options to ${whoText}` : `Send it to ${whoText}`}
      </button>

      {sent.length > 0 && <SentList sent={sent} reload={reloadSent} />}
    </>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card">
      <div className="row" style={{ gap: 10 }}>
        <span aria-hidden style={{ width: 26, height: 26, borderRadius: "50%", background: "var(--accent-fill)", color: "var(--on-accent)", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{n}</span>
        <h2 className="h2">{title}</h2>
      </div>
      {children}
    </section>
  );
}

const fmtTime = (t: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

function SentList({ sent, reload }: { sent: Sent[]; reload: () => void }) {
  return (
    <section className="stack-sm">
      <span className="label">Sent workouts</span>
      {sent.map((s) => (
        <div key={s.id} className="card" style={{ borderLeft: "4px solid var(--friend)" }}>
          <b>{s.options.length > 1 ? `${s.options.length} workouts to choose from` : s.options[0]?.name}</b>
          {s.options.length > 1 && <span className="small muted">{s.options.map((o, i) => `${"ABCD"[i]} ${o.name}`).join(" · ")}{s.mixing ? " · mixing on" : ""}</span>}
          <span className="small muted">{shortDate(s.day)} · as {s.from_name}</span>
          {s.meals.length > 0 && <span className="small faint">{s.meals.map((m) => `${m.cat}${m.time ? ` ${fmtTime(m.time)}` : ""}: ${m.text}`).join(" · ")}</span>}
          {s.recipients.map((r) => {
            const st = STATUS[r.status] ?? STATUS.pending;
            const who = r.person ? fullName(r.person) : r.receiver_email ?? "Someone";
            return (
              <div key={r.id} className="list-row" style={{ alignItems: "flex-start" }}>
                <Avatar name={who} color={r.person?.color} size={30} />
                <span className="grow">
                  <span className="small">{who}{!r.receiver_id && <span className="faint"> · invited</span>}</span>
                  {r.picks.length > 0 && <span className="small" style={{ display: "block", color: "var(--accent)" }}>Picked: {r.picks.map((p) => `${p.name} (${shortDate(p.day).split(",")[0]})`).join(" · ")}</span>}
                </span>
                <span className="tag" style={{ color: st.color }}>{st.text}</span>
              </div>
            );
          })}
        </div>
      ))}
      <button className="link" style={{ alignSelf: "flex-start" }} onClick={reload}>Refresh</button>
    </section>
  );
}
