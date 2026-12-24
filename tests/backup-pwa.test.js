const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const backup = require('../assets/backup.js');

const root = path.resolve(__dirname, '..');

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    key(index) { return [...data.keys()][index] ?? null; },
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
    dump() { return Object.fromEntries(data); }
  };
}

test('exports only Avicenna Lab progress keys in a versioned backup', () => {
  const storage = fakeStorage({
    lt_memory: '{"learned":{"sign":true}}',
    lt_theme: 'dark',
    avicenna_study_stats: '{"sessions":3}',
    'zedone-mehr-v3-progress': '{"day-1":true}',
    unrelated_key: 'must not be exported'
  });
  const exported = backup.createBackup(storage, new Date('2026-12-24T00:00:00Z'));
  assert.equal(exported.format, 'avicenna-lab-backup');
  assert.equal(exported.version, 1);
  assert.equal(exported.exportedAt, '2026-12-24T00:00:00.000Z');
  assert.deepEqual(Object.keys(exported.entries).sort(), [
    'avicenna_study_stats',
    'lt_memory',
    'lt_theme',
    'zedone-mehr-v3-progress'
  ]);
});

test('merge restore preserves unrelated current progress and merges JSON objects', () => {
  const storage = fakeStorage({
    lt_memory: '{"learned":{"old":true},"streak":2}',
    lt_sound: '1'
  });
  const result = backup.applyBackup(storage, {
    format: 'avicenna-lab-backup',
    version: 1,
    entries: {
      lt_memory: '{"learned":{"new":true},"streak":5}',
      avicenna_study_stats: '{"sessions":4}'
    }
  }, 'merge');
  assert.equal(result.restored, 2);
  assert.equal(storage.getItem('lt_sound'), '1');
  assert.deepEqual(JSON.parse(storage.getItem('lt_memory')), {
    learned: { new: true },
    streak: 5
  });
});

test('replace restore removes progress keys absent from the backup', () => {
  const storage = fakeStorage({
    lt_memory: '{"streak":9}',
    lt_theme: 'light',
    unrelated_key: 'keep me'
  });
  const result = backup.applyBackup(storage, {
    format: 'avicenna-lab-backup',
    version: 1,
    entries: { lt_memory: '{"streak":1}' }
  }, 'replace');
  assert.equal(result.removed, 1);
  assert.equal(storage.getItem('lt_theme'), null);
  assert.equal(storage.getItem('unrelated_key'), 'keep me');
});

test('legacy Leitner backups remain importable and invalid files are rejected', () => {
  const parsed = backup.parseBackup(JSON.stringify({
    learned: { sign: true },
    wordStatus: {},
    streak: 7,
    lastVisit: '2026-12-24'
  }));
  assert.equal(parsed.legacy, true);
  assert.deepEqual(JSON.parse(parsed.entries.lt_memory), {
    learned: { sign: true },
    wordStatus: {},
    streak: 7,
    lastVisit: '2026-12-24'
  });
  assert.throws(() => backup.parseBackup('{"format":"other","version":1,"entries":{}}'));
  assert.throws(() => backup.parseBackup('not json'));
});

test('manifest is installable-shaped and every page loads the shared shell', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './index.html');
  assert.ok(manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), `missing icon: ${icon.src}`);
  }
  for (const page of ['index.html', 'general-plan.html', 'leitner-glia.html', 'periodic-table.html', 'offline.html']) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.match(html, /rel="manifest" href="manifest\.webmanifest"/, `${page} should link the manifest`);
    assert.match(html, /src="assets\/backup\.js"/, `${page} should load backup support`);
    assert.match(html, /src="assets\/app-shell\.js"/, `${page} should load the app shell`);
  }
});

test('service worker precaches only files that exist and skips live APIs', () => {
  const source = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
  const coreBlock = source.match(/const CORE_ASSETS = \[([\s\S]*?)\];/)[1];
  const assets = [...coreBlock.matchAll(/'\.\/([^']*)'/g)].map((match) => match[1] || 'index.html');
  assert.ok(assets.length >= 10);
  for (const asset of assets) {
    assert.ok(fs.existsSync(path.join(root, asset)), `service worker precaches missing file: ${asset}`);
  }
  assert.doesNotMatch(source, /pubchem|googletagmanager/i);
  assert.match(source, /request\.mode === 'navigate'/);
  assert.match(source, /offline\.html/);
});
