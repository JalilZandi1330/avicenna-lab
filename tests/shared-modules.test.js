const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const storage = require('../assets/storage.js');
const moleculeViewer = require('../assets/molecule-viewer-loader.js');

const root = path.resolve(__dirname, '..');

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key)
  };
}

test('shared storage handles values, JSON and corrupt data safely', () => {
  const target = fakeStorage({ broken: '{not-json' });
  assert.equal(storage.get('missing', 'fallback', target), 'fallback');
  assert.equal(storage.set('lt_theme', 'dark', target), true);
  assert.equal(storage.get('lt_theme', null, target), 'dark');
  assert.equal(storage.setJSON('lt_memory', { streak: 3 }, target), true);
  assert.deepEqual(storage.getJSON('lt_memory', null, target), { streak: 3 });
  assert.deepEqual(storage.getJSON('broken', { safe: true }, target), { safe: true });
  assert.equal(storage.remove('lt_theme', target), true);
  assert.equal(storage.get('lt_theme', null, target), null);
});

test('shared storage reports unavailable storage instead of throwing', () => {
  const blocked = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); }
  };
  assert.equal(storage.get('x', 'fallback', blocked), 'fallback');
  assert.equal(storage.set('x', 'y', blocked), false);
  assert.equal(storage.remove('x', blocked), false);
});

test('animation fallback completes timelines without GSAP', () => {
  const source = fs.readFileSync(path.join(root, 'assets/animation-fallback.js'), 'utf8');
  const element = { nodeType: 1, style: {} };
  const sandbox = {
    console,
    document: { querySelectorAll: () => [element] }
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(source, sandbox);
  assert.equal(sandbox.gsap.isAvicennaFallback, true);
  let completed = false;
  sandbox.gsap.timeline()
    .set(element, { opacity: 0, y: 20 })
    .to(element, { opacity: 1, y: 0, onComplete: () => { completed = true; } });
  assert.equal(element.style.opacity, '1');
  assert.equal(completed, true);
});

test('3Dmol is lazy-loaded instead of blocking the main page head', () => {
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.doesNotMatch(index, /<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/3Dmol/);
  assert.match(index, /assets\/molecule-viewer-loader\.js/);
  assert.match(moleculeViewer.SCRIPT_URL, /3Dmol-min\.js$/);
});

test('pages use shared storage and animation fallback modules', () => {
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const leitner = fs.readFileSync(path.join(root, 'leitner-glia.html'), 'utf8');
  const plan = fs.readFileSync(path.join(root, 'general-plan.html'), 'utf8');
  for (const page of [index, leitner, plan]) {
    assert.match(page, /assets\/storage\.js/);
    assert.doesNotMatch(page, /localStorage\.(?:getItem|setItem|removeItem)/);
  }
  assert.match(index, /assets\/animation-fallback\.js/);
  assert.match(leitner, /assets\/animation-fallback\.js/);
});
