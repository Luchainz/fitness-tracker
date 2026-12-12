"use client";

// The picture tour (owner, Dec 12, round 24): swipe through every screen with a real picture, what's on it, what to
// tap and what you can explore. Optional: Skip any time, and it's always in Settings.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Screen } from "@/components/Chrome";
import { TOUR_SLIDES } from "@/lib/content/tour";
import { giddOn } from "@/lib/helpWith";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function TourPage() {
  return <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>;
}

const seen = () => update((x) => { (x.hints ??= {})["tour:seen"] = "1"; });

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const slides = TOUR_SLIDES.filter((s) => !s.gidd || giddOn(d));
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const s = slides[i];
  const last = i === slides.length - 1;
  const finish = () => { seen(); router.push("/"); };
  const go = (n: number) => setI(Math.max(0, Math.min(slides.length - 1, n)));
  return (
    <div className="tour-pg"
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const t = touch.current; touch.current = null; if (t === null) return; const dx = e.changedTouches[0].clientX - t; if (Math.abs(dx) > 50) go(i + (dx < 0 ? 1 : -1)); }}>
      <div className="between">
        <span className="tour-n num" aria-live="polite">{i + 1} / {slides.length}</span>
        <button className="link" onClick={finish}>Skip tour</button>
      </div>
      <div className="tour-dots" aria-hidden>{slides.map((_, k) => <i key={k} className={k === i ? "on" : k < i ? "done" : ""} />)}</div>
      <div className="tour-shot">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={s.img} src={`/tour/${s.img}.jpg`} alt={`The ${s.title} screen`} />
      </div>
      <h1 className="title tour-title">{s.title}</h1>
      <p className="tour-what">{s.what}</p>
      <div className="tour-tips">
        <span><b>Tap</b>{s.tap}</span>
        {s.explore && <span><b>Explore</b>{s.explore}</span>}
      </div>
      <div className="tour-bar">
        <button className="btn" disabled={i === 0} onClick={() => go(i - 1)}>Back</button>
        <Link className="btn ghost small" href={s.href} onClick={seen}>Open it</Link>
        {last ? <button className="btn primary" onClick={finish}>Done</button> : <button className="btn primary" onClick={() => go(i + 1)}>Next</button>}
      </div>
    </div>
  );
}
