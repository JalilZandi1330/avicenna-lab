const test = require('node:test');
const assert = require('node:assert/strict');
const math = require('../assets/safe-math.js');

test('supports standard operations and implicit multiplication', () => {
  assert.equal(math.evaluate('2x + 1', 3), 7);
  assert.equal(math.evaluate('xx - 4', 3), 5);
  assert.equal(math.evaluate('x(x+1)', 2), 6);
  assert.equal(math.evaluate('(x+1)(x-1)', 3), 8);
  assert.equal(math.evaluate('2sin(pi/2)', 0), 2);
});

test('uses mathematical unary-minus precedence and right-associative powers', () => {
  assert.equal(math.evaluate('-x^2', 3), -9);
  assert.equal(math.evaluate('2^3^2', 0), 512);
  assert.equal(math.evaluate('2^-2', 0), 0.25);
});

test('supports roots, absolute values, Persian digits and constants', () => {
  assert.equal(math.evaluate('√x', 9), 3);
  assert.equal(math.evaluate('|x|', -4), 4);
  assert.equal(math.evaluate('۲x+۱', 3), 7);
  assert.ok(Math.abs(math.evaluate('cos(pi)', 0) + 1) < 1e-12);
});

test('rejects invalid input and unsafe JavaScript without executing it', () => {
  global.__avicennaMathSentinel = 0;
  assert.equal(math.evaluate('globalThis.__avicennaMathSentinel = 99', 1), null);
  assert.equal(global.__avicennaMathSentinel, 0);
  assert.equal(math.evaluate('1/0', 1), null);
  assert.equal(math.evaluate('sin(', 1), null);
  assert.equal(math.evaluate('x;alert(1)', 1), null);
  delete global.__avicennaMathSentinel;
});
