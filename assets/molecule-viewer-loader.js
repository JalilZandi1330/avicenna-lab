/* Lazy-load 3Dmol only when the compounds view is opened. */
(function (root) {
  'use strict';

  const SCRIPT_URL = 'https://cdnjs.cloudflare.com/ajax/libs/3Dmol/2.4.2/3Dmol-min.js';
  let pending = null;

  function load() {
    if (root.$3Dmol) return Promise.resolve(root.$3Dmol);
    if (pending) return pending;
    pending = new Promise(function (resolve, reject) {
      const script = root.document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = function () {
        if (root.$3Dmol) resolve(root.$3Dmol);
        else reject(new Error('نمایشگر سه‌بعدی بارگذاری نشد.'));
      };
      script.onerror = function () {
        pending = null;
        script.remove();
        reject(new Error('برای نمایش سه‌بعدی مولکول، اتصال اینترنت لازم است.'));
      };
      root.document.head.appendChild(script);
    });
    return pending;
  }

  const api = Object.freeze({ SCRIPT_URL, load });
  root.AvicennaMoleculeViewer = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
