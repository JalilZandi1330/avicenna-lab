/* Minimal GSAP-compatible fallback so offline/CDN failures never block the UI. */
(function (root) {
  'use strict';
  if (root.gsap) return;

  function targetsOf(target) {
    if (!target) return [];
    if (typeof target === 'string') {
      try { return [...root.document.querySelectorAll(target)]; }
      catch (_) { return []; }
    }
    if (Array.isArray(target)) return target.flatMap(targetsOf);
    if (target.nodeType === 1) return [target];
    return [target];
  }

  function applyVars(target, vars) {
    for (const item of targetsOf(target)) {
      if (!item || item.nodeType !== 1 || !vars) continue;
      if (vars.opacity !== undefined) item.style.opacity = String(vars.opacity);
      const transforms = [];
      if (vars.x !== undefined) transforms.push('translateX(' + vars.x + 'px)');
      if (vars.y !== undefined) transforms.push('translateY(' + vars.y + 'px)');
      if (vars.scale !== undefined) transforms.push('scale(' + vars.scale + ')');
      if (vars.rotateY !== undefined) transforms.push('rotateY(' + vars.rotateY + 'deg)');
      if (transforms.length) item.style.transform = transforms.join(' ');
    }
  }

  function finish(vars) {
    if (vars && typeof vars.onComplete === 'function') vars.onComplete();
    return tween;
  }

  const tween = Object.freeze({
    kill: function () {},
    progress: function () { return 1; }
  });

  function timeline() {
    const api = {
      to: function (target, vars) { applyVars(target, vars); finish(vars); return api; },
      from: function (target, vars) { finish(vars); return api; },
      set: function (target, vars) { applyVars(target, vars); return api; },
      call: function (fn) { if (typeof fn === 'function') fn(); return api; },
      eventCallback: function () { return api; },
      kill: function () {}
    };
    return api;
  }

  root.gsap = Object.freeze({
    to: function (target, vars) { applyVars(target, vars); return finish(vars); },
    from: function (_target, vars) { return finish(vars); },
    set: function (target, vars) { applyVars(target, vars); return tween; },
    timeline,
    isAvicennaFallback: true
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
