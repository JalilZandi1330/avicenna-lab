const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const pages = ['index.html', 'general-plan.html', 'leitner-glia.html', 'periodic-table.html', 'dashboard.html'];

test('all local script assets referenced by HTML pages exist', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const refs = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)];
    for (const match of refs) {
      const src = match[1];
      if (/^(?:https?:)?\/\//i.test(src) || src.startsWith('data:')) continue;
      const clean = src.split(/[?#]/, 1)[0];
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(page), clean)), `${page} references missing asset: ${src}`);
    }
  }
});

test('inline scripts in each page parse together without duplicate global declarations', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const scripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script\s*>/gi)]
      .map((match) => match[1]).filter((source) => source.trim());
    assert.ok(scripts.length > 0, `${page} should contain inline application code`);
    assert.doesNotThrow(() => new vm.Script(scripts.join('\n;\n'), { filename: page }), `${page} inline scripts should parse`);
  }
});

test('dangerous dynamic JavaScript execution is absent from application code', () => {
  const files = [
    'index.html', 'general-plan.html', 'leitner-glia.html', 'periodic-table.html', 'dashboard.html', 'offline.html',
    ...fs.readdirSync(path.join(root, 'assets')).filter((name) => name.endsWith('.js')).map((name) => `assets/${name}`)
  ];
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(source, /\bnew\s+Function\s*\(|\beval\s*\(/, `${file} should not dynamically execute user input`);
  }
});

test('HTML pages do not contain duplicate static element IDs', () => {
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const ids = [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map((match) => match[1]);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    assert.deepEqual([...new Set(duplicates)], [], `${page} should not repeat element IDs`);
  }
});
