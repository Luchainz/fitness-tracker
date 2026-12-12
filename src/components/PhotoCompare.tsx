"use client";

// Side by side (owner, Dec 12, round 24): your first progress photo next to your latest, with the days between.
// Tap either side to pick a different photo. On this phone only, like every photo.
import { useState } from "react";
import { useBlobUrl } from "@/lib/media";
import { shortDate } from "@/lib/dates";
import type { MediaMeta } from "@/lib/types";

function Side({ m, label, onPick }: { m: MediaMeta; label: string; onPick: () => void }) {
  const { url } = useBlobUrl(m.id);
  return (
    <button className="cmp-side" onClick={onPick} aria-label={`${label}: ${shortDate(m.date)}. Tap to pick another`}>
      {url ? <img src={url} alt="" /> : <span className="cmp-empty" />}
      <span className="cmp-tag"><b>{label}</b> {shortDate(m.date)}</span>
    </button>
  );
}

export function PhotoCompare({ photos, onClose }: { photos: MediaMeta[]; onClose: () => void }) {
  const byDate = [...photos].sort((a, b) => a.createdAt - b.createdAt);
  const [a, setA] = useState(byDate[0]);
  const [b, setB] = useState(byDate[byDate.length - 1]);
  const [picking, setPicking] = useState<"a" | "b" | null>(null);
  const days = Math.round((Date.parse(b.date) - Date.parse(a.date)) / 864e5);
  return (
    <section className="card cmp" aria-label="Compare photos">
      <div className="between"><b>Side by side</b><button className="link small" onClick={onClose}>Done</button></div>
      <div className="cmp-row">
        <Side m={a} label="Then" onPick={() => setPicking("a")} />
        <Side m={b} label="Now" onPick={() => setPicking("b")} />
      </div>
      <span className="small muted" style={{ textAlign: "center" }}>{days > 0 ? `${days} days apart. Keep showing up.` : "Pick two different days to see the change."}</span>
      {picking && (
        <div className="cmp-pick">
          <span className="small muted">Pick the {picking === "a" ? "“then”" : "“now”"} photo</span>
          <div className="cmp-grid">
            {byDate.map((m) => <PickThumb key={m.id} m={m} on={(picking === "a" ? a : b).id === m.id} onPick={() => { (picking === "a" ? setA : setB)(m); setPicking(null); }} />)}
          </div>
        </div>
      )}
    </section>
  );
}

function PickThumb({ m, on, onPick }: { m: MediaMeta; on: boolean; onPick: () => void }) {
  const { url } = useBlobUrl(m.id);
  return <button className={`cmp-thumb ${on ? "on" : ""}`} onClick={onPick} aria-label={shortDate(m.date)}>{url && <img src={url} alt="" />}<small>{shortDate(m.date)}</small></button>;
}
