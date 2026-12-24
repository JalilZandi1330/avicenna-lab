/* Avicenna Lab — versioned backup export/import for browser-local progress. */
(function (root) {
  'use strict';

  const FORMAT = 'avicenna-lab-backup';
  const VERSION = 1;
  const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
  const KEY_PATTERN = /^(?:lt_|avicenna_|zedone-)[A-Za-z0-9_-]+$/;
  const KNOWN_KEYS = Object.freeze([
    'lt_memory',
    'lt_theme',
    'lt_sound',
    'lt_speed',
    'lt_cardDelay',
    'avicenna_study_stats',
    'zedone-mehr-v3-progress'
  ]);

  function isBackupKey(key) {
    return typeof key === 'string' && KEY_PATTERN.test(key);
  }

  function storageKeys(storage) {
    const keys = [];
    if (!storage) return keys;
    if (typeof storage.length === 'number' && typeof storage.key === 'function') {
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        if (isBackupKey(key)) keys.push(key);
      }
    } else if (typeof storage === 'object') {
      for (const key of Object.keys(storage)) {
        if (isBackupKey(key)) keys.push(key);
      }
    }
    return [...new Set(keys)].sort();
  }

  function readValue(storage, key) {
    if (storage && typeof storage.getItem === 'function') return storage.getItem(key);
    return storage ? storage[key] : null;
  }

  function writeValue(storage, key, value) {
    if (storage && typeof storage.setItem === 'function') storage.setItem(key, value);
    else storage[key] = value;
  }

  function removeValue(storage, key) {
    if (storage && typeof storage.removeItem === 'function') storage.removeItem(key);
    else delete storage[key];
  }

  function collect(storage) {
    const entries = {};
    for (const key of storageKeys(storage)) {
      const value = readValue(storage, key);
      if (typeof value === 'string') entries[key] = value;
    }
    return entries;
  }

  function createBackup(storage, now) {
    const exportedAt = (now instanceof Date ? now : new Date()).toISOString();
    return {
      format: FORMAT,
      version: VERSION,
      exportedAt,
      entries: collect(storage)
    };
  }

  function validateEntries(entries) {
    if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
      throw new Error('ساختار فایل پشتیبان معتبر نیست.');
    }
    const clean = {};
    for (const [key, value] of Object.entries(entries)) {
      if (!isBackupKey(key)) continue;
      if (typeof value !== 'string') {
        throw new Error('یکی از مقادیر فایل پشتیبان معتبر نیست.');
      }
      clean[key] = value;
    }
    if (Object.keys(clean).length === 0) {
      throw new Error('در فایل پشتیبان داده قابل بازیابی پیدا نشد.');
    }
    return clean;
  }

  function legacyLeitnerBackup(data) {
    const hasLeitnerData = data && typeof data === 'object' && !Array.isArray(data) &&
      ('learned' in data || 'wordStatus' in data || 'streak' in data || 'lastVisit' in data);
    if (!hasLeitnerData) return null;
    const memory = {};
    if (data.learned && typeof data.learned === 'object') memory.learned = data.learned;
    if (data.wordStatus && typeof data.wordStatus === 'object') memory.wordStatus = data.wordStatus;
    if (typeof data.streak === 'number') memory.streak = data.streak;
    if (data.lastVisit) memory.lastVisit = data.lastVisit;
    return {
      format: FORMAT,
      version: VERSION,
      exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null,
      entries: { lt_memory: JSON.stringify(memory) },
      legacy: true
    };
  }

  function parseBackup(input) {
    let data = input;
    if (typeof input === 'string') {
      if (new Blob([input]).size > MAX_BACKUP_BYTES) {
        throw new Error('حجم فایل پشتیبان بیش از حد مجاز است.');
      }
      try { data = JSON.parse(input); }
      catch (_) { throw new Error('فایل پشتیبان JSON معتبر نیست.'); }
    }
    const legacy = legacyLeitnerBackup(data);
    if (legacy) return legacy;
    if (!data || data.format !== FORMAT || data.version !== VERSION) {
      throw new Error('این فایل، پشتیبان معتبر آزمایشگاه ابن‌سینا نیست.');
    }
    return {
      format: FORMAT,
      version: VERSION,
      exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null,
      entries: validateEntries(data.entries)
    };
  }

  function mergeJsonValues(existingValue, incomingValue) {
    try {
      const existing = JSON.parse(existingValue);
      const incoming = JSON.parse(incomingValue);
      if (existing && incoming && typeof existing === 'object' && typeof incoming === 'object' &&
          !Array.isArray(existing) && !Array.isArray(incoming)) {
        return JSON.stringify({ ...existing, ...incoming });
      }
    } catch (_) { /* Non-JSON values are replaced by the incoming value. */ }
    return incomingValue;
  }

  function applyBackup(storage, backup, mode) {
    if (!storage) throw new Error('ذخیره‌سازی مرورگر در دسترس نیست.');
    const parsed = parseBackup(backup);
    const restoreMode = mode === 'replace' ? 'replace' : 'merge';
    const existingKeys = storageKeys(storage);
    let removed = 0;

    if (restoreMode === 'replace') {
      for (const key of existingKeys) {
        if (!(key in parsed.entries)) {
          removeValue(storage, key);
          removed += 1;
        }
      }
    }

    let restored = 0;
    for (const [key, value] of Object.entries(parsed.entries)) {
      const existing = readValue(storage, key);
      const next = restoreMode === 'merge' && typeof existing === 'string'
        ? mergeJsonValues(existing, value)
        : value;
      writeValue(storage, key, next);
      restored += 1;
    }
    return { restored, removed, mode: restoreMode, exportedAt: parsed.exportedAt };
  }

  const api = Object.freeze({
    FORMAT,
    VERSION,
    MAX_BACKUP_BYTES,
    KNOWN_KEYS,
    isBackupKey,
    collect,
    createBackup,
    parseBackup,
    applyBackup
  });
  root.AvicennaBackup = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
