/* Avicenna Lab — unified learning-dashboard calculations. */
(function (root) {
  'use strict';

  const CATEGORY_LABELS = Object.freeze({
    english: 'انگلیسی',
    verbs: 'افعال بی‌قاعده',
    persian: 'فارسی',
    arabic: 'عربی'
  });

  function objectOrEmpty(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }

  function countValues(record, predicate) {
    return Object.values(objectOrEmpty(record)).filter(predicate).length;
  }

  function summarize(input) {
    const data = input || {};
    const now = data.now instanceof Date ? data.now : new Date(data.now || Date.now());
    const memory = objectOrEmpty(data.memory);
    const stats = objectOrEmpty(data.stats);
    const plan = objectOrEmpty(data.plan);
    const scheduler = data.scheduler || root.AvicennaReviewScheduler;
    const review = scheduler
      ? scheduler.summarize(memory.reviewSchedule, now)
      : { scheduled: 0, dueNow: 0, dueToday: 0, overdue: 0, lapses: 0, nextDueAt: null, weakCategories: {} };

    const learned = countValues(memory.learned, (value) => value === true);
    const difficult = countValues(memory.wordStatus, (value) => value === 'again' || value === 'hold');
    const planDone = countValues(plan, (value) => value === true);
    const planTotal = Math.max(30, Object.keys(plan).length);
    const isTodayStats = stats.date === now.toDateString();
    const todayMinutes = isTodayStats ? Math.max(0, Math.floor(Number(stats.minutes) || 0)) : 0;
    const todaySessions = isTodayStats ? Math.max(0, Math.floor(Number(stats.sessions) || 0)) : 0;
    const goalMinutes = Math.min(600, Math.max(5, Math.floor(Number(data.goalMinutes) || 50)));
    const weakCategories = Object.entries(review.weakCategories || {})
      .map(([category, score]) => ({ category, label: CATEGORY_LABELS[category] || category, score }))
      .sort((a, b) => b.score - a.score);

    const recommendations = [];
    if (review.overdue > 0) {
      recommendations.push({
        title: 'مرورهای عقب‌افتاده را جمع کن',
        text: review.overdue + ' کارت از موعد مرورشان گذشته است؛ از همین‌ها شروع کن.',
        href: 'leitner-glia.html',
        action: 'شروع مرور'
      });
    } else if (review.dueNow > 0) {
      recommendations.push({
        title: 'مرور امروز آماده است',
        text: review.dueNow + ' کارت الان سررسید شده‌اند.',
        href: 'leitner-glia.html',
        action: 'شروع مرور'
      });
    }
    if (difficult > 0) {
      recommendations.push({
        title: 'روی کارت‌های دشوار تمرکز کن',
        text: difficult + ' کارت در وضعیت دشوار یا نیازمند تکرار هستند.',
        href: 'leitner-glia.html',
        action: 'دیدن لایتنر'
      });
    }
    if (planDone < planTotal) {
      recommendations.push({
        title: 'برنامه مطالعه را جلو ببر',
        text: 'تا امروز ' + planDone + ' روز از ' + planTotal + ' روز برنامه کامل شده است.',
        href: 'general-plan.html',
        action: 'دیدن برنامه'
      });
    }
    if (todayMinutes < goalMinutes) {
      recommendations.push({
        title: 'هدف مطالعه امروز',
        text: (goalMinutes - todayMinutes) + ' دقیقه تا هدف روزانه‌ات مانده است.',
        href: 'index.html',
        action: 'شروع مطالعه'
      });
    }
    if (recommendations.length === 0) {
      recommendations.push({
        title: 'همه‌چیز مرتب است',
        text: 'مرور سررسیدشده‌ای نداری و هدف امروز هم کامل شده است.',
        href: 'periodic-table.html',
        action: 'مرور جدول تناوبی'
      });
    }

    return {
      streak: Math.max(0, Math.floor(Number(memory.streak) || 0)),
      learned,
      difficult,
      review,
      planDone,
      planTotal,
      planPercent: Math.round(planDone / planTotal * 100),
      todayMinutes,
      todaySessions,
      goalMinutes,
      goalPercent: Math.min(100, Math.round(todayMinutes / goalMinutes * 100)),
      weakCategories,
      recommendations
    };
  }

  const api = Object.freeze({ CATEGORY_LABELS, summarize });
  root.AvicennaDashboardData = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
