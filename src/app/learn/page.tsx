"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { LESSONS, PATH, STARTERS, TAGS, TOPICS, type Lesson } from "@/lib/content/learn";
import { FilterBar, useSavedPick, type Group, type Pick } from "@/components/FilterSheet";
import { todayKey } from "@/lib/dates";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";
import { STARTER } from "@/lib/workouts";
import { Li } from "@/components/LineIcons";

// Learn (3.17): gym basics in plain words, all free. Articles only (owner, Dec 10): basics first, no guides or plans
// on this page (body-type plans live on Programs). Lesson text and links come from Learn.dc.html.
export default function Learn() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

const BODY_PARTS = ["Any", "Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core", "Full body"];
const GOALS = ["Any", "Build muscle", "Lose fat", "Get stronger", "Tone up", "Fitness", "Recovery"];
const SORTS = ["Beginner first", "Quickest read", "A to Z", "Unread first"];
function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [saved0, setPick] = useSavedPick(d, "learn", { sel: {}, sort: SORTS[0] });
  const topicParam = params.get("topic");
  const pick: Pick = topicParam && !saved0.sel.topic?.length ? { ...saved0, sel: { ...saved0.sel, topic: [topicParam] } } : saved0;
  // From Home's Learn something card (owner, Dec 10): /learn?open=<lesson id> opens that lesson.
  const [open, setOpen] = useState<string | null>(() => params.get("open"));
  useEffect(() => { const o = params.get("open"); if (o) setTimeout(() => document.getElementById(`lesson-${o}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 250); }, [params]);
  const [ask, setAsk] = useState("");
  const [thanks, setThanks] = useState("");
  const [filters, setFilters] = useState(false);
  const read = new Set(d.learn.read), saved = new Set(d.learn.saved);

  const text = q.trim().toLowerCase();
  const order = new Map(LESSONS.map((l, i) => [l.id, i]));
  const groups: Group[] = [
    { key: "topic", title: "Topic", options: Object.entries(TOPICS).map(([k, t]) => [k, t.name]) },
    { key: "part", title: "Body part", options: BODY_PARTS.slice(1).map((x) => [x, x]) },
    { key: "goal", title: "Goal", options: GOALS.slice(1).map((x) => [x, x]) },
    { key: "more", title: "More", options: [["saved", "Saved only"], ["unread", "Not read yet"]] },
  ];
  const filter = (pk: Pick) => {
    const sl = pk.sel, sort = pk.sort;
    const out = LESSONS.filter((l) =>
      (!sl.topic?.length || sl.topic.includes(l.topic)) &&
      (!sl.part?.length || sl.part.some((x) => (TAGS[l.id]?.[0] ?? []).includes(x))) &&
      (!sl.goal?.length || sl.goal.some((x) => (TAGS[l.id]?.[1] ?? []).includes(x))) &&
      (!sl.more?.includes("saved") || saved.has(l.id)) &&
      (!sl.more?.includes("unread") || !read.has(l.id)) &&
      (!text || [l.title, l.short, l.why, ...(l.dos ?? []), ...(l.muscles ?? [])].some((s) => s.toLowerCase().includes(text))),
    );
    return out.sort((a, b) =>
    sort === "Quickest read" ? a.mins - b.mins || order.get(a.id)! - order.get(b.id)!
      : sort === "A to Z" ? a.title.localeCompare(b.title)
        : sort === "Unread first" ? Number(read.has(a.id)) - Number(read.has(b.id)) || order.get(a.id)! - order.get(b.id)!
          : (PATH.includes(a.id) ? PATH.indexOf(a.id) : 100 + order.get(a.id)!) - (PATH.includes(b.id) ? PATH.indexOf(b.id) : 100 + order.get(b.id)!));
  };
  const list = filter(pick);

  const toggle = (key: "read" | "saved", id: string) =>
    update((dd) => { const s = dd.learn[key]; dd.learn[key] = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; });

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">Learn</h1>
          <span className="small muted">Training, food and recovery in plain words.</span>
        </div>
        <Link href="/you" className="avatar-wrap" aria-label="You"><span className="avatar">{(d.profile?.firstName[0] ?? "?").toUpperCase()}</span></Link>
      </div>

      {/* Start here (stone mockup, Dec 16): one dark card, how far along you are, four short reads. */}
      <section className="lr-start" aria-label="Start here">
        <b className="lr-h">Start here · {STARTERS.filter((id) => read.has(id)).length} of {STARTERS.length} read</b>
        <span className="lr-bar" aria-hidden><i style={{ width: `${Math.max(14, (STARTERS.filter((id) => read.has(id)).length / STARTERS.length) * 100)}%` }} /></span>
        {STARTERS.map((id) => LESSONS.find((l) => l.id === id)).filter((l): l is Lesson => !!l).map((l, i) => (
          <button key={l.id} className="lr-row" onClick={() => { setQ(""); setPick({ sel: {}, sort: SORTS[0] }); setOpen(l.id); setTimeout(() => document.getElementById(`lesson-${l.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); }}>
            <span className="lr-ic"><Li k={["clock", "lock", "dumbbell", "atom"][i] ?? "bookOpen"} size={17} /></span>
            <span className="grow">{l.title}</span>
            {read.has(l.id) ? <span className="lr-done" aria-label="Read">✓</span> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>}
          </button>
        ))}
      </section>

      <div className="lr-search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <input type="search" placeholder="Search articles, guides..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search lessons" />
        <button className="lr-filter" aria-label="Filter and sort" aria-expanded={filters} onClick={() => setFilters(!filters)}><Li k="sliders" size={20} /></button>
      </div>
      {filters && <FilterBar pick={pick} groups={groups} sorts={SORTS} noun={["lesson", "lessons"]} count={(p) => filter(p).length} onChange={setPick} />}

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
    <article id={`lesson-${l.id}`} className="card lr-card" style={{ scrollMarginTop: 12 }}>
      <button className="lr-card-btn" onClick={onToggle} aria-expanded={open}>
        <b>{l.title}</b>
        <span className="small muted">{l.mins} min read{read ? " · ✓ read" : ""}</span>
        <span className="lr-tag">{t.name}</span>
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
              <div className="chips" style={{ gap: 6 }}>{l.muscles.map((m) => <Link key={m} href={`/exercises?q=${encodeURIComponent(m)}`} className="tag red" style={{ fontSize: 13.5, padding: "5px 9px" }}>● {m}</Link>)}</div></div>
          )}
          {l.tryList && (
            <div className="stack-sm"><span className="label">Try these exercises</span>
              <div className="chips" style={{ gap: 6 }}>{l.tryList.map((n) => {
                const id = exId(n);
                return id ? <Link key={n} href={`/exercises/${id}`} className="tag green" style={{ fontSize: 13.5, padding: "5px 9px" }}>{n} ›</Link> : <span key={n} className="tag">{n}</span>;
              })}</div></div>
          )}
          {l.links && l.links.length > 0 && (
            <div className="stack-sm"><span className="label">Free reading</span>
              {l.links.map((x) => (
                <a key={x.url + x.title} href={x.url} target="_blank" rel="noopener noreferrer" className="row" style={{ padding: "4px 0" }}>
                  <span style={{ width: 38, height: 30, flex: "none", borderRadius: 8, background: "var(--surface-2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800 }}>{x.abbr}</span>
                  <span className="grow"><span style={{ fontWeight: 600 }}>{x.title}</span><span className="small muted" style={{ display: "block" }}>{x.site} · free</span></span>
                  <span className="muted" aria-hidden>↗</span>
                  <span className="sr-only">(opens outside the app)</span>
                </a>
              ))}</div>
          )}
          {l.note && <div className="small" style={{ background: "#2A1527", color: "var(--pink)", borderRadius: 12, padding: 10 }}>{l.note}</div>}
          <div className="row">
            <button className={`btn small grow ${read ? "" : "primary"}`} onClick={() => toggle("read", l.id)}>{read ? "Read ✓" : "Mark as read"}</button>
            <button className="btn small ghost" aria-pressed={saved} onClick={() => toggle("saved", l.id)}>{saved ? "Saved ✓" : "Save"}</button>
          </div>
        </div>
      )}
    </article>
  );
}

