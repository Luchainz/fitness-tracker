"use client";

// Train (owner, Dec 10): the middle button when nothing is running or planned today. Two ways in: build one
// workout, or follow a program. Programs holds the ready-made ones and the plans by body type.
import Link from "next/link";
import { Screen } from "@/components/Chrome";
import { ChevronRight } from "@/components/Icons";
import type { Data } from "@/lib/types";

export default function Train() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const active = d.programs.find((p) => p.status === "active");
  return (
    <>
      <div className="stack-sm" style={{ gap: 2 }}>
        <h1 className="title">Train</h1>
        <span className="small muted">Nothing planned today. Pick how you want to train.</span>
      </div>
      <Link href="/coach" className="train-card build">
        <span className="add-big-plus" aria-hidden>+</span>
        <span className="grow"><b>Build a workout</b><span className="small" style={{ display: "block", opacity: .8 }}>Pick what to work on, today or any day. I&apos;ll pick the moves.</span></span>
        <ChevronRight />
      </Link>
      <Link href="/programs" className="train-card">
        <span className="train-card-ic" aria-hidden>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19h16M5 15l4-5 4 3 6-7" /></svg>
        </span>
        <span className="grow"><b>Programs</b><span className="small muted" style={{ display: "block" }}>{active ? `Following ${active.name}. ` : ""}2–4 week plans that level up, and plans by body type.</span></span>
        <ChevronRight />
      </Link>
    </>
  );
}
