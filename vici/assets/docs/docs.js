/* Documentation-only behaviour: the phone's menu, search, copy feedback, "on this page" highlight, and the demo
 * of a key held in memory on Build a prototype. Nothing here touches browser storage (scripts/check-storage.mjs). */
(function () {
  'use strict';
  var body = document.body;
  var toggle = document.querySelector('.doc-sidebar-toggle');
  var sidebar = document.getElementById('doc-sidebar');
  var scrim = document.querySelector('.doc-scrim');

  function setSidebar(open) {
    body.toggleAttribute('data-sidebar-open', open);
    if (scrim) scrim.hidden = !open;
    if (toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      var tip = document.getElementById(toggle.getAttribute('aria-labelledby'));
      if (tip) tip.textContent = open ? 'Close navigation' : 'Open navigation';
    }
    if (open && sidebar) {
      var current = sidebar.querySelector('[aria-current="page"]') || sidebar.querySelector('a');
      if (current) current.focus();
    }
  }

  /* ------------------------------------------------------------- search
   * The band's Search button, the 404 page's button and the / key open the search. The index is a script the
   * build writes (assets/docs/search-index.js), loaded on first use: a page opened from disk can load a script
   * but not fetch a file. The field is a combobox over a listbox of results; the first result is the current
   * one, the arrow keys move it, Enter opens it, and Escape closes the dialog. */
  var dialog = document.getElementById('doc-search');
  var field = dialog && dialog.querySelector('input[type="search"]');
  var list = dialog && dialog.querySelector('[role="listbox"]');
  var status = dialog && document.getElementById(field.getAttribute('aria-describedby'));
  var none = dialog && dialog.querySelector('.doc-search__none');
  var siteRoot = dialog ? dialog.getAttribute('data-doc-root') || '' : '';
  var KINDS = { p: 'Page', s: 'Section', c: 'Class', t: 'Token' };
  var index = null;
  var sections = null;
  var loading = false;
  var hits = [];
  var active = -1;
  var opener = null;

  function loadIndex() {
    if (index || loading || !dialog) return;
    loading = true;
    var s = document.createElement('script');
    s.src = dialog.getAttribute('data-doc-index');
    s.onload = function () {
      index = window.ViciSearchIndex || null;
      if (index) {
        // a section's name by page and id, to say where a class is shown
        sections = {};
        index.entries.forEach(function (e) { if (e[0] === 's') sections[e[2] + '#' + e[3]] = e[1]; });
      }
      if (dialog.open) search();
    };
    s.onerror = function () { loading = false; say('The search index did not load.', ''); };
    document.head.appendChild(s);
  }

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // Scores every entry against the query: its name exactly, then its name's start, then every word of the query
  // in its name, its page's title or its detail. A query that looks like code puts classes and tokens first.
  function rank(query) {
    var q = query.trim().toLowerCase();
    if (!q || !index) return [];
    var bare = q.replace(/^(\.|--)/, '');
    var words = q.split(/\s+/);
    var atWord = words.map(function (w) { return new RegExp('(^|[^a-z0-9])' + escapeRe(w)); });
    var code = /^(\.|--)?vc-/.test(q);
    var scored = [];
    index.entries.forEach(function (e, i) {
      var name = e[1].toLowerCase();
      var nameBare = name.replace(/^--/, '');
      var score;
      if (name === q || nameBare === bare) score = 100;
      else if (name.indexOf(q) === 0 || nameBare.indexOf(bare) === 0) score = 70 - Math.min(20, (name.length - q.length) / 2);
      else {
        var hay = name + ' ' + index.pages[e[2]][0].toLowerCase() + ' ' + (e[4] || '').toLowerCase();
        if (!words.every(function (w) { return hay.indexOf(w) !== -1; })) return;
        if (!words.every(function (w) { return name.indexOf(w) !== -1; })) score = 10;
        else score = atWord.every(function (re) { return re.test(name); }) ? 50 : 30;
      }
      score += (code ? { c: 4, t: 3, s: 1, p: 0 } : { p: 4, s: 3, c: 1, t: 0 })[e[0]];
      scored.push([score, i]);
    });
    scored.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    return scored.slice(0, 12).map(function (s) { return index.entries[s[1]]; });
  }

  function say(text, query) {
    status.textContent = text;
    status.setAttribute('data-doc-query', query);
  }

  function where(e) {
    var page = index.pages[e[2]];
    if (e[0] === 'p') return page[2] || 'Home';
    if (e[0] === 't') return e[4];
    var sec = e[3] && sections[e[2] + '#' + e[3]];
    return page[0] + (e[0] === 'c' && sec ? ', ' + sec : '');
  }

  function option(e, i) {
    var li = document.createElement('li');
    li.className = 'doc-search__result';
    li.id = 'doc-search-option-' + i;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', 'false');
    var a = document.createElement('a');
    a.href = siteRoot + index.pages[e[2]][1] + (e[3] ? '#' + e[3] : '');
    a.tabIndex = -1;
    var name = document.createElement(e[0] === 'c' || e[0] === 't' ? 'code' : 'span');
    name.className = 'doc-search__name';
    name.textContent = e[1];
    var meta = document.createElement('span');
    meta.className = 'doc-search__where';
    if (e[0] === 't' && /^#[0-9a-f]{6}\b/i.test(e[4])) {
      var sw = document.createElement('span');
      sw.className = 'doc-search__swatch';
      sw.style.setProperty('--sw', e[4].slice(0, 7));
      meta.appendChild(sw);
    }
    meta.appendChild(document.createTextNode(KINDS[e[0]] + ' · ' + where(e)));
    a.appendChild(name);
    a.appendChild(meta);
    li.appendChild(a);
    return li;
  }

  function setActive(i) {
    var options = list.children;
    if (active >= 0 && options[active]) options[active].setAttribute('aria-selected', 'false');
    active = i;
    if (i >= 0 && options[i]) {
      options[i].setAttribute('aria-selected', 'true');
      field.setAttribute('aria-activedescendant', options[i].id);
      options[i].scrollIntoView({ block: 'nearest' });
    } else field.removeAttribute('aria-activedescendant');
  }

  function search() {
    var query = field.value;
    list.textContent = '';
    hits = [];
    active = -1;
    field.removeAttribute('aria-activedescendant');
    none.hidden = true;
    if (!query.trim()) {
      field.setAttribute('aria-expanded', 'false');
      say('A page, a section, a class or a token, by its name.', query);
      return;
    }
    if (!index) { say('Loading the index…', ''); loadIndex(); return; }
    hits = rank(query);
    hits.forEach(function (e, i) { list.appendChild(option(e, i)); });
    field.setAttribute('aria-expanded', String(hits.length > 0));
    if (hits.length) {
      setActive(0);
      say(hits.length + (hits.length === 1 ? ' result' : ' results') + ' for “' + query.trim() + '”.', query);
    } else {
      none.hidden = false;
      say('No results for “' + query.trim() + '”.', query);
    }
  }

  function openSearch(from) {
    if (!dialog || dialog.open) return;
    opener = from || document.querySelector('[data-doc-search-open]');
    loadIndex();
    if (body.hasAttribute('data-sidebar-open')) setSidebar(false);
    dialog.showModal();
    field.focus();
    field.select();
  }

  if (dialog) {
    field.addEventListener('input', search);
    field.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!hits.length) return;
        e.preventDefault();
        var step = e.key === 'ArrowDown' ? 1 : -1;
        setActive((active + step + hits.length) % hits.length);
      } else if (e.key === 'Enter') {
        var link = active >= 0 && list.children[active] && list.children[active].querySelector('a');
        if (link) { e.preventDefault(); window.location.href = link.href; }
      } else if (e.key === 'Escape') {
        // A search field clears itself on Escape and keeps the dialog open; here Escape closes the search at once.
        e.preventDefault();
        dialog.close();
      }
    });
    // A result followed to a place on this same page closes the search there.
    list.addEventListener('click', function (e) {
      var link = e.target instanceof Element ? e.target.closest('a') : null;
      if (link && link.pathname === window.location.pathname) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (opener && opener.isConnected) opener.focus();
    });
    document.addEventListener('click', function (e) {
      var from = e.target instanceof Element ? e.target.closest('[data-doc-search-open]') : null;
      if (from) openSearch(from);
    });
    // Load the index before the first open, while the pointer or the focus rests on the band's button.
    document.querySelectorAll('[data-doc-search-open]').forEach(function (b) {
      b.addEventListener('pointerenter', loadIndex, { once: true });
      b.addEventListener('focus', loadIndex, { once: true });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      var t = e.target instanceof Element ? e.target : null;
      if (t && (t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') || t.closest('dialog[open]'))) return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      openSearch(null);
    });
  }
  if (toggle) toggle.addEventListener('click', function () { setSidebar(!body.hasAttribute('data-sidebar-open')); });
  if (scrim) scrim.addEventListener('click', function () { setSidebar(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && body.hasAttribute('data-sidebar-open')) {
      setSidebar(false);
      if (toggle) toggle.focus();
    }
  });

  // Copy feedback, once vici.js reports the result: copy buttons say Copied or Copy failed for a moment, with the
  // icon to match, then return to their own label; swatches and icons confirm with a toast.
  // A polite live region says the result too, as a changed button name alone isn't announced everywhere.
  var copyStatus = null;
  function announce(text) {
    if (!copyStatus) {
      copyStatus = document.createElement('p');
      copyStatus.className = 'vc-visually-hidden';
      copyStatus.setAttribute('role', 'status');
      document.body.appendChild(copyStatus);
    }
    copyStatus.textContent = '';
    window.setTimeout(function () { copyStatus.textContent = text; }, 50);
  }
  function showCopied(btn, ok) {
    announce(ok ? 'Copied' : 'Copy failed: your browser blocked the clipboard.');
    var icon = btn.querySelector('.vc-icon');
    var label = btn.lastChild;
    if (!label || label.nodeType !== 3) return;
    if (!btn.hasAttribute('data-doc-label')) btn.setAttribute('data-doc-label', label.textContent);
    label.textContent = ok ? 'Copied' : 'Copy failed';
    if (icon) icon.className = 'vc-icon vc-icon--' + (ok ? 'check' : 'warning');
    window.clearTimeout(btn.docCopyTimer);
    btn.docCopyTimer = window.setTimeout(function () {
      label.textContent = btn.getAttribute('data-doc-label');
      if (icon) icon.className = 'vc-icon vc-icon--copy';
    }, 1600);
  }
  document.addEventListener('vc:copy', function (e) {
    var btn = e.target instanceof Element ? e.target : null;
    if (!btn) return;
    var ok = e.detail && e.detail.ok;
    if (btn.matches('.doc-copy, .doc-demo__copy')) showCopied(btn, ok);
    else if (window.Vici && (btn.classList.contains('doc-swatch') || btn.classList.contains('doc-icon'))) {
      window.Vici.toast(ok
        ? { title: 'Copied', message: e.detail.text, tone: 'success', duration: 2200 }
        : { title: 'Copy failed', message: 'Your browser blocked the clipboard.', tone: 'warning', duration: 3200 });
    }
  });

  // The starters' Copy (home and Getting started): the starter as starters/ has it, with its links into vici/, from
  // assets/docs/starters.js, which the build writes and the exhibit loads. A copy that isn't there says it failed.
  document.addEventListener('click', function (e) {
    var btn = e.target instanceof Element ? e.target.closest('[data-doc-starter]') : null;
    if (!btn) return;
    var text = window.ViciStarters && window.ViciStarters[btn.getAttribute('data-doc-starter')];
    if (text && window.Vici) { window.Vici.copy(text, btn); return; }
    btn.setAttribute('data-vc-copied', 'false');
    window.setTimeout(function () { btn.removeAttribute('data-vc-copied'); }, 1600);
    showCopied(btn, false);
  });

  // Motion page: replay the easing curves.
  document.addEventListener('click', function (e) {
    var play = e.target instanceof Element ? e.target.closest('[data-doc-play]') : null;
    if (!play) return;
    var grid = document.querySelector(play.getAttribute('data-doc-play'));
    if (grid) grid.toggleAttribute('data-playing');
  });

  // Motion page: a decision moves a key figure through Vici.figure(), which draws the highlighter across it.
  document.addEventListener('click', function (e) {
    var b = e.target instanceof Element ? e.target.closest('[data-doc-figure]') : null;
    if (b && window.Vici && window.Vici.figure) window.Vici.figure(b.getAttribute('data-doc-figure'), b.getAttribute('data-doc-figure-text'));
  });

  // Build a prototype, Nothing is kept: the key lives in this variable and nowhere else, so a reload forgets it.
  var heldKey = null;
  function masked(v) {
    return v.length > 11 ? v.slice(0, 7) + '\u2026' + v.slice(-4) : '\u2026' + v.slice(-Math.min(4, Math.ceil(v.length / 2)));
  }
  document.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var box = t ? t.closest('.doc-demo__preview') : null;
    var field = box ? box.querySelector('[data-doc-key]') : null;
    var state = box ? box.querySelector('[data-doc-key-state]') : null;
    if (!field || !state) return;
    var show = t.closest('[data-doc-key-show]');
    if (show) {
      var reveal = field.type === 'password';
      field.type = reveal ? 'text' : 'password';
      show.setAttribute('aria-pressed', String(reveal));
      show.setAttribute('aria-label', reveal ? 'Hide key' : 'Show key');
    } else if (t.closest('[data-doc-key-hold]')) {
      var value = field.value.trim();
      if (!value) { state.textContent = 'Type a test value first.'; field.focus(); return; }
      heldKey = value;
      field.value = '';
      field.type = 'password';
      var eye = box.querySelector('[data-doc-key-show]');
      if (eye) { eye.setAttribute('aria-pressed', 'false'); eye.setAttribute('aria-label', 'Show key'); }
      state.textContent = 'Held in memory: ' + masked(heldKey) + '. Reload the page and it is gone.';
    } else if (t.closest('[data-doc-key-forget]')) {
      heldKey = null;
      field.value = '';
      state.textContent = 'Nothing held.';
    }
  });

  // Overlays, Live-run dialog: a test value held in this variable turns the start button on once the box is
  // ticked. Nothing runs, and a reload forgets it.
  var liveKey = null;
  function liveParts(el) {
    var dlg = el.closest('.vc-live');
    if (!dlg) return null;
    return {
      field: dlg.querySelector('.vc-live__key input'),
      show: dlg.querySelector('[data-doc-live-show]'),
      ack: dlg.querySelector('[data-doc-live-ack]'),
      start: dlg.querySelector('[data-doc-live-start]'),
      current: dlg.querySelector('.vc-live__current'),
      masked: dlg.querySelector('[data-doc-live-masked]')
    };
  }
  function liveSync(p) {
    p.start.disabled = !((p.field.value.trim() || liveKey) && p.ack.checked);
    p.current.hidden = !liveKey;
    if (liveKey) p.masked.textContent = masked(liveKey);
  }
  document.addEventListener('input', function (e) {
    var p = e.target instanceof Element ? liveParts(e.target) : null;
    if (p) liveSync(p);
  });
  document.addEventListener('change', function (e) {
    var p = e.target instanceof Element ? liveParts(e.target) : null;
    if (p) liveSync(p);
  });
  document.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var p = t ? liveParts(t) : null;
    if (!p) return;
    if (t.closest('[data-doc-live-show]')) {
      var reveal = p.field.type === 'password';
      p.field.type = reveal ? 'text' : 'password';
      p.show.setAttribute('aria-pressed', String(reveal));
      p.show.setAttribute('aria-label', reveal ? 'Hide key' : 'Show key');
    } else if (t.closest('[data-doc-live-forget]')) {
      liveKey = null;
      liveSync(p);
    } else if (t.closest('[data-doc-live-start]')) {
      if (p.field.value.trim()) liveKey = p.field.value.trim();
      p.field.value = '';
      p.field.type = 'password';
      p.show.setAttribute('aria-pressed', 'false');
      p.show.setAttribute('aria-label', 'Show key');
      liveSync(p);
      if (window.Vici) window.Vici.toast({ title: 'Nothing runs here', message: 'In a prototype the run starts now.', tone: 'info', duration: 2600 });
    }
  });
  // The box is unticked at every opening.
  document.addEventListener('click', function (e) {
    var opener = e.target instanceof Element ? e.target.closest('[data-vc-open]') : null;
    var dlg = opener ? document.getElementById(opener.getAttribute('data-vc-open')) : null;
    if (!dlg || !dlg.classList.contains('vc-live')) return;
    var p = liveParts(dlg.querySelector('.vc-live__key'));
    if (p) { p.ack.checked = false; liveSync(p); }
  }, true);

  // Highlight the current section in "On this page".
  var toc = document.querySelector('.doc-toc');
  if (toc && 'IntersectionObserver' in window) {
    var links = Array.prototype.slice.call(toc.querySelectorAll('a'));
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var headings = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var active = null;
      for (var i = 0; i < headings.length; i++) {
        if (visible[headings[i].id]) { active = headings[i].id; break; }
      }
      if (!active) {
        var y = window.scrollY + 120;
        headings.forEach(function (h) { if (h.offsetTop <= y) active = h.id; });
      }
      // still reading the introduction: the first section is next
      if (!active && headings.length) active = headings[0].id;
      links.forEach(function (a) { a.removeAttribute('aria-current'); });
      if (active && map[active]) map[active].setAttribute('aria-current', 'true');
    }, { rootMargin: '-72px 0px -60% 0px' });
    headings.forEach(function (h) { io.observe(h); });
  }
  /* A diagram that scrolls sideways on a phone is a region a keyboard can reach and scroll (WCAG 2.1.1),
     named by its drawing's title; where it fits it is no stop in the tab order. */
  var diagrams = Array.prototype.slice.call(document.querySelectorAll('.doc-diagram__scroll'));
  function syncDiagram(el) {
    var scrolls = el.scrollWidth > el.clientWidth + 1;
    if (scrolls && !el.hasAttribute('tabindex')) {
      var title = el.querySelector('svg > title');
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'region');
      el.setAttribute('aria-label', title ? title.textContent.trim() : 'Diagram');
    } else if (!scrolls && el.hasAttribute('tabindex')) {
      el.removeAttribute('tabindex'); el.removeAttribute('role'); el.removeAttribute('aria-label');
    }
  }
  if (diagrams.length && typeof ResizeObserver === 'function') {
    var diagramObserver = new ResizeObserver(function (entries) { entries.forEach(function (en) { syncDiagram(en.target); }); });
    diagrams.forEach(function (el) { syncDiagram(el); diagramObserver.observe(el); });
  } else diagrams.forEach(syncDiagram);
})();
