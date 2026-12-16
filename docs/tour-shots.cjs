// Re-shoots the picture tour (public/tour/*.jpg) from the "Just looking" demo account. Run with the dev server on
// :3123. Copy it outside the repo first (the repo's own playwright has no browser here) and set OUT:
//   OUT=$PWD/public/tour/ NODE_PATH=$(npm root -g) node /tmp/tour-shots.cjs
// 12 slides (Dec 15 night): names match src/lib/content/tour.ts.
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://localhost:3123';
const OUT = process.env.OUT || __dirname + '/../public/tour/';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 2 });
  let p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message));
  const shot = async (n) => { await p.waitForTimeout(900); await p.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await p.screenshot({ path: OUT + n + '.jpg', type: 'jpeg', quality: 78 }); console.log(n); };
  const go = async (u) => { await p.goto(B + u, { waitUntil: 'networkidle', timeout: 180000 }); await p.waitForTimeout(1500); };
  const tweak = async (fn, arg) => { await p.evaluate(([f, a]) => { const d = JSON.parse(localStorage.getItem('giddit:v1')); new Function('d', 'a', f)(d, a); localStorage.setItem('giddit:v1', JSON.stringify(d)); }, [fn, arg]); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1200); };
  await go('/welcome');
  await p.getByText('Just looking?').click(); await p.waitForTimeout(2500);
  await go('/'); await shot('01-home');
  await p.locator('.week-card .dots-btn').first().click(); await p.waitForTimeout(500);
  await p.getByText('Edit Home').click(); await p.waitForTimeout(800); await shot('02-quick');
  await go('/workout'); await shot('03-workouts');
  await go('/workout/browse/str-full-body-db'); await shot('04-workout');
  await go('/workout/categories'); await shot('05-build');
  await go('/workout/categories?m=Chest');
  for (const i of [0, 1, 2]) { await p.locator('button[aria-label^="Add"]').nth(i).click().catch(() => {}); await p.waitForTimeout(500); }
  await p.locator('.bag-bar-txt').click(); await p.waitForTimeout(800); await shot('06-bag');
  // Clean slate: no bag.
  await p.evaluate(() => { const k = 'giddit:v1'; const d = JSON.parse(localStorage.getItem(k)); d.picks = []; delete d.pickPairs; delete d.draft; localStorage.setItem(k, JSON.stringify(d)); });
  await go('/workout/browse/str-full-body-db');
  await p.locator('.dots-btn').nth(0).click(); await p.waitForTimeout(600); await shot('07-menu');
  await p.keyboard.press('Escape');
  await go('/train');
  await p.getByRole('button', { name: 'Start', exact: true }).click(); await p.waitForTimeout(2500);
  const id = p.url().split('/').pop();
  await tweak(`const w=d.workouts[a]; w.waiting=false; w.clockOn=true; w.elapsedMs=18*60000+23000; w.runningSince=Date.now(); let n=0; for (const b of w.blocks) for (const e of b.exercises) for (const s of e.sets) if (n++<3) s.done=true;`, id);
  await p.locator('.sec-card.is-current .sec-toggle').first().click().catch(() => {}); await p.waitForTimeout(500);
  await shot('08-live');
  // A fresh visit for the last few, so no live workout is left running.
  const p2 = await (await b.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 2 })).newPage();
  await p2.goto(B + '/welcome', { waitUntil: 'networkidle', timeout: 180000 }); await p2.waitForTimeout(1500);
  await p2.getByText('Just looking?').click(); await p2.waitForTimeout(2500);
  p = p2;
  await go('/journal'); await shot('09-journal');
  await go('/progress'); await shot('10-activity');
  await go('/profile'); await shot('11-settings');
  await go('/gidd'); await shot('12-gidd');
  await b.close();
})();
