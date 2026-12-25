/* Design Scape Library — Customer Experience, Motion & Paddle-Ready Checkout Controller */
(function () {
  var STORE = 'dsl-lang';
  var root = document.documentElement;
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Paddle-ready checkout configuration ----------
     Tomorrow when Paddle approves: switch mode to 'paddle', set clientToken & priceIds! */
  var DSL_CHECKOUT = {
    mode: 'whatsapp', // 'whatsapp' | 'paddle'
    clientToken: '',
    priceIds: {
      '1-year': '', '1-life': '',
      '2-year': '', '2-life': '',
      '3-year': '', '3-life': ''
    }
  };

  /* ---------- Smart bilingual detection ----------
     Opens in Arabic for Arabic browsers & MENA timezones (even on English Windows),
     and in English for international visitors / Paddle review bots unless overridden. */
  function detect() {
    var m = /[?&]lang=(ar|en)/.exec(location.search);
    if (m) return m[1];
    try {
      var saved = localStorage.getItem(STORE);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch (e) {}
    var nav = (navigator.language || '').toLowerCase();
    if (nav.indexOf('ar') === 0) return 'ar';
    try {
      var tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      if (/^(Africa\/(Cairo|Casablanca|Tunis|Algiers|Tripoli|Khartoum)|Asia\/(Riyadh|Dubai|Kuwait|Qatar|Bahrain|Muscat|Amman|Baghdad|Beirut|Damascus|Gaza|Hebron|Aden))$/.test(tz)) {
        return 'ar';
      }
    } catch (e) {}
    return 'en';
  }

  var studioSyncLang = null;
  var baSyncLang = null;
  var curCurrency = 'USD';

  function apply(lang, animate) {
    var doSwap = function () {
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
      renderCurrency(curCurrency, false);
      if (studioSyncLang) studioSyncLang();
      if (baSyncLang) baSyncLang();
    };

    if (animate && !REDUCED) {
      if (document.startViewTransition) {
        document.startViewTransition(doSwap);
        return;
      }
      document.body.classList.remove('lang-fade');
      void document.body.offsetWidth;
      document.body.classList.add('lang-fade');
    }
    doSwap();
  }

  /* ---------- Licence plans & currency converter ---------- */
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
    popPrices();
  }

  function popPrices() {
    if (REDUCED) return;
    var els = document.querySelectorAll('.plan-price');
    for (var i = 0; i < els.length; i++) {
      els[i].classList.remove('pop');
      void els[i].offsetWidth;
      els[i].classList.add('pop');
    }
  }

  function unitLabel(cur, once, lang) {
    if (lang === 'ar') {
      var cname = cur === 'EGP' ? 'ج.م' : (cur === 'SAR' ? 'ر.س' : 'دولار');
      return cname + (once ? ' مرة واحدة' : ' / سنة');
    }
    var ename = cur === 'EGP' ? 'EGP' : (cur === 'SAR' ? 'SAR' : 'USD');
    return ename + (once ? ' once' : ' / year');
  }

  function renderCurrency(cur, shouldPop) {
    curCurrency = cur;
    var lang = root.lang || 'en';
    var btns = document.querySelectorAll('#curSwitch button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', btns[i].getAttribute('data-cur') === cur);
    }
    var prices = document.querySelectorAll('.plan-price[data-usd]');
    for (var p = 0; p < prices.length; p++) {
      var box = prices[p];
      var once = box.getAttribute('data-once') === '1';
      var valEl = box.querySelector('.js-p-val');
      var unitEl = box.querySelector('.js-p-unit');
      if (valEl) {
        if (cur === 'EGP') valEl.textContent = box.getAttribute('data-egp');
        else if (cur === 'SAR') valEl.textContent = box.getAttribute('data-sar');
        else valEl.textContent = box.getAttribute('data-usd');
      }
      if (unitEl) {
        unitEl.textContent = unitLabel(cur, once, lang);
      }
    }
    drawCustom();
    if (shouldPop) popPrices();
  }

  function drawCustom() {
    var y = C_BASE + (dev - D_MIN) * C_PER;
    var l = L_BASE + (dev - D_MIN) * L_PER;
    var dn = document.getElementById('devN');
    if (dn) dn.textContent = String(dev);
    var lang = root.lang || 'en';

    function formatCustomMain(egp) {
      if (curCurrency === 'EGP') return num(egp);
      if (curCurrency === 'SAR') return num(sarOf(egp));
      return money(egp);
    }

    function put(term, egp, once) {
      var pr = document.querySelector('[data-price="' + term + '"]');
      if (pr) pr.textContent = formatCustomMain(egp);
      var uSel = once ? '.js-c-unit-lf' : '.js-c-unit-yr';
      var uEl = document.querySelector(uSel);
      if (uEl) uEl.textContent = unitLabel(curCurrency, once, lang);

      var en = document.querySelector('[data-alt="' + term + '-en"]');
      if (en) en.textContent = '\u2248 ' + num(egp) + ' EGP \u00b7 \u2248 ' + num(sarOf(egp)) + ' SAR';
      var ar = document.querySelector('[data-alt="' + term + '-ar"]');
      if (ar) ar.textContent = '\u2248 ' + num(egp) + ' \u062c.\u0645 \u00b7 \u2248 ' + num(sarOf(egp)) + ' \u0631.\u0633';
      var re = document.querySelector('[data-ren="' + term + '-en"]');
      if (re) re.textContent = 'Renewal: ' + money(rnd(egp * RENEW / 100)) + ' a year.';
      var ra = document.querySelector('[data-ren="' + term + '-ar"]');
      if (ra) ra.textContent = '\u0627\u0644\u062a\u062c\u062f\u064a\u062f: ' + money(rnd(egp * RENEW / 100)) + ' \u0641\u064a \u0627\u0644\u0633\u0646\u0629.';
    }
    put('year', y, false);
    put('life', l, true);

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

  /* Apply initial language right away */
  apply(detect(), false);

  /* ---------- Interactive Hero Studio (Kitchen + Dressing Room) ---------- */
  function initHeroStudio() {
    var S = document.getElementById('kit');
    if (!S) return;

    var LBL = {
      ar: {
        tabK: 'المطبخ', tabD: 'الدريسنج',
        stM: 'مودرن', stC: 'كلاسيك', stN: 'نيو كلاسيك',
        openD: 'افتح / اقفل', paperH: 'قائمة التقطيع + عرض السعر', paperOk: '✓ جاهزة للورشة',
        kitAria: 'معاينة تفاعلية لمطبخ من المكتبة', dAria: 'معاينة تفاعلية لدريسنج من المكتبة',
        c0: 'جرّب بنفسك: غيّر الستايل أو الخامة أو اضغط لفتح الضلف',
        c1: '1. الوحدات بتنزل بمقاساتها القياسية الحقيقية',
        c2: '2. الرخامة بتتفرد على طول الطقم أوتوماتيك',
        c3: '3. الوحدات العلوية وتجليد الحائط بضغطة',
        c4: '4. ضلف وأدراج ومقابض ثلاثية الأبعاد',
        c5: '5. الأجهزة والإضاءة المخفية تحت الوحدات',
        c6: '6. افتح الضلف والأدراج لفحص الداخل والتعارض',
        c7: '7. من مودرن لكلاسيك: تشكيل الضلفة نفسه بيتغير',
        c8: '8. وحّد خامة المطبخ كله بضغطة واحدة',
        c9: '9. قائمة التقطيع وعرض السعر جاهزين للطباعة!',
        d0: 'جرّب بنفسك: بدّل لون الخشب وافتح الضلف الزجاج',
        d1: '1. قواطيع وأرفف الدريسنج بتتقسم بمقاساتها',
        d2: '2. شمّاعات، أدراج داخلية، وأرفف أحذية',
        d3: '3. إضاءة LED دافئة جوه كل وحدة',
        d4: '4. ضلف زجاج سحّاب بإطار ألومنيوم',
        d5: '5. اسحب الضلف الزجاج وافتح الأدراج بلمسة',
        d6: '6. غيّر خامة الدريسنج بالكامل في لحظة',
        sw: ['أسود مطفي', 'خشب جوز', 'خشب أرو', 'أبيض دافئ', 'أخضر زيتي']
      },
      en: {
        tabK: 'Kitchen', tabD: 'Wardrobe',
        stM: 'Modern', stC: 'Classic', stN: 'Neo-classic',
        openD: 'Open / Close', paperH: 'Cut List + Quotation', paperOk: '✓ Workshop ready',
        kitAria: 'Interactive kitchen preview', dAria: 'Interactive wardrobe preview',
        c0: 'Try it yourself: pick a door style, finish, or click to open doors',
        c1: '1. Base units drop in at exact standard dimensions',
        c2: '2. Continuous worktop spans the run automatically',
        c3: '3. Wall cabinets & backsplash align in one click',
        c4: '4. Real 3D fronts, drawers & hardware',
        c5: '5. Built-in appliances & under-cabinet lighting',
        c6: '6. Open doors & drawers to inspect clearances',
        c7: '7. Modern to Classic: real door geometry changes',
        c8: '8. Unify the entire kitchen finish in one click',
        c9: '9. Panel cut list & priced quotation ready!',
        d0: 'Try it yourself: switch wood finish & slide the glass doors',
        d1: '1. Wardrobe bays and shelves built to size',
        d2: '2. Hanging rails, internal drawers & shoe racks',
        d3: '3. Warm integrated LED strips light each bay',
        d4: '4. Aluminium-framed sliding glass doors',
        d5: '5. Slide glass doors & pull drawers open',
        d6: '6. Swap the entire wardrobe finish in one click',
        sw: ['Matte Black', 'Walnut', 'Natural Oak', 'Warm White', 'Olive Green']
      }
    };

    function t(k) {
      var l = root.lang === 'ar' ? 'ar' : 'en';
      return (LBL[l] && LBL[l][k]) || '';
    }

    var SW = [
      { c: '#8D9A77', g: 0 },
      { c: '#7B4F2E', g: .9 },
      { c: '#C79A62', g: .8 },
      { c: '#F1ECE2', g: 0 },
      { c: '#34362F', g: 0 }
    ];

    function r(x, y, w, h, c, ex) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (c ? ' class="' + c + '"' : '') + (ex || '') + '/>';
    }
    function front(x, y, w, h, hd, cls, i) {
      var o = '<g class="f' + (cls ? ' ' + cls : '') + '" style="--i:' + i + '">' + r(x, y, w, h, 'fr', ' rx="1.5"') + r(x, y, w, h, 'gr');
      var b = Math.min(9, Math.min(w, h) * .18);
      o += r(x + b, y + b, w - 2 * b, h - 2 * b, 'cl', ' rx="2"') + r(x + b * .75, y + b * .75, w - 1.5 * b, h - 1.5 * b, 'nf', ' rx="1"');
      if (hd === 'l' || hd === 'r' || hd === 'lu' || hd === 'ru') {
        var hx = hd.charAt(0) === 'r' ? x + w - 7 : x + 7, y0 = hd.length > 1 ? y + h - 30 : y + 8;
        o += r(hx - 1.4, y0, 2.8, 22, 'hm', ' rx="1.4"') + '<circle class="hk" cx="' + hx + '" cy="' + (y0 + (hd.length > 1 ? 17 : 5)) + '" r="2.8"/>';
      } else {
        var hy = hd === 'b' ? y + h - 9 : y + 9;
        o += r(x + w / 2 - 17, hy - 1.4, 34, 2.8, 'hm', ' rx="1.4"') + '<circle class="hk" cx="' + (x + w / 2) + '" cy="' + hy + '" r="2.8"/>';
      }
      return o + '</g>';
    }

    var DEFS = '<defs><pattern id="pg" width="60" height="18" patternUnits="userSpaceOnUse"><path d="M0 4Q15 1 30 4T60 4M0 11Q20 8 35 12T60 10M0 16Q25 14 40 17T60 16" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".7"/></pattern>'
      + '<linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEF1F3"/><stop offset=".55" stop-color="#B6BCC1"/><stop offset="1" stop-color="#DCE1E4"/></linearGradient>'
      + '<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7AE" stop-opacity=".8"/><stop offset="1" stop-color="#FFE7AE" stop-opacity="0"/></linearGradient>'
      + '<pattern id="pm" width="140" height="12" patternUnits="userSpaceOnUse"><path d="M0 8C30 2 55 12 85 5S125 9 140 6" fill="none" stroke="#8E959B" stroke-opacity=".55" stroke-width=".6"/></pattern>'
      + '<pattern id="pt" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="#EDE6DA"/><path d="M0 .5H24M.5 0V12" stroke="#D6CAB6"/></pattern>'
      + '<linearGradient id="gl2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A3" stop-opacity=".85"/><stop offset=".6" stop-color="#FFE3A3" stop-opacity=".18"/><stop offset="1" stop-color="#FFE3A3" stop-opacity="0"/></linearGradient>'
      + '<linearGradient id="gsw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';

    function kitchen() {
      var o = DEFS;
      o += '<rect x="0" y="400" width="800" height="20" fill="#E6D8C1"/><ellipse cx="400" cy="402" rx="330" ry="6" fill="#000" opacity=".08"/>';
      o += '<g class="bs">' + r(100, 150, 600, 86, '', ' fill="url(#pt)"') + '</g>';
      for (var i = 0; i < 5; i++) {
        var x = 100 + i * 120;
        o += '<g class="u b" style="--i:' + i + '">' + r(x, 248, 120, 140, 'cb') + r(x + 4, 388, 112, 12, 'pl');
        if (i === 3) o += r(x + 4, 252, 112, 132, '', ' fill="#CDBFA6"') + r(x + 4, 316, 112, 3, '', ' fill="#B5A487"') + r(x + 12, 296, 18, 20, '', ' fill="#8D9A77" rx="3"') + r(x + 36, 288, 13, 28, '', ' fill="#C2610F" rx="3"') + r(x + 16, 350, 30, 30, '', ' fill="#E8E1D2" rx="4"');
        o += '</g>';
      }
      [100, 220, 460, 580].forEach(function (x, j) { o += '<g class="u w" style="--i:' + j + '">' + r(x, 40, 120, 110, 'cb') + '</g>'; });
      o += '<g class="wt">' + r(92, 236, 616, 12, 'wtp', ' rx="1"') + r(92, 236, 616, 12, '', ' fill="url(#pm)"') + '</g>';
      o += '<g class="ap"><rect x="386" y="40" width="28" height="94" fill="url(#gs)" stroke="#8C9399" stroke-width=".6"/><path d="M352 150H448L438 132H362Z" fill="url(#gs)" stroke="#8C9399" stroke-width=".6"/>'
        + r(366, 231, 68, 5, '', ' fill="#1D1F21" rx="1"') + '<ellipse class="ring" cx="384" cy="232" rx="9" ry="1.8"/><ellipse class="ring" cx="416" cy="232" rx="9" ry="1.8"/>'
        + r(484, 235, 74, 2, '', ' fill="#9AA1A6"') + '<path d="M545 236V214Q545 205 536 205H524V211" fill="none" stroke="#9AA1A6" stroke-width="3.6" stroke-linecap="round"/></g>';
      o += '<g class="lt"><path d="M362 150H438L468 236H332Z" fill="url(#gl)"/>';
      [100, 220, 460, 580].forEach(function (x) { o += r(x + 4, 150, 112, 3, '', ' fill="#FFE7AE"') + '<path d="M' + (x + 4) + ' 153H' + (x + 116) + 'L' + (x + 124) + ' 236H' + (x - 4) + 'Z" fill="url(#gl)" opacity=".7"/>'; });
      o += '</g>';
      var k = 0;
      o += front(102, 250, 57, 136, 'r', '', k++) + front(161, 250, 57, 136, 'l', '', k++);
      o += front(222, 250, 116, 44, 't', '', k++) + front(222, 296, 116, 44, 't', 'dr', k++) + front(222, 342, 116, 44, 't', '', k++);
      o += '<g class="f" style="--i:' + (k++) + '">' + r(342, 250, 116, 90, '', ' fill="url(#gs)" stroke="#8C9399" stroke-width=".6" rx="2"') + r(354, 268, 92, 58, 'win', ' rx="5"') + r(360, 256, 80, 3, '', ' fill="#7D858B" rx="1.5"') + r(388, 252, 24, 3, '', ' fill="#1B1D1F"') + '</g>';
      o += front(342, 342, 116, 44, 't', '', k++);
      o += '<g class="op">' + front(462, 250, 57, 136, 'r', '', k++) + '</g>' + front(521, 250, 57, 136, 'l', '', k++);
      o += front(582, 250, 57, 136, 'r', '', k++) + front(641, 250, 57, 136, 'l', '', k++);
      [[102, 'ru'], [161, 'lu'], [222, 'ru'], [281, 'lu'], [462, 'ru'], [521, 'lu']].forEach(function (a) { o += front(a[0], 42, 57, 106, a[1], '', k++); });
      o += front(582, 42, 116, 106, 'b', '', k++);
      return o;
    }

    function dressing() {
      var o = DEFS, k = 0, PAL = ['#2F3B4C', '#B9A07E', '#E9E4DA', '#7E4B3A', '#5E6B53', '#C9C1B5', '#384046', '#A3796A', '#D9B8A0'];
      function sh(x, y) { return r(x + 5, y, 110, 4, 'fr it', ' style="--i:' + (k++) + '"'); }
      function rod(x, y) { return r(x + 8, y, 104, 2.6, 'it', ' fill="url(#gs)" rx="1.3" style="--i:' + (k++) + '"'); }
      function hang(x, y, n, hmin, hmax, dress) {
        var q = '';
        for (var j = 0; j < n; j++) {
          var cx = x + 14 + j * (92 / (n - 1 || 1)), h = hmin + ((j * 37) % (hmax - hmin + 1)), c = PAL[(j * 4 + Math.round(x / 40)) % PAL.length];
          q += '<g class="it" style="--i:' + (k++) + '"><path d="M' + cx + ' ' + (y - 1) + 'l-6 7h12z" fill="none" stroke="#8C9399" stroke-width="1"/>'
            + (dress ? '<path d="M' + (cx - 5) + ' ' + (y + 6) + 'h10l6 ' + h + 'h-22z" fill="' + c + '"/>' : r(cx - 6, y + 6, 12, h, '', ' fill="' + c + '" rx="2"'))
            + r(cx - 0.5, y + 8, 1, h - 6, '', ' fill="#000" opacity=".12"') + '</g>';
        }
        return q;
      }
      function stack(x, y, n) {
        var q = '';
        for (var j = 0; j < n; j++) {
          var c = PAL[(j * 2 + x / 30) % PAL.length | 0];
          q += r(x, y - 10 * (j + 1), 26, 9, 'it', ' fill="' + c + '" rx="2" style="--i:' + (k++) + '"');
        }
        return q;
      }
      o += '<rect x="0" y="400" width="800" height="20" fill="#E6D8C1"/><ellipse cx="400" cy="402" rx="330" ry="6" fill="#000" opacity=".08"/>';
      for (var i = 0; i < 5; i++) {
        var x = 100 + i * 120;
        o += '<g class="u b" style="--i:' + i + '">' + r(x, 40, 120, 348, '', ' fill="#F6F1E8"') + r(x, 40, 5, 348, 'fr') + r(x + 115, 40, 5, 348, 'fr') + r(x, 40, 120, 6, 'fr') + r(x, 382, 120, 6, 'fr') + r(x + 4, 388, 112, 12, 'pl') + '</g>';
      }
      o += sh(100, 74) + stack(112, 74, 2) + stack(150, 74, 3) + rod(100, 88) + hang(100, 90, 7, 170, 215);
      o += sh(220, 74) + stack(232, 74, 3) + rod(220, 88) + hang(220, 90, 6, 88, 100) + rod(220, 214) + hang(220, 216, 6, 92, 108);
      o += sh(340, 74) + sh(340, 124) + sh(340, 174) + stack(350, 74, 3) + stack(386, 74, 2) + stack(420, 74, 3) + stack(352, 124, 4) + stack(400, 124, 2) + stack(360, 174, 3) + stack(410, 174, 3);
      o += '<g class="dz">' + front(345, 230, 110, 36, 't', '', k++) + front(345, 268, 110, 36, 't', 'dr', k++) + front(345, 306, 110, 36, 't', '', k++) + front(345, 344, 110, 36, 't', '', k++) + '</g>';
      o += sh(460, 74) + '<g class="it" style="--i:' + (k++) + '"><rect x="474" y="54" width="30" height="20" rx="5" fill="#7E4B3A"/><path d="M481 54q8-10 16 0" fill="none" stroke="#7E4B3A" stroke-width="2"/></g>'
        + '<g class="it" style="--i:' + (k++) + '"><rect x="516" y="58" width="24" height="16" rx="4" fill="#C9C1B5"/><path d="M521 58q7-8 14 0" fill="none" stroke="#C9C1B5" stroke-width="2"/></g>'
        + rod(460, 88) + hang(460, 90, 5, 96, 118);
      [236, 276, 316, 356].forEach(function (y, j) {
        o += sh(460, y);
        for (var m = 0; m < 3; m++) {
          var c = PAL[(j + m * 2) % PAL.length];
          o += r(470 + m * 34, y - 8, 13, 8, 'it', ' fill="' + c + '" rx="4" style="--i:' + (k++) + '"') + r(484 + m * 34, y - 8, 13, 8, 'it', ' fill="' + c + '" rx="4" style="--i:' + (k++) + '"');
        }
      });
      o += sh(580, 74) + stack(592, 74, 2) + stack(640, 74, 2) + rod(580, 88) + hang(580, 90, 5, 200, 240, 1);
      var L = '<g class="lt2">', G = '';
      [[100, 78], [220, 78], [340, 78], [340, 128], [340, 178], [460, 78], [580, 78]].forEach(function (a, j) {
        G += '<path class="glow" style="--i:' + j + '" d="M' + (a[0] + 8) + ' ' + (a[1] + 2) + 'H' + (a[0] + 112) + 'L' + (a[0] + 116) + ' ' + (a[1] + (a[1] > 100 ? 44 : 150)) + 'H' + (a[0] + 4) + 'Z" fill="url(#gl2)"/>';
        L += r(a[0] + 8, a[1], 104, 2.4, 'led', ' rx="1.2" style="--i:' + j + '"') + r(a[0] + 8, a[1] - .5, 20, 3.4, 'spark', ' fill="url(#gsw)" style="--i:' + j + '"');
      });
      o += '<g class="lglow">' + G + '</g>' + L + '</g>';
      [[460, ''], [580, ' mv']].forEach(function (a, j) {
        o += '<g class="gd' + a[1] + '" style="--i:' + j + '">' + r(a[0] + 1, 41, 118, 346, '', ' fill="#CFE3EA" fill-opacity=".2" stroke="#8F979C" stroke-width="3" rx="1"')
          + '<path d="M' + (a[0] + 20) + ' 41L' + (a[0] + 60) + ' 41L' + (a[0] + 10) + ' 180L' + (a[0] + 1) + ' 180Z" fill="#fff" opacity=".22"/>'
          + r(a[0] + (j ? 6 : 108), 190, 3, 46, '', ' fill="#8F979C" rx="1.5"') + '</g>';
      });
      return o;
    }

    var SC = {
      k: {
        svg: kitchen(), c1: 'c1', c0: 'c0', sw: 0, aria: 'kitAria',
        TL: [
          [220, { n: 1 }], [1350, { n: 2, cap: 'c2' }], [950, { n: 3, cap: 'c3' }],
          [1050, { n: 4, cap: 'c4' }], [1350, { n: 5, cap: 'c5' }],
          [1450, { open: true, cap: 'c6' }], [1850, { open: false }],
          [700, { style: 'classic', sw: 2, cap: 'c7' }], [2000, { style: 'neo', sw: 3 }],
          [2000, { style: 'modern', sw: 0, cap: 'c8' }], [950, { sw: 1 }], [950, { sw: 4 }], [950, { sw: 0 }],
          [1000, { paper: true, cap: 'c9' }], [3000, { paper: false }], [850, 'next']
        ]
      },
      d: {
        svg: dressing(), c1: 'd1', c0: 'd0', sw: 1, aria: 'dAria',
        TL: [
          [220, { n: 1 }], [1350, { n: 2, cap: 'd2' }], [2000, { n: 3, cap: 'd3' }],
          [2800, { n: 4, cap: 'd4' }], [1600, { open: true, cap: 'd5' }], [2200, { open: false }],
          [700, { sw: 3, cap: 'd6' }], [1000, { sw: 2 }], [1000, { sw: 4 }], [1000, { sw: 1 }], [1500, 'next']
        ]
      }
    };

    var sc = 'k', st, auto = !REDUCED, tm = null, ix = 0, seen = false;
    var swBox = document.getElementById('sw');
    var tabsBox = document.getElementById('tabs');
    var stylesBox = document.getElementById('styles');
    var paperEl = document.getElementById('paper');
    var capEl = document.getElementById('cap');
    var openBtn = document.getElementById('openBtn');
    var replayBtn = document.getElementById('replay');

    function base() { return { n: 0, style: 'modern', sw: SC[sc].sw, open: false, paper: false, cap: SC[sc].c1 }; }

    function syncStaticLabels() {
      var tk = document.getElementById('tabBtnK'), td = document.getElementById('tabBtnD');
      var sm = document.getElementById('stBtnM'), scc = document.getElementById('stBtnC'), sn = document.getElementById('stBtnN');
      var ph = document.getElementById('paperH'), pok = document.getElementById('paperOk');
      if (tk) tk.textContent = t('tabK');
      if (td) td.textContent = t('tabD');
      if (sm) sm.textContent = t('stM');
      if (scc) scc.textContent = t('stC');
      if (sn) sn.textContent = t('stN');
      if (openBtn) openBtn.textContent = t('openD');
      if (ph) ph.textContent = t('paperH');
      if (pok) pok.textContent = t('paperOk');
      S.setAttribute('aria-label', t(SC[sc].aria));
      var swNames = t('sw') || [];
      if (swBox) {
        [].forEach.call(swBox.children, function (b, j) {
          b.title = swNames[j] || '';
          b.setAttribute('aria-label', swNames[j] || '');
        });
      }
      if (capEl && st) capEl.textContent = t(st.cap);
    }

    function paint(capChanged) {
      var c = [sc === 'd' ? 'dress' : 'kitchen'];
      for (var n = 1; n <= st.n; n++) c.push('s' + n);
      if (st.open) c.push('open');
      if (sc === 'k' && st.style !== 'modern') c.push(st.style);
      S.setAttribute('class', c.join(' '));
      S.style.setProperty('--fr', SW[st.sw].c);
      S.style.setProperty('--gr', SW[st.sw].g);
      if (paperEl) paperEl.className = 'studio-paper' + (st.paper && sc === 'k' ? ' on' : '');
      if (capEl && capChanged !== false) {
        capEl.textContent = t(st.cap);
        capEl.classList.remove('in');
        void capEl.offsetWidth;
        capEl.classList.add('in');
      }
      if (stylesBox) stylesBox.style.display = sc === 'k' ? '' : 'none';
      if (tabsBox) [].forEach.call(tabsBox.children, function (b) { b.classList.toggle('on', b.getAttribute('data-k') === sc); });
      if (stylesBox) [].forEach.call(stylesBox.children, function (b) { b.classList.toggle('on', b.getAttribute('data-s') === st.style); });
      if (swBox) [].forEach.call(swBox.children, function (b, j) { b.classList.toggle('on', j === st.sw); });
    }

    function scene(k) {
      clearTimeout(tm);
      sc = k;
      S.innerHTML = SC[k].svg;
      S.setAttribute('aria-label', t(SC[k].aria));
      st = base();
      ix = 0;
      if (REDUCED) { st.n = 5; st.cap = SC[k].c0; }
      paint(true);
      if (!REDUCED) step();
    }

    function step() {
      if (!auto || !seen) return;
      var s = SC[sc].TL[ix];
      if (!s) return;
      tm = setTimeout(function () {
        if (s[1] === 'next') { scene(sc === 'k' ? 'd' : 'k'); return; }
        var cc = !!s[1].cap;
        for (var q in s[1]) st[q] = s[1][q];
        paint(cc);
        ix++;
        step();
      }, s[0]);
    }

    function hold() {
      auto = false;
      clearTimeout(tm);
      if (st.n < 5) st.n = 5;
      st.paper = false;
      st.cap = SC[sc].c0;
    }

    SW.forEach(function (w, j) {
      var b = document.createElement('button');
      b.type = 'button';
      b.style.background = w.c;
      b.onclick = function () { hold(); st.sw = j; paint(true); };
      swBox.appendChild(b);
    });

    [].forEach.call(stylesBox.children, function (b) {
      b.onclick = function () { hold(); st.style = b.getAttribute('data-s'); paint(true); };
    });
    [].forEach.call(tabsBox.children, function (b) {
      b.onclick = function () { auto = !REDUCED; scene(b.getAttribute('data-k')); };
    });
    if (openBtn) openBtn.onclick = function () { hold(); st.open = !st.open; paint(true); };
    S.onclick = function () { hold(); st.open = !st.open; paint(true); };
    if (replayBtn) replayBtn.onclick = function () { auto = !REDUCED; scene(sc); };

    S.innerHTML = SC.k.svg;
    st = base();
    if (REDUCED) { st.n = 5; st.cap = 'c0'; }
    syncStaticLabels();
    paint(true);

    studioSyncLang = syncStaticLabels;

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        var v = es[0].isIntersecting;
        if (v && !seen) { seen = true; step(); }
        else if (!v && seen) { seen = false; clearTimeout(tm); }
      }, { threshold: 0.2 }).observe(S);
    } else {
      seen = true;
      step();
    }
  }

  /* ---------- Interactive Before / After Slider ---------- */
  function initBeforeAfter() {
    var frame = document.getElementById('baFrame');
    var range = document.getElementById('baRange');
    var bImg = document.getElementById('baBeforeImg');
    var aImg = document.getElementById('baAfterImg');
    var bLbl = document.getElementById('baBeforeLbl');
    var aLbl = document.getElementById('baAfterLbl');
    var tabs = document.getElementById('baTabs');
    if (!frame || !range) return;

    var PAIRS = [
      {
        before: 'img/proof-kitchen.jpg',
        after: 'img/sketchup-unit.jpg',
        bEn: 'Inside SketchUp Viewport', bAr: 'جوه شاشة سكتش أب',
        aEn: 'Rendered in 3ds Max', aAr: 'الرندر النهائي في 3ds Max'
      },
      {
        before: 'img/max-tall.jpg',
        after: 'img/max-open.jpg',
        bEn: 'Doors & Drawers Closed', bAr: 'الضلف والأدراج مقفولة',
        aEn: 'Open Doors & Hinges Check', aAr: 'الضلف والأرفف مفتوحة من الداخل'
      }
    ];
    var curIdx = 0;

    function syncBaLabels() {
      var p = PAIRS[curIdx];
      var ar = root.lang === 'ar';
      if (bLbl) bLbl.textContent = ar ? p.bAr : p.bEn;
      if (aLbl) aLbl.textContent = ar ? p.aAr : p.aEn;
    }

    function setCut(v) {
      frame.style.setProperty('--cut', v + '%');
    }

    range.addEventListener('input', function () { setCut(this.value); });

    if (tabs) {
      var btns = tabs.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
          curIdx = parseInt(this.getAttribute('data-ba'), 10) || 0;
          for (var k = 0; k < btns.length; k++) btns[k].classList.toggle('on', k === curIdx);
          var p = PAIRS[curIdx];
          bImg.src = p.before;
          aImg.src = p.after;
          syncBaLabels();
        });
      }
    }

    syncBaLabels();
    baSyncLang = syncBaLabels;

    /* Gentle intro nudge once visible so user sees it moves */
    if (!REDUCED && 'IntersectionObserver' in window) {
      var nudged = false;
      new IntersectionObserver(function (es, obs) {
        if (es[0].isIntersecting && !nudged) {
          nudged = true;
          obs.disconnect();
          var t0 = performance.now();
          function anim(now) {
            var p = Math.min(1, (now - t0) / 1100);
            var v = 50 + Math.sin(p * Math.PI * 2) * 14 * (1 - p * 0.4);
            if (p >= 1) v = 50;
            range.value = String(Math.round(v));
            setCut(v.toFixed(1));
            if (p < 1) requestAnimationFrame(anim);
          }
          requestAnimationFrame(anim);
        }
      }, { threshold: 0.45 }).observe(frame);
    }
  }

  /* ---------- Interactive Video Theater ---------- */
  function initVideoTheater() {
    var vid = document.getElementById('stageVideo');
    var cover = document.getElementById('stageCover');
    var poster = document.getElementById('stagePoster');
    var badge = document.getElementById('stageBadge');
    var title = document.getElementById('stageTitle');
    var dur = document.getElementById('stageDur');
    var items = document.querySelectorAll('.v-item');
    if (!vid || !cover || !items.length) return;

    function playNow() {
      cover.classList.add('is-hidden');
      var p = vid.play();
      if (p && p.catch) p.catch(function () {});
    }

    cover.addEventListener('click', playNow);
    vid.addEventListener('ended', function () {
      cover.classList.remove('is-hidden');
    });

    for (var i = 0; i < items.length; i++) {
      items[i].addEventListener('click', function () {
        for (var k = 0; k < items.length; k++) items[k].classList.remove('on');
        this.classList.add('on');
        var src = this.getAttribute('data-src');
        var pst = this.getAttribute('data-poster');
        var d = this.getAttribute('data-dur');
        var idx = this.getAttribute('data-idx');
        var tot = this.getAttribute('data-total') || String(items.length);
        var en = this.getAttribute('data-en');
        var ar = this.getAttribute('data-ar');

        var appVid = document.getElementById('appStageVideo');
        if (appVid) appVid.pause();
        vid.pause();
        vid.src = src;
        vid.poster = pst;
        if (poster) poster.src = pst;
        if (dur) dur.textContent = d;
        if (badge) badge.innerHTML = '<span data-l="en">Film ' + idx + ' of ' + tot + '</span><span data-l="ar">فيلم ' + idx + ' من ' + tot + '</span>';
        if (title) title.innerHTML = '<span data-l="en">' + en + '</span><span data-l="ar">' + ar + '</span>';
        playNow();
      });
    }
  }

  /* ---------- Interactive Mobile Studio App Simulator ---------- */
  function initMobileAppShowcase() {
    var fbtns = document.querySelectorAll('.app-fbtn');
    var panes = document.querySelectorAll('.sim-pane');
    var modeTabs = document.querySelectorAll('#appModeTabs button');
    var vidWrap = document.getElementById('simVidWrap');
    var appVid = document.getElementById('appStageVideo');
    var mainVid = document.getElementById('stageVideo');
    if (!fbtns.length || !panes.length) return;

    var curTab = 0;
    var autoTm = null;
    var userTouched = false;

    function showMode(mode) {
      for (var m = 0; m < modeTabs.length; m++) {
        modeTabs[m].classList.toggle('on', modeTabs[m].getAttribute('data-mode') === mode);
      }
      if (vidWrap) vidWrap.classList.toggle('on', mode === 'vid');
      if (mode === 'vid') {
        if (mainVid) mainVid.pause();
        if (appVid) { var p = appVid.play(); if (p && p.catch) p.catch(function () {}); }
      } else {
        if (appVid) appVid.pause();
      }
    }

    function selectTab(idx) {
      curTab = idx;
      for (var i = 0; i < fbtns.length; i++) fbtns[i].classList.toggle('on', i === idx);
      for (var j = 0; j < panes.length; j++) panes[j].classList.toggle('on', j === idx);
    }

    for (var i = 0; i < fbtns.length; i++) {
      fbtns[i].addEventListener('click', function () {
        userTouched = true;
        clearInterval(autoTm);
        showMode('sim');
        selectTab(parseInt(this.getAttribute('data-app-tab'), 10) || 0);
      });
    }

    for (var k = 0; k < modeTabs.length; k++) {
      modeTabs[k].addEventListener('click', function () {
        userTouched = true;
        clearInterval(autoTm);
        showMode(this.getAttribute('data-mode'));
      });
    }

    if (!REDUCED) {
      autoTm = setInterval(function () {
        if (userTouched) return;
        selectTab((curTab + 1) % panes.length);
      }, 4200);
    }
  }

  /* ---------- Smooth FAQ Accordion + Category Filters ---------- */
  function initFaq() {
    var items = document.querySelectorAll('.faq-item');
    var filters = document.querySelectorAll('.faq-filter');
    if (!items.length) return;

    for (var i = 0; i < items.length; i++) {
      (function (item) {
        var btn = item.querySelector('.faq-q');
        if (!btn) return;
        btn.addEventListener('click', function () {
          var open = item.classList.contains('is-open');
          /* Smooth single-focus accordion: close siblings for cleaner reading */
          for (var j = 0; j < items.length; j++) {
            if (items[j] !== item) {
              items[j].classList.remove('is-open');
              var b2 = items[j].querySelector('.faq-q');
              if (b2) b2.setAttribute('aria-expanded', 'false');
            }
          }
          item.classList.toggle('is-open', !open);
          btn.setAttribute('aria-expanded', !open ? 'true' : 'false');
        });
      })(items[i]);
    }

    for (var f = 0; f < filters.length; f++) {
      filters[f].addEventListener('click', function () {
        var cat = this.getAttribute('data-cat');
        for (var k = 0; k < filters.length; k++) filters[k].classList.toggle('on', filters[k] === this);
        var firstVisible = null;
        for (var m = 0; m < items.length; m++) {
          var match = cat === 'all' || items[m].getAttribute('data-cat') === cat;
          if (match) {
            items[m].removeAttribute('hidden');
            if (!firstVisible) firstVisible = items[m];
          } else {
            items[m].setAttribute('hidden', '');
            items[m].classList.remove('is-open');
          }
        }
        /* Ensure at least one visible question is open after filtering */
        var anyOpen = false;
        for (var n = 0; n < items.length; n++) {
          if (!items[n].hasAttribute('hidden') && items[n].classList.contains('is-open')) anyOpen = true;
        }
        if (!anyOpen && firstVisible) {
          firstVisible.classList.add('is-open');
          var fb = firstVisible.querySelector('.faq-q');
          if (fb) fb.setAttribute('aria-expanded', 'true');
        }
      });
    }
  }

  /* ---------- Image Zoom Lightbox ---------- */
  function initLightbox() {
    var lb = document.getElementById('lightbox');
    var lbImg = document.getElementById('lbImg');
    var lbCap = document.getElementById('lbCap');
    var lbClose = document.getElementById('lbClose');
    var triggers = document.querySelectorAll('.js-zoom');
    if (!lb || !triggers.length) return;

    function close() {
      lb.classList.remove('open');
      lb.setAttribute('aria-hidden', 'true');
    }

    for (var i = 0; i < triggers.length; i++) {
      triggers[i].addEventListener('click', function () {
        var img = this.querySelector('img');
        if (!img) return;
        lbImg.src = img.src;
        lbImg.alt = img.alt || '';
        var cap = this.getAttribute('data-caption-' + (root.lang === 'ar' ? 'ar' : 'en')) || '';
        lbCap.textContent = cap;
        lb.classList.add('open');
        lb.setAttribute('aria-hidden', 'false');
      });
    }

    if (lbClose) lbClose.addEventListener('click', close);
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && lb.classList.contains('open')) close();
    });
  }

  /* ---------- Scroll Reveal, Animated Counters, Card Spotlight, ScrollSpy & Mobile Bar ---------- */
  function initMotionAndNav() {
    /* Mobile menu toggle */
    var menuBtn = document.getElementById('menuBtn');
    var drawer = document.getElementById('mobileDrawer');
    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', function () {
        var open = document.body.classList.toggle('menu-open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      var dLinks = drawer.querySelectorAll('a');
      for (var d = 0; d < dLinks.length; d++) {
        dLinks[d].addEventListener('click', function () {
          document.body.classList.remove('menu-open');
          menuBtn.setAttribute('aria-expanded', 'false');
        });
      }
    }

    /* Reviews expand button */
    var revBtn = document.getElementById('revMoreBtn');
    var revGrid = document.getElementById('revGrid');
    if (revBtn && revGrid) {
      revBtn.addEventListener('click', function () {
        revGrid.classList.add('show-all');
      });
    }

    /* Spotlight mouse tracking on feature & package cards */
    var spots = document.querySelectorAll('.js-spot');
    for (var s = 0; s < spots.length; s++) {
      spots[s].addEventListener('pointermove', function (e) {
        var rect = this.getBoundingClientRect();
        this.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
        this.style.setProperty('--my', (e.clientY - rect.top) + 'px');
      });
    }

    /* Scroll reveal */
    var rvs = document.querySelectorAll('.rv');
    if (!REDUCED && 'IntersectionObserver' in window) {
      var rvObs = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            entries[i].target.classList.add('in');
            rvObs.unobserve(entries[i].target);
          }
        }
      }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
      for (var r = 0; r < rvs.length; r++) rvObs.observe(rvs[r]);
    } else {
      for (var r2 = 0; r2 < rvs.length; r2++) rvs[r2].classList.add('in');
    }

    /* Animated stats counters */
    var counts = document.querySelectorAll('.js-count');
    if (!REDUCED && counts.length && 'IntersectionObserver' in window) {
      var cObs = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (!entries[i].isIntersecting) continue;
          var el = entries[i].target;
          cObs.unobserve(el);
          (function (node) {
            var target = parseFloat(node.getAttribute('data-target') || '0');
            var dec = parseInt(node.getAttribute('data-decimals') || '0', 10);
            var dur = 1100;
            var t0 = performance.now();
            function tick(now) {
              var p = Math.min(1, (now - t0) / dur);
              var ease = 1 - Math.pow(1 - p, 3);
              var val = target * ease;
              node.textContent = dec ? val.toFixed(dec) : String(Math.round(val));
              if (p < 1) requestAnimationFrame(tick);
              else node.textContent = dec ? target.toFixed(dec) : String(target);
            }
            requestAnimationFrame(tick);
          })(el);
        }
      }, { threshold: 0.5 });
      for (var c = 0; c < counts.length; c++) cObs.observe(counts[c]);
    }

    /* Scroll progress bar, sticky header shadow, floating mobile CTA & active nav scroll-spy */
    var head = document.getElementById('siteHead');
    var prog = document.getElementById('scrollProgress');
    var floatBar = document.getElementById('floatBar');
    var navLinks = document.querySelectorAll('#mainNav a, #mobileDrawer a.d-link');
    var secIds = ['what', 'app', 'does', 'proof', 'video', 'reviews', 'licence', 'trial', 'partner', 'faq', 'support'];
    var secs = [];
    for (var k = 0; k < secIds.length; k++) {
      var secEl = document.getElementById(secIds[k]);
      if (secEl) secs.push(secEl);
    }

    var ticking = false;
    function onScroll() {
      var y = window.scrollY || window.pageYOffset || 0;
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (prog) prog.style.setProperty('--sp', Math.min(1, Math.max(0, y / maxScroll)).toFixed(4));
      if (head) head.classList.toggle('scrolled', y > 16);
      if (floatBar) {
        var nearBottom = (y + window.innerHeight) > (document.documentElement.scrollHeight - 260);
        floatBar.classList.toggle('visible', y > 480 && !nearBottom);
      }
      var activeId = '';
      for (var i = 0; i < secs.length; i++) {
        var top = secs[i].getBoundingClientRect().top;
        if (top <= 150) activeId = secs[i].id;
      }
      if (activeId) {
        for (var j = 0; j < navLinks.length; j++) {
          var href = navLinks[j].getAttribute('href');
          navLinks[j].classList.toggle('is-active', href === '#' + activeId);
        }
      }
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(onScroll);
        ticking = true;
      }
    }, { passive: true });
    onScroll();

    /* Paddle hook placeholder for tomorrow's switch */
    if (DSL_CHECKOUT.mode === 'paddle' && window.Paddle) {
      var planBtns = document.querySelectorAll('[data-plan-id]');
      for (var p = 0; p < planBtns.length; p++) {
        planBtns[p].addEventListener('click', function (e) {
          var pid = DSL_CHECKOUT.priceIds[this.getAttribute('data-plan-id')];
          if (pid && window.Paddle && window.Paddle.Checkout) {
            e.preventDefault();
            window.Paddle.Checkout.open({ items: [{ priceId: pid, quantity: 1 }] });
          }
        });
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('langBtn');
    if (btn) {
      btn.addEventListener('click', function () {
        var next = root.lang === 'ar' ? 'en' : 'ar';
        try { localStorage.setItem(STORE, next); } catch (e) {}
        apply(next, true);
      });
    }
    var sw = document.querySelectorAll('.term-switch button');
    for (var i = 0; i < sw.length; i++) {
      sw[i].addEventListener('click', function () { setTerm(this.getAttribute('data-term')); });
    }
    var curBtns = document.querySelectorAll('#curSwitch button');
    for (var c = 0; c < curBtns.length; c++) {
      curBtns[c].addEventListener('click', function () {
        renderCurrency(this.getAttribute('data-cur'), true);
      });
    }
    var st = document.querySelectorAll('[data-step]');
    for (var j = 0; j < st.length; j++) {
      st[j].addEventListener('click', function () {
        dev = Math.min(D_MAX, Math.max(D_MIN, dev + parseInt(this.getAttribute('data-step'), 10)));
        drawCustom();
        popPrices();
      });
    }

    initHeroStudio();
    initMobileAppShowcase();
    initBeforeAfter();
    initVideoTheater();
    initFaq();
    initLightbox();
    initMotionAndNav();
    drawCustom();
    renderCurrency(curCurrency, false);

    var y = document.getElementById('year');
    if (y) y.textContent = String(new Date().getFullYear());
  });
})();
