// Vital Capital Markets — interactions (no dependencies)
(function () {
  document.documentElement.classList.remove('no-js');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header state + scroll progress
  var header = document.querySelector('.site-header');
  var progress = document.querySelector('.progress');
  var heroBg = document.querySelector('.hero-bg');
  var ticking = false, scrolled = null, maxScroll = 1;
  // Page height is cached and refreshed only when the layout changes, not on every scroll
  function measure() { maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); }
  function onScroll() {
    var y = window.scrollY, s = y > 40;
    if (header && s !== scrolled) { scrolled = s; header.classList.toggle('scrolled', s); }
    if (progress) progress.style.transform = 'scaleX(' + Math.min(1, y / maxScroll).toFixed(4) + ')';
    if (heroBg && !reduced && y < window.innerHeight * 1.2) heroBg.style.transform = 'translate3d(0,' + (y * 0.25).toFixed(1) + 'px,0)';
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  measure();
  onScroll();

  // Mobile menu
  var toggle = document.querySelector('.menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open);
    });
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      a.addEventListener('click', function () { document.body.classList.remove('nav-open'); });
    });
  }

  // Count-up figures
  function countUp(el) {
    var target = parseFloat(el.dataset.count);
    var decimals = (el.dataset.count.split('.')[1] || '').length;
    var prefix = el.dataset.prefix || '';
    var suffix = el.dataset.suffix || '';
    if (reduced) { el.textContent = prefix + target.toFixed(decimals) + suffix; return; }
    var start = null;
    function frame(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / 1800, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Reveal on scroll
  var targets = document.querySelectorAll('.reveal, .reveal-fade, .stagger, .line-reveal, [data-count]');
  if (!('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('in'); if (el.dataset.count) countUp(el); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        if (e.target.dataset.count) countUp(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  }

  // Portfolio filters
  var filters = document.querySelectorAll('.filter');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filters.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      var f = btn.dataset.filter;
      document.querySelectorAll('.project[data-cat]').forEach(function (p) {
        p.classList.toggle('hidden', f !== 'all' && p.dataset.cat.split(' ').indexOf(f) === -1);
      });
    });
  });

  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();
})();

// Preselect contact topic from ?topic=
(function () {
  var sel = document.getElementById('topic');
  var m = /[?&]topic=([a-z]+)/.exec(window.location.search);
  if (sel && m && sel.querySelector('option[value="' + m[1] + '"]')) sel.value = m[1];
})();

// Contact form: opens the visitor's email app with the inquiry filled in
(function () {
  var form = document.getElementById('inquiry');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var name = f.first_name.value.trim() + ' ' + f.last_name.value.trim();
    var topic = f.topic.options[f.topic.selectedIndex].text;
    var lines = [f.message.value.trim(), '', name, f.email.value.trim()];
    if (f.phone.value.trim()) lines.push(f.phone.value.trim());
    window.location.href = 'mailto:info@vitalcm.com?subject=' + encodeURIComponent('Website inquiry: ' + topic) +
      '&body=' + encodeURIComponent(lines.join('\r\n'));
    document.getElementById('form-status').textContent =
      'Your email app should now be open. Press send there to finish. If nothing opened, write to info@vitalcm.com.';
  });
})();
