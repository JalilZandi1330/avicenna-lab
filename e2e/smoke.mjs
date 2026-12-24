import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.md': 'text/markdown; charset=utf-8'
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  const relative = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const file = path.resolve(root, '.' + relative);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    response.writeHead(404).end('Not found');
    return;
  }
  response.writeHead(200, {
    'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(file).pipe(response);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

// Simulate unavailable CDNs/live APIs: core pages must still work.
await page.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.origin === base) await route.continue();
  else await route.abort();
});

try {
  await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#avicenna-backup-button').waitFor();
  await page.evaluate(() => window.switchView('balancer'));
  await page.locator('#chemInput').fill('H2 + O2 -> H2O');
  await page.getByRole('button', { name: 'Balance' }).click();
  assert.match(await page.locator('#chemOutput').innerText(), /2/);

  await page.locator('#avicenna-backup-button').click();
  assert.equal(await page.locator('#avicenna-backup-dialog').evaluate((el) => el.open), true);
  await page.locator('#avicenna-close-backup').click();

  await page.goto(base + '/periodic-table.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#avicenna-backup-button').waitFor();
  assert.ok(await page.locator('#periodicTable > *').count() >= 118);

  await page.goto(base + '/general-plan.html', { waitUntil: 'domcontentloaded' });
  const firstDay = page.locator('input[data-day]').first();
  await firstDay.check();
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('input[data-day]').first().isChecked(), true);

  await page.goto(base + '/leitner-glia.html', { waitUntil: 'domcontentloaded' });
  await page.locator('#avicenna-backup-button').waitFor();
  if (await page.locator('#enterBtn').isVisible()) await page.locator('#enterBtn').click();

  await page.goto(base + '/dashboard.html', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    localStorage.setItem('lt_memory', JSON.stringify({
      learned: { a: true }, wordStatus: { a: 'good', b: 'again' }, streak: 4,
      reviewSchedule: { b: { dueAt: '2020-01-01T00:00:00.000Z', lapses: 1, lastGrade: 'again', category: 'verbs' } }
    }));
    localStorage.setItem('avicenna_study_stats', JSON.stringify({ date: new Date().toDateString(), minutes: 25, sessions: 1 }));
    localStorage.setItem('zedone-mehr-v3-progress', JSON.stringify({ 1: true, 2: true }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.match(await page.locator('#dueHint').innerText(), /عقب‌افتاده/);
  assert.match(await page.locator('#weakCategories').innerText(), /افعال بی‌قاعده/);
  assert.match(await page.locator('#recommendations').innerText(), /مرورهای عقب‌افتاده/);

  await page.goto(base + '/index.html', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#avicenna-backup-button').waitFor();
  await context.setOffline(false);

  assert.deepEqual(pageErrors, []);
  console.log('Browser smoke tests passed (including CDN-blocked and offline reload).');
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
