import { adminClient, json, pushTo } from "@/lib/server";

// Workout reminders (3.22 step 6), run once a morning by Vercel Cron (vercel.json). Planned workouts have a day but
// no clock time yet, so the reminder is "today" rather than 30 minutes before.
type W = { name?: string; date?: string; status?: string };
type S = { routineId: string; date: string; repeat: "once" | "weekly"; skip: string[] };

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "Not allowed." }, 401);
  const c = adminClient();
  if (!c) return json({ ok: false });
  const { data: subs } = await c.from("push_subscriptions").select("user_id");
  const people = [...new Set((subs ?? []).map((s) => s.user_id as string))];
  const today = new Date().toISOString().slice(0, 10);
  const dow = new Date(`${today}T12:00:00Z`).getUTCDay();
  let sent = 0;
  for (const id of people) {
    const { data: row } = await c.from("user_data").select("data").eq("user_id", id).maybeSingle();
    const d = row?.data as { workouts?: Record<string, W>; schedules?: S[]; routines?: Record<string, { name: string }> } | undefined;
    if (!d) continue;
    const names = Object.values(d.workouts ?? {}).filter((w) => w.date === today && w.status === "planned").map((w) => w.name || "A workout");
    for (const s of d.schedules ?? []) {
      if (s.skip?.includes(today) || s.date > today) continue;
      const on = s.repeat === "once" ? s.date === today : new Date(`${s.date}T12:00:00Z`).getUTCDay() === dow;
      if (on) names.push(d.routines?.[s.routineId]?.name ?? "A routine");
    }
    if (!names.length) continue;
    const body = names.length === 1 ? `${names[0]} is planned for today.` : `${names.length} workouts planned today: ${names.slice(0, 3).join(", ")}.`;
    sent += await pushTo(id, "reminders", { title: "Today on GIDDIT", body, url: "/" });
  }
  return json({ people: people.length, sent });
}
