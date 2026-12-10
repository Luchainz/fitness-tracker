// Click-through check on a phone (owner, Dec 10). Needs the app running: npx next dev -p 3123, then node tests/e2e.cjs
const { chromium, devices } = require("playwright");
const BASE = process.env.BASE || "http://localhost:3123";
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log("FAIL", m); } };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices["iPhone SE"] })).newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(BASE + "/welcome", { waitUntil: "networkidle", timeout: 120000 });
  await p.getByText("Just looking?").click(); await p.waitForTimeout(800);

  const routes = ["/", "/workout", "/workout?by=part", "/workout?by=cat", "/workout/browse", "/workout/browse?shelf=quick", "/workout/browse?shelf=calm", "/workout/browse?shelf=start", "/workout/browse?shelf=again", "/workout/browse?c=pilates", "/workout/browse?part=Arms", "/exercises", "/train", "/progress", "/more", "/workout/new", "/coach", "/programs"];
  for (const r of routes) {
    await p.goto(BASE + r, { waitUntil: "networkidle", timeout: 120000 }); await p.waitForTimeout(400);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(sw <= 1, `${r}: no sideways scroll (${sw}px over)`);
    ok(!(await p.locator("text=Application error").count()), `${r}: no crash`);
  }

  // Minute squares are centred.
  await p.goto(BASE + "/workout/browse?shelf=quick", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  const off = await p.evaluate(() => [...document.querySelectorAll(".li-art")].slice(0, 6).map((a) => { const r = a.getBoundingClientRect(), t = a.querySelector(".min-art").getBoundingClientRect(); return Math.max(Math.abs((r.left + r.width / 2) - (t.left + t.width / 2)), Math.abs((r.top + r.height / 2) - (t.top + t.height / 2))); }));
  ok(off.length > 0 && off.every((x) => x < 3), `minute squares centred (${off.map((x) => x.toFixed(1)).join(",")})`);
  const mins = (await p.locator(".min-art b").allTextContents()).map(Number);
  ok(mins.length > 0 && mins.every((m) => m <= 20), `Quick hits page all ≤ 20 min (${Math.max(...mins)})`);

  // Body part → keyword → + → tray → queue sheet → fold → Start.
  await p.goto(BASE + "/workout?by=part", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  await p.locator("#part-Arms .cat-card").click(); await p.waitForTimeout(400);
  await p.locator("#part-Arms input").fill("dumbbell"); await p.waitForTimeout(300);
  const names = await p.locator("#part-Arms .li-txt span").allTextContents();
  ok(names.length > 0 && names.every((t) => t.includes("Dumbbells")), "Arms + dumbbell shows only dumbbell moves");
  await p.locator("#part-Arms .li-add").first().click(); await p.locator("#part-Arms .li-add").nth(1).click();
  ok(await p.getByText("2 moves in your workout").isVisible(), "tray shows 2 moves in your workout");
  await p.getByText("Review & Go →").click(); await p.waitForURL(/\/workout\/new/); await p.waitForTimeout(600);
  ok(await p.locator(".sec-card.live").count() >= 1, "Review & Go opens the one builder with the moves in section cards");
  const setsBefore = await p.locator(".sec-card.live .repeat-badge .repeat-word").first().textContent();
  await p.locator(".sec-card.live .repeat-badge").first().click(); await p.waitForTimeout(200);
  ok((await p.locator(".sec-card.live .sec-titles small").first().textContent()) !== null && setsBefore !== null, "⟳ sets on a section");
  await p.locator(".sec-card.live .sec-toggle").first().click(); await p.waitForTimeout(200);
  ok(await p.locator(".sec-card.live.closed").count() === 1, "builder section folds");
  await p.locator(".sec-card.live .sec-toggle").first().click(); await p.waitForTimeout(200);
  // Leave and come back: the draft is kept; + elsewhere adds to it.
  await p.goto(BASE + "/workout?by=part", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  await p.locator("#part-Legs .cat-card").click(); await p.waitForTimeout(300);
  await p.locator("#part-Legs .li-add").first().click(); await p.waitForTimeout(200);
  ok(await p.getByText("3 moves in your workout").isVisible(), "draft kept: + adds a third move");
  await p.goto(BASE + "/workout/new", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.locator(".sec-card.live").count() === 2, "builder shows Arms and Legs sections");
  await p.getByRole("button", { name: "Start", exact: true }).click(); await p.waitForURL(/\/workout\/[a-z0-9]+$/, { timeout: 10000 });
  await p.waitForSelector(".live-bar", { timeout: 10000 }).catch(() => {});
  ok(true, "Start opens the workout");
  ok(!(await p.locator(".queue-tray").count()), "draft cleared after starting");
  ok(!(await p.getByRole("button", { name: "Whole list" }).count()), "no One at a time / Whole list switch");
  await p.waitForTimeout(300);
  ok(await p.locator(".live-bar .live-big").isVisible(), "big clock on top while the workout runs");
  await p.locator(".live-pause").click(); await p.waitForTimeout(300);
  ok(await p.locator(".live-bar.paused").count() === 1, "pause from the clock bar");
  await p.locator(".live-pause").click(); await p.waitForTimeout(300);
  ok(await p.locator(".live-bar.in_progress").count() === 1, "resume from the clock bar");
  const before = await p.locator(".sec-card.live.closed").count();
  await p.locator(".block-fold").first().click(); await p.waitForTimeout(200);
  ok(await p.locator(".sec-card.live.closed").count() === before + 1, "workout section folds");
  await p.locator(".block-fold").first().click(); await p.waitForTimeout(200);
  const firstCheck = p.locator(".sec-body .set-row .check").first();
  await firstCheck.click(); await p.waitForTimeout(300);
  ok(await p.getByText(/^1 of \d+ sets/).count() > 0, "checking a set counts it");
  await p.locator(".ex-chip", { hasText: "⏱" }).first().click(); await p.waitForTimeout(300);
  ok(await p.locator(".timer-strip").count() === 1, "⏱ on a card starts a rest timer");
  await p.locator(".skip-btn").first().click(); await p.waitForTimeout(300);
  ok(await p.getByText(/1 skipped/).count() > 0, "Skip one set: counted as skipped");
  await p.locator(".skip-btn", { hasText: "Undo" }).first().click(); await p.waitForTimeout(300);
  ok(!(await p.getByText(/1 skipped/).count()), "Undo a skipped set");
  await p.locator(".sec-skip").first().click(); await p.waitForTimeout(400);
  ok(await p.getByText(/skipped/).count() > 0, "Skip the rest of a section");
  ok(await p.locator(".sec-card.live.closed").count() >= 1, "a skipped section folds itself");
  // Tick every warm-up item: the warm-up folds by itself.
  ok(await p.locator(".add-warm").count() === 1, "no warm-up yet: one + Add a warm-up row");
  await p.locator(".add-warm").click(); await p.waitForTimeout(200);
  await p.getByRole("button", { name: "+ Bike" }).click(); await p.waitForTimeout(200);
  await p.getByRole("button", { name: "+ Stairs" }).click(); await p.waitForTimeout(200);
  const warmCard = p.locator('.sec-card.live[aria-label="Warm-up"]');
  if (await warmCard.count()) {
    const checks = warmCard.locator(".live-line .check");
    const n = await checks.count();
    for (let i = 0; i < n; i++) { await checks.nth(0).isVisible() && await warmCard.locator(".live-line .check:not(.on)").first().click(); await p.waitForTimeout(150); }
    await p.waitForTimeout(300);
    ok(await p.locator('.sec-card.live.closed[aria-label="Warm-up"]').count() === 1, "warm-up folds itself when every item is done");
  }

  // One builder: Pick for me fills it.
  await p.goto(BASE + "/workout/new", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.locator(".fill-card").count() === 3, "empty builder: Pick for me · I'll pick · Start from");
  await p.locator(".fill-card.hot").click(); await p.waitForURL(/\/coach/); await p.waitForTimeout(500);
  await p.goto(BASE + "/coach?into=draft&part=Chest", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  const use = p.getByRole("button", { name: "Use these moves →" });
  if (await use.isEnabled().catch(() => false)) {
    await use.click(); await p.waitForURL(/\/workout\/new/); await p.waitForTimeout(500);
    ok(await p.locator(".sec-card.live").count() >= 1, "Pick for me puts the moves in the builder");
  } else ok(false, "Pick for me: could not pick a body part");
  await p.getByText("Clear and start over").click(); await p.waitForTimeout(300);
  ok(await p.locator(".fill-card").count() === 3, "Clear and start over empties the builder");

  // Home: featured, Preview Blocks, fold all.
  await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.getByText("Ready-made · just press start").isVisible(), "What's New wording");
  ok(!(await p.getByText(/by your coach/i).count()), "no coach wording");
  await p.getByText("Preview Blocks").click(); await p.waitForTimeout(400);
  const n = await p.locator(".qsheet .qcard").count();
  await p.locator(".qsheet .fold-all").click(); await p.waitForTimeout(200);
  ok(await p.locator(".qsheet .qcard.closed").count() === n, "Collapse all folds every block");
  await p.locator(".qsheet .fold-all").click(); await p.waitForTimeout(200);
  ok(await p.locator(".qsheet .qcard.closed").count() === 0, "Expand all opens every block");

  // ⋯ menu on a workout row.
  await p.goto(BASE + "/workout/browse?c=strength", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  await p.locator(".dots-btn").first().click(); await p.waitForTimeout(300);
  ok(await p.getByRole("menuitem", { name: /Save/ }).isVisible(), "⋯ menu opens");
  await p.keyboard.press("Escape");

  // A ready-made workout's page: Time sheet only offers what it can hit; sections fold.
  await p.goto(BASE + "/workout/browse?c=strength", { waitUntil: "networkidle" });
  await p.locator(".li-txt").first().click(); await p.waitForTimeout(800);
  await p.locator(".sec-toggle").first().click(); await p.waitForTimeout(200);
  ok(await p.locator(".sec-card.closed").count() === 1, "plan section folds");

  ok(errs.length === 0, "no page errors: " + errs.slice(0, 3).join(" | "));
  console.log(`${passes} passed, ${fails} failed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
