// Re-shoots the picture tour (public/tour/*.jpg) from the "Just looking" demo account. Run with the dev server on
// :3123. Copy it outside the repo first (the repo's own playwright has no browser here) and set OUT:
//   OUT=$PWD/public/tour/ NODE_PATH=$(npm root -g) node /tmp/tour-shots.cjs
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://localhost:3123';
const OUT = process.env.OUT || __dirname + '/../public/tour/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  const shot = async (n) => { await p.waitForTimeout(900); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await p.screenshot({ path: OUT + n + '.jpg', type: 'jpeg', quality: 78 }); console.log(n); };
  const go = async (u) => { await p.goto(B + u); await p.waitForTimeout(2600); };
  await go('/welcome'); await p.waitForTimeout(1500);
  await p.getByText('Just looking? Try it with sample data').click(); await p.waitForTimeout(3000);
  await go('/'); await shot('01-home');
  await p.locator('.quick-edit').click(); await p.waitForTimeout(800); await shot('02-quick');
  await go('/workout'); await shot('03-workouts');
  await go('/workout/browse/str-full-body-db'); await shot('04-workout');
  await go('/workout/categories'); await shot('05-build');
  await go('/workout/categories?m=Chest');
  await p.locator('button[aria-label^="Add"]').nth(0).click(); await p.waitForTimeout(1200);
  await p.locator('.pair-card').scrollIntoViewIfNeeded().catch(() => {}); await p.evaluate(() => window.scrollBy(0, 120)); await shot('06-moves');
  await p.locator('.pair-row button').first().click().catch(() => {}); await p.waitForTimeout(800);
  await p.locator('.bag-bar-txt').click(); await shot('07-bag');
  await p.getByRole('link', { name: 'Extend / Add to calendar' }).click(); await p.waitForTimeout(3000);
  await p.locator('.day-pick button').nth(2).click(); await p.waitForTimeout(300);
  await p.locator('.day-pick button').nth(4).click(); await p.waitForTimeout(300);
  await p.evaluate(() => { const e = document.getElementById('extend'); window.scrollBy(0, e.getBoundingClientRect().top - 90); }); await shot('08-days');
  await go('/workout/browse/str-full-body-db');
  await go('/workout'); await p.getByRole('link', { name: /Men's Focus/ }).first().click(); await p.waitForTimeout(2200);
  await p.locator('.dots-btn').first().click(); await shot('09-menu');
  await p.keyboard.press('Escape');
  await go('/workout/browse/str-full-body-db');
  await p.getByRole('button', { name: /^Start/ }).first().click(); await p.waitForTimeout(3000); await shot('10-warmup');
  await p.locator('.ck-start').first().click(); await p.waitForTimeout(500);
  await p.locator('.ck-fold-head').first().click(); await p.waitForTimeout(500);
  await p.locator('.ck-set .ck-check').first().click(); await p.waitForTimeout(1500); await shot('11-live');
  // Clean slate for the last few: no bag, no live workout.
  await p.evaluate(() => { const k = 'giddit:v1'; const d = JSON.parse(localStorage.getItem(k)); d.picks = []; delete d.pickPairs; delete d.draft; for (const w of Object.values(d.workouts)) if (w.status === 'in_progress' || w.status === 'paused') delete d.workouts[w.id]; localStorage.setItem(k, JSON.stringify(d)); });
  await go('/journal'); await shot('12-journal');
  await go('/progress'); await shot('13-activity');
  await go('/profile'); await shot('14-settings');
  await go('/gidd'); await shot('15-gidd');
  await b.close();
})();
