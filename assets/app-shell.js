/* Avicenna Lab — shared PWA registration and backup controls. */
(function () {
  'use strict';

  const LAST_BACKUP_KEY = 'avicenna_last_backup_at';
  let deferredInstallPrompt = null;

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(window.location.protocol)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('service-worker.js', { scope: './' }).catch(function (error) {
        console.warn('Offline support could not be enabled:', error);
      });
    });
  }

  function formatDate(value) {
    if (!value) return 'هنوز پشتیبانی گرفته نشده است.';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'هنوز پشتیبانی گرفته نشده است.';
    return 'آخرین پشتیبان: ' + date.toLocaleString('fa-IR');
  }

  function buildControls() {
    if (document.getElementById('avicenna-backup-button')) return;

    const style = document.createElement('style');
    style.textContent = [
      '#avicenna-backup-button{position:fixed;left:14px;bottom:14px;z-index:9998;border:1px solid rgba(255,255,255,.25);border-radius:999px;background:#0f172a;color:#fff;padding:10px 14px;font:700 13px Vazirmatn,Tahoma,Arial,sans-serif;box-shadow:0 10px 30px rgba(15,23,42,.28);cursor:pointer}',
      '#avicenna-backup-button:focus-visible{outline:3px solid #38bdf8;outline-offset:2px}',
      '#avicenna-backup-dialog{border:0;border-radius:20px;padding:0;max-width:min(440px,calc(100vw - 28px));width:100%;color:#0f172a;font-family:Vazirmatn,Tahoma,Arial,sans-serif;box-shadow:0 24px 70px rgba(15,23,42,.35)}',
      '#avicenna-backup-dialog::backdrop{background:rgba(2,6,23,.62);backdrop-filter:blur(4px)}',
      '.avicenna-backup-body{padding:22px;line-height:1.8}.avicenna-backup-body h2{margin:0 0 6px;font-size:20px}.avicenna-backup-body p{margin:0 0 14px;color:#475569;font-size:14px}',
      '.avicenna-backup-actions{display:grid;gap:10px}.avicenna-backup-actions button{border:1px solid #cbd5e1;border-radius:12px;background:#fff;padding:11px 14px;font:700 14px Vazirmatn,Tahoma,Arial,sans-serif;cursor:pointer;color:#0f172a}',
      '.avicenna-backup-actions button.primary{background:#0f172a;color:#fff;border-color:#0f172a}.avicenna-backup-actions button[hidden]{display:none}',
      '.avicenna-backup-modes{display:grid;gap:8px;margin:0 0 14px;padding:12px;border:1px solid #e2e8f0;border-radius:14px;background:#f8fafc;font-size:14px}',
      '.avicenna-backup-status{margin-top:14px!important;font-size:13px!important}.avicenna-backup-close{margin-top:4px}',
      '@media print{#avicenna-backup-button{display:none!important}}'
    ].join('');
    document.head.appendChild(style);

    const button = document.createElement('button');
    button.id = 'avicenna-backup-button';
    button.type = 'button';
    button.textContent = '💾 پشتیبان و آفلاین';
    button.setAttribute('aria-haspopup', 'dialog');

    const dialog = document.createElement('dialog');
    dialog.id = 'avicenna-backup-dialog';
    dialog.setAttribute('aria-labelledby', 'avicenna-backup-title');
    dialog.innerHTML = [
      '<div class="avicenna-backup-body">',
      '<h2 id="avicenna-backup-title">پشتیبان‌گیری از پیشرفت</h2>',
      '<p>پیشرفت لایتنر، برنامه مطالعه، آمار و تنظیمات در یک فایل JSON ذخیره می‌شود. این فایل را در جای امنی نگه دارید تا روی دستگاه دیگری بازیابی کنید.</p>',
      '<fieldset class="avicenna-backup-modes">',
      '<legend>روش بازیابی</legend>',
      '<label><input type="radio" name="avicenna-restore-mode" value="merge" checked> ادغام با داده فعلی (پیشنهادی)</label>',
      '<label><input type="radio" name="avicenna-restore-mode" value="replace"> جایگزینی کامل داده فعلی</label>',
      '</fieldset>',
      '<div class="avicenna-backup-actions">',
      '<button type="button" class="primary" id="avicenna-export-backup">دانلود فایل پشتیبان</button>',
      '<button type="button" id="avicenna-import-backup">بازیابی از فایل پشتیبان</button>',
      '<button type="button" id="avicenna-open-dashboard">داشبورد یادگیری</button>',
      '<button type="button" id="avicenna-install-app" hidden>نصب برنامه روی دستگاه</button>',
      '<button type="button" class="avicenna-backup-close" id="avicenna-close-backup">بستن</button>',
      '</div>',
      '<input type="file" id="avicenna-backup-file" accept="application/json,.json" hidden>',
      '<p class="avicenna-backup-status" id="avicenna-backup-status" role="status"></p>',
      '</div>'
    ].join('');

    document.body.append(button, dialog);

    const status = dialog.querySelector('#avicenna-backup-status');
    const fileInput = dialog.querySelector('#avicenna-backup-file');
    const installButton = dialog.querySelector('#avicenna-install-app');

    function refreshStatus() {
      let lastBackup = null;
      try { lastBackup = window.localStorage.getItem(LAST_BACKUP_KEY); } catch (_) { /* Storage may be unavailable. */ }
      const offlineReady = 'serviceWorker' in navigator && Boolean(navigator.serviceWorker.controller);
      status.textContent = formatDate(lastBackup) + (offlineReady
        ? ' حالت آفلاین فعال است.'
        : ' پس از نخستین بارگذاری کامل، صفحه‌های اصلی برای استفاده آفلاین آماده می‌شوند.');
    }

    button.addEventListener('click', function () {
      refreshStatus();
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    });
    dialog.querySelector('#avicenna-close-backup').addEventListener('click', function () { dialog.close(); });
    dialog.querySelector('#avicenna-open-dashboard').addEventListener('click', function () { window.location.href = 'dashboard.html'; });

    dialog.querySelector('#avicenna-export-backup').addEventListener('click', function () {
      try {
        const backup = window.AvicennaBackup.createBackup(window.localStorage);
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'avicenna-lab-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        try { window.localStorage.setItem(LAST_BACKUP_KEY, backup.exportedAt); } catch (_) { /* Export already succeeded. */ }
        status.textContent = 'فایل پشتیبان ساخته شد. آن را در جای امنی نگه دارید.';
      } catch (error) {
        status.textContent = error && error.message ? error.message : 'ساخت فایل پشتیبان ممکن نشد.';
      }
    });

    dialog.querySelector('#avicenna-import-backup').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', async function () {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      try {
        if (file.size > window.AvicennaBackup.MAX_BACKUP_BYTES) {
          throw new Error('حجم فایل پشتیبان بیش از حد مجاز است.');
        }
        const backup = window.AvicennaBackup.parseBackup(await file.text());
        const mode = dialog.querySelector('input[name="avicenna-restore-mode"]:checked').value;
        const warning = mode === 'replace'
          ? 'داده فعلی حذف و با فایل پشتیبان جایگزین شود؟'
          : 'داده فایل پشتیبان با پیشرفت فعلی ادغام شود؟';
        if (!window.confirm(warning)) return;
        const result = window.AvicennaBackup.applyBackup(window.localStorage, backup, mode);
        status.textContent = result.restored + ' بخش بازیابی شد. صفحه دوباره بارگذاری می‌شود…';
        window.setTimeout(function () { window.location.reload(); }, 700);
      } catch (error) {
        status.textContent = error && error.message ? error.message : 'بازیابی فایل پشتیبان ممکن نشد.';
      }
    });

    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferredInstallPrompt = event;
      installButton.hidden = false;
    });
    installButton.addEventListener('click', async function () {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      installButton.hidden = true;
    });
    window.addEventListener('appinstalled', function () {
      deferredInstallPrompt = null;
      installButton.hidden = true;
      status.textContent = 'برنامه روی دستگاه نصب شد.';
    });
  }

  registerServiceWorker();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildControls, { once: true });
  } else {
    buildControls();
  }
})();
