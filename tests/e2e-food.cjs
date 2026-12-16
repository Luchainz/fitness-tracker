// Food logging walkthrough (Dec 15): 3 days as a user. Needs `npx next dev -p 3100`. Run: node tests/e2e-food.cjs
const { chromium } = require('playwright');
const BASE = 'http://localhost:3100';
const shots = require('os').tmpdir();
let fails = 0; let step = ''; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const seed = { version: 1, profile: { firstName: 'Lu', lastName: '', birthday: '1995-01-01', tips: true, workoutsAWeek: '2-4', level: 1, goals: [], enjoys: [], createdAt: Date.parse('2026-11-01') },
  workouts: { w1: { id: 'w1', date: '2026-12-10', status: 'completed', name: 'Legs', blocks: [], startedAt: Date.parse('2026-12-10T10:00:00'), endedAt: Date.parse('2026-12-10T11:00:00') } },
  customExercises: [], favourites: [], picks: [], routines: {}, schedules: [], saved: [], journal: {}, goals: [], programs: [], learn: { read: [], saved: [], requests: [] }, ownGoals: [],
  mode: 'dark', tourSeen: true, hints: { 'start:skip': '2026-12-01' }, toursSeen: ['nutrition','home','workouts','you','activity','train'], foodGoal: { kcal: 2400, protein: 150, carbs: 280, fat: 75, aim: 'maintain' } };
(async () => {
  const b = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
  const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, colorScheme: 'dark', permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { console.log('PAGE ERROR', e.message); fails++; });
  await p.route(/\/api\/food-lookup/, (r) => r.fulfill({ json: { hit: null } }));
  const day = async (iso) => { await p.clock.setFixedTime(new Date(iso)); };
  const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('giddit:v1')));
  const home = async () => { await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await p.waitForTimeout(800); };
  const card = () => p.locator('.food-today');
  const rows = async () => card().locator('.ft-row').evaluateAll((els) => els.map((e) => `${e.classList.contains('planned') ? '○' : '✓'} ${e.querySelector('.ft-main b').textContent}: ${e.querySelector('.ft-kcal').textContent}`));
  const left = async () => (await card().locator('.ft-left').textContent()).trim();
  async function log(meal, text, opts = {}) {
    await card().locator('.ft-add').click();
    const s = p.locator('.quick-log');
    if (opts.when === 'tomorrow') await s.locator('.ql-when button').nth(1).click();
    if (opts.when && opts.when.match(/^\d/)) { await s.locator('.ql-when button').nth(2).click(); await s.locator('.ql-when input').fill(opts.when); }
    await s.locator('.seg.full button', { hasText: meal }).click();
    if (opts.again) { await p.waitForTimeout(200); const e = s.locator('.ql-pickrow .chip', { hasText: 'Eaten' }); if (await e.count()) await e.first().click(); const c = s.locator('.ql-again .chip', { hasText: opts.again }); if (await c.count()) await c.first().click(); else { console.log('   (from Giddit recommends)'); await s.locator('.ql-pick', { hasText: opts.again }).first().click(); } await p.waitForTimeout(300); return; }
    await s.locator('textarea').fill(text);
    await s.getByRole('button', { name: /Fill in the numbers/ }).click();
    await s.locator('.ql-rows').waitFor();
    await s.getByRole('button', { name: /^(Log|Plan) \d+ food/ }).click();
    await p.waitForTimeout(300);
  }

  // ---- Day 1: Tue Dec 15
  await day('2026-12-15T08:00:00');
  await p.goto(BASE + '/'); await p.evaluate((s) => localStorage.setItem('giddit:v1', JSON.stringify(s)), seed);
  await home();
  ok(await card().count() === 1, 'Home shows Today\'s food');
  await log('Breakfast', '3 eggs, 1 banana');
  await log('Lunch', '6 oz chicken breast, 1 cup white rice');
  await log('Dinner', '6 oz salmon, 1 medium sweet potato');
  await log('Snack', '1 cup greek yogurt');
  let r = await rows(); console.log('  day1 rows', r);
  ok(r.length === 4 && r.every((x) => x.startsWith('✓')) && /Breakfast.*Lunch.*Dinner.*Snack/.test(r.join('|').replace(/[^A-Za-z|]/g, ' ')), 'Day 1: 4 meals eaten, in order');
  const l1 = await left(); console.log('  ', l1);
  let d = await data();
  const eaten1 = d.journal['2026-12-15'].meals.reduce((a, m) => a + m.kcal, 0);
  ok(l1 === `${(2400 - eaten1).toLocaleString()} cal left`, `Day 1 cal left = 2400 − ${eaten1}`);
  await p.goto(BASE + '/workout', { waitUntil: 'networkidle' }); await home();
  ok((await rows()).length === 4, 'Day 1: still there after leaving Home and coming back');
  await p.screenshot({ path: `${shots}/d1.png` });

  // ---- Day 2: Wed Dec 16
  await day('2026-12-16T08:00:00'); await home();
  ok((await rows()).length === 0 && (await left()) === '2,400 cal left', 'Day 2: new day starts empty');
  await log('Breakfast', '', { again: 'Eggs' });
  r = await rows(); ok(r.length === 1 && r[0].startsWith('✓ Breakfast'), `Day 2: one-tap Again logs breakfast (${r})`);
  await log('Breakfast', '', { when: 'tomorrow', again: 'Eggs' });
  await log('Lunch', '', { when: 'tomorrow', again: 'Chicken' });
  await log('Dinner', '2 cups spinach, 6 oz salmon', { when: 'tomorrow' });
  await log('Breakfast', '1/2 cup oats, 1 banana', { when: '2026-12-18' });
  await log('Lunch', '', { when: '2026-12-18', again: 'Chicken' });
  d = await data();
  const j17 = d.journal['2026-12-17'].meals, j18 = d.journal['2026-12-18'].meals;
  ok(j17.length >= 5 && j17.every((m) => m.planned), `Dec 17: ${j17.length} foods, all planned`);
  console.log('  dec18', j18.map((m) => m.cat + ':' + m.text));
  ok(j18.length >= 4 && j18.every((m) => m.planned), `Dec 18: ${j18.length} foods, all planned`);
  ok((await rows()).length === 1, 'Planning ahead didn\'t touch today');
  // Tap tomorrow on the week
  await p.locator('.week-swipe button[aria-label]').nth(3).click(); await p.waitForTimeout(500);
  r = await rows(); console.log('  tomorrow view', r, await left());
  ok(r.length === 3 && r.every((x) => x.startsWith('○')) && /planned/.test(await left()), 'Tomorrow on the week: 3 planned meals');
  ok(await card().locator('.ft-tick').first().isDisabled(), 'Can\'t tick a future meal as eaten');
  await p.screenshot({ path: `${shots}/d2-tomorrow.png` });

  // ---- Day 3: Thu Dec 17
  await day('2026-12-17T08:00:00'); await home();
  r = await rows(); console.log('  day3', r, await left());
  ok(r.length === 3 && r.every((x) => x.startsWith('○')) && (await left()) === '2,400 cal left', 'Day 3: planned meals show, nothing counted yet');
  const bk = j17.filter((m) => m.cat === 'breakfast').reduce((a, m) => a + m.kcal, 0);
  await card().locator('.ft-row').nth(0).locator('.ft-tick').click(); await p.waitForTimeout(300);
  ok((await left()) === `${(2400 - bk).toLocaleString()} cal left`, `Tick breakfast: 2400 − ${bk}`);
  await card().locator('.ft-row').nth(0).locator('.ft-tick').click(); await p.waitForTimeout(300);
  ok((await left()) === '2,400 cal left', 'Untick puts it back');
  await card().locator('.ft-row').nth(0).locator('.ft-tick').click(); await p.waitForTimeout(300);
  // Nutrition page agrees
  await p.goto(BASE + '/food', { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
  const sum = await p.locator('.food-today .ft-left').first().textContent().catch(() => '');
  ok(sum.includes(`${(2400 - bk).toLocaleString()} cal left`), `Nutrition page agrees (${sum.slice(0, 60)})`);
  // Nutrition is the same card (Dec 16): water line, Log food + ⚒ Plan, ⋯ with goals / water / what to eat.
  ok(await p.locator('.food-today .ft-water').count() === 1 && await p.locator('.food-today .ft-plan').count() === 1, 'Nutrition: one card with water line and ⚒ Plan');
  await p.locator('.food-today .ft-water button', { hasText: '+8 oz' }).click(); await p.waitForTimeout(200);
  ok(((await p.locator('.food-today .ft-water').textContent()) || '').includes('8 /'), 'Water +8 oz on the card');
  await p.locator('.food-today .ft-plan').click(); await p.waitForTimeout(300);
  const ps = await p.locator('.plan-start .ps-row b').allTextContents();
  ok(ps.includes('My meals') && ps.includes('From scratch'), `⚒ Plan step 1: ${ps.join(' / ')}`);
  await p.keyboard.press('Escape'); await p.goto(BASE + '/food?scan=1', { waitUntil: 'networkidle' }); await p.waitForTimeout(500);
  ok(await p.locator('.quick-log .ql-scan').count() === 1, '/food?scan=1 opens Log food with the scanner');
  await home();

  // ---- ⋯ on a meal row (Lunch)
  const menu = async (i) => { await card().locator('.ft-row').nth(i).locator('.dots-btn').click(); await p.waitForTimeout(300); return p.locator('.amenu'); };
  let m = await menu(1);
  await m.getByRole('menuitem', { name: 'Meal plan' }).click(); await p.waitForTimeout(1500);
  d = await data(); ok(d.mealPlan && d.mealPlan.meals.length === 1 && d.mealPlan.meals[0].kcal > 0, `Meal plan: added with numbers (${d.mealPlan?.meals[0]?.kcal} cal)`);
  m = await menu(1);
  await m.getByRole('menuitem', { name: /Save as a meal/ }).click(); await p.waitForTimeout(1500);
  d = await data(); ok(d.meals?.length === 1 && d.meals[0].kcal > 0, `Save as a meal: "${d.meals?.[0]?.name}" ${d.meals?.[0]?.kcal} cal`);
  m = await menu(1);
  await m.getByRole('menuitem', { name: 'Send' }).click(); await p.waitForTimeout(1500);
  const clip = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  ok(/\/import#/.test(clip), `Send: link copied (${clip.slice(0, 40)}…)`);
  m = await menu(1);
  await m.getByRole('menuitem', { name: 'Calendar' }).click(); await p.waitForTimeout(400);
  await p.locator('.sched-mode button').nth(1).click();
  await p.locator('.sched-pick button').nth(5).click(); // + one more day in the first week
  await p.locator('.sched-weeks .chip', { hasText: '2 wks' }).click();
  const btn = await p.locator('.sheet .btn.primary').textContent(); console.log('  ', btn);
  await p.locator('.sheet .btn.primary').click(); await p.waitForTimeout(400);
  d = await data();
  const lunchDays = Object.keys(d.journal).filter((k) => k > '2026-12-17' && d.journal[k].meals.some((x) => x.cat === 'lunch' && x.text.startsWith('Chicken')));
  ok(lunchDays.length >= 3, `Calendar More often: lunch on ${lunchDays.join(', ')}`);
  ok(await p.locator('.undo-bar').isVisible(), 'Calendar shows Undo');
  await p.locator('.undo-bar button').click(); await p.waitForTimeout(300);
  d = await data();
  const after = Object.keys(d.journal).filter((k) => k > '2026-12-18' && d.journal[k].meals.some((x) => x.cat === 'lunch'));
  ok(after.length === 0, 'Undo takes them off again');
  m = await menu(2);
  console.log('  menu2', await m.locator('[role=menuitem]').allTextContents());
  await m.getByRole('menuitem', { name: 'Remove' }).click(); await p.waitForTimeout(300);
  console.log('  after remove', await rows());
  ok((await rows()).length === 2, 'Remove');
  await p.locator('.undo-bar button').click(); await p.waitForTimeout(300);
  ok((await rows()).length === 3, 'Undo remove');
  step = 'past day';
  // Past day ⋯ has "Eat it today too"
  await p.locator('.week-swipe button[aria-label]').nth(2).click(); await p.waitForTimeout(500);
  m = await menu(0);
  ok(await m.getByRole('menuitem', { name: /Eat it today too/ }).count() === 1, 'Another day\'s meal can be eaten today too');
  await p.keyboard.press('Escape');

  step = 'card menu';
  // ---- Card ⋯
  await home();
  await card().locator('.between .dots-btn').first().click(); await p.waitForTimeout(300);
  const items = await p.locator('.amenu [role=menuitem], .amenu a').allTextContents(); console.log('  card ⋯', items);
  ok(items.join('|').match(/Meal plan.*My meals.*Nutrition/s) !== null && !items.join('|').includes('Log food'), 'Card ⋯: Meal plan, My meals, Nutrition (Log food is the button)');
  await p.locator('.amenu').getByText('Meal plan').click(); await p.waitForURL(/food\/plan/);
  ok(true, 'Card ⋯ Meal plan opens the plan');
  step = 'plan calendar';
  // Meal plan ⋯ Calendar
  await p.waitForTimeout(800);
  await p.locator('.head .dots-btn').first().click(); await p.waitForTimeout(300);
  await p.locator('.amenu').getByRole('menuitem', { name: 'Calendar' }).click(); await p.waitForTimeout(300);
  await p.locator('.sheet .btn.primary').click(); await p.waitForTimeout(300);
  d = await data(); const planDays = Object.keys(d.journal).filter((k) => d.journal[k].meals.some((x) => x.src?.startsWith('Meal plan')));
  ok(planDays.length >= 1, `Meal plan ⋯ Calendar: planned on ${planDays.join(', ')}`);
  step = 'saved meal';
  // Saved meal ⋯ Log and Put on calendar
  await p.goto(BASE + `/food/meal?id=${d.meals[0].id}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  await p.locator('.head .dots-btn').first().click(); await p.waitForTimeout(300);
  await p.locator('.amenu').getByRole('menuitem', { name: 'Log' }).click(); await p.waitForTimeout(1500);
  d = await data(); const lg = d.journal['2026-12-17'].meals.filter((x) => x.text === d.meals[0].name);
  ok(lg.length === 1 && lg[0].kcal === d.meals[0].kcal && !lg[0].planned, `Saved meal Log: logged with its numbers (${lg[0]?.kcal} cal)`);
  await home();
  console.log('  final rows', await rows(), await left());
  await p.screenshot({ path: `${shots}/d3.png` });
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
  await b.close();
})().catch((e) => { console.log('CRASH at', step, e.message.split('\n').slice(0,6).join(' / ')); process.exit(1); });
