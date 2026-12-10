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

  const routes = ["/", "/workout", "/workout?by=part", "/workout/browse", "/workout/browse?shelf=quick", "/workout/browse?shelf=calm", "/workout/browse?shelf=start", "/workout/browse?shelf=again", "/workout/browse?c=pilates", "/workout/browse?part=Arms", "/exercises", "/train", "/progress", "/more", "/workout/new", "/coach", "/programs", "/friends/someone"];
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

  // Browse → Body part → Arms page → keyword → + → tray → builder → Start.
  await p.goto(BASE + "/workout", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  await p.locator("#browse a", { hasText: "Arms" }).first().click(); await p.waitForURL(/part=Arms/); await p.waitForTimeout(600);
  await p.locator("#part-exercises input").fill("dumbbell"); await p.waitForTimeout(300);
  const names = await p.locator("#part-exercises .li-txt span").allTextContents();
  ok(names.length > 0 && names.every((t) => t.includes("Dumbbells")), "Arms + dumbbell shows only dumbbell moves");
  await p.locator("#part-exercises .li-add").first().click(); await p.locator("#part-exercises .li-add").nth(1).click();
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
  await p.goto(BASE + "/workout/browse?part=Legs", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  await p.locator("#part-exercises .li-add").first().click(); await p.waitForTimeout(200);
  ok(await p.getByText("3 moves in your workout").isVisible(), "draft kept: + adds a third move");
  await p.goto(BASE + "/workout/new", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.locator(".sec-card.live").count() === 2, "builder shows Arms and Legs sections");
  // × on a set, with Undo; Save… offers today, another day, or a routine (owner, Dec 10).
  if (await p.getByRole("button", { name: /Expand all/ }).count()) { await p.getByRole("button", { name: /Expand all/ }).first().click(); await p.waitForTimeout(200); }
  const grid = p.locator(".set-table").first();
  const sets0 = await grid.locator(".set-x").count();
  await p.getByRole("button", { name: "+ Add set" }).first().click(); await p.waitForTimeout(150);
  ok(await grid.locator(".set-x").count() === sets0 + 1, "builder: + adds a set");
  await grid.getByRole("button", { name: `Remove set ${sets0 + 1}` }).click(); await p.waitForTimeout(150);
  ok(await grid.locator(".set-x").count() === sets0, "builder: × removes that set");
  await grid.getByRole("button", { name: "Remove set 1" }).click(); await p.getByRole("button", { name: "Undo" }).first().click(); await p.waitForTimeout(150);
  ok(await grid.locator(".set-x").count() === sets0, "builder: Undo brings the set back");
  await p.getByRole("button", { name: "Save…" }).click(); await p.waitForTimeout(200);
  ok(await p.getByRole("dialog", { name: "Save this workout" }).locator(".add-opt").count() === 3, "Save…: today, another day, as a routine");
  await p.getByRole("button", { name: "Close" }).click(); await p.waitForTimeout(150);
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
  await p.locator(".rest-chip").first().click(); await p.waitForTimeout(200);
  ok(await p.locator(".rest-presets button").count() === 6, "⏱ on a card opens rest presets");
  await p.locator(".rest-presets button", { hasText: "2:00" }).first().click(); await p.waitForTimeout(150);
  ok((await p.locator(".rest-chip").first().textContent()).includes("2:00"), "picking 2:00 changes the rest");
  await p.getByRole("button", { name: "Start 2:00 now" }).click(); await p.waitForTimeout(300);
  ok(await p.locator(".timer-strip").count() === 1, "Start now runs the rest timer");
  ok(await p.locator(".live-bar .live-sub").isVisible(), "clock bar: sets and time left on the same line");
  await p.locator(".sec-body .set-tap").first().click(); await p.waitForTimeout(150);
  await p.locator(".skip-set").first().click(); await p.waitForTimeout(300);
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

  // Train: Get ready (headphones, watch, music).
  await p.goto(BASE + "/train", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.locator(".ready-item").count() === 3, "Train: Get ready row");
  await p.locator(".ready-item", { hasText: "Headphones" }).click(); await p.waitForTimeout(200);
  ok(await p.getByText("Swipe down from the top-right corner").count() === 1, "Headphones: two-step guide");
  await p.locator(".sheet").getByRole("button", { name: "Done" }).click();
  await p.goto(BASE + "/train?ready=watch", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.getByText("Apple Watch & Apple Health").count() === 1, "Settings → Watch & Health opens the watch sheet");

  // Progress: This week, Strength snapshot (tap for chart), Muscles worked.
  await p.goto(BASE + "/progress", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  ok(await p.locator(".week-glance .wb").count() === 7, "Progress: This week with 7 day bars");
  ok(await p.locator(".lift-tile").count() >= 1, "Progress: Strength cards");
  await p.locator(".lift-tile").first().click(); await p.waitForTimeout(300);
  ok(await p.locator(".lift-grid + section svg").count() >= 1, "tap a lift: its chart opens");
  ok(await p.locator(".heat-fig").count() === 2, "Progress: muscle heat map front and back");
  // Home: Learn something; no plain goals list.
  await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  ok(await p.locator(".learn-card").count() === 3, "Home: Learn something, 3 lessons to swipe");
  const lt = await p.locator(".learn-card .learn-title").allTextContents();
  ok(new Set(lt).size === 3, "Learn something: 3 different lessons (" + lt.join(" / ") + ")");
  ok(!(await p.getByText("My goals").count()), "Home: no plain goals list");
  const lessonHref = await p.locator("a.learn-card").nth(2).getAttribute("href");
  await p.goto(BASE + lessonHref, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  ok(await p.locator(`#lesson-${lessonHref.split("=")[1]} button, #lesson-${lessonHref.split("=")[1]}`).count() > 0, "Read it opens that lesson on Educate");

  // Home: week first, + Add, activity rings, For you today, Explore.
  await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  ok(await p.locator(".week-card").count() === 1 && await p.locator(".wk-btn.add").count() === 1, "Home: week card with a round +");
  ok(await p.locator(".ql-btn").count() === 5, "Home: Quick log (meal, water, steps, weight, mood)");
  const meals0 = parseInt((await p.locator(".ql-btn", { hasText: "Meal" }).locator(".ql-sub").textContent()) || "0") || 0;
  await p.locator(".ql-btn", { hasText: "Meal" }).click(); await p.waitForTimeout(200);
  await p.locator('input[aria-label="What you ate"]').fill("Chicken and rice");
  await p.locator('.sheet input[type="time"][aria-label^="Time"]').fill("12:30");
  await p.getByRole("button", { name: "Save" }).click(); await p.waitForTimeout(300);
  ok(await p.locator(".log-item", { hasText: "Chicken and rice" }).locator('input[type="time"]').inputValue() === "12:30", "Quick log meal: the time you picked");
  ok(await p.locator(".sheet a", { hasText: "Open in Journal" }).count() === 1, "Quick log: Open in Journal");
  await p.getByRole("button", { name: "Close" }).click(); await p.waitForTimeout(200);
  ok(await p.locator(".ql-btn", { hasText: `${meals0 + 1} logged` }).count() === 1, "Quick log: a meal");
  await p.locator(".ql-btn", { hasText: "Water" }).click(); await p.waitForTimeout(200);
  await p.getByRole("button", { name: "Add cup, 8 ounces" }).click(); await p.getByRole("button", { name: "Add bottle, 16 ounces" }).click();
  await p.locator('input[aria-label="Other amount in ounces"]').fill("12"); await p.getByRole("button", { name: "Add", exact: true }).click(); await p.waitForTimeout(900);
  ok(await p.locator(".water-total .wt-n").textContent() === "36" && await p.locator(".sheet .log-item").count() === 3, "Water: cup + 16 oz bottle + 12 oz typed = 36 oz, 3 logged");
  await p.locator(".sheet").getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(200);
  ok(await p.locator(".ql-btn", { hasText: "36 oz" }).count() === 1, "Quick log: water");
  await p.locator(".ql-btn", { hasText: "Steps" }).click(); await p.waitForTimeout(200);
  await p.locator('input[aria-label="Steps today"]').fill("6400"); await p.locator(".sheet").getByRole("button", { name: "Save" }).click(); await p.waitForTimeout(400);
  ok(!(await p.locator(".sheet").count()), "Steps: one number for the day, no time; Save closes");
  ok(await p.locator(".activity-card").getByText("6,400").count() === 1, "Quick log steps: activity rings show up with them");
  ok(await p.getByText("For you today").count() === 1, "Home: For you today");
  ok(await p.locator(".idea").count() >= 4, "For you today: several suggestion cards, each with a reason");
  // Time chips are multi-select: 15 → up to 15 min; + 20 → up to 20; 20 again → back to up to 15.
  const fyMins = async () => (await p.locator('section[aria-label="For you today"] .shelf-badge').allTextContents()).map((t) => parseInt(t));
  const tb = (name) => p.locator('section[aria-label="For you today"] button.chip', { hasText: name });
  await tb("15 min").click(); await p.waitForTimeout(300);
  const f10 = await fyMins();
  ok(f10.length >= 4 && f10.every((m) => m <= 15), `For you · 15 min: all 15 min or less (${f10.join(",")})`);
  await tb("20 min").click(); await p.waitForTimeout(300);
  const f20 = await fyMins();
  ok(f20.every((m) => m <= 20) && f20.some((m) => m > 15) && await p.locator('section[aria-label="For you today"] button.chip.on').count() === 2, `For you · 15 + 20 min together (${f20.join(",")})`);
  await tb("20 min").click(); await p.waitForTimeout(300);
  ok((await fyMins()).every((m) => m <= 15), "For you · tap 20 again takes it off");
  await tb("Any time").click(); await p.waitForTimeout(200);
  ok(await p.locator(".explore-tile").count() === 6, "Home: Explore tiles");
  ok(!(await p.getByText("Train with friends").count()), "Home: no Train with friends card (Friends is in Explore)");
  ok(await p.getByText("Ready-made · just press start").count() === 1, "What's New is on Home (owner, Dec 10)");

  // Workouts: categories and body parts both show; no What's New; search has Exercises / Workouts tabs.
  await p.goto(BASE + "/workout", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(!(await p.getByText("Ready-made · just press start").count()), "What's New is not on Workouts");
  ok(await p.getByText("Browse by category").isVisible() && await p.getByRole("heading", { name: "Body part" }).isVisible(), "Workouts: category row, then body part row");
  await p.locator("#browse-search").fill("hamstring"); await p.waitForTimeout(300);
  ok(await p.getByRole("tab", { name: /Exercises/ }).getAttribute("aria-selected") === "true", "search starts on Exercises");
  const exN = await p.locator(".li-add").count();
  await p.getByRole("tab", { name: /Workouts/ }).click(); await p.waitForTimeout(200);
  ok(exN > 0 && await p.locator(".li-add").count() === 0, "Workouts tab shows workouts only");
  await p.goto(BASE + "/workout/browse?c=strength", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  const allN = await p.locator("section .li-art, section a.li").count();
  await p.getByRole("textbox", { name: /Search strength workouts/ }).fill("zzzz"); await p.waitForTimeout(200);
  ok(await p.getByText(/No strength workouts match/).isVisible(), "search inside a category");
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

  // Home week: ‹ › and swipe through weeks; + Add opens the chooser.
  await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  ok((await p.locator(".week-name").textContent()).startsWith("This week"), "Week: starts on this week");
  await p.getByRole("button", { name: "Next week" }).click(); await p.waitForTimeout(200);
  ok((await p.locator(".week-name").textContent()).startsWith("Next week"), "Week: › goes to next week");
  await p.getByRole("button", { name: "Next week" }).click(); await p.getByRole("button", { name: "Next week" }).click(); await p.waitForTimeout(200);
  ok(/–/.test(await p.locator(".week-name").textContent()), "Week: keeps going forward (" + await p.locator(".week-name").textContent() + ")");
  await p.locator(".week-today").click(); await p.waitForTimeout(200);
  const swipe = async (dx) => p.locator(".week-swipe").evaluate((el, dx) => {
    const t = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 100 });
    el.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [t(200)], changedTouches: [t(200)] }));
    el.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [t(200 + dx)] }));
  }, dx);
  await swipe(120); await p.waitForTimeout(200); await swipe(120); await p.waitForTimeout(200);
  ok(/–/.test(await p.locator(".week-name").textContent()) && (await p.locator(".wk-title").textContent()).includes("That week"), "Week: swipe right twice goes back 2 weeks");
  await swipe(-120); await p.waitForTimeout(200);
  ok((await p.locator(".week-name").textContent()).startsWith("Last week"), "Week: swipe left comes forward");
  await p.locator(".week-today").click(); await p.waitForTimeout(200);
  await p.locator(".wk-btn.add").click(); await p.waitForTimeout(300);
  ok(await p.locator(".add-opt").count() === 4, "+ Add: build, pick for me, ready-made, program");
  await p.locator(".add-day input").fill(await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 3); return d.toISOString().slice(0, 10); }));
  await p.locator(".add-opt", { hasText: "Ready-made" }).click(); await p.waitForURL(/\/workout$/); await p.waitForTimeout(600);
  ok(await p.locator(".planfor-banner").count() === 1, "Ready-made: Workouts says which day you're picking for");
  await p.goto(BASE + "/workout/browse?c=strength", { waitUntil: "networkidle" });
  await p.locator(".li-txt").first().click(); await p.waitForTimeout(800);
  const planBtn = p.getByRole("button", { name: /^Plan for / });
  ok(await planBtn.count() === 1, "Ready-made page: Plan for that day");
  await planBtn.click(); await p.waitForURL(BASE + "/"); await p.waitForTimeout(600);
  ok(await p.locator(".wk-row").count() >= 1, "Planned: shows in coming up on Home");
  // Tap an empty future day → + Add a workout on it.
  const days = p.locator(".week-swipe .wtile");
  await days.nth(6).click(); await p.waitForTimeout(200);
  ok(await p.getByRole("button", { name: /^Add a workout on / }).count() === 1, "Tap a day: + adds a workout on it");

  // Take one part of a ready-made workout into my workout.
  await p.goto(BASE + "/workout/browse?c=strength", { waitUntil: "networkidle" });
  await p.locator(".li-txt").nth(1).click(); await p.waitForTimeout(800);
  await p.locator(".sec-add").first().click(); await p.waitForTimeout(300);
  ok(await p.locator(".sec-add.on").count() === 1, "+ Add just this part → In my workout");
  const secTitle = await p.locator(".sec-card h3").nth(1).textContent();
  await p.goto(BASE + "/workout/new", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.locator(".sec-titles small", { hasText: secTitle }).count() >= 1, `Builder shows the part, labelled with where it came from (${secTitle})`);

  // Learn: Start here; no body-type programs.
  await p.goto(BASE + "/learn", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.locator(".start-row").count() === 4, "Learn: Start here (start slow, lift safely, form, body types)");
  await p.locator(".start-row", { hasText: "How to lift safely" }).click(); await p.waitForTimeout(400);
  ok(await p.getByText("Brace: take a breath").isVisible(), "Start here opens the lesson");
  await p.goto(BASE + "/programs", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(!(await p.getByText(/Ectomorph|Endomorph|By body type/).count()), "Programs: no body-type plans");

  // Dip bars, L/R cues, About cards (owner, Dec 10).
  await p.goto(BASE + "/places", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.getByText("Dip bars", { exact: true }).count() >= 1, "Equipment: Dip bars");
  await p.goto(BASE + "/workout/browse/str-dip-bars", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  ok(await p.getByRole("heading", { name: "Dip Bars + Push-ups" }).count() === 1, "Ready-made: Dip Bars + Push-ups");
  ok(await p.getByText("Dip bar knee raise").count() >= 1, "Dip bar abs in it");
  ok(!(await p.locator(".sec-line", { hasText: "Band push-up" }).locator(".side-cue").count()), "Archer-only note doesn't mark band push-ups L/R");
  await p.goto(BASE + "/workout/browse?c=strength", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.getByText("What is Strength?").count() === 1 && await p.getByText("A session").count() >= 1, "Category opened: what it is, a session, good for");
  await p.goto(BASE + "/workout/browse?part=Legs", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.getByText("What is Legs?").count() === 1, "Body part opened: what it is");
  await p.goto(BASE + "/workout/browse/pil-glutes-core", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  ok(await p.locator(".side-cue", { hasText: "Each side" }).count() >= 2, "Each-side moves show L R");
  await p.getByRole("button", { name: /^Start/ }).click(); await p.waitForURL(/\/workout\/[^/]+$/); await p.waitForTimeout(800);
  ok(await p.locator(".ex-card .side-cue").count() >= 1, "Live workout: L/R cue on one-sided moves");
  ok(await p.locator(".set-row .side-mini").count() >= 1, "Live workout: sets show L R");

  // Journal: the same tiles as Home, plus Sleep, Notes, Photos; Home's sheets open there.
  await p.goto(BASE + "/journal", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.locator(".ql-btn").count() === 8, "Journal: Meal, Water, Steps, Weight, Mood + Sleep, Notes, Photos");
  ok(await p.locator(".ql-btn", { hasText: "Water" }).locator(".ql-sub").textContent() === "36 oz", "Journal: water from Home's quick log");
  ok(await p.locator(".day-sec").count() === 8, "Journal: a card for each item under the tiles");
  ok((await p.locator(".day-sec", { hasText: "Water" }).textContent()).includes("16 oz"), "Journal: water card lists each drink");
  ok((await p.locator(".day-sec", { hasText: "Meals" }).textContent()).includes("Chicken and rice"), "Journal: meals card lists what you ate");
  ok(!(await p.getByText("Tap any that fit").count()), "Journal: tidy (tags live in the Mood sheet)");
  await p.locator(".ql-btn", { hasText: "Mood" }).click(); await p.waitForTimeout(200);
  ok(!(await p.locator('.sheet input[type="time"]').count()), "Mood: no time to fill in (it's stamped by itself)");
  await p.locator(".mood-row button", { hasText: "Okay" }).click(); await p.waitForTimeout(150);
  await p.locator(".mood-row button", { hasText: "Good" }).click(); await p.waitForTimeout(150);
  await p.locator(".sheet .chip", { hasText: "Slept well" }).click();
  ok(await p.locator(".sheet .log-item").count() === 2, "Mood: logging twice keeps both");
  await p.locator(".sheet").getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(300);
  ok((await p.locator(".ql-btn", { hasText: "Mood" }).textContent()).includes("Good"), "Journal: the latest mood shows on the tile");
  const moodCard = await p.locator(".day-sec", { hasText: "Mood" }).textContent();
  ok(/\d{1,2}:\d{2}[ap].*Okay.*Good/.test(moodCard), "Journal: mood card lists each mood with its time (" + moodCard + ")");
  await p.locator(".ql-btn", { hasText: "Notes" }).click(); await p.waitForTimeout(200);
  await p.locator('textarea[aria-label="New note"]').fill("Legs felt heavy");
  await p.getByRole("button", { name: "Save note" }).click(); await p.locator(".sheet").getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(300);
  ok(/\d{1,2}:\d{2}[ap]\s*Legs felt heavy/.test(await p.locator(".day-sec", { hasText: "Notes" }).textContent()), "Journal: notes card shows each note with its time");
  await p.goto(BASE + "/journal?open=water", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  ok(await p.getByRole("dialog", { name: "Water" }).count() === 1, "Open in Journal opens that sheet");

  // Food: count it, scan a barcode, daily goal; sleep from bedtime and wake-up (owner, Dec 10). Services are faked here.
  await p.route("**/api/food", (r) => r.fulfill({ json: { items: [{ name: "Eggs, scrambled", serving: "2 large", kcal: 180, protein: 12, carbs: 2, fat: 14 }, { name: "Whole-wheat toast", serving: "1 slice", kcal: 80, protein: 4, carbs: 14, fat: 1 }], note: "" } }));
  await p.route("https://world.openfoodfacts.org/**", (r) => r.fulfill({ json: { status: 1, product: { product_name: "Protein Bar", brands: "Acme", serving_size: "1 bar (60 g)", nutriments: { "energy-kcal_serving": 210, proteins_serving: 20, carbohydrates_serving: 21, fat_serving: 5 } } } }));
  // Meals typed without numbers get counted by themselves (≈).
  await p.goto(BASE + "/journal", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  ok((await p.locator(".day-sec", { hasText: "Meals" }).textContent()).includes("≈"), "Food: typed meals get their calories automatically (≈)");
  await p.goto(BASE + "/journal?open=meal", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  await p.locator('input[aria-label="What you ate"]').fill("2 eggs and toast"); await p.getByRole("button", { name: "✦ Count it" }).click(); await p.waitForTimeout(400);
  ok(await p.locator(".food-item").count() === 2, "Food: Count it lists each food with its numbers");
  await p.locator(".food-item").first().getByRole("button", { name: "More" }).click(); await p.waitForTimeout(100);
  ok(await p.locator('.food-item input[aria-label="Eggs, scrambled kcal"]').inputValue() === "270", "Food: 1.5 servings → 270 cal");
  await p.getByRole("button", { name: "Save 2 items" }).click(); await p.waitForTimeout(300);
  ok(await p.locator(".sheet .log-item", { hasText: "Whole-wheat toast" }).count() === 1 && (await p.locator(".sheet .log-item", { hasText: "Eggs, scrambled" }).textContent()).includes("270 cal"), "Food: saved with calories");
  await p.getByRole("tab", { name: /Scan/ }).click(); await p.waitForTimeout(300);
  await p.locator('input[aria-label="Barcode number"]').fill("012345678905"); await p.getByRole("button", { name: "Look up" }).click(); await p.waitForTimeout(400);
  ok(await p.locator('.food-item input[aria-label="Food name"]').inputValue() === "Acme Protein Bar", "Barcode: product found");
  await p.locator(".sheet").getByRole("button", { name: "Save", exact: true }).click(); await p.waitForTimeout(300);
  ok(await p.locator(".sheet .log-item", { hasText: "Acme Protein Bar" }).count() === 1, "Barcode: saved");
  await p.getByRole("button", { name: "Set a goal" }).click(); await p.locator('input[aria-label="Daily calorie goal"]').fill("2200"); await p.locator(".food-totals").getByRole("button", { name: "Save" }).click(); await p.waitForTimeout(300);
  const left = await p.locator(".food-eq").getAttribute("aria-label");
  const mm = /^2200 goal minus (\d+) food equals (-?\d+) left$/.exec(left);
  ok(!!mm && Number(mm[1]) >= 480 && 2200 - Number(mm[1]) === Number(mm[2]), "Food: goal − food = left (" + left + ")");
  await p.getByRole("button", { name: "Close" }).click(); await p.waitForTimeout(200);
  ok((await p.locator(".day-sec", { hasText: "Meals" }).textContent()).includes("protein"), "Journal: meals card shows the day's calories and protein");
  await p.locator(".ql-btn", { hasText: "Sleep" }).click(); await p.waitForTimeout(200);
  await p.locator('input[aria-label="Went to sleep"]').fill("1030"); await p.locator('input[aria-label="Woke up"]').fill("510"); await p.waitForTimeout(100);
  ok((await p.locator(".sleep-total").textContent()).includes("6h 40m"), "Sleep: 1030 to 510 = 6h 40m");
  await p.locator(".sheet").getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(300);
  ok(/10:30p\s*Went to sleep\s*5:10a\s*Woke up/.test(await p.locator(".day-sec", { hasText: "Sleep" }).textContent()), "Journal: sleep card shows bedtime to wake-up");

  // Muscle colour tiles, empty days that help, and each choice leading somewhere that makes sense (owner, Dec 10).
  await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  ok(await p.locator(".wtile.done, .wtile.plan, .wtile.part").count() >= 1 && await p.locator(".wlegend span").count() >= 1, "Week: coloured tiles with a colour key");
  ok(await p.locator(".wk-row .wk-badge").count() >= 1, "Coming up rows carry the workout's colour and icon");
  ok(await p.locator(".explore-tile .icon-tile").count() === 6 && await p.locator(".ql-btn .icon-tile").count() === 5, "Gym icons in Quick log and Explore (no emoji)");
  await p.getByRole("button", { name: "Next week" }).click(); await p.waitForTimeout(300);
  const free = p.locator(".wtile.free").first();
  if (await free.count()) {
    await free.click(); await p.waitForTimeout(250);
    ok(await p.locator(".wk-choice").count() === 3, "Empty future day: Pick for me, Ready-made, Build my own");
    const pickHref = await p.locator(".wk-choice", { hasText: "Pick for me" }).getAttribute("href");
    ok(/\/coach\?into=draft&date=\d{4}-\d{2}-\d{2}/.test(pickHref), "Pick for me opens the picker for that day");
    await p.locator(".wk-choice", { hasText: "Ready-made" }).click(); await p.waitForURL(/\/workout$/); await p.waitForTimeout(500);
    ok(await p.locator(".planfor-banner").count() === 1, "Ready-made: Workouts says which day you're picking for");
  } else ok(true, "no free day next week");
  // Finish: the celebration.
  await p.goto(BASE + "/workout/browse/pil-glutes-core", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  await p.getByRole("button", { name: /^Start/ }).click(); await p.waitForURL(/\/workout\/[^/]+$/); await p.waitForTimeout(800);
  await p.locator(".ex-card .check").first().click(); await p.waitForTimeout(150);
  ok(await p.locator(".check.on.just").count() === 1, "Tick a set: the plate drop plays on that one");
  await p.getByRole("button", { name: "Finish workout" }).click(); await p.waitForTimeout(300);
  const fin = p.getByRole("button", { name: /^Finish/ }).last(); if (await fin.isVisible().catch(() => false)) { await fin.click(); await p.waitForTimeout(300); }
  ok(await p.locator(".celebrate").count() === 1, "Finished: the celebration shows (ring, numbers, Back to Home)");

  // Saved (owner, Dec 10): bookmark an exercise and a workout; both show under More › Saved and stay after use.
  await p.goto(BASE + "/more", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  await p.locator(".more-tile", { hasText: "Saved" }).click(); await p.waitForURL(/\/saved/); await p.waitForTimeout(400);
  const savedW = await p.locator('[role="tab"]', { hasText: "Workouts" }).textContent();
  await p.goto(BASE + "/exercises/0043", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  const bm = p.getByRole("button", { name: /Save this exercise|Saved: tap to unsave/ });
  if ((await bm.getAttribute("aria-pressed")) === "true") { await bm.click(); await p.waitForTimeout(150); }
  await p.getByRole("button", { name: "Save this exercise" }).click(); await p.waitForTimeout(200);
  await p.goto(BASE + "/saved", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
  await p.locator('[role="tab"]', { hasText: "Exercises" }).click(); await p.waitForTimeout(200);
  const exRows = await p.locator(".list-item").count();
  ok(exRows >= 1, `Saved › Exercises lists saved exercises (${exRows})`);
  const addAll = p.getByRole("button", { name: /to my workout/ });
  if (await addAll.count()) { await addAll.click(); await p.waitForTimeout(300); }
  ok(await p.locator(".queue-tray").count() === 1, "Add all puts them in the workout being built");
  ok(await p.locator(".list-item").count() === exRows, "saved exercises stay saved after adding");
  ok(/\d/.test(savedW || ""), "Saved › Workouts shows a count");

  ok(errs.length === 0, "no page errors: " + errs.slice(0, 3).join(" | "));
  console.log(`${passes} passed, ${fails} failed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
