/* Alexey Dubov — personal site. Vanilla JS, no dependencies.
   Theme toggle, mobile nav, scroll progress, scroll reveals,
   portfolio/articles filters, active nav state, back-to-top. */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- theme toggle ---------- */
  var themeToggle = document.querySelector('.theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = docEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      docEl.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* ---------- mobile nav ---------- */
  var navToggle = document.querySelector('.nav-toggle');
  var navLinks = document.querySelector('.nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- scroll progress + nav shadow + back-to-top ---------- */
  var progress = document.querySelector('.scroll-progress');
  var nav = document.querySelector('nav');
  var backToTop = document.querySelector('.back-to-top');
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || docEl.scrollTop;
    var max = docEl.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (nav) nav.classList.toggle('scrolled', y > 10);
    if (backToTop) backToTop.classList.toggle('visible', y > 700);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- scroll reveals ---------- */
  var revealTargets = document.querySelectorAll(
    '.narrative-block, .principle-card, .venture-card, .portfolio-card, ' +
    '.standard-card, .writing-item, .media-item, .video-card, .focus-card, ' +
    '.proof-subsection h3, .section-label + .section-title'
  );
  if ('IntersectionObserver' in window && !reduceMotion) {
    docEl.classList.add('js');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });

    // stagger cards within their grid
    var groups = {};
    revealTargets.forEach(function (el) {
      var parent = el.parentElement;
      var key = parent && parent.className ? parent.className : 'other';
      groups[key] = (groups[key] || 0);
      var i = groups[key]++;
      if (i > 0 && i < 8) el.style.setProperty('--reveal-delay', (i * 0.06) + 's');
      el.setAttribute('data-reveal', '');
      io.observe(el);
    });
  }

  /* ---------- filters (portfolio by status, articles by source) ---------- */
  function setupFilter(barSelector, itemSelector, attr) {
    var bar = document.querySelector(barSelector);
    if (!bar) return;
    var items = document.querySelectorAll(itemSelector);
    bar.addEventListener('click', function (e) {
      var chip = e.target.closest('.filter-chip');
      if (!chip) return;
      bar.querySelectorAll('.filter-chip').forEach(function (c) {
        var isActive = c === chip;
        c.classList.toggle('active', isActive);
        c.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      var value = chip.getAttribute('data-value');
      items.forEach(function (item) {
        var match = value === 'all' || item.getAttribute(attr) === value;
        item.classList.toggle('is-hidden', !match);
      });
    });
  }
  setupFilter('[data-filter-bar="status"]', '.portfolio-card, .portfolio-subhead', 'data-status');
  setupFilter('[data-filter-bar="source"]', '.writing-item', 'data-source');
  setupFilter('[data-filter-bar="type"]', '.video-card', 'data-type');

  /* ---------- active nav link ---------- */
  var sections = document.querySelectorAll('main section[id]');
  var navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
  if ('IntersectionObserver' in window && sections.length && navAnchors.length) {
    var activeMap = {};
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        activeMap[entry.target.id] = entry.isIntersecting;
      });
      var current = null;
      sections.forEach(function (s) {
        if (activeMap[s.id] && !current) current = s.id;
      });
      navAnchors.forEach(function (a) {
        var isCurrent = !!current && a.getAttribute('href') === '#' + current;
        a.classList.toggle('active', isCurrent);
        if (isCurrent) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (s) { navIo.observe(s); });
  }
})();

/* ---------- newsletter (subscribe) ---------- */
(function () {
  var form = document.getElementById('subscribe-form');
  if (!form) return;
  var msg = document.getElementById('subscribe-msg');
  var btn = form.querySelector('.nf-submit');
  var nameInput = form.elements['full_name'];
  var emailInput = form.elements['email'];
  var nameErr = document.getElementById('sub-name-error');
  var emailErr = document.getElementById('sub-email-error');
  var ENDPOINT = 'https://dubov-us-subscribe.alexey-a63.workers.dev/subscribe';

  function say(text, ok) {
    if (!msg) return;
    msg.textContent = text;
    msg.className = 'form-msg ' + (ok ? 'ok' : 'err');
  }
  function validEmail(v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); }
  function fullNameOk(v) { return v.replace(/\s+/g, ' ').trim().length >= 2; }

  function fieldError(input, el, text) {
    if (!input || !el) return;
    if (text) {
      el.textContent = text;
      el.hidden = false;
      el.setAttribute('role', 'alert');
      input.setAttribute('aria-invalid', 'true');
    } else {
      el.textContent = '';
      el.hidden = true;
      el.removeAttribute('role');
      input.removeAttribute('aria-invalid');
    }
  }
  function clearErrors() {
    fieldError(nameInput, nameErr, '');
    fieldError(emailInput, emailErr, '');
  }

  // Clear a field's error as soon as the person starts fixing it
  if (nameInput) nameInput.addEventListener('input', function () { fieldError(nameInput, nameErr, ''); });
  if (emailInput) emailInput.addEventListener('input', function () { fieldError(emailInput, emailErr, ''); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErrors();
    var fullName = nameInput ? (nameInput.value || '').replace(/\s+/g, ' ').trim() : '';
    var email = (form.email.value || '').trim();
    var consent = form.consent.checked;
    var hp = form.website.value;
    var tsEl = form.querySelector('[name="cf-turnstile-response"]');
    var token = tsEl ? tsEl.value : '';

    if (!fullNameOk(fullName)) {
      fieldError(nameInput, nameErr, 'Please enter your full name.');
      say('Please enter your full name.', false);
      if (nameInput) nameInput.focus();
      return;
    }
    if (!validEmail(email)) {
      fieldError(emailInput, emailErr, 'Please enter a valid email address.');
      say('Please enter a valid email address.', false);
      emailInput.focus();
      return;
    }
    if (!consent) { say('Please tick the consent box.', false); return; }
    if (!token) { say('Please complete the quick check above.', false); return; }

    btn.disabled = true;
    say('Subscribing…', true);
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, full_name: fullName, consent: consent, website: hp, 'cf-turnstile-response': token })
    })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (o) {
        if (o.j && o.j.ok) {
          say('You’re on the list. Thank you! I just sent you a short note by email.', true);
          form.reset();
          clearErrors();
          if (window.turnstile && window.turnstile.reset) window.turnstile.reset();
        } else if (o.j && o.j.code === 'already_subscribed') {
          say('You’re already on the list.', true);
        } else if (o.j && o.j.code === 'invalid_name') {
          fieldError(nameInput, nameErr, 'Please enter your full name.');
          say('Please enter your full name.', false);
          if (nameInput) nameInput.focus();
        } else if (o.j && o.j.code === 'invalid_email') {
          fieldError(emailInput, emailErr, 'That email doesn’t look right.');
          say('That email doesn’t look right.', false);
          emailInput.focus();
        } else if (o.j && (o.j.code === 'captcha_failed' || o.j.code === 'captcha_required')) {
          say('The check didn’t pass — please try again.', false);
          if (window.turnstile && window.turnstile.reset) window.turnstile.reset();
        } else {
          say('Sorry — that didn’t work. Please try again.', false);
          if (window.turnstile && window.turnstile.reset) window.turnstile.reset();
        }
      })
      .catch(function () { say('Network error — please try again.', false); })
      .then(function () { btn.disabled = false; });
  });
})();
