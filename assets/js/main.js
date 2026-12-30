/* ==========================================================================
   The Hair Poetry Unisex Salon — main.js
   Vanilla JS, no dependencies. Progressive enhancement over static HTML.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  doc.documentElement.classList.add('js');

  var WHATSAPP_NUMBER = '919992259292';
  var MAX_ADVANCE_DAYS = 60;
  var SLOT_CAPACITY = 2;
  var IST_TZ = 'Asia/Kolkata';
  var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var CAT_LABELS = { salon: 'The Salon', hair: 'Hair', makeup: 'Makeup', team: 'Team' };
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function pad2(n) { return String(n).padStart(2, '0'); }

  /* ------------------------------------------------------------------------
     Dates & times (all salon logic runs in India Standard Time, UTC+5:30)
     ------------------------------------------------------------------------ */
  var istFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });

  function istNow() {
    var parts = {};
    istFmt.formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    return { y: +parts.year, m: +parts.month, d: +parts.day, hh: +parts.hour % 24, mm: +parts.minute };
  }
  function toISO(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }
  function isoToday() { var n = istNow(); return toISO(n.y, n.m, n.d); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return { y: y, m: mo, d: d, dow: dt.getUTCDay() };
  }
  function addDaysISO(iso, days) {
    var p = parseISO(iso);
    if (!p) return iso;
    var dt = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
    return toISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  function minutesToTime(mins) { return pad2(Math.floor(mins / 60)) + ':' + pad2(mins % 60); }
  function timeLabel(hhmm) {
    var bits = String(hhmm || '').split(':');
    var h = +bits[0], m = +bits[1];
    if (isNaN(h) || isNaN(m)) return hhmm;
    var ampm = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + pad2(m) + ' ' + ampm;
  }
  function dateLabel(iso) {
    var p = parseISO(iso);
    if (!p) return iso || '';
    var dt = new Date(Date.UTC(p.y, p.m - 1, p.d));
    return new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(dt);
  }
  /* Sunday: 8 AM - 9 PM · Monday-Saturday: 9 AM - 9 PM (last bookable slot one hour before close) */
  function scheduleForDate(iso) {
    var p = parseISO(iso);
    if (!p) return null;
    var open = p.dow === 0 ? 8 * 60 : 9 * 60;
    var close = 21 * 60;
    var slots = [];
    for (var t = open; t <= close - 60; t += 30) slots.push(minutesToTime(t));
    return { dow: p.dow, open: open, close: close, slots: slots };
  }

  /* ------------------------------------------------------------------------
     Header: scrolled state, mobile menu, active link
     ------------------------------------------------------------------------ */
  var header = $('#siteHeader');
  if (header) {
    var setScrolled = function () { header.classList.toggle('is-scrolled', window.scrollY > 24); };
    setScrolled();
    window.addEventListener('scroll', setScrolled, { passive: true });
  }

  var navToggle = $('#navToggle');
  var mobileMenu = $('#mobileMenu');

  function trapFocus(e, container) {
    if (e.key !== 'Tab') return;
    var focusables = $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
      .filter(function (el) { return el.offsetWidth > 0 || el.offsetHeight > 0 || el === doc.activeElement; });
    if (!focusables.length) return;
    var first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function setMenu(open) {
    if (!mobileMenu || !navToggle) return;
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    doc.body.classList.toggle('menu-open', open);
    doc.body.classList.toggle('no-scroll', open);
    if (open) {
      var firstLink = $('a', mobileMenu);
      if (firstLink) setTimeout(function () { firstLink.focus(); }, 80);
    }
  }
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', function () {
      setMenu(!mobileMenu.classList.contains('is-open'));
    });
    mobileMenu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (!mobileMenu.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setMenu(false); navToggle.focus(); }
      else trapFocus(e, mobileMenu);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 960 && mobileMenu.classList.contains('is-open')) setMenu(false);
    });
  }

  /* Active nav link while scrolling */
  var navLinks = $$('.nav__link');
  if (navLinks.length && 'IntersectionObserver' in window) {
    var linkFor = {};
    navLinks.forEach(function (a) { linkFor[a.getAttribute('href').slice(1)] = a; });
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle('is-active', a === linkFor[entry.target.id]); });
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    ['about', 'services', 'gallery', 'reviews', 'visit'].forEach(function (id) {
      var section = doc.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */
  var revealEls = $$('[data-reveal]');
  var menuGroups = $$('.menu-group');
  /* service groups are managed by the filter (fade animation), reveal them right away */
  menuGroups.forEach(function (g) { g.classList.add('is-visible'); });
  revealEls = revealEls.filter(function (el) { return !el.classList.contains('menu-group'); });
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ------------------------------------------------------------------------
     Animated statistics
     ------------------------------------------------------------------------ */
  var statEls = $$('.stat');
  function animateCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    if (isNaN(target)) return;
    if (reducedMotion) { el.textContent = target.toFixed(decimals); return; }
    var duration = 1500, start = null;
    function tick(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = target.toFixed(decimals);
    }
    requestAnimationFrame(tick);
  }
  if (statEls.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      /* numbers are already in the HTML */
    } else {
      var statObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = $('[data-count]', entry.target);
          if (el) animateCount(el);
          statObserver.unobserve(entry.target);
        });
      }, { threshold: 0.5 });
      statEls.forEach(function (s) { statObserver.observe(s); });
    }
  }

  /* ------------------------------------------------------------------------
     Services: category filter
     ------------------------------------------------------------------------ */
  var menuTabs = $$('#menuTabs .pill');
  var menuGrid = $('#menuGrid');
  var menuCount = $('#menuCount');
  var FILTER_LABELS = {
    all: 'All Services', hair: 'Hair Cutting', colour: 'Colour & Mehndi', treat: 'Hair Treatments',
    makeup: 'Makeup', nails: 'Nail Art', pedi: 'Manicure & Pedicure', groom: "Men's Grooming", body: 'Body Care'
  };

  function setServiceFilter(filter) {
    if (!menuGrid) return;
    var groups = $$('.menu-group', menuGrid);
    var total = 0;
    groups.forEach(function (group) {
      var match = filter === 'all' || group.getAttribute('data-cat') === filter;
      group.hidden = !match;
      group.classList.remove('is-shown');
      if (match) {
        total += $$('.menu-item', group).length;
        /* restart the entrance animation */
        void group.offsetWidth;
        group.classList.add('is-shown');
      }
    });
    menuGrid.classList.toggle('is-filtered', filter !== 'all');
    menuTabs.forEach(function (tab) {
      var active = tab.getAttribute('data-filter') === filter;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (menuCount) {
      menuCount.textContent = filter === 'all'
        ? 'Showing all ' + total + ' services'
        : 'Showing ' + total + ' service' + (total === 1 ? '' : 's') + ' in ' + (FILTER_LABELS[filter] || filter);
    }
  }
  menuTabs.forEach(function (tab) {
    tab.addEventListener('click', function () { setServiceFilter(tab.getAttribute('data-filter')); });
  });
  $$('[data-filter-link]').forEach(function (link) {
    link.addEventListener('click', function () {
      var f = link.getAttribute('data-filter-link');
      if (f) setServiceFilter(f);
    });
  });

  /* "Book" on a menu row pre-selects the service and jumps to the booking form */
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-book]') : null;
    if (!btn) return;
    var service = btn.getAttribute('data-book');
    var sel = $('#bkService');
    if (!sel) return;
    var found = Array.prototype.some.call(sel.options, function (o) { return o.value === service; });
    sel.value = found ? service : 'Other (see notes)';
    if (typeof window.__thpResetToForm === 'function') window.__thpResetToForm();
    if (typeof window.__thpClearFieldError === 'function') window.__thpClearFieldError('service');
    sel.classList.remove('field-flash');
    void sel.offsetWidth;
    sel.classList.add('field-flash');
    var booking = $('#booking');
    if (booking) setTimeout(function () { booking.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }); }, 30);
  });

  /* ------------------------------------------------------------------------
     Gallery: filter + lightbox
     ------------------------------------------------------------------------ */
  var galleryGrid = $('#galleryGrid');
  var galleryTabs = $$('#galleryTabs .pill');
  var galleryItems = $$('#galleryGrid .g-item');
  var galleryFilter = 'all';
  var galleryLastCols = 0;

  function galleryColCount() {
    if (window.innerWidth <= 720) return 2;
    if (window.innerWidth <= 1180) return 3;
    return 4;
  }
  function galleryRatio(item) {
    var img = $('img', item);
    if (!img) return 1.3;
    var w = img.naturalWidth || parseInt(img.getAttribute('width'), 10) || 4;
    var h = img.naturalHeight || parseInt(img.getAttribute('height'), 10) || 5;
    return h / w;
  }
  /* Distribute visible photos, in order, to whichever column is currently shortest. */
  function layoutGallery(force) {
    if (!galleryGrid) return;
    var cols = galleryColCount();
    if (!force && cols === galleryLastCols) return;
    galleryLastCols = cols;
    /* Empty any columns from the previous pass before rebuilding them. */
    $$('.gallery-col', galleryGrid).forEach(function (oldCol) {
      $$('.g-item', oldCol).forEach(function (item) { galleryGrid.appendChild(item); });
      oldCol.remove();
    });
    var colEls = [], heights = [];
    for (var c = 0; c < cols; c++) {
      var col = doc.createElement('div');
      col.className = 'gallery-col';
      galleryGrid.appendChild(col);
      colEls.push(col);
      heights.push(0);
    }
    galleryGrid.classList.add('is-masonry');
    var visible = galleryItems.filter(function (item) { return !item.classList.contains('is-hidden'); });
    var hidden = galleryItems.filter(function (item) { return item.classList.contains('is-hidden'); });
    var colItems = colEls.map(function () { return []; });
    var GAP = 0.065; /* ≈ 18px gap ÷ column width, in column-width units */
    visible.forEach(function (item) {
      var min = 0;
      for (var j = 1; j < cols; j++) if (heights[j] < heights[min] - 1e-9) min = j;
      colItems[min].push(item);
      heights[min] += galleryRatio(item) + GAP;
    });
    /* Tighten the layout: swap items between columns while it evens out the bottoms. */
    var spread = function (hs) { return Math.max.apply(null, hs) - Math.min.apply(null, hs); };
    for (var pass = 0; pass < 30; pass++) {
      var best = null, cur = spread(heights);
      for (var a = 0; a < cols; a++) {
        for (var b = a + 1; b < cols; b++) {
          for (var ia = 0; ia < colItems[a].length; ia++) {
            for (var ib = 0; ib < colItems[b].length; ib++) {
              var d = galleryRatio(colItems[b][ib]) - galleryRatio(colItems[a][ia]);
              if (!d) continue;
              var trial = heights.slice();
              trial[a] += d; trial[b] -= d;
              var sp = spread(trial);
              if (sp < cur - 1e-6 && (!best || sp < best.spread)) best = { a: a, b: b, ia: ia, ib: ib, d: d, spread: sp };
            }
          }
        }
      }
      if (!best) break;
      var swap = colItems[best.a][best.ia];
      colItems[best.a][best.ia] = colItems[best.b][best.ib];
      colItems[best.b][best.ib] = swap;
      heights[best.a] += best.d; heights[best.b] -= best.d;
    }
    colItems.forEach(function (list, idx) {
      list.forEach(function (item) { colEls[idx].appendChild(item); });
    });
    hidden.forEach(function (item) { colEls[0].appendChild(item); });
  }

  function applyGalleryFilter(filter) {
    galleryFilter = filter;
    galleryItems.forEach(function (item) {
      var match = filter === 'all' || item.getAttribute('data-cat') === filter;
      item.classList.toggle('is-hidden', !match);
    });
    galleryTabs.forEach(function (tab) {
      var active = tab.getAttribute('data-gfilter') === filter;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    layoutGallery(true);
  }
  galleryTabs.forEach(function (tab) {
    tab.addEventListener('click', function () { applyGalleryFilter(tab.getAttribute('data-gfilter')); });
  });
  layoutGallery(true);
  window.addEventListener('load', function () { layoutGallery(true); });
  var galleryResizeTimer = null;
  window.addEventListener('resize', function () {
    if (galleryResizeTimer) clearTimeout(galleryResizeTimer);
    galleryResizeTimer = setTimeout(function () { layoutGallery(false); }, 140);
  });

  var lightbox = $('#lightbox');
  if (lightbox && galleryItems.length) {
    var lbImg = $('#lbImg'), lbCat = $('#lbCat'), lbCaption = $('#lbCaption'), lbCount = $('#lbCount');
    var lbClose = $('#lbClose'), lbPrev = $('#lbPrev'), lbNext = $('#lbNext');
    var lbList = [], lbIndex = 0, lbLastFocus = null;

    var renderLightbox = function () {
      var item = lbList[lbIndex];
      if (!item) return;
      var srcImg = $('img', item);
      lbImg.src = srcImg.currentSrc || srcImg.src;
      lbImg.alt = srcImg.alt || '';
      if (srcImg.getAttribute('width')) lbImg.setAttribute('width', srcImg.getAttribute('width'));
      if (srcImg.getAttribute('height')) lbImg.setAttribute('height', srcImg.getAttribute('height'));
      lbCat.textContent = CAT_LABELS[item.getAttribute('data-cat')] || '';
      lbCaption.textContent = item.getAttribute('data-caption') || '';
      lbCount.textContent = (lbIndex + 1) + ' / ' + lbList.length;
    };
    var openLightbox = function (item) {
      lbLastFocus = item;
      /* Read DOM order, which is the visual column order created by layoutGallery. */
      lbList = $$('#galleryGrid .g-item').filter(function (i) { return !i.classList.contains('is-hidden'); });
      lbIndex = Math.max(0, lbList.indexOf(item));
      renderLightbox();
      lightbox.hidden = false;
      doc.body.classList.add('no-scroll');
      lbClose.focus({ preventScroll: true });
    };
    var closeLightbox = function () {
      lightbox.hidden = true;
      doc.body.classList.remove('no-scroll');
      if (lbLastFocus) lbLastFocus.focus({ preventScroll: true });
    };
    var stepLightbox = function (dir) {
      if (!lbList.length) return;
      lbIndex = (lbIndex + dir + lbList.length) % lbList.length;
      renderLightbox();
    };

    galleryItems.forEach(function (item) {
      item.addEventListener('click', function () { openLightbox(item); });
    });
    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    lbNext.addEventListener('click', function () { stepLightbox(1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-lb-close')) closeLightbox();
    });
    doc.addEventListener('keydown', function (e) {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
      else trapFocus(e, lightbox);
    });
    /* touch swipe on mobile */
    var touchX = null, touchY = null;
    lightbox.addEventListener('touchstart', function (e) {
      touchX = e.changedTouches[0].clientX; touchY = e.changedTouches[0].clientY;
    }, { passive: true });
    lightbox.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      var dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) stepLightbox(dx < 0 ? 1 : -1);
      touchX = touchY = null;
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Reviews carousel
     ------------------------------------------------------------------------ */
  var revViewport = $('#reviewViewport');
  var revTrack = $('#reviewTrack');
  var revPrev = $('#revPrev');
  var revNext = $('#revNext');
  if (revViewport && revTrack && revPrev && revNext) {
    var revStep = function () {
      var card = revTrack.children[0];
      if (!card) return 320;
      var styles = window.getComputedStyle(revTrack);
      var gap = parseFloat(styles.columnGap || styles.gap) || 18;
      return card.getBoundingClientRect().width + gap;
    };
    var updateRevArrows = function () {
      var max = revViewport.scrollWidth - revViewport.clientWidth;
      revPrev.disabled = revViewport.scrollLeft <= 4;
      revNext.disabled = revViewport.scrollLeft >= max - 4;
    };
    var goRev = function (dir) {
      revViewport.scrollBy({ left: dir * revStep(), behavior: reducedMotion ? 'auto' : 'smooth' });
    };
    revPrev.addEventListener('click', function () { goRev(-1); });
    revNext.addEventListener('click', function () { goRev(1); });
    var revRaf = null;
    revViewport.addEventListener('scroll', function () {
      if (revRaf) return;
      revRaf = requestAnimationFrame(function () { revRaf = null; updateRevArrows(); });
    }, { passive: true });
    revViewport.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goRev(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goRev(1); }
    });
    window.addEventListener('resize', updateRevArrows);
    updateRevArrows();
  }

  /* ------------------------------------------------------------------------
     Opening hours & "Open now" status (IST)
     ------------------------------------------------------------------------ */
  function hoursForDow(dow) { return { open: dow === 0 ? 8 * 60 : 9 * 60, close: 21 * 60 }; }

  function updateOpenStatus() {
    var now = istNow();
    var dow = new Date(Date.UTC(now.y, now.m - 1, now.d)).getUTCDay();
    var mins = now.hh * 60 + now.mm;
    var today = hoursForDow(dow);
    var isOpen = mins >= today.open && mins < today.close;

    $$('#hoursList li').forEach(function (li) {
      li.classList.toggle('is-today', parseInt(li.getAttribute('data-day'), 10) === dow);
    });

    var pill = $('#openStatus');
    if (pill) {
      if (isOpen) pill.textContent = 'Open now · until ' + timeLabel(minutesToTime(today.close));
      else if (mins < today.open) pill.textContent = 'Closed · opens ' + timeLabel(minutesToTime(today.open));
      else {
        var nextDow = (dow + 1) % 7;
        pill.textContent = 'Closed · opens ' + DAY_NAMES[nextDow] + ' ' + timeLabel(minutesToTime(hoursForDow(nextDow).open));
      }
      pill.classList.toggle('is-closed', !isOpen);
    }

    var heroText = $('#heroOpenText');
    if (heroText) {
      var pulse = $('.hero__open .pulse');
      if (isOpen) {
        heroText.textContent = 'Open now · until ' + timeLabel(minutesToTime(today.close));
        if (pulse) pulse.classList.remove('is-closed');
      } else if (mins < today.open) {
        heroText.textContent = 'Opens today at ' + timeLabel(minutesToTime(today.open));
        if (pulse) pulse.classList.add('is-closed');
      } else {
        var nd = (dow + 1) % 7;
        heroText.textContent = 'Opens ' + DAY_NAMES[nd] + ' at ' + timeLabel(minutesToTime(hoursForDow(nd).open));
        if (pulse) pulse.classList.add('is-closed');
      }
    }
  }
  updateOpenStatus();
  window.setInterval(updateOpenStatus, 60000);

  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = istNow().y;

  /* ------------------------------------------------------------------------
     Appointment booking
     ------------------------------------------------------------------------ */
  var form = $('#bookingForm');
  if (form) {
    var els = {
      service: $('#bkService'), date: $('#bkDate'), time: $('#bkTime'), name: $('#bkName'),
      phone: $('#bkPhone'), notes: $('#bkNotes'), website: $('#bkWebsite'), submit: $('#bkSubmit'),
      alert: $('#formAlert'), status: $('#formStatus'), slotNote: $('#slotNote'), dateHint: $('#dateHint'),
      notesCount: $('#notesCount'), success: $('#bookingSuccess'), fallback: $('#bookingFallback'),
      phoneWrap: form.querySelector('.phone-wrap')
    };
    var submitLabel = $('.btn__label', els.submit);
    var submitDefaultLabel = submitLabel ? submitLabel.textContent : 'Request Appointment';
    var submitting = false;
    var availability = null;      /* { date, online, slots:[{time, remaining, available}] } */
    var availabilityToken = 0;

    var PHONE_RE = /^[6-9]\d{9}$/;
    var NAME_RE;
    try { NAME_RE = new RegExp("^[\\p{L}][\\p{L}\\p{M} .'\\-]*$", 'u'); }
    catch (err) { NAME_RE = /^[A-Za-z][A-Za-z .'\-]*$/; }
    var ERROR_KEYS = ['service', 'date', 'time', 'name', 'phone', 'notes'];

    function errorEl(id) { return form.querySelector('[data-error-for="' + id + '"]'); }
    function clearFieldError(id) {
      var el = errorEl(id);
      if (el) { el.hidden = true; el.textContent = ''; }
      var input = els[id];
      if (input) input.removeAttribute('aria-invalid');
      if (id === 'phone' && els.phoneWrap) els.phoneWrap.classList.remove('is-invalid');
    }
    function setFieldError(id, msg) {
      var el = errorEl(id);
      if (!el) return;
      el.textContent = msg;
      el.hidden = false;
      var input = els[id];
      if (input) input.setAttribute('aria-invalid', 'true');
      if (id === 'phone' && els.phoneWrap) els.phoneWrap.classList.add('is-invalid');
    }
    function hideAlert() { els.alert.hidden = true; els.alert.textContent = ''; }
    function showAlert(msg) { els.alert.textContent = msg; els.alert.hidden = false; }
    function showForm() { form.hidden = false; els.success.hidden = true; els.fallback.hidden = true; }
    window.__thpClearFieldError = clearFieldError;
    window.__thpResetToForm = showForm;

    function setLoading(on) {
      submitting = on;
      els.submit.classList.toggle('is-loading', on);
      els.submit.disabled = on;
      form.setAttribute('aria-busy', on ? 'true' : 'false');
      if (submitLabel) submitLabel.textContent = on ? 'Sending request…' : submitDefaultLabel;
    }

    /* Date bounds (IST) */
    var todayISO = isoToday();
    var maxISO = addDaysISO(todayISO, MAX_ADVANCE_DAYS);
    els.date.min = todayISO;
    els.date.max = maxISO;
    var getDefaultDate = function () {
      var n = istNow();
      return (n.hh * 60 + n.mm >= 20 * 60) ? addDaysISO(isoToday(), 1) : isoToday();
    };
    if (!els.date.value || els.date.value < todayISO || els.date.value > maxISO) els.date.value = getDefaultDate();

    function timePlaceholder(text) {
      els.time.innerHTML = '';
      var o = doc.createElement('option');
      o.value = '';
      o.textContent = text;
      els.time.appendChild(o);
    }
    function hhmmToMinutes(hhmm) {
      var bits = String(hhmm || '').split(':');
      return (+bits[0]) * 60 + (+bits[1]);
    }
    function offlineSlotsFor(iso, sched) {
      var n = istNow();
      var nowMins = n.hh * 60 + n.mm;
      var isToday = iso === toISO(n.y, n.m, n.d);
      return sched.slots.map(function (t) {
        var past = isToday && hhmmToMinutes(t) <= nowMins;
        return { time: t, remaining: SLOT_CAPACITY, available: !past, past: past };
      });
    }
    function slotNoteText(slots) {
      var past = slots.filter(function (s) { return s.past; }).length;
      var full = slots.filter(function (s) { return !s.available && !s.past; }).length;
      var parts = [];
      if (past) parts.push(past + (past === 1 ? ' time has' : ' times have') + ' already passed today');
      if (full) parts.push(full + (full === 1 ? ' time is' : ' times are') + ' already fully requested');
      return parts.length
        ? parts.join('; ') + ' — greyed out.'
        : null;
    }
    function renderSlots(slots, preferred) {
      els.time.innerHTML = '';
      var ph = doc.createElement('option');
      ph.value = '';
      ph.textContent = 'Select a time…';
      els.time.appendChild(ph);
      slots.forEach(function (s) {
        var o = doc.createElement('option');
        o.value = s.time;
        o.textContent = timeLabel(s.time) + (!s.available ? (s.past ? ' — time has passed' : ' — fully requested') : '');
        if (!s.available) o.disabled = true;
        els.time.appendChild(o);
      });
      if (preferred && slots.some(function (s) { return s.time === preferred && s.available; })) els.time.value = preferred;
    }
    function loadSlots(iso, preferred) {
      var sched = scheduleForDate(iso);
      var token = ++availabilityToken;
      availability = null;
      if (!sched) {
        timePlaceholder('Select a date first…');
        els.time.disabled = true;
        if (els.slotNote) els.slotNote.textContent = 'Pick a date to see available times.';
        return;
      }
      timePlaceholder('Loading times…');
      els.time.disabled = true;
      if (els.slotNote) els.slotNote.textContent = 'Checking availability…';
      fetch('api/availability?date=' + encodeURIComponent(iso), { headers: { 'Accept': 'application/json' }, cache: 'no-store' })
        .then(function (res) { if (!res.ok) throw new Error('unavailable'); return res.json(); })
        .then(function (data) {
          if (token !== availabilityToken) return;
          var map = {};
          (data.slots || []).forEach(function (s) { map[s.time] = s; });
          var slots = sched.slots.map(function (t) {
            var s = map[t];
            if (s) return { time: t, remaining: s.remaining, available: !!s.available, past: !!s.past };
            return { time: t, remaining: SLOT_CAPACITY, available: false, past: false };
          });
          availability = { date: iso, online: true, slots: slots };
          renderSlots(slots, preferred);
          els.time.disabled = false;
          if (els.slotNote) els.slotNote.textContent = slotNoteText(slots) || 'Half-hour slots, in IST. All times currently open.';
        })
        .catch(function () {
          if (token !== availabilityToken) return;
          var slots = offlineSlotsFor(iso, sched);
          availability = { date: iso, online: false, slots: slots };
          renderSlots(slots, preferred);
          els.time.disabled = false;
          if (els.slotNote) els.slotNote.textContent = (slotNoteText(slots) || 'Half-hour slots, in IST.') + ' Live availability is offline — the salon will confirm your time.';
        });
    }

    function normalizePhone(raw) {
      var digits = String(raw || '').replace(/\D/g, '');
      if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
      else if (digits.length === 11 && digits.charAt(0) === '0') digits = digits.slice(1);
      return digits;
    }
    function readValues() {
      return {
        service: els.service.value, date: els.date.value, time: els.time.value,
        name: els.name.value, phone: els.phone.value, notes: els.notes.value
      };
    }
    function validate(values) {
      var errors = {};
      var validService = Array.prototype.some.call(els.service.options, function (o) { return o.value && o.value === values.service; });
      if (!values.service) errors.service = 'Please choose a service.';
      else if (!validService) errors.service = 'Please choose a service from the list.';

      var dp = parseISO(values.date);
      if (!values.date || !dp) errors.date = 'Please choose a preferred date.';
      else if (values.date < todayISO) errors.date = 'Please choose today or a later date.';
      else if (values.date > maxISO) errors.date = 'Please choose a date within the next ' + MAX_ADVANCE_DAYS + ' days.';

      if (!values.time) errors.time = 'Please choose a time.';
      else if (dp && scheduleForDate(values.date).slots.indexOf(values.time) === -1) errors.time = 'Please choose one of the listed times.';
      else if (availability && availability.online && availability.date === values.date) {
        var slot = availability.slots.filter(function (s) { return s.time === values.time; })[0];
        if (!slot || !slot.available) errors.time = 'That time has just been fully requested. Please pick another.';
      }

      var nm = values.name.trim().replace(/\s+/g, ' ');
      if (nm.length < 2) errors.name = 'Please enter your name.';
      else if (nm.length > 80) errors.name = 'Please keep your name under 80 characters.';
      else if (!NAME_RE.test(nm)) errors.name = 'Please use letters, spaces, dots or hyphens only.';

      var phone = normalizePhone(values.phone);
      if (!phone) errors.phone = 'Please enter your mobile number.';
      else if (!PHONE_RE.test(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number (starting 6–9).';

      if (values.notes.length > 500) errors.notes = 'Please keep notes under 500 characters.';

      return {
        errors: errors,
        clean: { service: values.service, date: values.date, time: values.time, name: nm, phone: phone, notes: values.notes.trim() }
      };
    }

    function buildMessage(v, reference) {
      var lines = ["Hello The Hair Poetry! I'd like to request an appointment."];
      if (reference) lines.push('Booking reference: ' + reference);
      lines.push('Name: ' + v.name);
      lines.push('Service: ' + v.service);
      lines.push('Preferred date: ' + dateLabel(v.date));
      lines.push('Preferred time: ' + timeLabel(v.time) + ' IST');
      lines.push('Mobile: +91 ' + v.phone);
      if (v.notes) lines.push('Notes: ' + v.notes);
      lines.push(reference ? 'Please confirm my slot. Thank you!' : 'Please confirm availability. Thank you!');
      return lines.join('\n');
    }
    function waLink(text) { return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text); }
    function prettyPhone(p) { return '+91 ' + p.slice(0, 5) + ' ' + p.slice(5); }
    function firstName(n) {
      var f = String(n || '').trim().split(/\s+/)[0] || 'friend';
      return f.charAt(0).toUpperCase() + f.slice(1);
    }

    function showSuccess(b) {
      $('#succName').textContent = firstName(b.name);
      $('#succRef').textContent = b.reference;
      $('#succService').textContent = b.service;
      $('#succDate').textContent = dateLabel(b.date);
      $('#succTime').textContent = timeLabel(b.time) + ' IST';
      $('#succPhone').textContent = prettyPhone(b.phone);
      $('#succWa').href = waLink(buildMessage(b, b.reference));
      form.hidden = true;
      els.fallback.hidden = true;
      els.success.hidden = false;
      if (els.status) els.status.textContent = 'Appointment request saved. Your reference is ' + b.reference + '.';
      els.success.focus({ preventScroll: true });
      els.success.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    }
    function showFallback(v, msg) {
      $('#fbPreview').textContent = msg;
      $('#fbWa').href = waLink(msg);
      form.hidden = true;
      els.success.hidden = true;
      els.fallback.hidden = false;
      if (els.status) els.status.textContent = 'Online booking is unavailable. Please send your request on WhatsApp.';
      els.fallback.focus({ preventScroll: true });
      els.fallback.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (submitting) return;
      hideAlert();
      var result = validate(readValues());
      ERROR_KEYS.forEach(function (id) {
        if (result.errors[id]) setFieldError(id, result.errors[id]);
        else clearFieldError(id);
      });
      var firstError = ERROR_KEYS.filter(function (id) { return result.errors[id]; })[0];
      if (firstError) {
        if (els[firstError] && els[firstError].focus) els[firstError].focus();
        if (els.status) els.status.textContent = 'Please fix the highlighted fields.';
        return;
      }
      var clean = result.clean;
      setLoading(true);
      if (els.status) els.status.textContent = 'Sending your appointment request…';
      var payload = {
        service: clean.service, date: clean.date, time: clean.time, name: clean.name,
        phone: clean.phone, notes: clean.notes, website: els.website ? els.website.value : ''
      };
      fetch('api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          var ct = res.headers.get('content-type') || '';
          if (ct.indexOf('application/json') === -1) return { status: res.status, data: null };
          return res.json().then(
            function (data) { return { status: res.status, data: data }; },
            function () { return { status: res.status, data: null }; }
          );
        })
        .then(function (r) {
          if (r.status === 201 && r.data && r.data.booking && r.data.booking.reference) {
            showSuccess(r.data.booking);
            return;
          }
          if (r.status === 400 || r.status === 409 || r.status === 422) {
            var d = r.data || {};
            if (d.errors && typeof d.errors === 'object') {
              var firstKey = null;
              ERROR_KEYS.forEach(function (id) {
                if (d.errors[id]) { setFieldError(id, d.errors[id]); if (!firstKey) firstKey = id; }
              });
              if (firstKey) {
                showAlert(d.message || 'Please check the highlighted fields.');
                if (els[firstKey].focus) els[firstKey].focus();
              } else {
                showAlert(d.message || 'Please check your details and try again.');
              }
            } else {
              showAlert(d.message || 'Please check your details and try again.');
            }
            if (d.code === 'SLOT_FULL') loadSlots(clean.date, '');
            return;
          }
          if (r.status === 429) {
            showAlert('Too many requests in a row. Please wait a minute and try again, or message us on WhatsApp.');
            return;
          }
          /* Server not reachable / booking API unavailable → hand off to WhatsApp */
          showFallback(clean, buildMessage(clean, null));
        })
        .catch(function () {
          showFallback(clean, buildMessage(clean, null));
        })
        .then(function () { setLoading(false); });
    });

    /* Field-level validation feedback */
    els.date.addEventListener('change', function () {
      clearFieldError('date');
      clearFieldError('time');
      var iso = els.date.value;
      if (!parseISO(iso)) {
        availability = null;
        availabilityToken++;
        timePlaceholder('Select a date first…');
        els.time.disabled = true;
        return;
      }
      loadSlots(iso, '');
    });
    els.service.addEventListener('change', function () { clearFieldError('service'); });
    els.time.addEventListener('change', function () { clearFieldError('time'); });
    els.name.addEventListener('input', function () { clearFieldError('name'); });
    els.phone.addEventListener('input', function () { clearFieldError('phone'); });
    els.notes.addEventListener('input', function () {
      clearFieldError('notes');
      if (els.notesCount) els.notesCount.textContent = els.notes.value.length + ' / 500';
    });
    els.date.addEventListener('input', function () { clearFieldError('date'); });

    var succAgain = $('#succAgain');
    if (succAgain) succAgain.addEventListener('click', function () {
      form.reset();
      hideAlert();
      ERROR_KEYS.forEach(clearFieldError);
      els.date.value = getDefaultDate();
      if (els.notesCount) els.notesCount.textContent = '0 / 500';
      showForm();
      loadSlots(els.date.value, '');
      els.service.focus();
      var card = $('.booking__card');
      if (card) card.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    });
    var fbRetry = $('#fbRetry');
    if (fbRetry) fbRetry.addEventListener('click', function () {
      showForm();
      els.submit.focus();
    });

    if (els.notesCount) els.notesCount.textContent = els.notes.value.length + ' / 500';
    loadSlots(els.date.value, '');
  }
})();
