"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAccount } from "@/lib/account";
import { BackButton } from "./Chrome";

/** Screens that need an account (friends, sending): asks people to sign in first. */
export function NeedAccount({ title, why, children }: { title: string; why: string; children: (userId: string) => ReactNode }) {
  const a = useAccount();
  if (!a.ready) return <div aria-busy="true" />;
  if (a.user) return <>{children(a.user.id)}</>;
  return (
    <>
      <div className="head"><BackButton /><h1 className="title grow">{title}</h1></div>
      <div className="card featured">
        <b>Sign in first</b>
        <span className="small muted">{a.backend ? why : "Accounts aren't switched on in this copy of the app."}</span>
        {a.backend && <Link className="btn primary block" href="/account">Sign in or create an account</Link>}
      </div>
    </>
  );
}

export function Avatar({ name, color, size = 40 }: { name: string; color?: string; size?: number }) {
  return (
    <span aria-hidden style={{ width: size, height: size, borderRadius: "50%", background: color || "var(--friend)", color: "#0a0c0a", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flex: "none", fontSize: size * 0.42 }}>
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}
