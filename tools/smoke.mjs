import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: process.env.SOFTWARE_GL
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : [],
});
const errors = [];
const url = pathToFileURL(resolve('dist/index.html')).href;
const capture = !!process.env.CAPTURE;
if (capture) await mkdir('test-results', { recursive: true });
async function check(page, name) {
  console.log('Reached ' + name);
  if (capture)
    await page.screenshot({
      path: 'test-results/' + name + '.jpg',
      quality: 92,
      timeout: 60000,
    });
}
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning')
      console.log(msg.type(), msg.text().slice(0, 320));
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 160));
  });
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()))
      errors.push('Network request from offline build');
  });
  const click = (key) =>
    page
      .locator('[data-action="' + key + '"]:visible')
      .first()
      .click();
  const key = (code) => page.keyboard.press(code);
  const visible = (selector) =>
    page.locator(selector).first().waitFor({ state: 'visible' });
  const save = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('ashen.chronicle.1')));
  await page.goto(url);
  await visible('.home');
  await page.waitForTimeout(1100);
  await check(page, 'title');
  await click('options');
  await page.locator('[data-key="quality"]').selectOption('low');
  await click('back');
  await click('new');
  await click('mode-story');
  await click('start');
  await visible('.health');
  await check(page, 'journey');
  assert.equal((await save()).mode, 'story');
  await key('m');
  await visible('.atlas');
  await click('pin-0-chest-0');
  await click('resume');
  await key('i');
  await visible('.ar-book');
  await check(page, 'inventory');
  await key('Escape');
  await visible('.health');
  await page.keyboard.down('w');
  await page.waitForFunction(
    () => document.querySelector('.tag:not([hidden])') !== null,
  );
  await page.keyboard.up('w');
  await key('f');
  await key('q');
  await page.keyboard.down('j');
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('ashen.chronicle.1')).kills.length > 0,
  );
  await page.keyboard.up('j');
  await check(page, 'first-victory');
  await key('Escape');
  await visible('.dialog');
  await click('stats');
  await click('honors');
  await visible('.honor');
  await click('back');
  await click('back');
  await click('leave');
  await visible('.home');
  const after = await save();
  assert.ok(after.location.z < 17);
  assert.ok(after.records.slain > 0);
  await page.reload();
  await click('continue');
  await visible('.health');
  assert.deepEqual((await save()).kills, after.kills);
  await key('Escape');
  await click('leave');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1500);
  await check(page, 'portrait');
  const size = await page.locator('.home nav').boundingBox();
  assert.ok(
    size.x >= 0 && size.x + size.width <= 390 && size.y + size.height <= 844,
  );
  await click('continue');
  await visible('.health');
  await check(page, 'portrait-game');
  assert.deepEqual(errors, []);
  console.log('Offline smoke test complete');
} finally {
  await browser.close();
}
