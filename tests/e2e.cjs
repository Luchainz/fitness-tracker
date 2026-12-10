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
  ok(await p.getByText("2 moves queued").isVisible(), "tray shows 2 queued");
  await p.getByText("Review & Go →").click(); await p.waitForTimeout(400);
  ok(await p.locator(".qcard .qline").count() >= 2, "queue sheet lists moves");
  await p.locator(".qfold").first().click(); await p.waitForTimeout(200);
  ok(await p.locator(".qcard.closed").count() === 1, "queue block folds");
  await p.locator(".qfold").first().click(); await p.waitForTimeout(200);
  ok(await p.locator(".qcard.closed").count() === 0, "queue block opens again");
  await p.getByText("Start Workout").click(); await p.waitForURL(/\/workout\/[a-z0-9]+$/, { timeout: 10000 });
  ok(true, "Start Workout opens the workout");
  await p.getByRole("button", { name: "Whole list" }).click().catch(() => {});
  await p.waitForTimeout(300);
  const folds = p.locator(".block-fold");
  if (await folds.count()) { await folds.first().click(); await p.waitForTimeout(200); ok(await p.locator(".block-fold.closed").count() === 1, "workout section folds"); }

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
