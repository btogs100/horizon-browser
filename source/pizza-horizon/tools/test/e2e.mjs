// Plays the whole loop in a real browser: new game, race, credits, market, prize wheel, save, reload, export, import.
// Everything is clicked and typed like a player would; only the steering during the race comes from the game's own autopilot.
// Usage: npm run dev, then: node tools/test/e2e.mjs [url]      Needs Playwright (npm i -D playwright && npx playwright install chromium).
import fs from 'node:fs';
import assert from 'node:assert/strict';
const { chromium, firefox } = await import(process.env.PLAYWRIGHT || 'playwright');
const url = process.argv[2] || 'http://localhost:5180/';
const shots = process.env.SHOTS; // folder for screenshots
const kind = process.env.BROWSER === 'firefox' ? firefox : chromium;
const browser = await kind.launch({
  executablePath: process.env.CHROME || undefined,
  args: process.env.SOFTWARE_GL
    ? [
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--no-sandbox',
        '--disable-background-networking',
      ]
    : [],
});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack || e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !/accounts\.google|favicon/.test(m.text() + (m.location()?.url || ''))) errors.push(m.text());
});
let n = 0;
const step = async (name, fn) => {
  const t = Date.now();
  await fn();
  if (shots) await page.screenshot({ path: `${shots}/${String(++n).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80 });
  console.log(`ok  ${name}  (${((Date.now() - t) / 1000).toFixed(1)} s)`);
};
const state = (s, timeout = 90000) => page.waitForFunction((q) => window.__pizza?.state === q, s, { timeout, polling: 200 });
const P = () =>
  page.evaluate(() => {
    const g = window.__pizza,
      p = g.p;
    return {
      credits: p.credits,
      xp: p.xp,
      cars: p.cars.map((c) => c.id + ':' + c.uid),
      races: p.stats.races,
      spins: p.stats.spins,
      bought: p.stats.bought,
      results: p.results,
      found: p.found,
      parts: p.parts,
      cosmetics: p.cosmetics,
      name: p.name,
    };
  });
const tab = (name) => page.getByRole('tab', { name }).first().click();

await step('the title screen appears', async () => {
  await page.goto(url);
  await page.waitForFunction(() => window.__pizza?.last > 0, null, { timeout: 180000, polling: 250 });
  await page.getByText('Start driving').first().waitFor();
});
if (process.env.SOFTWARE_GL)
  await page.evaluate(() => {
    const g = window.__pizza;
    g.settings.gfx.autoScale = false;
    g.settings.gfx.custom = { res: 0.4, density: 0.3, traffic: 4, peds: 6, shadowFar: 40 };
    g.applySettings('gfx');
  });
await step('start: choose a car and a name', async () => {
  await page.keyboard.press('Enter');
  await state('pick');
  await page.getByRole('radio', { name: /Onsen Sprout RX/ }).click();
  await page.getByLabel('Driver name').fill('Tester');
  await page.getByRole('button', { name: 'Take the keys' }).click();
  await state('dialog'); // the story, told once
  await page.getByRole('heading', { name: 'The Last Slice' }).waitFor();
  await page.getByRole('button', { name: 'Start driving' }).click();
  await state('free');
});
const a = await P();
assert.equal(a.name, 'Tester');
assert.equal(a.cars.length, 1);
assert.match(a.cars[0], /^sprout:/);
await step('drive with the keyboard', async () => {
  const v = () => page.evaluate(() => window.__pizza.me());
  const p0 = await v();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(3500);
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyD');
  await page.keyboard.up('KeyW');
  const p1 = await v();
  assert.ok(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 3, 'the car moved');
  assert.ok(Math.abs(p1.yaw - p0.yaw) > 0.002, 'the car turned');
});
await step('open the fair and start an event', async () => {
  await page.keyboard.press('Escape');
  await state('hub');
  await page
    .getByRole('button', { name: /^Long Table Run/ })
    .last()
    .click();
  await page.getByRole('button', { name: 'Start event' }).click();
  await state('race');
});
await step('drive the event', async () => {
  await page.evaluate(() => window.__pizza.autopilot());
  await state('results', 600000);
  await page.evaluate(() => window.__pizza.autopilot(false));
});
const b = await P();
assert.equal(b.races, 1);
assert.ok(b.credits > a.credits, 'the event paid credits');
assert.ok(b.xp > a.xp);
assert.ok(b.results.longtable.best > 40);
console.log(
  `    place ${b.results.longtable.place}, ${b.results.longtable.best.toFixed(1)} s, credits ${a.credits} -> ${b.credits}`,
);
await step('back to the open world', async () => {
  await page.getByRole('button', { name: 'Continue' }).click();
  await state('free');
});
let paid = 0,
  m;
await step('buy a car on the market', async () => {
  await page.waitForTimeout(3000); // the finish is next to a landmark, and finding that pays as well
  await page.keyboard.press('Escape');
  await state('hub');
  m = await P();
  await tab('Swap meet');
  await page.getByRole('radio', { name: 'Cheapest' }).click();
  const lots = page.getByRole('option');
  for (let i = 0; i < (await lots.count()); i++) {
    await lots.nth(i).click();
    const buy = page.getByRole('button', { name: /^Buy now for/ });
    if ((await buy.count()) && (await buy.isEnabled())) {
      paid = +(await buy.innerText()).replace(/\D/g, '');
      await buy.click();
      await page.getByRole('button', { name: 'Buy it' }).click();
      break;
    }
  }
  await page.waitForFunction(() => window.__pizza.p.cars.length === 2, null, { timeout: 8000 });
});
const c = await P();
assert.ok(paid > 0);
assert.equal(c.credits, m.credits - paid, 'exactly the price was charged');
assert.equal(c.bought, 1);
console.log(`    ${c.cars[1].split(':')[0]} for ${paid}, credits ${c.credits}`);
await step('spin the wheel for free', async () => {
  await tab(/^Slice of Luck/);
  assert.ok(await page.getByText('What are the odds?').isVisible());
  await page.getByRole('button', { name: 'Spin for free' }).click();
  await page.waitForFunction(() => window.__pizza.p.stats.spins === 1 && !window.__pizza.ui.hub.wheel.busy, null, {
    timeout: 60000,
  });
  assert.ok(await page.getByRole('button', { name: 'Free spin used' }).isDisabled());
});
const d = await P();
const won =
  d.credits - c.credits || d.xp - c.xp || d.cars.length - c.cars.length || Object.keys(d.parts).length || d.cosmetics.length;
assert.ok(won, 'the wheel gave something');
let file;
await step('export the save file', async () => {
  await tab('Settings');
  await page.getByRole('tab', { name: 'Save file' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export to a file' }).click()]);
  file = await dl.path();
  const o = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(o.profile.credits, d.credits);
});
await step('save, reload the page and continue', async () => {
  await page.getByRole('button', { name: 'Drive', exact: true }).click();
  await state('free');
  await page.reload();
  await page.waitForFunction(() => window.__pizza?.last > 0, null, { timeout: 180000, polling: 250 });
  await page.getByText('Continue', { exact: true }).first().click();
  await state('free');
});
const e = await P();
for (const k of ['credits', 'cars', 'races', 'spins', 'results', 'found', 'parts', 'cosmetics', 'name'])
  assert.deepEqual(e[k], d[k], `${k} survived the reload`);
await step('import the exported file into an empty browser', async () => {
  const c2 = await browser.newContext({ viewport: { width: 1280, height: 720 } }),
    p2 = await c2.newPage();
  await p2.goto(url);
  await p2.waitForFunction(() => window.__pizza?.last > 0, null, { timeout: 180000, polling: 250 });
  await p2.getByText('Import a save file').first().click();
  await p2.setInputFiles('input[type=file]', file);
  await p2.getByText('Continue', { exact: true }).first().waitFor({ timeout: 20000 });
  const q = await p2.evaluate(() => ({ credits: window.__pizza.p.credits, n: window.__pizza.p.cars.length }));
  assert.deepEqual(q, { credits: d.credits, n: d.cars.length });
  await c2.close();
});
assert.deepEqual(errors, [], 'no errors in the console');
console.log('The full loop works.');
await browser.close();
