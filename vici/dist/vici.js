/*!
 * Vici — small behaviours for the Vici design system.
 * No dependencies. Load with <script src="dist/vici.js" defer></script>.
 * Everything works without it except: theme toggle, tabs, toasts, dialog triggers,
 * the mobile header menu (without it the links stay visible), the How it works guide (with scripting off its
 * chapters stand in the page instead), menu positioning (menus open centred), slider fill, carousel dots, table
 * sorting, copy buttons, setting a key figure (Vici.figure) and printing a report alone with its footer
 * (Vici.report). Tooltips work without it too; with it they move to the top layer, so no container can clip them.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'vc-theme';
  var root = document.documentElement;
  root.classList.add('vc-js');

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function focusable(el) {
    return !!el && el.isConnected && el.matches && el.matches(FOCUSABLE) && !el.closest('[inert]');
  }

  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch (e) { /* storage blocked: the choice simply is not remembered */ }
  }
  function $all(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  /* ---------------------------------------------------------------- theme */
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function resolvedTheme() {
    var explicit = root.getAttribute('data-theme');
    if (explicit === 'light' || explicit === 'dark') return explicit;
    return media && media.matches ? 'dark' : 'light';
  }

  // A theme toggle is a toggle button for the dark theme: its name stays the author's
  // ("Dark theme", "Dunkles Design") and aria-pressed carries the state.
  function syncThemeControls() {
    var current = resolvedTheme();
    var setting = root.getAttribute('data-theme') || 'system';
    $all('[data-vc-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(current === 'dark'));
    });
    $all('[data-vc-theme-set]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-vc-theme-set') === setting));
    });
  }

  function setTheme(value) {
    if (value === 'light' || value === 'dark') {
      root.setAttribute('data-theme', value);
      storageSet(STORAGE_KEY, value);
    } else {
      root.removeAttribute('data-theme');
      storageSet(STORAGE_KEY, null);
    }
    syncThemeControls();
    document.dispatchEvent(new CustomEvent('vc:themechange', { detail: { theme: resolvedTheme() } }));
  }

  // Apply a stored choice as early as possible (an inline copy of these lines in <head> avoids a flash).
  var stored = storageGet(STORAGE_KEY);
  if ((stored === 'light' || stored === 'dark') && !root.hasAttribute('data-theme')) {
    root.setAttribute('data-theme', stored);
  }
  if (media && media.addEventListener) media.addEventListener('change', syncThemeControls);

  /* ---------------------------------------------------------------- toast */
  function makeRegion(parent) {
    var region = document.createElement('div');
    region.className = 'vc-toast-region';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-relevant', 'additions');
    parent.appendChild(region);
    return region;
  }
  function pageRegion() {
    return document.querySelector('body > .vc-toast-region') || makeRegion(document.body);
  }
  // While a modal dialog is open, everything outside it is inert, so toasts go into a region
  // inside the dialog. When the dialog closes, its toasts move back to the page region.
  function topModal() {
    var modals;
    try { modals = document.querySelectorAll('dialog:modal'); } catch (e) { return null; }
    return modals.length ? modals[modals.length - 1] : null;
  }
  function toastRegion() {
    var dialog = topModal();
    if (!dialog) return pageRegion();
    var region = dialog.querySelector(':scope > .vc-toast-region');
    if (!region) {
      region = makeRegion(dialog);
      dialog.addEventListener('close', function () {
        var target = pageRegion();
        $all('.vc-toast', region).forEach(function (t) { target.appendChild(t); });
        region.remove();
      }, { once: true });
    }
    return region;
  }

  var TONE_ICON = { info: 'info', success: 'success', warning: 'warning', danger: 'error', feature: 'sparkle' };

  function dismissToast(el) {
    if (!el || el.hasAttribute('data-leaving')) return;
    el.setAttribute('data-leaving', '');
    // keep keyboard users where they were when the toast appeared
    if (el.contains(document.activeElement)) {
      var back = el.__vcReturnFocus;
      if (focusable(back)) back.focus();
      else document.body.focus();
    }
    window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, reducedMotion() ? 0 : 260);
  }

  /**
   * Vici.toast('Saved') or Vici.toast({ title, message, tone: 'success', duration: 5000 })
   * duration: 0 (or Infinity) keeps the toast until it is closed. Returns the toast element,
   * or null when there is nothing to show.
   */
  function toast(options) {
    var opts = options;
    if (typeof options === 'string' || typeof options === 'number') opts = { title: String(options) };
    if (!opts || typeof opts !== 'object') return null;
    var titleText = opts.title == null ? '' : String(opts.title);
    var messageText = opts.message == null ? '' : String(opts.message);
    if (!titleText && !messageText) return null;
    var tone = TONE_ICON[opts.tone] ? opts.tone : 'info';
    var el = document.createElement('div');
    el.className = 'vc-toast vc-toast--' + tone;
    el.setAttribute('role', tone === 'danger' ? 'alert' : 'status');

    var icon = document.createElement('span');
    icon.className = 'vc-icon vc-icon--' + (TONE_ICON[tone] || 'info');
    icon.setAttribute('aria-hidden', 'true');

    var body = document.createElement('div');
    body.className = 'vc-toast__body';
    if (titleText) {
      var title = document.createElement('p');
      title.className = 'vc-toast__title';
      title.textContent = titleText;
      body.appendChild(title);
    }
    if (messageText) {
      var msg = document.createElement('p');
      msg.textContent = messageText;
      body.appendChild(msg);
    }

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'vc-icon-button vc-icon-button--sm';
    close.setAttribute('aria-label', opts.closeLabel || 'Dismiss notification');
    close.innerHTML = '<span class="vc-icon vc-icon--close" aria-hidden="true"></span>';
    close.addEventListener('click', function () { dismissToast(el); });

    el.appendChild(icon);
    el.appendChild(body);
    el.appendChild(close);
    el.__vcReturnFocus = document.activeElement;
    var region = toastRegion();
    // a live region that was just created needs a moment before additions are announced
    if (region.childElementCount || region.__vcReady) region.appendChild(el);
    else window.setTimeout(function () { region.appendChild(el); }, 60);
    region.__vcReady = true;

    var duration = opts.duration === undefined ? 5000 : Number(opts.duration);
    // timers overflow above 2^31 - 1 ms (about 24 days) and would fire at once: treat as "until closed"
    if (isFinite(duration) && duration > 0 && duration <= 2147483647) {
      // the toast waits while it is hovered or holds focus, and leaves 2 s after both end
      var hovered = false;
      var focused = false;
      var timer = 0;
      var arm = function (ms) {
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { if (!hovered && !focused) dismissToast(el); }, ms);
      };
      el.addEventListener('mouseenter', function () { hovered = true; window.clearTimeout(timer); });
      el.addEventListener('mouseleave', function () { hovered = false; if (!focused) arm(2000); });
      el.addEventListener('focusin', function () { focused = true; window.clearTimeout(timer); });
      el.addEventListener('focusout', function (e) {
        if (el.contains(e.relatedTarget)) return;
        focused = false;
        if (!hovered) arm(2000);
      });
      arm(duration);
    }
    return el;
  }

  /* ----------------------------------------------------------------- tabs */
  function initTabs(scope) {
    $all('.vc-tabs', scope).forEach(function (tabsEl) {
      if (tabsEl.__vcTabs) return;
      tabsEl.__vcTabs = true;
      var tabs = $all('[role="tab"]', tabsEl);
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var selected = t === tab;
          t.setAttribute('aria-selected', String(selected));
          t.tabIndex = selected ? 0 : -1;
          var panel = document.getElementById(t.getAttribute('aria-controls'));
          if (panel) panel.hidden = !selected;
        });
        if (focus) tab.focus();
        tabsEl.dispatchEvent(new CustomEvent('vc:tabchange', { detail: { tab: tab } }));
      }
      var initial = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
      if (initial) select(initial, false);
      tabs.forEach(function (tab, i) {
        tab.addEventListener('click', function () { select(tab, false); });
        tab.addEventListener('keydown', function (e) {
          var next = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
          if (e.key === 'Home') next = tabs[0];
          if (e.key === 'End') next = tabs[tabs.length - 1];
          if (next) { e.preventDefault(); select(next, true); }
        });
      });
    });
  }

  /* -------------------------------------------------------------- sliders */
  function updateSlider(input) {
    var min = parseFloat(input.min || '0');
    var max = parseFloat(input.max || '100');
    var val = parseFloat(input.value);
    var ratio = max > min ? Math.min(1, Math.max(0, (val - min) / (max - min))) : 0;
    // CSS turns the ratio into a fill that ends under the centre of the thumb
    input.style.setProperty('--vc-slider-value', String(ratio));
    if (input.id) {
      $all('output[for~="' + input.id + '"]').forEach(function (out) { out.textContent = sliderText(out, input.value); });
    }
  }
  // An output with data-vc-currency="EUR" shows the value as money in the language of the page around it.
  function sliderText(out, raw) {
    var currency = out.getAttribute('data-vc-currency');
    if (!currency) return raw;
    var holder = out.closest('[lang]');
    var lang = (holder && holder.getAttribute('lang')) || 'en';
    try { return new Intl.NumberFormat(lang, { style: 'currency', currency: currency }).format(Number(raw)); } catch (e) { return raw; }
  }
  function initSliders(scope) {
    $all('input.vc-slider', scope).forEach(updateSlider);
  }

  /* ---------------------------------------------------------------- menus */
  function positionPopover(pop, invoker) {
    if (!invoker) return;
    var r = invoker.getBoundingClientRect();
    var gap = 6;
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
    var top = r.bottom + gap;
    if (top + h > window.innerHeight - 8 && r.top - gap - h > 8) top = r.top - gap - h;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  var openPopovers = [];
  function invokerFor(pop) {
    return document.querySelector('[popovertarget="' + pop.id + '"]');
  }
  function onScrollOrResize() {
    openPopovers.forEach(function (pop) { positionPopover(pop, invokerFor(pop)); });
  }
  function menuItems(menu) {
    return $all('.vc-menu__item:not([disabled]):not([aria-disabled="true"])', menu);
  }
  function initPopovers(scope) {
    $all('.vc-menu[popover], .vc-popover[popover]', scope).forEach(function (pop) {
      if (pop.__vcPopover) return;
      pop.__vcPopover = true;
      pop.addEventListener('toggle', function (e) {
        var invoker = invokerFor(pop);
        var open = e.newState === 'open';
        if (invoker) invoker.setAttribute('aria-expanded', String(open));
        if (open) {
          positionPopover(pop, invoker);
          openPopovers.push(pop);
          if (pop.classList.contains('vc-menu')) {
            var items = menuItems(pop);
            if (items[0]) items[0].focus();
          }
        } else {
          openPopovers = openPopovers.filter(function (p) { return p !== pop; });
        }
      });
      if (!pop.classList.contains('vc-menu')) return;
      pop.addEventListener('keydown', function (e) {
        var items = menuItems(pop);
        var i = items.indexOf(document.activeElement);
        var next = null;
        if (e.key === 'ArrowDown') next = items[(i + 1) % items.length];
        if (e.key === 'ArrowUp') next = items[(i - 1 + items.length) % items.length];
        if (e.key === 'Home') next = items[0];
        if (e.key === 'End') next = items[items.length - 1];
        if (next) { e.preventDefault(); next.focus(); }
        if (e.key === 'Tab') pop.hidePopover();
      });
      pop.addEventListener('click', function (e) {
        var item = e.target.closest('.vc-menu__item');
        if (!item || pop.hasAttribute('data-vc-keep-open')) return;
        if (item.getAttribute('role') === 'menuitemradio') {
          menuItems(pop).forEach(function (it) {
            if (it.getAttribute('role') === 'menuitemradio') it.setAttribute('aria-checked', String(it === item));
          });
        }
        if (item.getAttribute('role') === 'menuitemcheckbox') {
          item.setAttribute('aria-checked', String(item.getAttribute('aria-checked') !== 'true'));
          return;
        }
        pop.hidePopover();
        var invoker = invokerFor(pop);
        if (invoker) invoker.focus();
      });
    });
  }
  window.addEventListener('resize', onScrollOrResize);
  window.addEventListener('scroll', onScrollOrResize, true);

  /* ------------------------------------------------------------- tooltips */
  // Without this, tooltips are plain CSS (shown on hover and focus). With it, a tooltip becomes
  // a manual popover in the top layer: no overflow can clip it, and it stays open while the
  // pointer moves onto it (WCAG 1.4.13: hoverable, dismissible with Esc, persistent).
  var popoverSupport = typeof HTMLElement !== 'undefined' && HTMLElement.prototype.hasOwnProperty('popover');
  var openTips = [];
  function placeTooltip(tip, anchor) {
    var target = null;
    for (var c = anchor.firstElementChild; c; c = c.nextElementSibling) { if (c !== tip) { target = c; break; } }
    var r = (target || anchor).getBoundingClientRect();
    var w = tip.offsetWidth;
    var h = tip.offsetHeight;
    var gap = 10;
    var below = tip.classList.contains('vc-tooltip--bottom');
    var top = below ? r.bottom + gap : r.top - gap - h;
    if (!below && top < 8) { below = true; top = r.bottom + gap; }
    else if (below && top + h > window.innerHeight - 8 && r.top - gap - h > 8) { below = false; top = r.top - gap - h; }
    var center = r.left + r.width / 2;
    var left = Math.min(Math.max(8, center - w / 2), window.innerWidth - w - 8);
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function initTooltips(scope) {
    if (!popoverSupport) return;
    $all('.vc-tooltip-anchor', scope).forEach(function (anchor) {
      var tip = anchor.querySelector(':scope > .vc-tooltip');
      if (!tip || tip.__vcTip) return;
      tip.__vcTip = true;
      tip.setAttribute('popover', 'manual');
      var hideTimer = 0;
      var showTimer = 0;
      // The pointer waits a moment, so passing over a row of buttons doesn't flash their labels; the
      // keyboard shows the label at once.
      function open() {
        if (anchor.hasAttribute('data-dismissed') || !anchor.isConnected || tip.matches(':popover-open')) return;
        tip.showPopover();
        placeTooltip(tip, anchor);
        openTips.push([tip, anchor]);
      }
      function show(delay) {
        window.clearTimeout(hideTimer);
        if (anchor.hasAttribute('data-dismissed') || tip.matches(':popover-open')) return;
        window.clearTimeout(showTimer);
        if (delay) showTimer = window.setTimeout(open, delay);
        else open();
      }
      function hide(delay) {
        window.clearTimeout(showTimer);
        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(function () {
          if (tip.matches(':popover-open')) tip.hidePopover();
          openTips = openTips.filter(function (p) { return p[0] !== tip; });
        }, delay);
      }
      tip.__vcHide = function () { hide(0); };
      anchor.addEventListener('mouseenter', function () { show(100); });
      anchor.addEventListener('mouseleave', function () { if (!anchor.contains(document.activeElement)) hide(150); });
      anchor.addEventListener('focusin', function () { show(0); });
      anchor.addEventListener('focusout', function (e) { if (!anchor.contains(e.relatedTarget) && !anchor.matches(':hover')) hide(0); });
      // Using the control answers the tooltip: it closes until the pointer or focus leaves. A tap
      // on a phone never shows it, and a menu that the button opens isn't covered by it.
      anchor.addEventListener('click', function () {
        anchor.setAttribute('data-dismissed', '');
        hide(0);
      });
    });
  }
  function placeOpenTips() {
    openTips.forEach(function (p) { placeTooltip(p[0], p[1]); });
  }
  window.addEventListener('resize', placeOpenTips);
  window.addEventListener('scroll', placeOpenTips, true);

  /* ------------------------------------------------------- scroll regions */
  // Tables, charts, code, a screen's exhibits and the band's steps that scroll must be reachable by keyboard (WCAG 2.1.1):
  // while a wrapper actually overflows it becomes focusable. When it has a caption or chart title it is
  // also a named region (names are kept unique); otherwise it stays an unnamed, focusable box.
  var regionNames = {};
  function regionLabel(el) {
    var cap = el.querySelector('caption, .vc-chart__title');
    if (!cap) { var chart = el.closest('.vc-chart'); cap = chart && chart.querySelector('.vc-chart__title'); }
    var text = cap ? cap.textContent.replace(/\s+/g, ' ').trim() : '';
    if (!text) return '';
    var n = regionNames[text] = (regionNames[text] || 0) + 1;
    return n > 1 ? text + ' (' + n + ')' : text;
  }
  function syncScrollRegion(el) {
    var scrolls = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
    if (scrolls && !el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '0');
      el.__vcRegion = true;
      // A screen's body holds every exhibit, so the first caption inside it would misname it: it is only made focusable.
      if (el.tagName !== 'PRE' && !el.classList.contains('vc-screen__body') && !el.hasAttribute('role') && !el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) {
        if (el.__vcLabel === undefined) el.__vcLabel = regionLabel(el);
        if (el.__vcLabel) {
          el.setAttribute('role', 'region');
          el.setAttribute('aria-label', el.__vcLabel);
          el.__vcNamed = true;
        }
      }
    } else if (!scrolls && el.__vcRegion) {
      el.removeAttribute('tabindex');
      if (el.__vcNamed) { el.removeAttribute('role'); el.removeAttribute('aria-label'); el.__vcNamed = false; }
      el.__vcRegion = false;
    }
  }
  var regionObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(function (entries) {
      entries.forEach(function (en) {
        syncScrollRegion(en.target);
        if (en.target.__vcSteps) revealStep(en.target);
      });
    })
    : null;

  // The run's steps on the band scroll sideways where they don't fit (a phone). The step on show is
  // kept in view: at start-up, once the fonts are in, when the band changes size and when the run
  // moves on to another step.
  var BAND_STEPS = '.vc-band .vc-stepper, .vc-header .vc-stepper';
  function revealStep(list) {
    var step = list.querySelector('[aria-current="step"], .vc-step--current');
    if (!step || list.scrollWidth <= list.clientWidth + 1) return;
    var box = list.getBoundingClientRect();
    var at = step.getBoundingClientRect();
    if (at.left >= box.left - 1 && at.right <= box.right + 1) return;
    list.scrollLeft += at.left + at.width / 2 - (box.left + box.width / 2);
  }
  var stepObserver = typeof MutationObserver === 'function'
    ? new MutationObserver(function (records) {
      records.forEach(function (rec) {
        var list = rec.target.closest && rec.target.closest('.vc-stepper');
        if (list && list.__vcSteps) revealStep(list);
      });
    })
    : null;
  function initBandSteps(list) {
    list.__vcSteps = true;
    revealStep(list);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { revealStep(list); });
    if (stepObserver) stepObserver.observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-current', 'class'] });
  }

  function initScrollRegions(scope) {
    $all('.vc-table-wrap, .vc-chart__plot, pre, .vc-screen__body, ' + BAND_STEPS, scope).forEach(function (el) {
      if (el.__vcScroll) return;
      el.__vcScroll = true;
      syncScrollRegion(el);
      if (el.matches(BAND_STEPS)) initBandSteps(el);
      if (regionObserver) regionObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------- carousel */
  function initCarousels(scope) {
    $all('[data-vc-carousel]', scope).forEach(function (car) {
      if (car.__vcCarousel) return;
      car.__vcCarousel = true;
      var track = car.querySelector('.vc-carousel__track');
      if (!track) return;
      var slides = $all('.vc-carousel__slide', track);
      var dotsWrap = car.querySelector('.vc-carousel__dots');
      var dots = [];
      if (dotsWrap) {
        dotsWrap.innerHTML = '';
        // Each dot's name, in the page's language: data-vc-carousel-dot="Folie {n} von {total}" on the carousel.
        var dotName = car.getAttribute('data-vc-carousel-dot') || 'Show slide {n} of {total}';
        slides.forEach(function (slide, i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('aria-label', dotName.replace('{n}', String(i + 1)).replace('{total}', String(slides.length)));
          b.addEventListener('click', function () { go(i); });
          dotsWrap.appendChild(b);
          dots.push(b);
        });
      }
      function current() {
        var x = track.scrollLeft;
        var best = 0;
        slides.forEach(function (s, i) {
          if (Math.abs(s.offsetLeft - track.offsetLeft - x) < Math.abs(slides[best].offsetLeft - track.offsetLeft - x)) best = i;
        });
        return best;
      }
      function go(i) {
        var n = Math.max(0, Math.min(slides.length - 1, i));
        track.scrollTo({ left: slides[n].offsetLeft - track.offsetLeft, behavior: reducedMotion() ? 'auto' : 'smooth' });
      }
      function sync() {
        var c = current();
        dots.forEach(function (d, i) { d.setAttribute('aria-current', String(i === c)); });
        slides.forEach(function (s, i) { s.setAttribute('aria-hidden', String(i !== c)); s.inert = i !== c; });
      }
      var prev = car.querySelector('[data-vc-prev]');
      var next = car.querySelector('[data-vc-next]');
      if (prev) prev.addEventListener('click', function () { go(current() - 1); });
      if (next) next.addEventListener('click', function () { go(current() + 1); });
      track.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
      });
      var raf = 0;
      track.addEventListener('scroll', function () {
        window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(sync);
      });
      sync();
    });
  }

  /* ---------------------------------------------------------- table sort */
  // Sort key for a cell: its data-value if present (use this for localised numbers),
  // otherwise the text — read as a number when it looks like one (1,234.5 · 12% · € 40).
  function cellValue(row, index) {
    var cell = row.children[index];
    if (!cell) return '';
    var raw = cell.getAttribute('data-value');
    if (raw === null) raw = cell.textContent.trim();
    var cleaned = raw.replace(/[€$£%\s\u2009\u202f]/g, '').replace(/[\u2212\u2013]/g, '-');
    if (/^-?[\d.,]+$/.test(cleaned)) {
      var n = parseFloat(cleaned.replace(/,/g, ''));
      if (!isNaN(n)) return n;
    }
    return raw.toLowerCase();
  }
  function initTables(scope) {
    $all('table[data-vc-sortable]', scope).forEach(function (table) {
      if (table.__vcSort) return;
      table.__vcSort = true;
      $all('thead th', table).forEach(function (th, index) {
        var btn = th.querySelector('.vc-table__sort');
        if (!btn) return;
        btn.addEventListener('click', function () {
          var dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
          $all('thead th', table).forEach(function (other) { if (other !== th) other.removeAttribute('aria-sort'); });
          th.setAttribute('aria-sort', dir);
          var body = table.tBodies[0];
          var rows = Array.prototype.slice.call(body.rows);
          rows.sort(function (a, b) {
            var x = cellValue(a, index);
            var y = cellValue(b, index);
            var cmp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
            return dir === 'ascending' ? cmp : -cmp;
          });
          rows.forEach(function (r) { body.appendChild(r); });
        });
      });
    });
  }

  /* ------------------------------------------------------ table selection */
  // <table data-vc-select="#toolbar">: a header checkbox selects all rows (and shows "mixed"),
  // the toolbar appears while rows are selected and its [data-vc-count] shows how many.
  function initTableSelection(scope) {
    $all('table[data-vc-select]', scope).forEach(function (table) {
      if (table.__vcSelect) return;
      table.__vcSelect = true;
      var all = table.querySelector('thead input[type="checkbox"]');
      var bar = null;
      try { bar = document.querySelector(table.getAttribute('data-vc-select')); } catch (e) { bar = null; }
      // The toolbar is hidden while nothing is selected, so the announcement lives in its own
      // polite region next to the table, which exists from the start.
      var status = document.createElement('span');
      status.className = 'vc-visually-hidden';
      status.setAttribute('aria-live', 'polite');
      (table.closest('.vc-table-wrap') || table).insertAdjacentElement('afterend', status);
      function boxes() { return $all('tbody input[type="checkbox"]', table); }
      function sync(announce) {
        var list = boxes();
        var n = list.filter(function (b) { return b.checked; }).length;
        if (all) {
          all.checked = n > 0 && n === list.length;
          all.indeterminate = n > 0 && n < list.length;
        }
        if (bar) {
          bar.hidden = n === 0;
          $all('[data-vc-count]', bar).forEach(function (c) { c.textContent = String(n); });
        }
        if (announce) {
          // wording is configurable for other languages: data-vc-select-status="{n} von {total} ausgewählt"
          var none = table.getAttribute('data-vc-select-none') || 'No rows selected';
          var some = table.getAttribute('data-vc-select-status') || '{n} of {total} selected';
          status.textContent = n === 0 ? none : some.replace('{n}', n).replace('{total}', list.length);
        }
      }
      table.addEventListener('change', function (e) {
        if (all && e.target === all) boxes().forEach(function (b) { if (!b.disabled) b.checked = all.checked; });
        sync(true);
      });
      sync(false);
    });
  }

  /* ---------------------------------------------------------------- misc */
  function initIndeterminate(scope) {
    $all('input[type="checkbox"][data-vc-indeterminate]', scope).forEach(function (cb) { cb.indeterminate = true; });
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  /**
   * Vici.copy(text, button?) copies text and resolves to true or false. A given button gets
   * data-vc-copied for 1.6 seconds and fires a `vc:copy` event ({ text, ok }) when done. A button with
   * a name says how it went meanwhile, in the page's language from data-vc-copy-done and
   * data-vc-copy-failed ("Copied" and "Copy failed" without them).
   */
  function copyText(text, button) {
    var value = text == null ? '' : String(text);
    function done(ok) {
      if (button) {
        var original = button.getAttribute('data-vc-label') || button.getAttribute('aria-label') || '';
        button.setAttribute('data-vc-copied', ok ? 'true' : 'false');
        if (original) button.setAttribute('aria-label', ok ? (button.getAttribute('data-vc-copy-done') || 'Copied') : (button.getAttribute('data-vc-copy-failed') || 'Copy failed'));
        window.setTimeout(function () {
          button.removeAttribute('data-vc-copied');
          if (original) button.setAttribute('aria-label', original);
        }, 1600);
        button.dispatchEvent(new CustomEvent('vc:copy', { bubbles: true, detail: { text: value, ok: ok } }));
      }
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value).then(function () { return done(true); }, function () { return done(legacyCopy(value)); });
    }
    return Promise.resolve(done(legacyCopy(value)));
  }

  // A drop zone (.vc-dropzone[data-vc-dropzone]): files dropped on it, or chosen through its file input,
  // reach the page as one cancelable `vc:files` event on the zone ({ files }); the input is cleared, so
  // the same file can come again. A page that checks files itself calls preventDefault() and lists them;
  // otherwise Vici lists each file's name and size with a remove button (wording from
  // data-vc-dropzone-remove, "Remove {name}" by default). While a zone is on the page, a file dropped
  // beside it is caught rather than opened by the browser, which would leave the page and lose its work.
  // The listeners sit on the document, so zones drawn later need no init.
  var dragDepth = new WeakMap();
  function hasFiles(e) {
    var types = e.dataTransfer && e.dataTransfer.types;
    return !!types && Array.prototype.indexOf.call(types, 'Files') >= 0;
  }
  function zoneOf(target) {
    return target instanceof Element ? target.closest('[data-vc-dropzone]') : null;
  }
  // A file's size, its number written in the language of the zone or the page ("1,5 MB" in German).
  function fileSize(bytes, zone) {
    var host = zone.closest('[lang]');
    var lang = (host && host.getAttribute('lang')) || undefined;
    var number = function (n) {
      try { return new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(n); } catch (e) { return String(n); }
    };
    if (bytes >= 1048576) return number(Math.round(bytes / 104857.6) / 10) + ' MB';
    return number(Math.max(1, Math.round(bytes / 1024))) + ' KB';
  }
  function listFiles(zone, files) {
    var list = zone.querySelector('.vc-dropzone__files');
    if (!list) return;
    var wording = zone.getAttribute('data-vc-dropzone-remove') || 'Remove {name}';
    files.forEach(function (file) {
      var li = document.createElement('li');
      li.className = 'vc-dropzone__file';
      var icon = document.createElement('span');
      icon.className = 'vc-icon vc-icon--memo';
      icon.setAttribute('aria-hidden', 'true');
      var body = document.createElement('span');
      body.className = 'vc-dropzone__body';
      var name = document.createElement('span');
      name.className = 'vc-dropzone__name';
      name.textContent = file.name;
      var meta = document.createElement('span');
      meta.className = 'vc-dropzone__meta';
      meta.textContent = fileSize(file.size, zone);
      body.appendChild(name);
      body.appendChild(meta);
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'vc-icon-button vc-icon-button--sm';
      remove.setAttribute('aria-label', wording.replace('{name}', file.name));
      var x = document.createElement('span');
      x.className = 'vc-icon vc-icon--close';
      x.setAttribute('aria-hidden', 'true');
      remove.appendChild(x);
      remove.addEventListener('click', function () {
        var next = focusAfterRemoval(li) || zone.querySelector('.vc-dropzone__input');
        li.remove();
        if (next) next.focus();
      });
      li.appendChild(icon);
      li.appendChild(body);
      li.appendChild(remove);
      list.appendChild(li);
    });
  }
  function sendFiles(zone, fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length || zone.getAttribute('aria-disabled') === 'true') return;
    var ev = new CustomEvent('vc:files', { bubbles: true, cancelable: true, detail: { files: files } });
    if (zone.dispatchEvent(ev)) listFiles(zone, files);
  }
  document.addEventListener('dragenter', function (e) {
    var zone = zoneOf(e.target);
    if (!zone || !hasFiles(e)) return;
    e.preventDefault();
    dragDepth.set(zone, (dragDepth.get(zone) || 0) + 1);
    zone.setAttribute('data-dragging', '');
  });
  document.addEventListener('dragleave', function (e) {
    var zone = zoneOf(e.target);
    if (!zone || !hasFiles(e)) return;
    var depth = Math.max(0, (dragDepth.get(zone) || 0) - 1);
    dragDepth.set(zone, depth);
    if (!depth) zone.removeAttribute('data-dragging');
  });
  document.addEventListener('dragover', function (e) {
    if (!hasFiles(e)) return;
    var zone = zoneOf(e.target);
    if (zone) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = zone.getAttribute('aria-disabled') === 'true' ? 'none' : 'copy';
    } else if (document.querySelector('[data-vc-dropzone]')) {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
    }
  });
  document.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    var zone = zoneOf(e.target);
    if (zone) {
      e.preventDefault();
      dragDepth.set(zone, 0);
      zone.removeAttribute('data-dragging');
      sendFiles(zone, e.dataTransfer && e.dataTransfer.files);
    } else if (document.querySelector('[data-vc-dropzone]')) {
      e.preventDefault();
    }
  });
  document.addEventListener('change', function (e) {
    var input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
    var zone = zoneOf(input);
    if (!zone) return;
    sendFiles(zone, input.files);
    input.value = '';
  });

  /* --------------------------------------------------------------- report */
  // A report (.vc-report, components/report.html) prints alone. Vici.report.prepare(report) copies it into a
  // container at the end of body marked data-vc-print, which the print styles show instead of the page, and
  // gives the running footer the words in the report's own attributes: data-vc-footer-start (a line break
  // starts a second line), data-vc-footer-end and data-vc-footer-of around the page numbers, and
  // data-vc-notice above every page. It returns a function that takes the copy away again.
  // Vici.report.print(report) does that around the browser's print dialog, and a button with
  // data-vc-report-print="<report id>" calls it. Vici.report.html(report, { title }) returns the report as an
  // HTML file of its own: its markup with absolute links and the title as its h1, its pictures as data, the
  // page's style rules that reach it without web fonts, a policy that loads nothing, and no script.
  var REPORT_FOOTER = [
    ['data-vc-footer-start', '--vc-report-footer-start'],
    ['data-vc-footer-end', '--vc-report-footer-end'],
    ['data-vc-footer-of', '--vc-report-footer-of'],
    ['data-vc-notice', '--vc-report-notice']
  ];
  function cssString(text) {
    return '"' + String(text).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\A ') + '"';
  }
  function reportOf(target) {
    var el = typeof target === 'string' ? document.getElementById(target.replace(/^#/, '')) : target;
    return el && el.classList && el.classList.contains('vc-report') ? el : null;
  }
  function footerOf(report) {
    var out = [];
    REPORT_FOOTER.forEach(function (pair) {
      var text = report.getAttribute(pair[0]);
      if (text) out.push([pair[1], cssString(text)]);
    });
    return out;
  }
  // The copy keeps its labels and links working: every id gets a suffix, and so does every reference to it.
  function suffixIds(copy, suffix) {
    var ids = {};
    [copy].concat($all('[id]', copy)).forEach(function (el) {
      if (!el.id) return;
      ids[el.id] = true;
      el.id += suffix;
    });
    ['for', 'headers', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns'].forEach(function (name) {
      $all('[' + name + ']', copy).forEach(function (el) {
        el.setAttribute(name, el.getAttribute(name).split(/\s+/).map(function (id) { return ids[id] ? id + suffix : id; }).join(' '));
      });
    });
    $all('a[href^="#"]', copy).forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      if (ids[id]) a.setAttribute('href', '#' + id + suffix);
    });
  }
  // Chromium prints margin boxes from version 131 but lets CSS ask for them only from 148, through
  // @supports at-rule(@bottom-left). For the versions between, the copy says so itself, so the page prints one
  // footer, not two.
  function marginBoxes() {
    try { if (window.CSS && CSS.supports('at-rule(@bottom-left)')) return true; } catch (e) { /* older engines */ }
    var m = /Chrom(?:e|ium)\/(\d+)/.exec(navigator.userAgent || '');
    return !!m && Number(m[1]) >= 131;
  }
  var printing = null;
  function prepareReport(target) {
    var report = reportOf(target);
    if (!report) return function () {};
    if (printing && printing.report === report && printing.box.isConnected) return printing.undo;
    if (printing) printing.undo();
    var box = document.createElement('div');
    box.setAttribute('data-vc-print', '');
    if (marginBoxes()) box.setAttribute('data-vc-margin-boxes', '');
    var copy = report.cloneNode(true);
    suffixIds(copy, '-print');
    box.appendChild(copy);
    document.body.appendChild(box);
    var footer = footerOf(report);
    footer.forEach(function (pair) { root.style.setProperty(pair[0], pair[1]); });
    var state = { report: report, box: box };
    state.undo = function () {
      if (printing !== state) return;
      printing = null;
      box.remove();
      footer.forEach(function (pair) { root.style.removeProperty(pair[0]); });
    };
    printing = state;
    return state.undo;
  }
  function printReport(target) {
    var undo = prepareReport(target);
    function after() { window.removeEventListener('afterprint', after); undo(); }
    window.addEventListener('afterprint', after);
    window.print();
  }

  // Style rules for the file: a rule stays when one of its selectors, without pseudo-elements and the states a
  // pointer or keyboard sets, matches something in the file's own document. Web fonts stay out: the page
  // cannot read their files, so the file names them and falls back to the fonts on the reader's machine.
  var PSEUDO_ELEMENT = /::[a-z-]+(?:\([^)]*\))?|:(?:before|after|first-line|first-letter)\b/gi;
  var PSEUDO_STATE = /:(?:hover|focus-visible|focus-within|focus|active|visited|any-link|link|target-within|target|checked|disabled|enabled|indeterminate|invalid|valid|user-invalid|user-valid|placeholder-shown|-webkit-autofill|autofill|popover-open|modal|open|closed|fullscreen|playing|paused|defined|-moz-focusring)(?![\w-])/gi;
  function splitSelectors(text) {
    var out = [];
    var depth = 0;
    var start = 0;
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i);
      if (c === '(' || c === '[') depth++;
      else if (c === ')' || c === ']') depth--;
      else if (c === ',' && !depth) { out.push(text.slice(start, i)); start = i + 1; }
    }
    out.push(text.slice(start));
    return out;
  }
  function reaches(selectorText, doc) {
    return splitSelectors(selectorText).some(function (sel) {
      var bare = sel.replace(PSEUDO_ELEMENT, '').replace(PSEUDO_STATE, '').trim();
      if (!bare) return true;
      try { return !!doc.querySelector(bare); } catch (e) { return true; }
    });
  }
  // Some engines leave a page rule's margin boxes out of its text, though they hold them as its child rules.
  function pageRuleText(rule) {
    var text = rule.cssText;
    if (/@(top|bottom|left|right)-/.test(text) || !rule.cssRules || !rule.cssRules.length) return text;
    return text.replace(/\}\s*$/, Array.prototype.map.call(rule.cssRules, function (r) { return r.cssText; }).join('\n') + '\n}');
  }
  function rulesFor(list, doc) {
    var out = [];
    Array.prototype.forEach.call(list, function (rule) {
      var inner;
      if (rule.type === CSSRule.FONT_FACE_RULE || rule.type === CSSRule.IMPORT_RULE) return;
      if (rule.type === CSSRule.STYLE_RULE) {
        if (reaches(rule.selectorText, doc)) out.push(rule.cssText);
        return;
      }
      if (rule.type === CSSRule.MEDIA_RULE || rule.type === CSSRule.SUPPORTS_RULE || (window.CSSLayerBlockRule && rule instanceof window.CSSLayerBlockRule) || (window.CSSContainerRule && rule instanceof window.CSSContainerRule)) {
        inner = rulesFor(rule.cssRules, doc);
        if (!inner.length) return;
        var head = rule.type === CSSRule.MEDIA_RULE ? '@media ' + rule.media.mediaText
          : rule.type === CSSRule.SUPPORTS_RULE ? '@supports ' + rule.conditionText
          : window.CSSContainerRule && rule instanceof window.CSSContainerRule ? '@container ' + rule.conditionText
          : '@layer' + (rule.name ? ' ' + rule.name : '');
        out.push(head + ' {\n' + inner.join('\n') + '\n}');
        return;
      }
      out.push(rule.type === CSSRule.PAGE_RULE ? pageRuleText(rule) : rule.cssText);
    });
    return out;
  }
  function escHtml(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function imageData(img, live) {
    try {
      if (!live || !live.complete || !live.naturalWidth) return null;
      var r = live.getBoundingClientRect();
      var scale = r.width ? Math.min(1, (2 * r.width) / live.naturalWidth) : Math.min(1, 192 / Math.max(live.naturalWidth, live.naturalHeight));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(live.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(live.naturalHeight * scale));
      canvas.getContext('2d').drawImage(live, 0, 0, canvas.width, canvas.height);
      return /\.jpe?g(\?|#|$)/i.test(live.currentSrc || live.src) ? canvas.toDataURL('image/jpeg', 0.86) : canvas.toDataURL('image/png');
    } catch (e) { return null; }
  }
  function reportHtml(target, options) {
    var report = reportOf(target);
    if (!report) return '';
    options = options || {};
    var lang = report.getAttribute('lang') || root.getAttribute('lang') || 'en';
    var copy = report.cloneNode(true);
    var live = $all('img', report);
    $all('img', copy).forEach(function (img, i) {
      var data = imageData(img, live[i]);
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
      img.removeAttribute('loading');
      if (data) { img.setAttribute('src', data); return; }
      var alt = img.getAttribute('alt');
      if (alt) img.replaceWith(document.createTextNode(alt));
      else img.remove();
    });
    $all('picture > source, script, noscript, template', copy).forEach(function (el) { el.remove(); });
    // In a file of its own the title is the h1, so every heading moves up as far as the title does.
    var top = copy.querySelector('.vc-report__title');
    var shift = top && /^H[1-6]$/.test(top.tagName) ? Number(top.tagName.charAt(1)) - 1 : 0;
    if (shift > 0) $all('h1, h2, h3, h4, h5, h6', copy).forEach(function (el) {
      var up = document.createElement('h' + Math.max(1, Number(el.tagName.charAt(1)) - shift));
      Array.prototype.forEach.call(el.attributes, function (a) { up.setAttribute(a.name, a.value); });
      while (el.firstChild) up.appendChild(el.firstChild);
      el.replaceWith(up);
    });
    $all('a[href]', copy).forEach(function (a) {
      if (a.getAttribute('href').charAt(0) !== '#') a.setAttribute('href', a.href);
    });
    var doc = document.implementation.createHTMLDocument('');
    doc.documentElement.setAttribute('lang', lang);
    doc.documentElement.setAttribute('data-theme', 'light');
    doc.body.className = 'vc-report-file';
    doc.body.appendChild(doc.importNode(copy, true));
    var css = [];
    Array.prototype.forEach.call(document.styleSheets, function (sheet) {
      var rules;
      if (sheet.disabled) return;
      try { rules = sheet.cssRules; } catch (e) { return; }
      var kept = rulesFor(rules, doc);
      var media = sheet.media && sheet.media.mediaText;
      if (kept.length) css.push(media && media !== 'all' ? '@media ' + media + ' {\n' + kept.join('\n') + '\n}' : kept.join('\n'));
    });
    // The footer's words stand on the root as prepare() sets them, in its style attribute.
    var footer = footerOf(report).map(function (pair) { return pair[0] + ': ' + pair[1]; }).join('; ');
    var title = options.title || (report.querySelector('.vc-report__title') || {}).textContent || document.title;
    return '<!DOCTYPE html>\n<html lang="' + escHtml(lang) + '" data-theme="light"' + (footer ? ' style="' + escHtml(footer) + '"' : '') + '>\n<head>\n<meta charset="utf-8">\n'
      + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
      + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">\n'
      + '<title>' + escHtml(String(title).replace(/\s+/g, ' ').trim()) + '</title>\n'
      + '<style>\n' + css.join('\n').replace(/<\/style/gi, '<\\/style') + '\n</style>\n</head>\n'
      + doc.body.outerHTML + '\n</html>\n';
  }

  function init(scope) {
    initTabs(scope);
    initSliders(scope);
    initPopovers(scope);
    initTooltips(scope);
    initCarousels(scope);
    initTables(scope);
    initTableSelection(scope);
    initIndeterminate(scope);
    initScrollRegions(scope);
    syncThemeControls();
    autoOpenGuides(scope);
  }

  // After a dismissible element is removed, focus goes to its neighbour, not to <body>.
  function focusAfterRemoval(el) {
    function first(node) { return node.matches(FOCUSABLE) ? node : node.querySelector(FOCUSABLE); }
    for (var n = el.nextElementSibling; n; n = n.nextElementSibling) { var a = first(n); if (a) return a; }
    for (var p = el.previousElementSibling; p; p = p.previousElementSibling) { var b = first(p); if (b) return b; }
    var parent = el.parentElement;
    if (!parent || parent === document.body) return null;
    if (!parent.hasAttribute('tabindex')) parent.setAttribute('tabindex', '-1');
    return parent;
  }

  // A click on the backdrop closes a dialog, but only when the press started there too, so
  // selecting text inside the dialog and releasing outside doesn't close it.
  function onBackdrop(e) {
    var t = e.target;
    if (!(t instanceof Element) || t.tagName !== 'DIALOG' || !t.classList.contains('vc-dialog')) return false;
    var r = t.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }
  var backdropPress = null;
  document.addEventListener('pointerdown', function (e) { backdropPress = onBackdrop(e) ? e.target : null; }, true);


  /* ------------------------------------------------ How it works guide */
  // dialog.vc-guide[data-vc-guide] holds one section.vc-guide__chapter per chapter. The script
  // builds the chapter rail, shows one chapter at a time and keeps the count, Back and Next in
  // step. Every visible word comes from the page, so a German guide writes its own: the count in
  // data-vc-guide-count ("{n} von {total}"), the rail's name in data-vc-guide-rail ("Kapitel"),
  // and the last chapter's button in data-vc-guide-done on Next ("Los geht's").
  function guideParts(dlg) {
    if (dlg.__vcGuide) return dlg.__vcGuide;
    var box = dlg.querySelector('.vc-guide__chapters');
    var chapters = box ? $all('.vc-guide__chapter', box) : [];
    if (!chapters.length) return null;
    var body = document.createElement('div');
    body.className = 'vc-guide__body';
    box.parentNode.insertBefore(body, box);
    var rail = document.createElement('nav');
    rail.className = 'vc-guide__rail';
    rail.setAttribute('aria-label', dlg.getAttribute('data-vc-guide-rail') || 'Chapters');
    var list = document.createElement('ol');
    list.className = 'vc-stepper vc-stepper--vertical';
    var parts = { chapters: chapters, buttons: [], index: 0, opener: null };
    chapters.forEach(function (ch, i) {
      var li = document.createElement('li');
      li.className = 'vc-step';
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'vc-step__button';
      var marker = document.createElement('span');
      marker.className = 'vc-step__marker';
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = String(i + 1);
      var label = document.createElement('span');
      label.className = 'vc-step__label';
      var heading = ch.querySelector('h2, h3');
      label.textContent = ch.getAttribute('data-vc-nav') || (heading ? heading.textContent.trim() : String(i + 1));
      b.appendChild(marker);
      b.appendChild(label);
      li.appendChild(b);
      list.appendChild(li);
      b.addEventListener('click', function () { showChapter(dlg, i, true); });
      if (heading && !heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      parts.buttons.push(b);
    });
    rail.appendChild(list);
    body.appendChild(rail);
    body.appendChild(box);
    parts.next = dlg.querySelector('[data-vc-guide-next]');
    parts.back = dlg.querySelector('[data-vc-guide-back]');
    parts.count = dlg.querySelector('.vc-guide__count');
    parts.nextHtml = parts.next ? parts.next.innerHTML : '';
    if (parts.next) parts.next.addEventListener('click', function () {
      if (parts.index < chapters.length - 1) showChapter(dlg, parts.index + 1, true);
      else dlg.close('done');
    });
    if (parts.back) parts.back.addEventListener('click', function () {
      if (parts.index > 0) showChapter(dlg, parts.index - 1, true);
    });
    // How the guide was last used. After a click or a tap, the heading that takes focus shows no ring;
    // Chrome would otherwise pass on the ring the dialog opened with (overlays.css).
    dlg.addEventListener('pointerdown', function () { dlg.setAttribute('data-vc-pointer', ''); });
    dlg.addEventListener('keydown', function () { dlg.removeAttribute('data-vc-pointer'); });
    dlg.addEventListener('close', function () {
      dlg.dispatchEvent(new CustomEvent('vc:guideclose', { bubbles: true, detail: { returnValue: dlg.returnValue } }));
      var back = parts.opener;
      parts.opener = null;
      if (back && back !== document.body && document.contains(back) && typeof back.focus === 'function') back.focus();
    });
    dlg.__vcGuide = parts;
    return parts;
  }

  function showChapter(dlg, i, moveFocus) {
    var g = guideParts(dlg);
    if (!g) return;
    var n = g.chapters.length;
    var index = Math.max(0, Math.min(n - 1, i));
    g.index = index;
    g.chapters.forEach(function (ch, j) { ch.hidden = j !== index; });
    g.buttons.forEach(function (b, j) {
      b.parentNode.classList.toggle('vc-step--current', j === index);
      if (j === index) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    if (g.count) {
      g.count.textContent = (dlg.getAttribute('data-vc-guide-count') || '{n} of {total}')
        .replace('{n}', String(index + 1)).replace('{total}', String(n));
    }
    if (g.back) g.back.disabled = index === 0;
    if (g.next) {
      var last = index === n - 1;
      if (last) g.next.textContent = g.next.getAttribute('data-vc-guide-done') || 'Start';
      else g.next.innerHTML = g.nextHtml;
      g.next.setAttribute('data-vc-last', String(last));
    }
    var scroller = dlg.querySelector('.vc-guide__chapters');
    if (scroller) scroller.scrollTop = 0;
    if (dlg.open && g.buttons[index].scrollIntoView) g.buttons[index].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (moveFocus) {
      var h = g.chapters[index].querySelector('h2, h3');
      if (h) h.focus();
    }
    dlg.dispatchEvent(new CustomEvent('vc:guidechange', { bubbles: true, detail: { id: g.chapters[index].getAttribute('data-vc-chapter'), index: index } }));
  }

  // A chapter is named by its data-vc-chapter id ("present") or by its number ("3").
  function chapterIndex(g, ref) {
    if (ref == null || ref === '') return 0;
    if (typeof ref === 'number') return ref;
    for (var i = 0; i < g.chapters.length; i++) {
      if (g.chapters[i].getAttribute('data-vc-chapter') === ref) return i;
    }
    return /^\d+$/.test(ref) ? Number(ref) - 1 : 0;
  }

  function openGuide(target, chapter, opener) {
    var dlg = typeof target === 'string' ? document.getElementById(target) : target;
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var g = guideParts(dlg);
    if (!g) return;
    g.opener = opener || document.activeElement;
    // A new opening starts without the value an earlier close left, so Escape reports "" in vc:guideclose.
    if (!dlg.open) { dlg.returnValue = ''; dlg.showModal(); }
    showChapter(dlg, chapterIndex(g, chapter), false);
    if (g.next) g.next.focus();
  }

  // A guide with data-vc-guide-auto opens by itself once per browser tab: a new tab or a new
  // window shows it, a reload doesn't. ?guide=0 keeps it closed; ?guide=present (or any chapter
  // id or number) opens it at that chapter.
  function autoOpenGuides(scope) {
    $all('dialog[data-vc-guide][data-vc-guide-auto]', scope).forEach(function (dlg) {
      if (dlg.__vcGuideAuto) return;
      dlg.__vcGuideAuto = true;
      var param = null;
      try { param = new URLSearchParams(window.location.search).get('guide'); } catch (e) { /* no URLSearchParams */ }
      if (param === '0' || param === 'off') return;
      if (param) { openGuide(dlg, param); return; }
      var key = 'vc-guide:' + window.location.pathname + '#' + dlg.id;
      var seen = null;
      try { seen = window.sessionStorage.getItem(key); } catch (e) { /* storage blocked: open it */ }
      if (seen) return;
      try { window.sessionStorage.setItem(key, '1'); } catch (e) { /* storage blocked */ }
      openGuide(dlg, 0);
    });
  }

  /* --------------------------------------------------- delegated events */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!(t instanceof Element)) return;

    var themeToggle = t.closest('[data-vc-theme-toggle]');
    if (themeToggle) { setTheme(resolvedTheme() === 'dark' ? 'light' : 'dark'); return; }
    var themeSet = t.closest('[data-vc-theme-set]');
    if (themeSet) { setTheme(themeSet.getAttribute('data-vc-theme-set')); return; }

    var guideOpener = t.closest('[data-vc-guide-open]');
    if (guideOpener) {
      e.preventDefault();
      openGuide(guideOpener.getAttribute('data-vc-guide-open'), guideOpener.getAttribute('data-vc-guide-chapter'), guideOpener);
      return;
    }
    var opener = t.closest('[data-vc-open]');
    if (opener) {
      var dlg = document.getElementById(opener.getAttribute('data-vc-open'));
      if (dlg && typeof dlg.showModal === 'function') { e.preventDefault(); dlg.showModal(); }
      return;
    }
    var closer = t.closest('[data-vc-close]');
    if (closer) {
      var d = closer.closest('dialog');
      if (d) { e.preventDefault(); d.close(closer.getAttribute('data-vc-close') || ''); }
      return;
    }
    if (t.tagName === 'DIALOG') {
      if (t.classList.contains('vc-dialog') && t.getAttribute('data-vc-dismissable') !== 'false' && backdropPress === t && onBackdrop(e)) {
        t.close('backdrop');
      }
      backdropPress = null;
      return;
    }

    var dismiss = t.closest('[data-vc-dismiss]');
    if (dismiss) {
      var target = dismiss.closest(dismiss.getAttribute('data-vc-dismiss') || '.vc-alert, .vc-tag, .vc-toast');
      if (target && target.classList.contains('vc-toast')) dismissToast(target);
      else if (target) {
        var next = target.contains(document.activeElement) || target.contains(dismiss) ? focusAfterRemoval(target) : null;
        target.remove();
        if (next) next.focus();
      }
      return;
    }

    // data-vc-copy="#id" copies the text of that element; any other value is copied as it is
    // (so colour values such as "#250010" work too).
    var copyBtn = t.closest('[data-vc-copy]');
    if (copyBtn) {
      var src = copyBtn.getAttribute('data-vc-copy') || '';
      var node = src.charAt(0) === '#' ? document.getElementById(src.slice(1)) : null;
      copyText(node ? node.textContent : src, copyBtn);
      return;
    }

    var printBtn = t.closest('[data-vc-report-print]');
    if (printBtn) {
      if (reportOf(printBtn.getAttribute('data-vc-report-print') || '')) { e.preventDefault(); printReport(printBtn.getAttribute('data-vc-report-print')); }
      return;
    }

    var headerToggle = t.closest('.vc-header__toggle');
    if (headerToggle) {
      var header = headerToggle.closest('.vc-header');
      var open = !header.hasAttribute('data-open');
      header.toggleAttribute('data-open', open);
      headerToggle.setAttribute('aria-expanded', String(open));
      return;
    }

    // A chip or toggle button that is disabled, or aria-disabled, stays as it is, from the keyboard too.
    var pressable = t.closest('.vc-chip[aria-pressed], .vc-button--toggle[aria-pressed]');
    if (pressable && !pressable.disabled && pressable.getAttribute('aria-disabled') !== 'true') {
      pressable.setAttribute('aria-pressed', String(pressable.getAttribute('aria-pressed') !== 'true'));
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target instanceof HTMLInputElement && e.target.classList.contains('vc-slider')) updateSlider(e.target);
  });

  // Tooltips stay dismissible with Escape (WCAG 1.4.13).
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $all('.vc-tooltip-anchor:hover, .vc-tooltip-anchor:focus-within').forEach(function (a) {
      a.setAttribute('data-dismissed', '');
    });
    // a pointer resting on a top-layer tooltip doesn't count as hovering its anchor
    openTips.slice().forEach(function (pair) {
      pair[1].setAttribute('data-dismissed', '');
      if (pair[0].__vcHide) pair[0].__vcHide();
    });
    $all('.vc-header[data-open]').forEach(function (h) {
      h.removeAttribute('data-open');
      var btn = h.querySelector('.vc-header__toggle');
      if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  });
  function clearDismissed(e) {
    var a = e.target instanceof Element ? e.target.closest('.vc-tooltip-anchor[data-dismissed]') : null;
    if (a) a.removeAttribute('data-dismissed');
  }
  document.addEventListener('mouseout', clearDismissed);
  document.addEventListener('focusout', clearDismissed);

  /* ---------------------------------------------------------- key figures */
  // Vici.figure(el, text, options) sets a key figure and puts the highlighter on it, as a decision that moved
  // it should: base.css draws the mark left to right for --vc-highlight-duration, and under reduced motion it
  // is simply there. el is a key figure (.vc-stat or [data-vc-kpi]), its value, any other element, or an id.
  // text replaces the figure's number and keeps the units beside it (.vc-stat__unit after the number,
  // .vc-stat__unit--before in front of it) and the old value a page strikes through in front (s.vc-stat__was);
  // leave it out to mark the figure as it stands. With { mark: false } the figure is set without a mark, and loses
  // one it had. el may also be a mark of its own, such as the figure in a claim: it takes the new words and draws
  // again, keeping its id, instead of taking a second mark inside it.
  // The figure that changed carries data-vc-changed while it is marked. Returns the mark, or the text node.
  function figure(el, text, options) {
    var target = typeof el === 'string' ? document.getElementById(el) : el;
    if (!target || !target.closest) return null;
    var host = target.closest('.vc-stat, [data-vc-kpi]') || target;
    var value = target.matches('.vc-stat, [data-vc-kpi]') ? (target.querySelector('.vc-stat__value') || target) : target;
    var marked = !(options && options.mark === false);
    // A new mark each time, so the stroke draws again; the attribute goes once it has drawn, so moving the
    // figure later never replays it. Under reduced motion there is nothing to draw.
    var draw = function (m) {
      if (reducedMotion()) return m;
      m.setAttribute('data-vc-draw', '');
      m.addEventListener('animationend', function () { m.removeAttribute('data-vc-draw'); }, { once: true });
      return m;
    };
    if (value.nodeName === 'MARK') {
      var words = text !== undefined && text !== null ? String(text) : value.textContent;
      var next = marked ? value.cloneNode(false) : document.createTextNode(words);
      if (marked) { next.removeAttribute('data-vc-draw'); next.textContent = words; draw(next); }
      value.parentNode.replaceChild(next, value);
      if (host !== value) { if (marked) host.setAttribute('data-vc-changed', ''); else host.removeAttribute('data-vc-changed'); }
      return next;
    }
    var unit = null;
    var lead = null;
    var was = null;
    var number = '';
    for (var n = value.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 1 && n.classList.contains('vc-stat__unit--before')) lead = lead || n;
      else if (n.nodeType === 1 && n.classList.contains('vc-stat__unit')) unit = unit || n;
      else if (n.nodeType === 1 && n.classList.contains('vc-stat__was')) was = was || n;
      else number += n.textContent;
    }
    if (text !== undefined && text !== null) number = String(text);
    else number = number.trim();
    Array.prototype.slice.call(value.childNodes).forEach(function (c) { if (c !== unit && c !== lead && c !== was) value.removeChild(c); });
    var node;
    if (marked) {
      node = draw(document.createElement('mark'));
      node.textContent = number;
      host.setAttribute('data-vc-changed', '');
    } else {
      node = document.createTextNode(number);
      host.removeAttribute('data-vc-changed');
    }
    value.insertBefore(node, lead ? lead.nextSibling : (unit || null));
    return node;
  }

  window.Vici = {
    version: '2.0.0',
    init: init,
    toast: toast,
    figure: figure,
    theme: { get: resolvedTheme, set: setTheme },
    copy: copyText,
    report: { prepare: prepareReport, print: printReport, html: reportHtml },
    guide: { open: function (id, chapter) { openGuide(id, chapter); }, show: function (id, chapter) {
      var dlg = typeof id === 'string' ? document.getElementById(id) : id;
      var g = dlg && guideParts(dlg);
      if (g) showChapter(dlg, chapterIndex(g, chapter), true);
    } },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(document); });
  else init(document);
})();
