const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const scheduler = require('../assets/review-scheduler.js');
const dashboard = require('../assets/dashboard-data.js');

const root = path.resolve(__dirname, '..');
const now = new Date('2026-12-24T12:00:00.000Z');

test('good reviews grow intervals while again resets and records a lapse', () => {
  const first = scheduler.schedule(null, 'good', now, 'english');
  assert.equal(first.intervalDays, 1);
  assert.equal(first.box, 1);
  const second = scheduler.schedule(first, 'good', now, 'english');
  assert.equal(second.intervalDays, 3);
  const third = scheduler.schedule(second, 'good', now, 'english');
  assert.ok(third.intervalDays >= 7);
  const failed = scheduler.schedule(third, 'again', now, 'english');
  assert.equal(failed.box, 0);
  assert.equal(failed.intervalDays, 0);
  assert.equal(failed.lapses, 1);
  assert.equal(scheduler.isDue(failed, now), true);
});

test('hold keeps a short interval and scheduler summary finds overdue work', () => {
  const held = scheduler.schedule(null, 'hold', now, 'arabic');
  assert.equal(held.intervalDays, 1);
  const summary = scheduler.summarize({
    old: { dueAt: '2026-12-20T00:00:00.000Z', lapses: 2, lastGrade: 'again', category: 'arabic' },
    future: { dueAt: '2026-12-30T00:00:00.000Z', lapses: 0, lastGrade: 'good', category: 'english' }
  }, now);
  assert.equal(summary.dueNow, 1);
  assert.equal(summary.overdue, 1);
  assert.equal(summary.nextDueAt, '2026-12-30T00:00:00.000Z');
  assert.ok(summary.weakCategories.arabic > 0);
});

test('dashboard combines Leitner, plan, study stats and goal', () => {
  const summary = dashboard.summarize({
    now,
    scheduler,
    goalMinutes: 50,
    memory: {
      learned: { a: true, b: true, c: false },
      wordStatus: { a: 'good', b: 'hold', c: 'again' },
      streak: 6,
      reviewSchedule: {
        c: { dueAt: '2026-12-23T00:00:00.000Z', lapses: 1, lastGrade: 'again', category: 'verbs' }
      }
    },
    stats: { date: now.toDateString(), minutes: 25, sessions: 1 },
    plan: { 1: true, 2: true, 3: false }
  });
  assert.equal(summary.learned, 2);
  assert.equal(summary.difficult, 2);
  assert.equal(summary.streak, 6);
  assert.equal(summary.planDone, 2);
  assert.equal(summary.goalPercent, 50);
  assert.equal(summary.weakCategories[0].label, 'افعال بی‌قاعده');
  assert.match(summary.recommendations[0].title, /عقب‌افتاده/);
});

test('dashboard page and Leitner copies are wired to the scheduler', () => {
  const dashboardHtml = fs.readFileSync(path.join(root, 'dashboard.html'), 'utf8');
  assert.match(dashboardHtml, /assets\/review-scheduler\.js/);
  assert.match(dashboardHtml, /assets\/dashboard-data\.js/);
  assert.match(dashboardHtml, /id="recommendations"/);
  for (const page of ['index.html', 'leitner-glia.html']) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.match(html, /assets\/review-scheduler\.js/, `${page} should load scheduler`);
    assert.match(html, /reviewSchedule: state\.reviewSchedule/, `${page} should persist schedule`);
    assert.match(html, /AvicennaReviewScheduler\.schedule/, `${page} should schedule judged cards`);
  }
  const sw = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
  assert.match(sw, /dashboard\.html/);
  assert.match(sw, /review-scheduler\.js/);
  assert.match(sw, /dashboard-data\.js/);
});
