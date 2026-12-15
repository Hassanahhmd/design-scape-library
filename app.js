/* Design Scape Library — language switch and small page behaviour */
(function () {
  var STORE = 'dsl-lang';
  var root = document.documentElement;

  function detect() {
    var m = /[?&]lang=(ar|en)/.exec(location.search);
    if (m) return m[1];
    try {
      var saved = localStorage.getItem(STORE);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch (e) {}
    var nav = (navigator.language || 'en').toLowerCase();
    return nav.indexOf('ar') === 0 ? 'ar' : 'en';
  }

  function apply(lang) {
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    var wl = document.querySelectorAll('[data-wa-en]');
    for (var w = 0; w < wl.length; w++) {
      var h = wl[w].getAttribute('data-wa-' + (lang === 'ar' ? 'ar' : 'en'));
      if (h) wl[w].href = h;
    }
    var t = root.getAttribute('data-title-' + lang);
    if (t) document.title = t;
    var btn = document.getElementById('langBtn');
    if (btn) {
      btn.textContent = lang === 'ar' ? 'English' : 'العربية';
      btn.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل للعربية');
    }
    drawCustom();
  }


  /* ---------- licence plans ---------- */
  var RATE = 55, MARKUP = 15, SARU = 3.75, RENEW = 40;
  var C_BASE = 4800, C_PER = 1200, L_BASE = 7200, L_PER = 1700, D_MIN = 4, D_MAX = 50;
  var dev = D_MIN;

  function rnd(x) { return Math.floor(x + 0.5); }
  function usdOf(e) { return rnd(e / RATE * (1 + MARKUP / 100)); }
  function sarOf(e) { return rnd(e / RATE * (1 + MARKUP / 100) * SARU); }
  function num(x) { return x.toLocaleString('en-US'); }
  function money(e) { return '$' + num(usdOf(e)); }

  function setTerm(t) {
    var box = document.getElementById('plans');
    if (box) box.setAttribute('data-term', t);
    var b = document.querySelectorAll('.term-switch button');
    for (var i = 0; i < b.length; i++) {
      b[i].classList.toggle('on', b[i].getAttribute('data-term') === t);
    }
    document.body.classList.toggle('term-life', t === 'life');
  }

  function drawCustom() {
    var y = C_BASE + (dev - D_MIN) * C_PER;
    var l = L_BASE + (dev - D_MIN) * L_PER;
    var dn = document.getElementById('devN');
    if (dn) dn.textContent = String(dev);
    function put(term, egp) {
      var pr = document.querySelector('[data-price="' + term + '"]');
      if (pr) pr.textContent = money(egp);
      var en = document.querySelector('[data-alt="' + term + '-en"]');
      if (en) en.textContent = '\u2248 ' + num(egp) + ' EGP \u00b7 \u2248 ' + num(sarOf(egp)) + ' SAR';
      var ar = document.querySelector('[data-alt="' + term + '-ar"]');
      if (ar) ar.textContent = '\u2248 ' + num(egp) + ' \u062c\u0646\u064a\u0647 \u0645\u0635\u0631\u064a \u00b7 \u2248 ' + num(sarOf(egp)) + ' \u0631\u064a\u0627\u0644 \u0633\u0639\u0648\u062f\u064a';
      var re = document.querySelector('[data-ren="' + term + '-en"]');
      if (re) re.textContent = 'Renewal: ' + money(rnd(egp * RENEW / 100)) + ' a year.';
      var ra = document.querySelector('[data-ren="' + term + '-ar"]');
      if (ra) ra.textContent = '\u0627\u0644\u062a\u062c\u062f\u064a\u062f: ' + money(rnd(egp * RENEW / 100)) + ' \u0641\u064a \u0627\u0644\u0633\u0646\u0629.';
    }
    put('year', y);
    put('life', l);
    var lang = root.lang || 'en';
    var msg = lang === 'ar'
      ? '\u0623\u0647\u0644\u0627\u064b \u062d\u0633\u0646\u060c \u0639\u0627\u064a\u0632 \u0628\u0627\u0642\u0629 \u062f\u064a\u0632\u0627\u064a\u0646 \u0633\u0643\u064a\u0628 \u0644\u0627\u064a\u0628\u0631\u0627\u0631\u064a \u0627\u0644\u0645\u062e\u0635\u0635\u0629 \u0644\u0640' + dev + ' \u0623\u062c\u0647\u0632\u0629.'
      : 'Hi Hassan, I want the custom Design Scape Library plan for ' + dev + ' computers.';
    var links = document.querySelectorAll('[data-wa]');
    for (var i = 0; i < links.length; i++) {
      links[i].href = 'https://wa.me/201096978258?text=' + encodeURIComponent(msg);
    }
    var mi = document.querySelector('[data-step="-1"]');
    var pl = document.querySelector('[data-step="1"]');
    if (mi) mi.disabled = dev <= D_MIN;
    if (pl) pl.disabled = dev >= D_MAX;
  }

  // Videos: a lite YouTube embed. Poster first, the iframe is created only when the
  // player comes within 300px of the viewport.
  (function () {
    var shells = document.querySelectorAll('.vid-shell[data-yt]');
    if (!shells.length) return;
    function mount(a) {
      var id = a.getAttribute('data-yt');
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id +
        '?autoplay=1&mute=1&loop=1&playlist=' + id + '&playsinline=1&rel=0&modestbranding=1';
      f.title = a.querySelector('img') ? a.querySelector('img').alt : 'Design Scape Library video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.setAttribute('allowfullscreen', '');
      f.loading = 'lazy';
      a.classList.add('is-playing');
      a.appendChild(f);
    }
    if (!('IntersectionObserver' in window)) return;  // leave the poster and the YouTube link
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) { mount(entries[i].target); io.unobserve(entries[i].target); }
      }
    }, {rootMargin: '300px'});
    for (var k = 0; k < shells.length; k++) io.observe(shells[k]);
  })();

  apply(detect());

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('langBtn');
    if (btn) {
      btn.addEventListener('click', function () {
        var next = root.lang === 'ar' ? 'en' : 'ar';
        try { localStorage.setItem(STORE, next); } catch (e) {}
        apply(next);
      });
    }
    var sw = document.querySelectorAll('.term-switch button');
    for (var i = 0; i < sw.length; i++) {
      sw[i].addEventListener('click', function () { setTerm(this.getAttribute('data-term')); });
    }
    var st = document.querySelectorAll('[data-step]');
    for (var j = 0; j < st.length; j++) {
      st[j].addEventListener('click', function () {
        dev = Math.min(D_MAX, Math.max(D_MIN, dev + parseInt(this.getAttribute('data-step'), 10)));
        drawCustom();
      });
    }
    drawCustom();
    var y = document.getElementById('year');
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
