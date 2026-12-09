"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { GUIDE, LESSONS, MACRO_COL, PATH, PLANS, SHORT, TAGS, TOPICS, TYPES, type Lesson } from "@/lib/content/learn";
import { todayKey } from "@/lib/dates";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";
import { STARTER } from "@/lib/workouts";

// Learn (3.17): gym basics in plain words, all free. Lesson text and links come from Learn.dc.html.
export default function Learn() {
  return (
    <Suspense>
      <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

const BODY_PARTS = ["Any", "Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core", "Full body"];
const GOALS = ["Any", "Build muscle", "Lose fat", "Get stronger", "Tone up", "Fitness", "Recovery"];
const SORTS = ["Beginner first", "Quickest read", "A to Z", "Unread first"];
// Ready-made weeks by body type → Build my week answers.
const PLAN_LINK: Record<string, string> = {
  "Ectomorph week": "/plan?kind=ppl&days=3&body=ecto",
  "Mesomorph week": "/plan?kind=ul&days=4&body=meso",
  "Endomorph week": "/plan?kind=full&days=5&body=endo",
};

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string>(params.get("topic") ?? "all");
  const [part, setPart] = useState("Any");
  const [goal, setGoal] = useState("Any");
  const [sort, setSort] = useState("Beginner first");
  const [open, setOpen] = useState<string | null>(null);
  const [ask, setAsk] = useState("");
  const [thanks, setThanks] = useState("");
  const read = new Set(d.learn.read), saved = new Set(d.learn.saved);

  const pathRead = PATH.filter((id) => read.has(id)).length;
  const nextUp = PATH.find((id) => !read.has(id));
  const text = q.trim().toLowerCase();
  const order = new Map(LESSONS.map((l, i) => [l.id, i]));
  let list = LESSONS.filter((l) =>
    (topic === "all" || (topic === "saved" ? saved.has(l.id) : l.topic === topic)) &&
    (part === "Any" || (TAGS[l.id]?.[0] ?? []).includes(part) || (TAGS[l.id]?.[0] ?? []).includes("Full body") && part === "Full body") &&
    (goal === "Any" || (TAGS[l.id]?.[1] ?? []).includes(goal)) &&
    (!text || [l.title, l.short, l.why, ...(l.dos ?? []), ...(l.muscles ?? [])].some((s) => s.toLowerCase().includes(text))),
  );
  list = [...list].sort((a, b) =>
    sort === "Quickest read" ? a.mins - b.mins || order.get(a.id)! - order.get(b.id)!
      : sort === "A to Z" ? a.title.localeCompare(b.title)
        : sort === "Unread first" ? Number(read.has(a.id)) - Number(read.has(b.id)) || order.get(a.id)! - order.get(b.id)!
          : (PATH.includes(a.id) ? PATH.indexOf(a.id) : 100 + order.get(a.id)!) - (PATH.includes(b.id) ? PATH.indexOf(b.id) : 100 + order.get(b.id)!));
  const showGuide = (topic === "all" || topic === "body") && !text;

  const toggle = (key: "read" | "saved", id: string) =>
    update((dd) => { const s = dd.learn[key]; dd.learn[key] = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; });

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">Educate</h1>
          <span className="small muted">Training, food and recovery in plain words. All free.</span>
        </div>
      </div>

      <section className="card" style={{ background: "linear-gradient(150deg, var(--accent-soft-bg), var(--surface) 75%)", border: "1px solid var(--accent-border)" }}>
        <span className="label accent">New to the gym? Start here</span>
        <b>7 short lessons, in order</b>
        <div className="row" style={{ gap: 4 }}>
          {PATH.map((id) => <span key={id} title={LESSONS.find((l) => l.id === id)?.title} style={{ flex: 1, height: 6, borderRadius: 3, background: read.has(id) ? "var(--accent)" : "var(--surface-3)" }} />)}
        </div>
        <span className="small muted">{pathRead} of {PATH.length} read · about {PATH.reduce((n, id) => n + (LESSONS.find((l) => l.id === id)?.mins ?? 0), 0)} minutes in all</span>
        <button className="btn primary" onClick={() => { const id = nextUp ?? PATH[0]; setTopic("all"); setQ(""); setOpen(id); setTimeout(() => document.getElementById(`lesson-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}>
          {pathRead === 0 ? "Start" : nextUp ? "Keep going" : "Read them again"}
        </button>
      </section>

      <input className="input" type="search" placeholder="protein, body types, chest…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search lessons" />
      <div className="chips" style={{ flexWrap: "nowrap", overflowX: "auto", paddingBottom: 2 }}>
        {[["all", "All", "var(--accent)"], ...Object.entries(TOPICS).map(([k, t]) => [k, t.name, t.color]), ["saved", `★ Saved (${saved.size})`, "var(--accent)"]].map(([k, n, col]) => (
          <button key={k} className="chip" aria-pressed={topic === k} onClick={() => setTopic(k)} style={{ flex: "none", ...(topic === k ? { background: col, borderColor: col, color: "var(--on-accent)" } : { borderColor: k === "all" || k === "saved" ? undefined : `${col}66` }) }}>{n}</button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
        {[["Body part", part, setPart, BODY_PARTS], ["Goal", goal, setGoal, GOALS], ["Sort", sort, setSort, SORTS]].map(([label, v, setV, opts]) => (
          <label key={label as string} className="field" style={{ gap: 3 }}>
            <span className="label">{label as string}</span>
            <select className="select" style={{ height: 38, fontSize: 13, paddingLeft: 8 }} value={v as string} onChange={(e) => (setV as (s: string) => void)(e.target.value)}>
              {(opts as string[]).map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
      </div>

      {showGuide && <BodyTypeGuide d={d} />}
      {showGuide && (
        <section className="stack-sm">
          <span className="label">Ready-made weeks by body type · for anyone</span>
          {PLANS.map((p) => (
            <div key={p.name} className="card" style={{ border: "1px solid #4A2343", background: "linear-gradient(150deg, #2A1527, var(--surface) 70%)", gap: 6 }}>
              <div className="between"><b>{p.name}</b><span className="tag pink">{p.days}</span></div>
              <span className="small" style={{ color: "var(--text-2)" }}>{p.how}</span>
              <span className="small muted">{p.week.join(" · ")}</span>
              <Link className="link" href={PLAN_LINK[p.name]} style={{ color: "var(--pink)" }}>Use this plan ›</Link>
            </div>
          ))}
        </section>
      )}

      {list.length === 0 && <span className="small muted">No lessons match. Try another word or topic.</span>}
      {list.map((l) => <LessonCard key={l.id} l={l} open={open === l.id} onToggle={() => setOpen(open === l.id ? null : l.id)} read={read.has(l.id)} saved={saved.has(l.id)} toggle={toggle} />)}

      <section className="card">
        <span className="card-title">Want a lesson we don&apos;t have?</span>
        <form className="row" onSubmit={(e) => {
          e.preventDefault();
          const t = ask.trim();
          if (!t) return;
          update((dd) => { dd.learn.requests.push({ text: t, date: todayKey() }); });
          setThanks(`Thanks! “${t}” is on our list.`);
          setAsk("");
        }}>
          <input className="input sm grow" placeholder="e.g. How to train with a bad knee" value={ask} onChange={(e) => setAsk(e.target.value)} aria-label="Lesson you'd like" />
          <button className="btn small primary" type="submit" disabled={!ask.trim()}>Ask</button>
        </form>
        {thanks && <span className="small accent" role="status">{thanks}</span>}
        <span className="small faint">Requests are kept on this device for now; they go to the admin once accounts arrive.</span>
      </section>

      <p className="small faint" style={{ margin: 0 }}>
        Lessons are written by GIDDIT in our own words and checked against free public sources (CDC, NHS, MedlinePlus, MyPlate and others). They&apos;re general tips, not medical advice. If something hurts, or you have a health condition, talk to a doctor first.
      </p>
    </>
  );
}

function LessonCard({ l, open, onToggle, read, saved, toggle }: {
  l: Lesson; open: boolean; onToggle: () => void; read: boolean; saved: boolean; toggle: (k: "read" | "saved", id: string) => void;
}) {
  const t = TOPICS[l.topic];
  const exId = (name: string) => STARTER.find((e) => e.name.toLowerCase().includes(name.toLowerCase()))?.id;
  return (
    <article id={`lesson-${l.id}`} className="card" style={{ position: "relative", paddingLeft: 20, scrollMarginTop: 12 }}>
      <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: t.color, borderRadius: "18px 0 0 18px" }} />
      <button className="row" style={{ background: "none", border: 0, padding: 0, textAlign: "left", alignItems: "flex-start" }} onClick={onToggle} aria-expanded={open}>
        <span style={{ width: 40, height: 40, flex: "none", borderRadius: 10, background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }} aria-hidden>{l.emoji}</span>
        <span className="grow">
          <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: t.color }}>
            {t.name} · {l.mins} min read{read ? " · ✓ read" : ""}
          </span>
          <b style={{ display: "block", fontSize: 15 }}>{l.title}</b>
          <span className="small muted">{l.short}</span>
        </span>
        <span className="small" style={{ color: t.color, fontWeight: 700, whiteSpace: "nowrap" }}>{open ? "Close" : "Explore ›"}</span>
      </button>
      {open && (
        <div className="stack">
          <div><span className="label">Why it matters</span><p style={{ margin: "4px 0 0", color: "var(--text-2)" }}>{l.why}</p></div>
          {l.dos && l.dos.length > 0 && (
            <div><span className="label">Do this</span>
              <ul style={{ margin: "4px 0 0", paddingLeft: 18, color: "var(--text-2)", display: "grid", gap: 4 }}>{l.dos.map((x) => <li key={x}>{x}</li>)}</ul></div>
          )}
          {l.muscles && (
            <div className="stack-sm"><span className="label">Works these muscles</span>
              <div className="chips" style={{ gap: 6 }}>{l.muscles.map((m) => <Link key={m} href={`/exercises?q=${encodeURIComponent(m)}`} className="tag red" style={{ fontSize: 12, padding: "5px 9px" }}>● {m}</Link>)}</div></div>
          )}
          {l.tryList && (
            <div className="stack-sm"><span className="label">Try these exercises</span>
              <div className="chips" style={{ gap: 6 }}>{l.tryList.map((n) => {
                const id = exId(n);
                return id ? <Link key={n} href={`/exercises/${id}`} className="tag green" style={{ fontSize: 12, padding: "5px 9px" }}>{n} ›</Link> : <span key={n} className="tag">{n}</span>;
              })}</div></div>
          )}
          {l.links && l.links.length > 0 && (
            <div className="stack-sm"><span className="label">Free reading</span>
              {l.links.map((x) => (
                <a key={x.url + x.title} href={x.url} target="_blank" rel="noopener noreferrer" className="row" style={{ padding: "4px 0" }}>
                  <span style={{ width: 38, height: 30, flex: "none", borderRadius: 8, background: "var(--surface-2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800 }}>{x.abbr}</span>
                  <span className="grow"><span style={{ fontWeight: 600 }}>{x.title}</span><span className="small muted" style={{ display: "block" }}>{x.site} · free</span></span>
                  <span className="muted" aria-hidden>↗</span>
                  <span className="sr-only">(opens outside the app)</span>
                </a>
              ))}</div>
          )}
          {l.note && <div className="small" style={{ background: "#2A1527", color: "var(--pink)", borderRadius: 12, padding: 10 }}>{l.note}</div>}
          <div className="row">
            <button className={`btn small grow ${read ? "" : "primary"}`} onClick={() => toggle("read", l.id)}>{read ? "Read ✓" : "Mark as read"}</button>
            <button className="btn small ghost" aria-pressed={saved} onClick={() => toggle("saved", l.id)}>{saved ? "★ Saved" : "☆ Save"}</button>
          </div>
        </div>
      )}
    </article>
  );
}

function BodyTypeGuide({ d }: { d: Data }) {
  const [part, setPart] = useState(0);
  const [hi, setHi] = useState<string>("All");
  const g = GUIDE[part];
  const asked = !!d.learn.checkRequested;
  return (
    <section className="card" style={{ border: "1px solid #4A2343", background: "linear-gradient(160deg, #2A1527, var(--surface) 60%)" }}>
      <span className="label" style={{ color: "var(--pink)" }}>Guide · from Lamar</span>
      <span className="small muted">Part {part + 1} of {GUIDE.length}</span>
      <b className="h2">Train smarter for your body type</b>
      <div className="chips" style={{ gap: 6 }}>
        {GUIDE.map((x, i) => (
          <button key={x.key} className="chip" aria-pressed={part === i} onClick={() => setPart(i)}
            style={{ height: 30, ...(part === i ? { background: "var(--pink)", borderColor: "var(--pink)", color: "#1a0716" } : {}) }}>{x.name}</button>
        ))}
      </div>
      <span className="label">Highlight a type to compare</span>
      <div className="chips" style={{ gap: 6 }}>
        {[...TYPES, "All"].map((t) => (
          <button key={t} className="chip" aria-pressed={hi === t} onClick={() => setHi(t)}
            style={{ height: 30, ...(hi === t ? { background: "var(--pink)", borderColor: "var(--pink)", color: "#1a0716" } : {}) }}>{SHORT[t] ?? t}</button>
        ))}
      </div>
      <b>{g.title}</b>
      {TYPES.map((t) => {
        const row = g.rows[t];
        const on = hi === "All" || hi === t;
        return (
          <div key={t} style={{ borderRadius: 12, padding: 10, background: hi === t ? "#3A1A35" : "var(--surface-2)", border: hi === t ? "1px solid var(--pink)" : "1px solid transparent", opacity: on ? 1 : 0.45 }}>
            <div className="between"><b>{t}</b><span className="tag pink">{row.tag}</span></div>
            {row.lines?.map(([k, v]) => <div key={k} className="small" style={{ marginTop: 4 }}><span className="muted">{k}: </span>{v}</div>)}
            {row.bar && (
              <div style={{ marginTop: 6 }}>
                <div className="row" style={{ gap: 2, height: 12 }}>
                  {row.bar.map((p, i) => <span key={i} style={{ width: `${p}%`, height: "100%", background: MACRO_COL[i], borderRadius: 3 }} />)}
                </div>
                <div className="small muted" style={{ marginTop: 4 }}>Carbs {row.bar[0]}% · Protein {row.bar[1]}% · Fats {row.bar[2]}%</div>
              </div>
            )}
          </div>
        );
      })}
      {g.tip && <div className="small" style={{ background: "var(--accent-soft-bg)", color: "var(--accent-hover)", borderRadius: 12, padding: 10 }}>{g.tip}</div>}
      {part === GUIDE.length - 1 && (
        <div className="stack-sm">
          <b>Your body is a starting point. Consistency beats genetics.</b>
          <button className="btn small" style={asked ? { background: "#2A1527", color: "var(--pink)" } : { background: "var(--pink)", color: "#1a0716" }} disabled={asked}
            onClick={() => update((dd) => { dd.learn.checkRequested = todayKey(); })}>
            {asked ? "Asked ✓ Lamar will set up your plan" : "Ask Lamar for a 1-on-1 goal check"}
          </button>
        </div>
      )}
      <div className="row">
        <button className="btn tiny ghost" disabled={part === 0} onClick={() => setPart(part - 1)}>← Back</button>
        <span className="grow" />
        <button className="btn tiny ghost" disabled={part === GUIDE.length - 1} onClick={() => setPart(part + 1)}>Next →</button>
      </div>
      <span className="small faint">Body types are a way to talk about shape, not a medical test; most people are a mix. Nothing is saved about you.</span>
    </section>
  );
}
