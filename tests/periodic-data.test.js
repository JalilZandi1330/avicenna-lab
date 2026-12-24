const test = require('node:test');
const assert = require('node:assert/strict');
require('../assets/periodic-data.js');
const elements = global.AvicennaPeriodicElements;

test('contains exactly 118 unique elements', () => {
  assert.equal(elements.length, 118);
  assert.equal(new Set(elements.map((e) => e.z)).size, 118);
  assert.equal(new Set(elements.map((e) => e.sym)).size, 118);
  assert.deepEqual(elements.map((e) => e.z), Array.from({ length: 118 }, (_, i) => i + 1));
});

test('every element has the fields used by the UI and a unique display position', () => {
  for (const element of elements) {
    assert.ok(element.sym && element.fa && element.en && element.type && element.cat);
    assert.ok(Number.isFinite(element.mass) && element.mass > 0);
    assert.ok(Number.isInteger(element.row) && element.row >= 1 && element.row <= 9);
    assert.ok(Number.isInteger(element.col) && element.col >= 1 && element.col <= 18);
  }
  assert.equal(new Set(elements.map((e) => `${e.row}-${e.col}`)).size, 118);
});

test('lanthanides and actinides are placed in dedicated rows', () => {
  assert.equal(elements.find((e) => e.z === 58).row, 8);
  assert.equal(elements.find((e) => e.z === 71).row, 8);
  assert.equal(elements.find((e) => e.z === 90).row, 9);
  assert.equal(elements.find((e) => e.z === 103).row, 9);
});
