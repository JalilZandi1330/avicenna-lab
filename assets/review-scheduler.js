/* Avicenna Lab — small spaced-repetition scheduler (SM-2 inspired). */
(function (root) {
  'use strict';

  const DAY_MS = 24 * 60 * 60 * 1000;
  const GRADES = Object.freeze(['again', 'hold', 'good']);

  function finite(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function normalize(previous) {
    const item = previous && typeof previous === 'object' ? previous : {};
    return {
      box: Math.min(5, Math.max(0, Math.floor(finite(item.box, 0)))),
      intervalDays: Math.max(0, finite(item.intervalDays, 0)),
      ease: Math.min(3, Math.max(1.3, finite(item.ease, 2.5))),
      repetitions: Math.max(0, Math.floor(finite(item.repetitions, 0))),
      lapses: Math.max(0, Math.floor(finite(item.lapses, 0))),
      dueAt: typeof item.dueAt === 'string' ? item.dueAt : null,
      lastReviewedAt: typeof item.lastReviewedAt === 'string' ? item.lastReviewedAt : null,
      lastGrade: GRADES.includes(item.lastGrade) ? item.lastGrade : null,
      category: typeof item.category === 'string' ? item.category : null
    };
  }

  function schedule(previous, grade, now, category) {
    if (!GRADES.includes(grade)) throw new Error('درجه مرور معتبر نیست.');
    const reviewedAt = now instanceof Date ? now : new Date(now || Date.now());
    const item = normalize(previous);

    if (grade === 'again') {
      item.box = 0;
      item.intervalDays = 0;
      item.ease = Math.max(1.3, item.ease - 0.2);
      item.repetitions = 0;
      item.lapses += 1;
    } else if (grade === 'hold') {
      item.box = Math.min(5, Math.max(1, item.box));
      item.intervalDays = item.intervalDays > 0 ? Math.max(1, Math.round(item.intervalDays * 1.2)) : 1;
      item.ease = Math.max(1.3, item.ease - 0.05);
      item.repetitions += 1;
    } else {
      item.box = Math.min(5, item.box + 1);
      if (item.repetitions === 0) item.intervalDays = 1;
      else if (item.repetitions === 1) item.intervalDays = 3;
      else item.intervalDays = Math.max(4, Math.round(item.intervalDays * item.ease));
      item.ease = Math.min(3, item.ease + 0.05);
      item.repetitions += 1;
    }

    item.lastGrade = grade;
    item.lastReviewedAt = reviewedAt.toISOString();
    item.dueAt = new Date(reviewedAt.getTime() + item.intervalDays * DAY_MS).toISOString();
    if (typeof category === 'string' && category) item.category = category;
    return item;
  }

  function isDue(item, now) {
    const normalized = normalize(item);
    if (!normalized.dueAt) return true;
    const at = now instanceof Date ? now.getTime() : new Date(now || Date.now()).getTime();
    const due = new Date(normalized.dueAt).getTime();
    return !Number.isFinite(due) || due <= at;
  }

  function summarize(scheduleById, now) {
    const at = now instanceof Date ? now : new Date(now || Date.now());
    const startOfToday = new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
    const endOfToday = startOfToday + DAY_MS;
    const summary = {
      scheduled: 0,
      dueNow: 0,
      dueToday: 0,
      overdue: 0,
      lapses: 0,
      nextDueAt: null,
      weakCategories: {}
    };
    if (!scheduleById || typeof scheduleById !== 'object') return summary;

    for (const raw of Object.values(scheduleById)) {
      const item = normalize(raw);
      summary.scheduled += 1;
      summary.lapses += item.lapses;
      const due = item.dueAt ? new Date(item.dueAt).getTime() : NaN;
      if (!Number.isFinite(due) || due <= at.getTime()) summary.dueNow += 1;
      if (Number.isFinite(due) && due < startOfToday) summary.overdue += 1;
      if (Number.isFinite(due) && due >= startOfToday && due < endOfToday) summary.dueToday += 1;
      if (Number.isFinite(due) && due > at.getTime() &&
          (!summary.nextDueAt || due < new Date(summary.nextDueAt).getTime())) {
        summary.nextDueAt = item.dueAt;
      }
      if (item.category && (item.lapses > 0 || item.lastGrade === 'again' || item.lastGrade === 'hold')) {
        summary.weakCategories[item.category] =
          (summary.weakCategories[item.category] || 0) + item.lapses + (item.lastGrade === 'again' ? 2 : 1);
      }
    }
    return summary;
  }

  const api = Object.freeze({ GRADES, normalize, schedule, isDue, summarize });
  root.AvicennaReviewScheduler = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
