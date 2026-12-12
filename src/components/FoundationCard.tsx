"use client";

// A foundational move's card (owner, Dec 12: Master Taxonomy): how to make it fit you, which categories it counts
// for (tap one to see those workouts), where you can do it and who it suits.
import Link from "next/link";
import type { CSSProperties } from "react";
import { foundationFor } from "@/lib/content/foundations";
import { CATEGORIES } from "@/lib/content/library";
import { ENVS, POPS } from "@/lib/tags";
import { CategoryIcon } from "./CategoryIcons";

export function FoundationCard({ name }: { name: string }) {
  const f = foundationFor(name);
  if (!f) return null;
  const cats = f.cats.map((k) => CATEGORIES.find((c) => c.key === k)!).filter(Boolean);
  const where = ENVS.filter(([k]) => f.env.includes(k)).map(([, l]) => l).join(" · ");
  const who = POPS.filter(([k]) => k !== "all" && f.pops.includes(k)).map(([, l]) => l).join(", ");
  return (
    <section className="card" aria-label="Make it fit you">
      <span className="card-title">Make it fit you</span>
      <p style={{ margin: 0, color: "var(--text-2)" }}>{f.note}</p>
      <div className="fnd-cats">
        {cats.map((c) => (
          <Link key={c.key} href={`/workout/browse?c=${c.key}`} className="fnd-chip" style={{ "--c": c.color } as CSSProperties}>
            <CategoryIcon k={c.key} size={22} />{c.name}
          </Link>
        ))}
      </div>
      <dl className="fnd-meta">
        <dt>Where</dt><dd>{where}</dd>
        <dt>Works on</dt><dd>{f.focus}</dd>
        {who && <><dt>Good for</dt><dd>{who}</dd></>}
      </dl>
    </section>
  );
}
