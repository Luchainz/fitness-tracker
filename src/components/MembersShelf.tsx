"use client";

// Made by members (owner, Dec 15): a shelf under Curated by Giddit. Only items their makers chose to share, with their
// first name, after an admin approved them. Tap to open (same page as a share link); ⋯ = Open, Save, Report.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAccount } from "@/lib/account";
import { KIND_WORD, loadShelf, openHref, reportItem, type MemberItem } from "@/lib/members";
import { ActionMenu, MI } from "./ActionMenu";

export function MembersShelf() {
  const a = useAccount();
  const router = useRouter();
  const [items, setItems] = useState<MemberItem[]>([]);
  useEffect(() => { if (a.user) void loadShelf().then(setItems).catch(() => setItems([])); }, [a.user]);
  if (!a.user || !items.length) return null;
  return (
    <section className="stack-sm" aria-label="Made by members">
      <div className="cur-head"><span className="label">Made by members</span><h2 className="shelf-title">Shared by people like you</h2></div>
      <div className="card song-list" style={{ gap: 0 }}>
        {items.map((x) => (
          <div key={x.id} className="set-row mem-row">
            <Link href={openHref(x)} className="grow mem-link">
              <b>{x.title}</b>
              <span className="small muted">{KIND_WORD[x.kind]} · by {x.from_name}{x.saves ? ` · ${x.saves} saved` : ""}</span>
            </Link>
            <ActionMenu label={x.title} top={[
              { icon: MI.play, label: "Open", close: true, onClick: () => router.push(openHref(x)) },
            ]} groups={[[
              { icon: MI.remove, label: "Report", sub: "Hides it until it's checked", onClick: async () => { await reportItem(x.id); setItems((xs) => xs.filter((y) => y.id !== x.id)); return "Thanks. It's hidden while we check it."; } },
            ]]} />
          </div>
        ))}
      </div>
    </section>
  );
}
