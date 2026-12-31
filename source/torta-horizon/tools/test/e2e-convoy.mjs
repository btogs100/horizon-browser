// Two players in two browser windows: one starts a convoy, the other joins it from the list, they meet on the road, race each other to the
// finish, and must see the same result. Then one leaves, comes back with the link, and the other one goes. The windows connect directly, with
// WebRTC; the test brings its own PeerJS server to introduce them.
// Usage: npm run build:single, then: node tools/test/e2e-convoy.mjs      Needs Playwright, see e2e.mjs.
import fs from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
import { PeerServer } from 'peer';
const { chromium, firefox } = await import(process.env.PLAYWRIGHT || 'playwright');
const file = new URL('../../dist-single/index.html', import.meta.url).pathname;
assert.ok(fs.existsSync(file), 'run "npm run build:single" first');
const web = http.createServer((q, r) => {
  if (!/^\/(\?|$)/.test(q.url)) return void r.writeHead(404).end();
  r.writeHead(200, { 'content-type': 'text/html' });
  fs.createReadStream(file).pipe(r);
});
await new Promise((ok) => web.listen(0, '127.0.0.1', ok));
const meet = await new Promise((ok) => PeerServer({ port: 0, host: '127.0.0.1', path: '/' }, ok)),
  peerjs = `http://127.0.0.1:${meet.address().port}/`,
  url = `http://127.0.0.1:${web.address().port}/?peerjs=${encodeURIComponent(peerjs)}`;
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
const errors = [];
let n = 0;
const step = async (name, fn) => {
  const t = Date.now();
  await fn();
  if (shots) {
    n++;
    for (const p of [ana, beto])
      if (!p.isClosed())
        await p.screenshot({ path: `${shots}/c${String(n).padStart(2, '0')}-${p.who}.jpg`, type: 'jpeg', quality: 80 });
  }
  console.log(`ok  ${name}  (${((Date.now() - t) / 1000).toFixed(1)} s)`);
};
/** A window with a new game in it, standing on the road. */
async function player(who, car) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.who = who;
  page.on('pageerror', (e) => errors.push(`${who}: ${e.stack || e}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/accounts\.google|favicon/.test(m.text() + (m.location()?.url || '')))
      errors.push(`${who}: ${m.text()}`);
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__torta?.last > 0, null, { timeout: 180000, polling: 250 });
  if (process.env.SOFTWARE_GL)
    await page.evaluate(() => {
      // pictures take most of a second without a graphics card, and both windows have to keep up with the same race
      window.__torta.settings.gfx.autoScale = false;
      window.__torta.w.engine.render = () => {};
    });
  await page.keyboard.press('Enter');
  await state(page, 'pick');
  await page.getByRole('radio', { name: car }).click();
  await page.getByLabel('Driver name').fill(who);
  await page.getByRole('button', { name: 'Take the keys' }).click();
  await state(page, 'free');
  await page.evaluate(() => {
    window.__torta.p.hints.done = 2;
  });
  return page;
}
const state = (p, s, timeout = 90000) => p.waitForFunction((q) => window.__torta?.state === q, s, { timeout, polling: 100 });
const convoyPage = async (p) => {
  await p.keyboard.press('Escape');
  await state(p, 'hub');
  await p.getByRole('tab', { name: 'Convoy' }).click();
};
const table = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('.results tbody tr')].map((r) => [...r.cells].map((c) => c.innerText.trim()).join(' ')),
  );

let ana, beto;
try {
  console.log(`game on ${url}`);
  ana = await player('Ana', /Kumori Kiri RS/);
  beto = await player('Beto', /Cenzontle 400/);
  const both = (fn, a) => Promise.all([ana, beto].map((p) => p.evaluate(fn, a)));
  let code;
  await step('one player starts a convoy that anybody may join', async () => {
    assert.equal(
      await ana.evaluate(() => performance.getEntriesByType('resource').filter((e) => !e.name.startsWith('data:')).length),
      0,
    );
    await convoyPage(ana);
    await ana.getByRole('switch', { name: 'Open to everyone' }).click();
    await ana.getByRole('button', { name: 'Start a convoy' }).click();
    code = (await ana.getByRole('heading', { name: /^Convoy [a-z]+-\d{3}$/ }).innerText()).split(' ')[1];
  });
  await step('the other looks for open convoys, finds it and joins', async () => {
    await convoyPage(beto);
    await beto.getByRole('button', { name: 'Look for open convoys' }).click();
    await beto.locator('.item', { hasText: code }).getByRole('button', { name: 'Join' }).click();
    await beto.getByRole('heading', { name: `Convoy ${code}` }).waitFor();
    for (const p of [ana, beto]) await p.getByText('2 of 8 drivers').waitFor();
  });
  await step('they see each other on the road, in the same place', async () => {
    for (const p of [ana, beto]) {
      await p.getByRole('button', { name: 'Drive', exact: true }).click();
      await state(p, 'free');
    }
    await ana.waitForTimeout(2500);
    const seen = await both(() => {
      const G = window.__torta,
        other = G.w.sim.cars.find((c) => c.remote);
      return {
        me: [G.w.player.veh.x, G.w.player.veh.z],
        other: other && [other.veh.x, other.veh.z],
        at: G.w.engine.hour,
        sky: G.w.engine.sky.weather,
      };
    });
    for (const [a, b] of [seen, [...seen].reverse()]) {
      assert.ok(a.other, 'the other car is on the road');
      assert.ok(
        Math.hypot(a.other[0] - b.me[0], a.other[1] - b.me[1]) < 0.5,
        `it stands where it should: ${JSON.stringify(seen)}`,
      );
    }
    assert.equal(seen[0].sky, seen[1].sky);
    assert.ok(Math.abs(seen[0].at - seen[1].at) < 0.05, 'the same time of day');
  });
  await step('a quick message arrives', async () => {
    await beto.keyboard.press('t');
    await beto.keyboard.press('1');
    await ana.locator('.toast', { hasText: 'Hello!' }).waitFor({ timeout: 5000 });
  });
  await step('a race is called and answered', async () => {
    await convoyPage(ana);
    await ana.getByRole('radio', { name: /Costera Espuma/ }).click();
    await ana.getByRole('button', { name: 'Call the convoy' }).click();
    await beto.getByText('Ana calls a race').waitFor();
    await beto.keyboard.press('f');
    await Promise.all([state(ana, 'race'), state(beto, 'race')]);
  });
  await step('it starts at the same moment for both', async () => {
    const at = await both(
      () =>
        new Promise((ok) => {
          const G = window.__torta;
          const look = setInterval(() => {
            if (G.race?.state !== 'run') return;
            clearInterval(look);
            G.autopilot();
            ok(Date.now());
          }, 4);
        }),
    );
    assert.ok(Math.abs(at[0] - at[1]) < 80, `${Math.abs(at[0] - at[1])} ms apart`);
  });
  await step('both reach the finish and read the same result', async () => {
    await Promise.all([state(ana, 'results', 300000), state(beto, 'results', 300000)]);
    await Promise.all(
      [ana, beto].map((p) =>
        p.waitForFunction(
          () => ![...document.querySelectorAll('.results tbody tr')].some((r) => /on the road/.test(r.innerText)),
          null,
          { timeout: 90000 },
        ),
      ),
    );
    const [a, b] = await Promise.all([table(ana), table(beto)]);
    assert.equal(a.length, 8, 'two players and six rivals');
    assert.deepEqual(a, b);
    console.log('    ' + a.join('\n    '));
  });
  await step('then back to the road, still together', async () => {
    for (const p of [ana, beto]) await p.getByRole('button', { name: 'Continue' }).click();
    await Promise.all([state(ana, 'free'), state(beto, 'free')]);
    assert.deepEqual(await both(() => window.__torta.convoys.people().map((q) => q.name)), [
      ['Ana', 'Beto'],
      ['Ana', 'Beto'],
    ]);
  });
  let link;
  await step('leaving is noticed', async () => {
    link = await ana.evaluate(() => {
      // the page of this test has no address that friends could use, so the game offers the one of the web version
      const V = window.__torta.convoys,
        u = new URL(location.href);
      u.hash = V.c.code;
      return [V.address(), u.href];
    });
    assert.equal(link[0], null, 'a page with a certificate could not talk to a server without one');
    await convoyPage(beto);
    await beto.getByRole('button', { name: 'Leave the convoy' }).click();
    await ana.locator('.toast', { hasText: 'Beto left the convoy' }).waitFor({ timeout: 5000 });
  });
  await step('the link leads right back into the convoy', async () => {
    await beto.goto('about:blank'); // or only the end of the address would change, and the game would not start again
    await beto.goto(link[1]);
    await beto.waitForFunction(() => window.__torta?.last > 0, null, { timeout: 180000, polling: 250 });
    if (process.env.SOFTWARE_GL) await beto.evaluate(() => (window.__torta.w.engine.render = () => {}));
    await beto.keyboard.press('Enter');
    await beto
      .getByRole('dialog', { name: `Join the convoy ${code}?` })
      .getByRole('button', { name: 'Join' })
      .click();
    await ana.locator('.toast', { hasText: 'Beto joined the convoy' }).waitFor({ timeout: 15000 });
    await state(beto, 'free');
  });
  await step('the one who opened the convoy goes, and it stays open', async () => {
    await ana.close();
    await beto.locator('.toast', { hasText: 'Ana left the convoy' }).waitFor({ timeout: 15000 });
    await beto.waitForFunction(() => window.__torta.convoys.link.group.door?.here, null, { timeout: 15000, polling: 100 });
    assert.equal(await beto.evaluate(() => window.__torta.convoys.c.code), code);
  });
  await step('without a convoy there is no connection', async () => {
    await convoyPage(beto);
    await beto.getByRole('button', { name: 'Leave the convoy' }).click();
    await beto.getByRole('button', { name: 'Start a convoy' }).waitFor();
    assert.equal(await beto.evaluate(() => window.__torta.convoys.link), null);
  });
  assert.deepEqual(errors, []);
  console.log('all good');
} catch (e) {
  if (shots)
    for (const p of [ana, beto])
      if (p && !p.isClosed()) await p.screenshot({ path: `${shots}/failed-${p.who}.jpg`, type: 'jpeg' });
  console.error(e, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  web.close();
  process.exit(); // the PeerJS server has no way to stop
}
