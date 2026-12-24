/* Avicenna Lab — shared, guarded browser storage helpers. */
(function (root) {
  'use strict';

  function defaultStorage() {
    try { return root.localStorage || null; }
    catch (_) { return null; }
  }

  function resolve(storage) {
    return storage || defaultStorage();
  }

  function get(key, fallback, storage) {
    const target = resolve(storage);
    if (!target) return fallback === undefined ? null : fallback;
    try {
      const value = target.getItem(key);
      return value === null ? (fallback === undefined ? null : fallback) : value;
    } catch (_) {
      return fallback === undefined ? null : fallback;
    }
  }

  function set(key, value, storage) {
    const target = resolve(storage);
    if (!target) return false;
    try {
      target.setItem(key, String(value));
      return true;
    } catch (error) {
      if (root.console) root.console.warn('Avicenna Lab progress could not be saved:', error);
      return false;
    }
  }

  function remove(key, storage) {
    const target = resolve(storage);
    if (!target) return false;
    try {
      target.removeItem(key);
      return true;
    } catch (error) {
      if (root.console) root.console.warn('Avicenna Lab data could not be removed:', error);
      return false;
    }
  }

  function getJSON(key, fallback, storage) {
    const raw = get(key, null, storage);
    if (raw === null) return fallback;
    try {
      const value = JSON.parse(raw);
      return value === null || value === undefined ? fallback : value;
    } catch (_) {
      return fallback;
    }
  }

  function setJSON(key, value, storage) {
    try { return set(key, JSON.stringify(value), storage); }
    catch (_) { return false; }
  }

  const api = Object.freeze({ get, set, remove, getJSON, setJSON });
  root.AvicennaStorage = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
