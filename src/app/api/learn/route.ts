// Giddit learns from everyone, anonymously (owner, Dec 12; db/0002_gid_learning.sql). Signed-in phones send coarse
// patterns ("a beginner kept a 3-day strength plan 6 weeks"). Who sent it is checked (to keep out spam) and then
// thrown away: the row has no user id, email or name, and is dated by month only.
import { z } from "zod";
import { caller, json, sql } from "@/lib/server";

export const runtime = "nodejs";

const Pattern = z.object({
  kind: z.enum(["plan_kept", "plan_dropped", "level_up"]),
  level: z.number().int().min(0).max(2),
  planKind: z.string().regex(/^[a-z ]{0,24}$/).default(""),
  weeks: z.number().int().min(0).max(104).default(0),
  daysPerWeek: z.number().int().min(0).max(7).default(0),
});
const Body = z.object({ patterns: z.array(Pattern).max(10) });

export async function POST(req: Request) {
  const db = sql();
  if (!db) return json({ ok: false });
  if (!(await caller(req))) return json({ error: "signin" }, 401);
  let body: z.infer<typeof Body>;
  try { body = Body.parse(await req.json()); } catch { return json({ error: "bad" }, 400); }
  for (const p of body.patterns) {
    await db`insert into public.gid_patterns (kind, level, plan_kind, weeks, days_per_week) values (${p.kind}, ${p.level}, ${p.planKind}, ${p.weeks}, ${p.daysPerWeek})`;
  }
  return json({ ok: true });
}
