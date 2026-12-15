// What works for people like you (owner, Dec 15; db/0004). Signed-in phones send their own level and coarse height
// and weight bands; back come up to 3 ready-made workouts that 5 or more similar people kept doing. Never who, never
// how many people in total, never anyone's details.
import { caller, json, sql } from "@/lib/server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const db = sql();
  if (!db) return json({ items: [] });
  if (!(await caller(req))) return json({ error: "signin" }, 401);
  const u = new URL(req.url);
  const n = (k: string, max: number) => Math.max(0, Math.min(max, Math.round(Number(u.searchParams.get(k)) || 0)));
  const level = n("level", 2), h = n("h", 5), w = n("w", 5);
  try {
    const rows = (await db`select item, sum(n)::int as n from public.gid_similar
      where level = ${level} and (${h} = 0 or h_band = ${h}) and (${w} = 0 or w_band = ${w})
      group by item order by n desc limit 3`) as { item: string }[];
    return json({ items: rows.map((r) => r.item) });
  } catch {
    return json({ items: [] }); // db/0004 not run yet
  }
}
