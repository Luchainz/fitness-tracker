"use client";

import { useRef, useState } from "react";
import { download, readBackup } from "@/lib/export";
import { restoreAll } from "@/lib/store";
import type { Data } from "@/lib/types";

/** Backup and restore (owner, Dec 12, round 24): one file with everything, and a way to put it back on a new phone.
 * Restoring asks once, then replaces what's on this phone. */
export function BackupRow({ d }: { d: Data }) {
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ data: Data; summary: string } | null>(null);
  const [msg, setMsg] = useState("");
  const pick = async (f?: File) => {
    if (!f) return;
    const r = readBackup(await f.text());
    if ("error" in r) { setMsg(r.error); setPending(null); } else { setPending(r); setMsg(""); }
  };
  return (
    <div className="stack-sm">
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn small" onClick={() => download(`giddit-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(d, null, 2), "application/json")}>Save a backup</button>
        <button className="btn small ghost" onClick={() => file.current?.click()}>Restore a backup</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {pending && (
        <div className="confirm">
          <span className="small">Put back this backup ({pending.summary})? It replaces what&apos;s on this phone now.</span>
          <div className="row">
            <button className="btn small grow" onClick={() => setPending(null)}>Cancel</button>
            <button className="btn small primary grow" onClick={() => { restoreAll(pending.data); setPending(null); setMsg("Backup restored."); }}>Restore</button>
          </div>
        </div>
      )}
      {msg && <span className="small" role="status">{msg}</span>}
    </div>
  );
}
