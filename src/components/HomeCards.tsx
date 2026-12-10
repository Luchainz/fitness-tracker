"use client";

// Home cards (owner, Dec 10). Learn something: one short lesson (your next unread one) with Read it and More in
// Educate. Almost there: only when a goal is 70% or more done, as a filling ring like an achievement; goals
// themselves live on Progress.
import Link from "next/link";
import { LESSONS, PATH, TOPICS } from "@/lib/content/learn";
import { goalNow, goalPct, weightStatus } from "@/lib/goals";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

export function LearnCard({ d }: { d: Data }) {
  const read = new Set(d.learn.read);
  const unreadPath = PATH.find((id) => !read.has(id));
  const unread = LESSONS.filter((l) => !read.has(l.id));
  const day = Math.floor(Date.now() / 864e5);
  const l = LESSONS.find((x) => x.id === unreadPath) ?? unread[day % Math.max(1, unread.length)] ?? LESSONS[day % LESSONS.length];
  const t = TOPICS[l.topic];
  return (
    <section className="learn-card" aria-label="Learn something">
      <div className="between">
        <span className="label">Learn something · {l.mins} min</span>
        <Link className="link small" href="/learn">More in Educate ›</Link>
      </div>
      <Link href={`/learn?open=${l.id}`} className="learn-body">
        <span className="learn-emoji" style={{ background: t?.bg }} aria-hidden>{l.emoji}</span>
        <span className="grow" style={{ minWidth: 0 }}>
          <span className="learn-topic" style={{ color: t?.color }}>{t?.name ?? l.topic}{unreadPath === l.id ? ` · ${PATH.indexOf(l.id) + 1} of ${PATH.length}` : ""}</span>
          <b className="learn-title">{l.title}</b>
          <span className="small muted">{l.short}</span>
        </span>
      </Link>
      <Link className="btn small primary" style={{ alignSelf: "flex-start" }} href={`/learn?open=${l.id}`}>Read it · {l.mins} min</Link>
    </section>
  );
}

export function AlmostThere({ d }: { d: Data }) {
  const close: { title: string; pct: number; left: string; href: string }[] = [];
  for (const g of d.goals) {
    const now = goalNow(d, g);
    const pct = goalPct(g, now);
    if (pct >= 70 && pct < 100 && g.type !== "custom") {
      close.push({ title: `${g.title} → ${g.goal} ${g.unit}`, pct, left: `${Math.abs(g.goal - now)} ${g.unit} to go`, href: "/goals" });
    }
  }
  if (d.weightGoal) {
    const w = weightStatus(d, d.weightGoal, todayKey());
    if (w.pct >= 70 && w.pct < 100) close.push({ title: `Weight: ${d.weightGoal.targetLb} lb`, pct: w.pct, left: `${Math.round(w.toGo)} lb to go`, href: "/goals/weight" });
  }
  const g = close.sort((a, b) => b.pct - a.pct)[0];
  if (!g) return null;
  const r = 30, c = 2 * Math.PI * r;
  return (
    <Link href={g.href} className="almost-card" aria-label={`Almost there: ${g.title}, ${g.pct}%`}>
      <span className="almost-ring">
        <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden>
          <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="7" />
          <circle cx="38" cy="38" r={r} fill="none" stroke="#FFD84D" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(c * g.pct) / 100} ${c}`} transform="rotate(-90 38 38)" />
        </svg>
        <span className="num">{g.pct}%</span>
      </span>
      <span className="grow" style={{ minWidth: 0 }}>
        <span className="label" style={{ color: "#FFD84D" }}>🏅 Almost there</span>
        <b style={{ display: "block", fontSize: 17 }}>{g.title}</b>
        <span className="small muted">{g.left} · tap to see your goal</span>
      </span>
    </Link>
  );
}
