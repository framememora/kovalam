/* Kovalam Vibe Beach Resorts: small site script. Everything works without it; this adds the
   mobile menu, stay filters, fade-ins and the WhatsApp enquiry builder. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Year + broken-image fallback (each image has a sand background colour)
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  $$('img').forEach(function (img) { img.addEventListener('error', function () { img.style.opacity = '0'; }, { once: true }); });

  // Header border on scroll
  var header = $('#header');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Mobile menu
  var btn = $('.menu'), nav = $('#nav');
  function setMenu(open) {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
  }
  btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); btn.focus(); } });

  // Highlight the nav link of the section in view
  if ('IntersectionObserver' in window) {
    var links = $$('.nav a[href^="#"]:not(.btn)');
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var t = $(a.getAttribute('href')); if (t) spy.observe(t); });
  }

  // Fade-up on scroll (once)
  var reveals = $$('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); obs.unobserve(en.target); } });
    }, { threshold: 0.15 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  // Stay filters
  var chips = $$('.chip'), stays = $$('.stay'), count = $('.filters__count');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter'), shown = 0;
      chips.forEach(function (c) { var on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
      stays.forEach(function (s) {
        var match = f === 'all' || s.getAttribute('data-tags').split(' ').indexOf(f) > -1;
        s.hidden = !match;
        if (match) { shown++; s.classList.add('is-in'); }
      });
      count.textContent = f === 'all' ? '' : shown + (shown === 1 ? ' stay matches' : ' stays match') + ' “' + chip.textContent + '”';
    });
  });

  // Per-stay photo galleries: swipe/scroll on the card, full-screen viewer per stay
  var lb = $('#lightbox');
  var lbState = { photos: [], i: 0, from: null };
  function lbShow(i) {
    var ph = lbState.photos; if (!ph.length) return;
    lbState.i = (i + ph.length) % ph.length;
    var p = ph[lbState.i];
    var img = $('.lb__img', lb);
    img.src = p.src; img.alt = lbState.name + ': ' + p.cap;
    $('.lb__cap', lb).textContent = p.cap;
    $('.lb__count', lb).textContent = (lbState.i + 1) + ' / ' + ph.length;
    $$('.lb__thumb', lb).forEach(function (t, k) {
      t.setAttribute('aria-current', String(k === lbState.i));
      if (k === lbState.i && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    var multi = ph.length > 1;
    $('.lb__prev', lb).hidden = !multi; $('.lb__next', lb).hidden = !multi; $('.lb__thumbs', lb).hidden = !multi;
    // warm the next photo
    if (multi) { var pre = new Image(); pre.src = ph[(lbState.i + 1) % ph.length].src; }
  }
  function lbOpen(gal, i) {
    lbState.photos = JSON.parse(gal.getAttribute('data-photos'));
    lbState.name = gal.getAttribute('data-name');
    lbState.from = document.activeElement;
    $('.lb__title', lb).textContent = lbState.name;
    $('.lb__thumbs', lb).innerHTML = lbState.photos.map(function (p, k) {
      return '<button type="button" class="lb__thumb" data-k="' + k + '" aria-label="Photo ' + (k + 1) + ': ' + p.cap.replace(/"/g, '&quot;') + '"><img src="' + p.thumb + '" alt=""></button>';
    }).join('');
    lb.hidden = false; document.documentElement.classList.add('no-scroll');
    lbShow(i || 0);
    $('.lb__close', lb).focus();
  }
  function lbClose() {
    lb.hidden = true; document.documentElement.classList.remove('no-scroll');
    if (lbState.from) lbState.from.focus();
  }
  if (lb) {
    $('.lb__close', lb).addEventListener('click', lbClose);
    $('.lb__prev', lb).addEventListener('click', function () { lbShow(lbState.i - 1); });
    $('.lb__next', lb).addEventListener('click', function () { lbShow(lbState.i + 1); });
    $('.lb__thumbs', lb).addEventListener('click', function (e) { var t = e.target.closest('.lb__thumb'); if (t) lbShow(+t.getAttribute('data-k')); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb__stage')) lbClose(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') lbClose();
      else if (e.key === 'ArrowLeft') lbShow(lbState.i - 1);
      else if (e.key === 'ArrowRight') lbShow(lbState.i + 1);
      else if (e.key === 'Tab') {
        var f = $$('button:not([hidden])', lb).filter(function (b) { return b.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    var sx = null, sy = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) lbShow(lbState.i + (dx < 0 ? 1 : -1));
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) lbClose();   // swipe down to close
      sx = sy = null;
    });
  }

  $$('.gal').forEach(function (gal) {
    var track = $('.gal__track', gal), slides = $$('.gal__slide', gal), dots = $$('.gal__dot', gal);
    var prev = $('.gal__prev', gal), next = $('.gal__next', gal);
    function current() { return Math.round(track.scrollLeft / (track.clientWidth || 1)); }
    function go(i) { i = Math.max(0, Math.min(slides.length - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); }
    function update() {
      var i = current();
      dots.forEach(function (d, k) { d.classList.toggle('is-on', k === i); });
      if (prev) prev.disabled = i <= 0;
      if (next) next.disabled = i >= slides.length - 1;
    }
    var t; track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(update, 60); }, { passive: true });
    prev && prev.addEventListener('click', function () { go(current() - 1); });
    next && next.addEventListener('click', function () { go(current() + 1); });
    $$('.gal__open', gal).forEach(function (b) { b.addEventListener('click', function () { lbOpen(gal, +b.getAttribute('data-i')); }); });
    var all = $('.gal__all', gal); all && all.addEventListener('click', function () { lbOpen(gal, current()); });
    update();

    // Auto-play: runs while the card is on screen. Scrolling the page past it never stops it;
    // only a real swipe, an arrow tap or keyboard focus pauses it, and it picks up again a few seconds later.
    // With 'reduce motion' on, photos still change but switch instantly (no sliding).
    if (slides.length < 2 || !('IntersectionObserver' in window)) return;
    var DELAY = 3500, RESUME = 6000, timer = null, resumeT = null, visible = false, pausedUntil = 0, autoMove = false;
    gal.style.setProperty('--gal-delay', DELAY + 'ms');
    function stop() { clearTimeout(timer); timer = null; gal.classList.remove('is-playing'); }
    function play() {
      stop();
      if (!visible || document.hidden || (lb && !lb.hidden)) return;
      var wait = pausedUntil - Date.now();
      if (wait > 0) { clearTimeout(resumeT); resumeT = setTimeout(play, wait); return; }
      gal.classList.add('is-playing');
      dots.forEach(function (d) { d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; });
      timer = setTimeout(function () {
        var i = current();
        autoMove = true;
        go(i >= slides.length - 1 ? 0 : i + 1);
        setTimeout(function () { autoMove = false; play(); }, 800);
      }, DELAY);
    }
    function pauseForUser() { pausedUntil = Date.now() + RESUME; play(); }
    gal.__play = play; gal.__stop = stop;
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) setTimeout(play, 300 + (gal.__order || 0) * 500); else stop();
    }, { threshold: 0.5 }).observe(gal);
    // a swipe the visitor makes (not our own auto-move) pauses for a moment
    track.addEventListener('scroll', function () { if (!autoMove) { pausedUntil = Date.now() + RESUME; stop(); clearTimeout(resumeT); resumeT = setTimeout(play, RESUME); } }, { passive: true });
    prev && prev.addEventListener('click', pauseForUser);
    next && next.addEventListener('click', pauseForUser);
    gal.addEventListener('keydown', pauseForUser);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : play(); });
  });
  // stagger the cards so they don't all change at once; resume after the photo viewer closes
  $$('.gal').forEach(function (g, i) { g.__order = i % 3; });
  if (lb) new MutationObserver(function () { $$('.gal').forEach(function (g) { if (g.__play) (lb.hidden ? g.__play() : g.__stop()); }); })
    .observe(lb, { attributes: true, attributeFilter: ['hidden'] });

  // Enquiry: show the chosen stay's photos and details right under the picker
  var info = $('#pickinfo');
  if (info) {
    var STAYS = JSON.parse(info.getAttribute('data-stays'));
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var ICON = {
      star: '<svg class="ico" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9L12 2.8Z" fill="currentColor"/></svg>',
      pin: '<svg class="ico" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" fill="currentColor"/></svg>',
      clock: '<svg class="ico" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
    };
    var fadeTimer = null;
    function renderStay(name) {
      clearInterval(fadeTimer);
      var d = STAYS[name];
      if (!d) {
        info.innerHTML = '<p class="pickinfo__help">Tell us your dates and what matters most (AC, budget, sea view) and we’ll suggest the right stay.</p>';
        info.hidden = false; return;
      }
      var imgs = d.photos.map(function (p, k) { return '<img src="' + esc(p.src) + '" alt="' + esc(d.name + ': ' + p.cap) + '"' + (k === 0 ? ' class="is-on"' : '') + ' loading="lazy">'; }).join('');
      info.innerHTML =
        '<div><div class="pickinfo__media">' + imgs + (d.photos.length ? '<p class="pickinfo__cap">' + esc(d.photos[0].cap) + '</p>' : '') + '</div>' +
        (d.total ? '<button type="button" class="pickinfo__all">See all ' + d.total + ' photos</button>' : '') + '</div>' +
        '<div><p class="pickinfo__kind">' + esc(d.n + ' · ' + d.kind) + '</p>' +
        '<p class="pickinfo__name">' + esc(d.name) + '</p><p class="pickinfo__line">' + esc(d.line) + '</p>' +
        '<p class="pickinfo__desc">' + esc(d.desc) + '</p>' +
        (d.rating ? '<p class="pickinfo__meta pickinfo__meta--rating">' + ICON.star + '<span><strong>' + esc(d.rating) + '</strong> on Google (' + esc(d.count) + ' reviews)</span></p>' : '') +
        (d.times ? '<p class="pickinfo__meta">' + ICON.clock + '<span>' + esc(d.times) + '</span></p>' : '') +
        '<p class="pickinfo__meta">' + ICON.pin + '<span>' + esc(d.where) + '</span></p>' +
        d.amen + '</div>';
      info.hidden = false;
      // restart the entrance animation
      info.style.animation = 'none'; info.offsetWidth; info.style.animation = '';
      var btn = $('.pickinfo__all', info), card = $('#' + d.id + ' .gal');
      if (btn && card) btn.addEventListener('click', function () { lbOpen(card, 0); });
      // gentle cross-fade through the photos
      var list = $$('.pickinfo__media img', info), cap = $('.pickinfo__cap', info), k = 0;
      if (list.length > 1) fadeTimer = setInterval(function () {
        if (document.hidden) return;
        list[k].classList.remove('is-on'); k = (k + 1) % list.length; list[k].classList.add('is-on');
        if (cap) cap.textContent = d.photos[k].cap;
      }, 3000);
    }
    $$('input[name="stay"]').forEach(function (r) {
      r.addEventListener('change', function () { if (r.checked) renderStay(r.value); });
      if (r.checked) renderStay(r.value);
    });
  }

  // Enquiry → WhatsApp message (no backend)
  var form = $('#enquiry');
  if (form) {
    var msg = $('#msg', form), inEl = $('#in', form), outEl = $('#out', form), err = $('#err-dates', form);
    var edited = false;
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    inEl.min = outEl.min = today.toISOString().slice(0, 10);

    function fmt(d) {
      if (!d) return '';
      var p = d.split('-'); var dt = new Date(+p[0], +p[1] - 1, +p[2]);
      return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    function compose() {
      var d = new FormData(form), stay = d.get('stay');
      var who = stay && stay !== 'help' ? stay : 'Kovalam Vibe';
      var s = 'Hello ' + who + ', ' + (stay && stay !== 'help' ? 'do you have a room for my trip?' : 'please suggest a stay for my trip.');
      if (d.get('in')) s += ' Check-in: ' + fmt(d.get('in')) + '.';
      if (d.get('out')) s += ' Check-out: ' + fmt(d.get('out')) + '.';
      s += ' Guests: ' + d.get('guests') + '.';
      if (d.get('room') !== 'Any') s += ' Room: ' + d.get('room') + '.';
      if (d.get('name')) s += ' Name: ' + d.get('name').trim() + '.';
      return s;
    }
    function refresh() { if (!edited) msg.value = compose(); }
    msg.addEventListener('input', function () { edited = true; });
    form.addEventListener('input', function (e) { if (e.target !== msg) refresh(); });
    form.addEventListener('change', function (e) { if (e.target !== msg) refresh(); });
    inEl.addEventListener('change', function () { if (inEl.value) outEl.min = inEl.value; });
    refresh();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.textContent = '';
      if (inEl.value && outEl.value && outEl.value <= inEl.value) {
        err.textContent = 'Check-out needs to be after check-in.'; outEl.focus(); return;
      }
      if (!msg.value.trim()) refresh();
      /* Optional Formspree hook:
         fetch('https://formspree.io/f/YOUR_FORM_ID', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }); */
      var url = 'https://wa.me/' + form.getAttribute('data-wa') + '?text=' + encodeURIComponent(msg.value.trim());
      var ok = $('.form__ok', form);
      $('[data-wa-link]', ok).href = url;
      ok.hidden = false;
      window.open(url, '_blank', 'noopener');
    });
  }
})();
