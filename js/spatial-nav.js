/**
 * Accessible 2D Spatial Navigation for TV D-Pad & Arrow Keys
 * Based on live visual geometry (getBoundingClientRect) and roving tabindex.
 */
(function (global) {
  'use strict';

  var DIR_MAP = {
    ArrowRight: 'right',
    ArrowLeft: 'left',
    ArrowUp: 'up',
    ArrowDown: 'down'
  };

  function isElementVisible(el) {
    if (el.closest && el.closest('[hidden]')) return false;
    if (typeof el.checkVisibility === 'function') {
      return el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true });
    }
    var style = global.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0;
  }

  function getActiveScope(root) {
    // Scope to topmost open modal or player overlay if present
    var openModals = document.querySelectorAll('.modal-backdrop:not([hidden]), .player-overlay:not([hidden])');
    if (openModals.length > 0) {
      return openModals[openModals.length - 1];
    }
    return root;
  }

  function getCandidates(scope) {
    var nodes = scope.querySelectorAll('.focusable');
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.disabled && isElementVisible(el)) {
        list.push(el);
      }
    }
    return list;
  }

  function overlapAmount(aStart, aEnd, bStart, bEnd) {
    return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
  }

  function findBestCandidate(currentEl, candidates, dir) {
    var cur = currentEl.getBoundingClientRect();
    var curCx = cur.left + cur.width / 2;
    var curCy = cur.top + cur.height / 2;
    var tolerance = 4;

    var aligned = [];
    var fallback = [];

    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el === currentEl) continue;

      var rect = el.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;

      var inDir = false;
      var gap = 0;
      var perpOverlap = 0;
      var perpOffset = 0;

      if (dir === 'right') {
        inDir = rect.left >= cur.right - tolerance;
        gap = Math.max(0, rect.left - cur.right);
        perpOverlap = overlapAmount(cur.top, cur.bottom, rect.top, rect.bottom);
        perpOffset = Math.abs(cy - curCy);
      } else if (dir === 'left') {
        inDir = rect.right <= cur.left + tolerance;
        gap = Math.max(0, cur.left - rect.right);
        perpOverlap = overlapAmount(cur.top, cur.bottom, rect.top, rect.bottom);
        perpOffset = Math.abs(cy - curCy);
      } else if (dir === 'down') {
        inDir = rect.top >= cur.bottom - tolerance;
        gap = Math.max(0, rect.top - cur.bottom);
        perpOverlap = overlapAmount(cur.left, cur.right, rect.left, rect.right);
        perpOffset = Math.abs(cx - curCx);
      } else if (dir === 'up') {
        inDir = rect.bottom <= cur.top + tolerance;
        gap = Math.max(0, cur.top - rect.bottom);
        perpOverlap = overlapAmount(cur.left, cur.right, rect.left, rect.right);
        perpOffset = Math.abs(cx - curCx);
      }

      if (!inDir) continue;

      var entry = { el: el, gap: gap, perpOffset: perpOffset };
      if (perpOverlap > 0) {
        aligned.push(entry);
      } else {
        fallback.push(entry);
      }
    }

    if (aligned.length > 0) {
      aligned.sort(function (a, b) {
        if (Math.abs(a.gap - b.gap) > 2) return a.gap - b.gap;
        return a.perpOffset - b.perpOffset;
      });
      return aligned[0].el;
    }

    if (fallback.length > 0) {
      var weight = 2.5;
      fallback.sort(function (a, b) {
        return (a.gap + weight * a.perpOffset) - (b.gap + weight * b.perpOffset);
      });
      return fallback[0].el;
    }

    return null;
  }

  function setRovingFocus(scope, targetEl) {
    var all = scope.querySelectorAll('.focusable');
    for (var i = 0; i < all.length; i++) {
      all[i].setAttribute('tabindex', all[i] === targetEl ? '0' : '-1');
    }
    targetEl.focus({ preventScroll: true });
    targetEl.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
  }

  function initSpatialNav(rootEl) {
    var root = rootEl || document.body;

    // Initialize roving tabindex
    var initial = root.querySelector('.focusable');
    if (initial) {
      setRovingFocus(root, initial);
    }

    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;

      var dir = DIR_MAP[e.key];
      if (!dir) return;

      var path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
      var innerTarget = path[0];
      if (innerTarget && typeof innerTarget.matches === 'function') {
        if (innerTarget.matches('textarea, select, input[type="range"], [role="slider"]')) {
          return;
        }
        // On single-line text inputs, allow Up/Down to escape, and Left/Right at text edges
        if (innerTarget.matches('input:read-write')) {
          if (dir === 'left' || dir === 'right') {
            var len = (innerTarget.value || '').length;
            var pos = innerTarget.selectionStart;
            var isRtl = getComputedStyle(innerTarget).direction === 'rtl';
            var atEnd = pos === len;
            var atStart = pos === 0;
            var shouldStay = isRtl
              ? (dir === 'left' ? !atEnd : !atStart)
              : (dir === 'right' ? !atEnd : !atStart);
            if (shouldStay && len > 0) return;
          }
        }
      }

      var scope = getActiveScope(root);
      var candidates = getCandidates(scope);
      if (candidates.length === 0) return;

      var activeEl = document.activeElement;
      if (!activeEl || candidates.indexOf(activeEl) === -1) {
        e.preventDefault();
        setRovingFocus(scope, candidates[0]);
        return;
      }

      var nextEl = findBestCandidate(activeEl, candidates, dir);
      if (!nextEl) {
        // Preserve native scrolling when no candidate exists in this direction
        return;
      }

      e.preventDefault();
      setRovingFocus(scope, nextEl);
    });
  }

  global.SpatialNav = {
    init: initSpatialNav,
    focusElement: function (el) {
      if (!el) return;
      var scope = getActiveScope(document.body);
      setRovingFocus(scope, el);
    }
  };
})(window);
