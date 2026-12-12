"use client";

// Search (owner, Dec 12): the magnifying glass in the header. One box; results grouped by section, 3 each with
// "See all"; your recent searches when the box is empty.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AppHeader } from "@/components/Brand";
import { Screen } from "@/components/Chrome";
import { searchAll } from "@/lib/search";
import type { Data } from "@/lib/types";

const RECENT = "giddit:recent-searches";

export default function SearchPage() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    try { setRecent(JSON.parse(localStorage.getItem(RECENT) || "[]")); } catch {}
    const t = new URLSearchParams(location.search).get("q");
    if (t) setQ(t); else box.current?.focus();
  }, []);
  const remember = () => {
    const t = q.trim();
    if (t.length < 2) return;
    const next = [t, ...recent.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6);
    setRecent(next);
    try { localStorage.setItem(RECENT, JSON.stringify(next)); } catch {}
  };
  const groups = searchAll(d, q);
  return (
    <>
      <AppHeader d={d} />
      <h1 className="title page-title">Search</h1>
      <form className="search-box" role="search" onSubmit={(e) => { e.preventDefault(); remember(); box.current?.blur(); }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <input ref={box} className="grow" type="search" placeholder="Arms, squat, HIIT…" value={q} onChange={(e) => { setQ(e.target.value); setAll(null); }} aria-label="Search everything" />
        {q && <button type="button" className="link small" onClick={() => { setQ(""); box.current?.focus(); }}>Clear</button>}
      </form>

      {!q.trim() && recent.length > 0 && (
        <section className="stack-sm">
          <div className="between"><span className="label">Recent</span><button className="link small" onClick={() => { setRecent([]); localStorage.removeItem(RECENT); }}>Clear</button></div>
          <div className="chips">{recent.map((r) => <button key={r} className="chip" onClick={() => setQ(r)}>{r}</button>)}</div>
        </section>
      )}
      {!q.trim() && !recent.length && <span className="small muted">Search workouts, exercises, plans and your past workouts.</span>}
      {q.trim() && !groups.length && <span className="small muted">Nothing for “{q.trim()}”. Try another word, or ask Giddit.</span>}

      {groups.filter((g) => !all || g.key === all).map((g) => {
        const open = all === g.key;
        const shown = open ? g.hits : g.hits.slice(0, 3);
        return (
          <section key={g.key} className="card search-group">
            <div className="between"><b>{g.label}</b>{g.hits.length > 3 && <button className="link small" onClick={() => setAll(open ? null : g.key)}>{open ? "Back" : `See all ${g.hits.length}`}</button>}</div>
            {shown.map((h, i) => (
              <Link key={h.href + i} href={h.href} className="search-hit" onClick={remember}>
                {h.color && <span className="hit-dot" aria-hidden style={{ background: h.color }} />}
                <span className="grow" style={{ minWidth: 0 }}><b>{h.title}</b><span className="small muted">{h.sub}</span></span>
                <span aria-hidden className="muted">›</span>
              </Link>
            ))}
          </section>
        );
      })}
    </>
  );
}
