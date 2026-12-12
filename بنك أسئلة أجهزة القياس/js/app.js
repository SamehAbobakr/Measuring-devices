/* منطق الموقع: التنقل، الشرائح، الاختبار، المراجعة، الإحصائيات، الحفظ المحلي */
(function () {
  'use strict';

  const QB = window.QB;
  const ALL = QB.questions;
  const TOTAL = ALL.length;
  const BY_ID = Object.fromEntries(ALL.map((q, i) => [q.id, Object.assign(q, { index: i + 1 })]));
  const SEC = Object.fromEntries(QB.sections.map(s => [s.id, s]));
  const root = document.documentElement;
  const view = document.getElementById('view');

  const TYPES = { mcq: 'اختيار من متعدد', tf: 'صح وخطأ', essay: 'مقالي', definition: 'تعريفات', problem: 'مسائل' };
  const STATUS = {
    confirmed: { label: 'مؤكدة', icon: 'check' },
    review: { label: 'تحتاج مراجعة', icon: 'alert' },
    missing: { label: 'لم توجد في الكتاب', icon: 'x' }
  };

  const ICONS = {
    home: 'M3 11l9-8 9 8M5 10v10h14V10', cards: 'M4 5h16v12H4zM8 21h8M12 17v4', quiz: 'M9 9a3 3 0 115 2c-1 1-2 1.5-2 3M12 18h.01M4 4h16v16H4z',
    bookmark: 'M6 3h12v18l-6-4-6 4z', flag: 'M5 21V4h12l-2 4 2 4H5', chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
    moon: 'M20 14A8 8 0 0110 4a8 8 0 1010 10z', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', check: 'M4 12l5 5L20 6',
    alert: 'M12 4l9 16H3zM12 10v4M12 17h.01', x: 'M6 6l12 12M18 6L6 18', right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'
  };
  const icon = n => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[n] + '"/></svg>';

  /* ---------- الحفظ المحلي ---------- */
  const KEY = 'measureQB:v1';
  const fresh = () => ({ theme: null, current: ALL[0].id, bookmarks: {}, flags: {}, reviewed: {}, showAll: false, showWhy: true, history: [], quiz: null });
  let state = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') state = Object.assign(fresh(), saved);
  } catch (e) { /* التخزين غير متاح: يشتغل الموقع بدون حفظ */ }
  if (!BY_ID[state.current]) state.current = ALL[0].id;
  if (state.quiz && !(Array.isArray(state.quiz.ids) && state.quiz.ids.every(id => BY_ID[id]))) state.quiz = null;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* تجاهل */ } };

  /* حالة مؤقتة (لا تحفظ) */
  const revealed = new Set();
  const filter = { q: '', type: 'all', status: 'all', mark: 'all' };
  let reviewTab = 'bookmarks';
  let lastIndex = null;

  /* ---------- أدوات ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const latin = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.');
  const norm = s => latin(s).toLowerCase().replace(/<[^>]+>/g, ' ').replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  const INDEX = Object.fromEntries(ALL.map(q => [q.id, norm([q.text, q.answer, q.why, SEC[q.sec].title].join(' '))]));
  const count = obj => Object.keys(obj).filter(id => BY_ID[id] && obj[id]).length;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const statusBadge = s => '<span class="badge ' + s + '">' + icon(STATUS[s].icon) + STATUS[s].label + '</span>';
  const oneLine = t => esc(t.replace(/\n/g, ' '));
  const pageText = ref => ref.page ? 'ص ' + ref.page : 'رقم الصفحة غير متاح';

  /* ---------- المظهر ---------- */
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  const themeBtn = document.getElementById('theme-btn');
  const paintThemeBtn = () => {
    themeBtn.innerHTML = icon(isDark() ? 'sun' : 'moon') + '<span>' + (isDark() ? 'الوضع الفاتح' : 'الوضع الداكن') + '</span>';
  };
  if (state.theme) root.dataset.theme = state.theme;
  themeBtn.addEventListener('click', () => {
    state.theme = isDark() ? 'light' : 'dark';
    root.dataset.theme = state.theme;
    save(); paintThemeBtn();
  });
  new MutationObserver(paintThemeBtn).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  paintThemeBtn();

  /* ---------- التنقل بين الصفحات ---------- */
  const NAV = [['home', 'الرئيسية', 'home'], ['slides', 'الأسئلة', 'cards'], ['quiz', 'الاختبار', 'quiz'], ['review', 'المراجعة', 'bookmark'], ['stats', 'الإحصائيات', 'chart']];
  document.getElementById('nav').innerHTML = NAV.map(n => '<a href="#' + n[0] + '" data-nav="' + n[0] + '">' + icon(n[2]) + '<span>' + n[1] + '</span></a>').join('');

  const go = hash => { if (location.hash === '#' + hash) route(); else location.hash = hash; };
  const openQ = id => go('q-' + id);

  function route() {
    const h = location.hash.slice(1) || 'home';
    let name = h;
    if (h.startsWith('q-')) {
      name = 'slides';
      const id = h.slice(2);
      if (BY_ID[id]) { state.current = id; save(); }
    }
    if (!['home', 'slides', 'quiz', 'review', 'stats'].includes(name)) name = 'home';
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === name));
    const changedView = view.dataset.view !== name;
    view.dataset.view = name;
    if (name === 'slides') { if (changedView) buildSlides(); updateSlides(); }
    else ({ home: renderHome, quiz: renderQuiz, review: renderReview, stats: renderStats })[name]();
    if (changedView) window.scrollTo(0, 0);
  }

  /* ---------- الرئيسية ---------- */
  function renderHome() {
    const done = count(state.reviewed);
    const by = k => ALL.filter(q => q.status === k).length;
    const types = Object.keys(TYPES).map(t => [t, ALL.filter(q => q.type === t).length]);
    view.innerHTML =
      '<section class="hero">' +
        '<p class="hero-kicker">بنك الأسئلة محلولًا من كتاب ' + esc(QB.teacher) + '</p>' +
        '<h1>' + esc(QB.course) + '</h1>' +
        '<div class="hero-rule" aria-hidden="true"></div>' +
        '<p class="hero-sub"><b>' + TOTAL + '</b> سؤال في <b>' + QB.sections.length + '</b> قسم، بترتيب وترقيم البنك الأصلي.</p>' +
        '<div class="hero-actions">' +
          '<a class="btn primary" href="#q-' + state.current + '">' + icon('cards') + (done ? 'أكمل من السؤال ' + BY_ID[state.current].index : 'ابدأ المراجعة') + '</a>' +
          '<a class="btn" href="#quiz">' + icon('quiz') + 'وضع الاختبار</a>' +
        '</div>' +
        '<div class="progress-row"><div class="bar"><i style="width:' + pct(done, TOTAL) + '%"></i></div><span>راجعت ' + done + ' من ' + TOTAL + '</span></div>' +
      '</section>' +
      '<section class="stat-grid">' +
        ['confirmed', 'review', 'missing'].map(k => '<button class="stat ' + k + '" data-action="filter-status" data-value="' + k + '"><strong>' + by(k) + '</strong><span>' + STATUS[k].label + '</span></button>').join('') +
      '</section>' +
      '<p class="type-line">' + types.map(t => TYPES[t[0]] + ': <b>' + t[1] + '</b>').join('<i></i>') + '</p>' +
      '<details class="notice"><summary>' + icon('alert') + 'اقرأ قبل المذاكرة: حدود المصدر</summary><ul>' +
        '<li>الكتاب كان متاحًا كنص مستخرج فقط. الصفحات ' + QB.missingBookPages + ' (من 204) لم تُقرأ، لذلك «لم توجد في الكتاب» تعني: غير موجودة في الجزء المقروء.</li>' +
        '<li>النص لا يحتوي أرقام صفحات، فرقم الصفحة يظهر فقط حيث ذكره الكتاب في عناوين المحاضرات.</li>' +
        '<li>بنك الأسئلة ينقصه معادلة (ثانيًا س7) ورسمتان (ثامنًا س4 وس7)، وأسئلة «سابعًا» مكررة من «سادسًا».</li>' +
        '<li>البنك لا يحتوي أسئلة اختيار من متعدد أو صح وخطأ.</li>' +
      '</ul></details>' +
      '<h2 class="page-title">الأقسام</h2>' +
      '<section class="sec-grid">' + QB.sections.map(s => {
        const qs = ALL.filter(q => q.sec === s.id);
        const d = qs.filter(q => state.reviewed[q.id]).length;
        return '<a class="sec-card" href="#q-' + qs[0].id + '"><small>' + s.ord + '</small><h3>' + s.title + '</h3>' +
          '<div class="bar"><i style="width:' + pct(d, qs.length) + '%"></i></div><span>' + d + ' / ' + qs.length + ' تمت مراجعتها</span></a>';
      }).join('') + '</section>';
  }

  /* ---------- الشرائح ---------- */
  function filtered() {
    const raw = norm(filter.q);
    return ALL.filter(q => {
      if (filter.type !== 'all' && q.type !== filter.type) return false;
      if (filter.status !== 'all' && q.status !== filter.status) return false;
      if (filter.mark === 'bookmarks' && !state.bookmarks[q.id]) return false;
      if (filter.mark === 'flags' && !state.flags[q.id]) return false;
      if (filter.mark === 'reviewed' && !state.reviewed[q.id]) return false;
      if (filter.mark === 'pending' && state.reviewed[q.id]) return false;
      if (!raw) return true;
      if (/^\d{1,2}$/.test(raw) && +raw >= 1 && +raw <= TOTAL) return q.index === +raw;
      if (/^\d{1,2}-\d{1,2}b?$/.test(raw)) return q.id === raw;
      const m = raw.match(/^س\s*(\d)$/);
      if (m) return q.num.startsWith(m[1]);
      return INDEX[q.id].includes(raw);
    });
  }

  function buildSlides() {
    lastIndex = null;
    const typeCount = t => ALL.filter(q => q.type === t).length;
    const option = (v, l, cur) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + l + '</option>';
    view.innerHTML =
      '<div class="slides">' +
        '<aside class="side" id="side">' +
          '<div class="side-head"><b>قائمة الأسئلة</b><button class="btn small drawer-only" data-action="close-side">' + icon('x') + 'إغلاق</button></div>' +
          '<label class="search">' + icon('search') + '<input id="search" type="search" placeholder="كلمة أو رقم سؤال (مثل 25 أو 8-6)" value="' + esc(filter.q) + '" autocomplete="off"></label>' +
          '<div class="chips" id="type-chips">' +
            '<button data-action="type" data-value="all">الكل <em>' + TOTAL + '</em></button>' +
            Object.keys(TYPES).map(t => '<button data-action="type" data-value="' + t + '"' + (typeCount(t) ? '' : ' disabled title="لا يوجد هذا النوع في البنك"') + '>' + TYPES[t] + ' <em>' + typeCount(t) + '</em></button>').join('') +
          '</div>' +
          '<div class="selects">' +
            '<select id="f-status" aria-label="حالة الإجابة">' + option('all', 'كل حالات الإجابة', filter.status) + Object.keys(STATUS).map(k => option(k, STATUS[k].label, filter.status)).join('') + '</select>' +
            '<select id="f-mark" aria-label="علاماتي">' + [['all', 'كل الأسئلة'], ['bookmarks', 'المحفوظة'], ['flags', 'أراجعها لاحقًا'], ['reviewed', 'تمت مراجعتها'], ['pending', 'لم أراجعها']].map(o => option(o[0], o[1], filter.mark)).join('') + '</select>' +
          '</div>' +
          '<ol class="qlist" id="qlist"></ol>' +
        '</aside>' +
        '<div class="scrim" data-action="close-side"></div>' +
        '<div class="stage">' +
          '<div class="stage-top">' +
            '<button class="btn small drawer-only" data-action="open-side">' + icon('list') + 'القائمة</button>' +
            '<div class="counter" id="counter"></div>' +
            '<form id="jump" class="jump"><label for="jump-n">انتقل إلى</label><input id="jump-n" type="number" min="1" max="' + TOTAL + '" inputmode="numeric" placeholder="1–' + TOTAL + '"><button class="btn small">اذهب</button></form>' +
          '</div>' +
          '<div class="ruler" id="ruler" role="group" aria-label="مسطرة التقدم"></div>' +
          '<div class="progress-row"><div class="bar"><i id="bar"></i></div><span id="bar-label"></span></div>' +
          '<div id="card" class="card-host"></div>' +
          '<div class="pager">' +
            '<button class="btn" data-action="prev" id="prev">' + icon('right') + 'السابق <span class="en">Previous</span></button>' +
            '<button class="btn primary" data-action="next" id="next">التالي <span class="en">Next</span>' + icon('left') + '</button>' +
          '</div>' +
          '<p class="keys">لوحة المفاتيح: <kbd>←</kbd> التالي، <kbd>→</kbd> السابق، <kbd>S</kbd> الإجابة، <kbd>E</kbd> الشرح، <kbd>B</kbd> حفظ، <kbd>F</kbd> أراجعها، <kbd>D</kbd> تمت المراجعة</p>' +
        '</div>' +
      '</div>';

    document.getElementById('search').addEventListener('input', e => { filter.q = e.target.value; renderList(); renderNavState(); });
    document.getElementById('search').addEventListener('keydown', e => {
      if (e.key === 'Enter') { const first = filtered()[0]; if (first) { closeSide(); openQ(first.id); } }
    });
    document.getElementById('f-status').addEventListener('change', e => { filter.status = e.target.value; renderList(); renderNavState(); });
    document.getElementById('f-mark').addEventListener('change', e => { filter.mark = e.target.value; renderList(); renderNavState(); });
    document.getElementById('jump').addEventListener('submit', e => {
      e.preventDefault();
      const input = document.getElementById('jump-n');
      const n = parseInt(latin(input.value), 10);
      if (n >= 1 && n <= TOTAL) { input.value = ''; input.blur(); openQ(ALL[n - 1].id); }
      else toast('اكتب رقمًا من 1 إلى ' + TOTAL);
    });
  }

  const closeSide = () => { const s = view.querySelector('.slides'); if (s) s.classList.remove('side-open'); };

  function renderList() {
    const list = filtered();
    const el = document.getElementById('qlist');
    let last = 0;
    el.innerHTML = list.length ? list.map(q => {
      const head = q.sec !== last ? '<li class="group">' + SEC[q.sec].ord + ': ' + SEC[q.sec].title + '</li>' : '';
      last = q.sec;
      return head + '<li><a href="#q-' + q.id + '" class="' + (q.id === state.current ? 'active' : '') + '">' +
        '<b class="n">' + q.index + '</b><span class="t">' + oneLine(q.text) + '</span>' +
        '<span class="marks">' + (state.bookmarks[q.id] ? icon('bookmark') : '') + (state.flags[q.id] ? icon('flag') : '') +
        (state.reviewed[q.id] ? '<span class="done">' + icon('check') + '</span>' : '') +
        '<i class="dot ' + q.status + '" title="' + STATUS[q.status].label + '"></i></span></a></li>';
    }).join('') : '<li class="empty">لا توجد نتائج. امسح البحث أو غيّر التصفية.</li>';
    document.querySelectorAll('#type-chips button').forEach(b => b.classList.toggle('on', b.dataset.value === filter.type));
    const active = el.querySelector('a.active');
    if (active) el.scrollTop = Math.max(0, active.offsetTop - el.clientHeight / 2);
  }

  function neighbour(step) {
    const list = filtered();
    const cur = BY_ID[state.current].index;
    return step > 0 ? list.find(q => q.index > cur) : list.slice().reverse().find(q => q.index < cur);
  }

  function renderNavState() {
    const q = BY_ID[state.current];
    const list = filtered();
    const pos = list.findIndex(x => x.id === q.id);
    const isFiltered = list.length !== TOTAL;
    document.getElementById('counter').innerHTML = 'سؤال <b>' + q.index + '</b> من <b>' + TOTAL + '</b>' +
      (isFiltered ? '<small>' + (pos >= 0 ? (pos + 1) + ' من ' + list.length + ' في التصفية' : 'خارج التصفية الحالية') + '</small>' : '');
    document.getElementById('prev').disabled = !neighbour(-1);
    document.getElementById('next').disabled = !neighbour(1);
  }

  function renderRuler() {
    document.getElementById('ruler').innerHTML = ALL.map((q, i) => {
      const cls = [q.id === state.current ? 'cur' : '', state.reviewed[q.id] ? 'done' : '',
        (state.bookmarks[q.id] || state.flags[q.id]) ? 'marked' : '', (!i || ALL[i - 1].sec !== q.sec) ? 'major' : ''].join(' ');
      return '<a href="#q-' + q.id + '" class="' + cls + '" title="سؤال ' + q.index + '" aria-label="سؤال ' + q.index + '" tabindex="-1"><i></i></a>';
    }).join('');
    const done = count(state.reviewed);
    document.getElementById('bar').style.width = pct(done, TOTAL) + '%';
    document.getElementById('bar-label').textContent = 'التقدم ' + pct(done, TOTAL) + '% (' + done + ' تمت مراجعتها)';
  }

  function calcBox(kind) {
    if (kind === 'wire') return '<form class="calc" data-calc="wire"><h4>حاسبة قطر السلك</h4>' +
      '<label>القراءات بالمليمتر (افصل بينها بمسافة)<input name="r" dir="ltr" placeholder="2.45 2.47 2.46"></label><output></output></form>';
    if (kind === 'channel') return '<form class="calc" data-calc="channel"><h4>حاسبة تصرف القناة</h4>' +
      '<label>أعماق المقطع بالمتر (بمسافة بينها)<input name="d" dir="ltr" inputmode="decimal"></label>' +
      '<label>عرض القناة عند سطح الماء (م)<input name="w" dir="ltr" inputmode="decimal"></label><output></output></form>';
    if (kind === 'sg') return '<form class="calc" data-calc="sg"><h4>حاسبة الوزن النوعي</h4>' +
      '<label>a: القنينة فارغة (جم)<input name="a" dir="ltr" value="30.3" inputmode="decimal"></label>' +
      '<label>b: بالماء (جم)<input name="b" dir="ltr" value="120.6" inputmode="decimal"></label>' +
      '<label>c: بالمحلول (جم)<input name="c" dir="ltr" inputmode="decimal" placeholder="القيمة الصحيحة"></label><output></output></form>';
    return '';
  }

  const nums = s => latin(s).split(/[\s,،;]+/).filter(Boolean).map(Number);

  function runCalc(form) {
    const out = form.querySelector('output');
    const val = n => form.elements[n].value;
    const kind = form.dataset.calc;
    out.innerHTML = '';
    if (kind === 'wire') {
      const r = nums(val('r'));
      if (!r.length) return;
      if (r.some(x => !(x > 0))) { out.textContent = 'اكتب أرقامًا موجبة فقط.'; return; }
      const mean = r.reduce((a, b) => a + b, 0) / r.length;
      const eab = Math.max.apply(null, r) - mean;
      const common = r.reduce((a, b) => a + Math.abs(b - mean), 0) / r.length;
      out.innerHTML = 'المتوسط: <b>' + mean.toFixed(3) + ' مم</b><br>الخطأ المطلق (أقصى − المتوسط): <b>' + eab.toFixed(3) +
        ' مم</b><br>الخطأ المطلق المتوسط (بتعريف الكتاب): <b>' + (eab / r.length).toFixed(3) + ' مم</b><br>للمقارنة، التعريف الشائع: ' + common.toFixed(3) + ' مم' +
        (r.length < 3 ? '<br>الكتاب يشترط 3 قراءات على الأقل.' : '');
    } else if (kind === 'channel') {
      const d = nums(val('d'));
      const w = nums(val('w'))[0];
      if (!d.length || !(w > 0)) return;
      if (d.some(x => !(x >= 0))) { out.textContent = 'الأعماق لازم تكون أرقامًا.'; return; }
      const area = d.reduce((a, b) => a + b, 0) / d.length * w;
      out.innerHTML = 'المساحة: <b>' + area.toFixed(3) + ' م²</b><br>التصرف: <b>' + (area * 1.7).toFixed(3) + ' م³/ث</b> = ' +
        (area * 1.7 * 3600).toFixed(1) + ' م³/س' + window.FIGURES.channel(d, w);
    } else if (kind === 'sg') {
      const a = nums(val('a'))[0], b = nums(val('b'))[0], c = nums(val('c'))[0];
      if (c === undefined) return;
      if (!(b > a) || !(c > a)) { out.textContent = 'راجع القيم: وزن القنينة المملوءة لازم يكون أكبر من وزنها فارغة.'; return; }
      out.innerHTML = 'الوزن النوعي: <b>' + ((c - a) / (b - a)).toFixed(4) + '</b>';
    }
  }

  function cardHTML(q) {
    const s = SEC[q.sec];
    const ref = QB.refs[q.ref];
    const open = state.showAll || revealed.has(q.id);
    const fig = q.figure ? window.FIGURES[q.figure]() : '';
    const toggle = (action, on, ic, onLabel, offLabel) =>
      '<button class="btn toggle' + (on ? ' on' : '') + '" data-action="' + action + '" aria-pressed="' + !!on + '">' + icon(ic) + (on ? onLabel : offLabel) + '</button>';
    return '<article class="slide">' +
      '<header class="slide-head"><span class="qno">' + q.index + '</span>' +
        '<div class="slide-meta"><b>' + s.ord + ': ' + s.title + '</b><span>س' + q.num + ' · ' + TYPES[q.type] + '</span></div>' + statusBadge(q.status) + '</header>' +
      '<h2 class="qtext">' + esc(q.text) + '</h2>' + (q.extra || '') +
      (q.choices ? '<ol class="choices">' + q.choices.map((c, i) => '<li class="' + (open && i === q.correct ? 'right' : '') + '">' + c + '</li>').join('') + '</ol>' : '') +
      '<div class="reveal"><button class="btn primary" data-action="answer" aria-expanded="' + open + '">' + icon('eye') + (open ? 'إخفاء الإجابة' : 'إظهار الإجابة') + ' <span class="en">' + (open ? 'Hide' : 'Show') + ' Answer</span></button>' +
        '<label class="check"><input type="checkbox" data-action="show-all"' + (state.showAll ? ' checked' : '') + '> أظهر كل الإجابات دائمًا</label></div>' +
      (open ?
        '<section class="answer"><h3>الإجابة</h3>' + q.answer + fig + '</section>' +
        '<section class="why"><button class="link" data-action="why" aria-expanded="' + state.showWhy + '">' + (state.showWhy ? 'إخفاء الشرح' : 'إظهار الشرح') + '</button>' +
          (state.showWhy ? '<p>' + q.why + '</p>' : '') + '</section>' +
        '<dl class="ref"><div><dt>مرجع الكتاب</dt><dd>' + ref.chapter + '</dd></div><div><dt>الصفحة</dt><dd>' + (q.ref === 'NONE' ? 'غير محددة' : pageText(ref)) + '</dd></div></dl>' +
        (q.note ? '<p class="note ' + q.status + '">' + icon('alert') + '<span>' + q.note + '</span></p>' : '')
        : '') +
      (q.calc ? calcBox(q.calc) : '') +
      '<footer class="slide-actions">' +
        toggle('bookmark', state.bookmarks[q.id], 'bookmark', 'محفوظ', 'حفظ كمهم') +
        toggle('flag', state.flags[q.id], 'flag', 'في قائمة أراجعها', 'أراجعها لاحقًا') +
        toggle('done', state.reviewed[q.id], 'check', 'تمت المراجعة', 'علّمها كمراجعة') +
      '</footer></article>';
  }

  function renderCard(animate) {
    const q = BY_ID[state.current];
    const host = document.getElementById('card');
    host.innerHTML = cardHTML(q);
    if (animate) host.firstElementChild.classList.add(animate);
  }

  function updateSlides() {
    const q = BY_ID[state.current];
    const anim = lastIndex === null ? 'enter' : q.index > lastIndex ? 'enter-next' : q.index < lastIndex ? 'enter-prev' : '';
    const moved = lastIndex !== null && lastIndex !== q.index;
    lastIndex = q.index;
    closeSide();
    renderCard(anim); renderList(); renderRuler(); renderNavState();
    if (moved) {
      const top = view.querySelector('.stage').getBoundingClientRect().top;
      if (top < 0) window.scrollBy(0, top - 70);
    }
  }

  function refreshSlides() { renderCard(''); renderList(); renderRuler(); renderNavState(); }

  const flip = (map, id) => { if (map[id]) delete map[id]; else map[id] = true; save(); };

  const slideActions = {
    prev: () => { const q = neighbour(-1); if (q) openQ(q.id); },
    next: () => { const q = neighbour(1); if (q) openQ(q.id); },
    answer: () => {
      const id = state.current;
      if (state.showAll) { state.showAll = false; revealed.delete(id); save(); }
      else if (revealed.has(id)) revealed.delete(id); else revealed.add(id);
      renderCard('');
    },
    why: () => { state.showWhy = !state.showWhy; save(); renderCard(''); },
    bookmark: () => { flip(state.bookmarks, state.current); refreshSlides(); },
    flag: () => { flip(state.flags, state.current); refreshSlides(); },
    done: () => { flip(state.reviewed, state.current); refreshSlides(); },
    type: el => { filter.type = el.dataset.value; renderList(); renderNavState(); },
    'open-side': () => view.querySelector('.slides').classList.add('side-open'),
    'close-side': closeSide
  };

  /* ---------- الاختبار ---------- */
  const POOL = ALL.filter(q => q.quiz !== false && q.status !== 'missing');

  function renderQuiz() {
    const z = state.quiz;
    if (!z) return renderQuizSetup();
    if (z.finished) return renderQuizResult();
    const q = BY_ID[z.ids[z.i]];
    const a = z.answers[q.id] || (z.answers[q.id] = { text: '', inputs: [], choice: null, shown: false, score: null });
    const scored = Object.values(z.answers).filter(x => x.score !== null);
    const grade = (v, label, cls) => '<button class="btn grade ' + cls + (a.score === v ? ' on' : '') + '" data-action="grade" data-value="' + v + '" aria-pressed="' + (a.score === v) + '">' + label + '</button>';
    let input;
    if (q.choices) {
      input = '<fieldset class="choices-q">' + q.choices.map((c, i) => '<label class="' + (a.shown && i === q.correct ? 'right' : a.shown && i === a.choice ? 'wrong' : '') + '"><input type="radio" name="choice" value="' + i + '"' + (a.choice === i ? ' checked' : '') + (a.shown ? ' disabled' : '') + '> ' + c + '</label>').join('') + '</fieldset>';
    } else {
      input = (q.check ? '<div class="num-inputs">' + q.check.map((c, i) => {
        const ok = a.shown ? (isRight(a.inputs[i], c) ? 'right' : 'wrong') : '';
        return '<label class="' + ok + '">' + c.label + ' (' + c.unit + ')<input data-num="' + i + '" dir="ltr" inputmode="decimal" value="' + esc(a.inputs[i] || '') + '"' + (a.shown ? ' readonly' : '') + '></label>';
      }).join('') + '</div>' : '') +
        '<label class="own">إجابتك (اختياري، للمقارنة)<textarea id="own" rows="' + (q.check ? 2 : 5) + '">' + esc(a.text) + '</textarea></label>';
    }
    view.innerHTML =
      '<div class="quiz">' +
        '<div class="quiz-top"><span>سؤال <b>' + (z.i + 1) + '</b> من <b>' + z.ids.length + '</b></span><span>نقاطك: <b>' + scored.reduce((s, x) => s + x.score, 0) + '</b> / ' + scored.length + '</span><button class="btn small" data-action="end-quiz">إنهاء وعرض النتيجة</button></div>' +
        '<div class="bar"><i style="width:' + pct(z.i + 1, z.ids.length) + '%"></i></div>' +
        '<article class="slide enter">' +
          '<header class="slide-head"><span class="qno">' + q.index + '</span><div class="slide-meta"><b>' + SEC[q.sec].ord + ': ' + SEC[q.sec].title + '</b><span>س' + q.num + ' · ' + TYPES[q.type] + '</span></div>' + statusBadge(q.status) + '</header>' +
          '<h2 class="qtext">' + esc(q.text) + '</h2>' + (q.extra || '') + input +
          (a.shown ?
            '<section class="answer"><h3>الإجابة الصحيحة</h3>' + q.answer + (q.figure ? window.FIGURES[q.figure]() : '') + '</section>' +
            '<section class="why"><p>' + q.why + '</p></section>' +
            '<p class="ref-line">' + QB.refs[q.ref].chapter + (q.ref === 'NONE' ? '' : ' · ' + pageText(QB.refs[q.ref])) + '</p>' +
            (q.note ? '<p class="note ' + q.status + '">' + icon('alert') + '<span>' + q.note + '</span></p>' : '') +
            (q.choices ? '' : '<div class="grading"><p>' + (q.check ? 'صححنا الأرقام تلقائيًا، وتقدر تعدّل التقييم:' : 'قارن إجابتك ثم قيّم نفسك:') + '</p>' + grade(1, 'صحيحة', 'ok') + grade(0.5, 'جزئية', 'mid') + grade(0, 'خاطئة', 'bad') + '</div>')
            : '<div class="reveal"><button class="btn primary" data-action="check">' + icon('check') + 'تحقق وأظهر الإجابة</button></div>') +
        '</article>' +
        '<div class="pager"><button class="btn" data-action="quiz-prev"' + (z.i ? '' : ' disabled') + '>' + icon('right') + 'السابق</button>' +
          '<button class="btn primary" data-action="quiz-next">' + (z.i === z.ids.length - 1 ? 'إنهاء الاختبار' : (a.score === null ? 'تخطي' : 'التالي')) + icon('left') + '</button></div>' +
      '</div>';

    view.querySelectorAll('[data-num]').forEach(el => el.addEventListener('input', () => { a.inputs[+el.dataset.num] = el.value; save(); }));
    view.querySelectorAll('input[name="choice"]').forEach(el => el.addEventListener('change', () => { a.choice = +el.value; save(); }));
    const own = document.getElementById('own');
    if (own) own.addEventListener('input', () => { a.text = own.value; save(); });
  }

  function isRight(raw, c) {
    const v = nums(raw || '')[0];
    return v !== undefined && Math.abs(v - c.value) <= c.tol + 1e-9;
  }

  function renderQuizSetup() {
    const h = state.history.slice(-3).reverse();
    view.innerHTML =
      '<div class="quiz"><h2 class="page-title">وضع الاختبار</h2>' +
        '<p class="lead">حاول الإجابة أولًا، ثم أظهر الحل. المسائل الرقمية تتصحح تلقائيًا، والمقالي تقيّمه بنفسك (صحيحة = 1، جزئية = 0.5).</p>' +
        '<p class="lead">' + POOL.length + ' سؤالًا متاحًا للاختبار من ' + TOTAL + '. المستبعد: أسئلة لا توجد إجابتها في الكتاب أو معطياتها ناقصة.</p>' +
        '<form id="quiz-setup" class="panel">' +
          '<label>الأسئلة من<select name="scope"><option value="all">كل الأقسام</option><option value="bookmarks">المحفوظة</option><option value="flags">أراجعها لاحقًا</option>' +
            QB.sections.filter(s => POOL.some(q => q.sec === s.id)).map(s => '<option value="s' + s.id + '">' + s.ord + ': ' + s.title + '</option>').join('') + '</select></label>' +
          '<label>العدد<select name="count"><option value="10">10 أسئلة</option><option value="20">20 سؤالًا</option><option value="0">كل المتاح</option></select></label>' +
          '<label class="check"><input type="checkbox" name="shuffle" checked> ترتيب عشوائي</label>' +
          '<button class="btn primary">' + icon('quiz') + 'ابدأ الاختبار</button>' +
        '</form>' +
        (h.length ? '<p class="lead">آخر نتائجك: ' + h.map(x => '<b>' + x.pct + '%</b> (' + x.total + ' سؤال)').join('، ') + '</p>' : '') +
      '</div>';
    document.getElementById('quiz-setup').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target.elements;
      const scope = f.scope.value;
      let list = POOL.filter(q => scope === 'all' ? true : scope === 'bookmarks' ? state.bookmarks[q.id] : scope === 'flags' ? state.flags[q.id] : q.sec === +scope.slice(1));
      if (!list.length) return toast('لا توجد أسئلة متاحة للاختبار في هذا الاختيار');
      let ids = list.map(q => q.id);
      if (f.shuffle.checked) for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      if (+f.count.value) ids = ids.slice(0, +f.count.value);
      state.quiz = { ids, i: 0, answers: {}, finished: false };
      save(); renderQuiz();
    });
  }

  function quizSummary() {
    const z = state.quiz;
    const scores = z.ids.map(id => (z.answers[id] ? z.answers[id].score : null));
    const points = scores.reduce((s, x) => s + (x || 0), 0);
    return {
      points, total: z.ids.length, pct: pct(points, z.ids.length),
      full: scores.filter(x => x === 1).length, half: scores.filter(x => x === 0.5).length,
      zero: scores.filter(x => x === 0).length, skipped: scores.filter(x => x === null).length
    };
  }

  function finishQuiz() {
    state.quiz.finished = true;
    const r = quizSummary();
    state.history = state.history.concat({ at: Date.now(), pct: r.pct, points: r.points, total: r.total }).slice(-10);
    save(); renderQuiz(); window.scrollTo(0, 0);
  }

  function renderQuizResult() {
    const z = state.quiz;
    const r = quizSummary();
    const weak = z.ids.filter(id => !z.answers[id] || z.answers[id].score !== 1);
    view.innerHTML =
      '<div class="quiz"><h2 class="page-title">نتيجة الاختبار</h2>' +
        '<div class="panel result"><strong>' + r.pct + '%</strong><span>' + r.points + ' من ' + r.total + '</span></div>' +
        '<section class="stat-grid four">' + [['confirmed', r.full, 'صحيحة'], ['review', r.half, 'جزئية'], ['missing', r.zero, 'خاطئة'], ['plain', r.skipped, 'لم تُجب']].map(x => '<div class="stat ' + x[0] + '"><strong>' + x[1] + '</strong><span>' + x[2] + '</span></div>').join('') + '</section>' +
        '<div class="hero-actions"><button class="btn primary" data-action="new-quiz">اختبار جديد</button>' + (weak.length ? '<button class="btn" data-action="flag-weak">' + icon('flag') + 'أضف غير الصحيحة إلى «أراجعها لاحقًا»</button>' : '') + '</div>' +
        (weak.length ? '<h3>أسئلة تحتاج منك مراجعة</h3><ul class="cards-list">' + weak.map(id => itemHTML(BY_ID[id])).join('') + '</ul>' : '<p class="lead">كل إجاباتك صحيحة.</p>') +
      '</div>';
  }

  const quizActions = {
    check: () => {
      const q = BY_ID[state.quiz.ids[state.quiz.i]];
      const a = state.quiz.answers[q.id];
      if (q.choices) {
        if (a.choice === null) return toast('اختر إجابة أولًا');
        a.score = a.choice === q.correct ? 1 : 0;
      } else if (q.check && q.check.some((c, i) => nums(a.inputs[i] || '')[0] !== undefined)) {
        const ok = q.check.filter((c, i) => isRight(a.inputs[i], c)).length;
        a.score = ok === q.check.length ? 1 : ok ? 0.5 : 0;
      }
      a.shown = true; save(); renderQuiz();
    },
    grade: el => { state.quiz.answers[state.quiz.ids[state.quiz.i]].score = +el.dataset.value; save(); renderQuiz(); },
    'quiz-prev': () => { if (state.quiz.i) { state.quiz.i--; save(); renderQuiz(); window.scrollTo(0, 0); } },
    'quiz-next': () => {
      if (state.quiz.i >= state.quiz.ids.length - 1) return finishQuiz();
      state.quiz.i++; save(); renderQuiz(); window.scrollTo(0, 0);
    },
    'end-quiz': finishQuiz,
    'new-quiz': () => { state.quiz = null; save(); renderQuiz(); window.scrollTo(0, 0); },
    'flag-weak': () => {
      state.quiz.ids.forEach(id => { const a = state.quiz.answers[id]; if (!a || a.score !== 1) state.flags[id] = true; });
      save(); toast('تمت الإضافة إلى «أراجعها لاحقًا»');
    }
  };

  /* ---------- المراجعة ---------- */
  function itemHTML(q) {
    return '<li><a href="#q-' + q.id + '"><b class="qno">' + q.index + '</b><span class="t"><small>' + SEC[q.sec].ord + ' · س' + q.num + '</small>' + oneLine(q.text) + '</span>' + statusBadge(q.status) + '</a></li>';
  }

  const REVIEW_TABS = [
    ['bookmarks', 'المحفوظة', q => state.bookmarks[q.id], 'اضغط «حفظ كمهم» في أي شريحة ليظهر هنا.'],
    ['flags', 'أراجعها لاحقًا', q => state.flags[q.id], 'اضغط «أراجعها لاحقًا» في أي شريحة ليظهر هنا.'],
    ['reviewed', 'تمت مراجعتها', q => state.reviewed[q.id], 'اضغط «علّمها كمراجعة» بعد ما تذاكر السؤال.'],
    ['review', 'إجابات تحتاج مراجعة', q => q.status === 'review', ''],
    ['missing', 'غير موجودة في الكتاب', q => q.status === 'missing', '']
  ];

  function renderReview() {
    const tab = REVIEW_TABS.find(t => t[0] === reviewTab) || REVIEW_TABS[0];
    const list = ALL.filter(tab[2]);
    view.innerHTML = '<div class="narrow"><h2 class="page-title">المراجعة</h2>' +
      '<div class="chips tabs">' + REVIEW_TABS.map(t => '<button class="' + (t === tab ? 'on' : '') + '" data-action="tab" data-value="' + t[0] + '">' + t[1] + ' <em>' + ALL.filter(t[2]).length + '</em></button>').join('') + '</div>' +
      (list.length ? '<ul class="cards-list">' + list.map(itemHTML).join('') + '</ul>' : '<p class="panel empty">لا توجد أسئلة هنا بعد. ' + tab[3] + '</p>') +
      '</div>';
  }

  /* ---------- الإحصائيات ---------- */
  function renderStats() {
    const done = count(state.reviewed);
    const dist = (title, keys, labels, field) => '<section class="panel"><h3>' + title + '</h3>' + keys.map(k => {
      const n = ALL.filter(q => q[field] === k).length;
      return '<div class="row"><span>' + labels(k) + '</span><div class="bar ' + k + '"><i style="width:' + pct(n, TOTAL) + '%"></i></div><b>' + n + '</b></div>';
    }).join('') + '</section>';
    view.innerHTML = '<div class="narrow"><h2 class="page-title">الإحصائيات</h2>' +
      '<section class="stat-grid four">' +
        [['confirmed', done, 'تمت مراجعتها'], ['plain', TOTAL - done, 'متبقية'], ['plain', count(state.bookmarks), 'محفوظة'], ['review', count(state.flags), 'أراجعها لاحقًا']].map(x => '<div class="stat ' + x[0] + '"><strong>' + x[1] + '</strong><span>' + x[2] + '</span></div>').join('') +
      '</section>' +
      '<section class="panel"><h3>التقدم حسب القسم</h3>' + QB.sections.map(s => {
        const qs = ALL.filter(q => q.sec === s.id);
        const d = qs.filter(q => state.reviewed[q.id]).length;
        return '<div class="row"><span>' + s.title + '</span><div class="bar"><i style="width:' + pct(d, qs.length) + '%"></i></div><b>' + d + '/' + qs.length + '</b></div>';
      }).join('') + '</section>' +
      dist('حالة الإجابات', Object.keys(STATUS), k => STATUS[k].label, 'status') +
      dist('أنواع الأسئلة', Object.keys(TYPES), k => TYPES[k], 'type') +
      '<section class="panel"><h3>نتائج الاختبارات</h3>' + (state.history.length ? '<div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>النقاط</th><th>النسبة</th></tr></thead><tbody>' +
        state.history.slice().reverse().map(x => '<tr><td>' + new Date(x.at).toLocaleDateString('ar-EG') + '</td><td dir="ltr">' + x.points + ' / ' + x.total + '</td><td>' + x.pct + '%</td></tr>').join('') +
        '</tbody></table></div>' : '<p>لم تنه أي اختبار بعد.</p>') + '</section>' +
      '<div class="reset" id="reset"><button class="btn danger" data-action="ask-reset">مسح تقدمي</button></div></div>';
  }

  const pageActions = {
    'filter-status': el => { Object.assign(filter, { q: '', type: 'all', status: el.dataset.value, mark: 'all' }); const first = filtered()[0]; if (first) openQ(first.id); },
    tab: el => { reviewTab = el.dataset.value; renderReview(); },
    'ask-reset': () => {
      document.getElementById('reset').innerHTML = '<p>سيتم مسح المحفوظات وعلامات المراجعة ونتائج الاختبارات من هذا المتصفح.</p><button class="btn danger" data-action="do-reset">امسح الآن</button> <button class="btn" data-action="cancel-reset">إلغاء</button>';
    },
    'cancel-reset': renderStats,
    'do-reset': () => { const theme = state.theme; state = Object.assign(fresh(), { theme }); revealed.clear(); save(); renderStats(); toast('تم مسح التقدم'); }
  };

  /* ---------- الأحداث العامة ---------- */
  const ACTIONS = Object.assign({}, slideActions, quizActions, pageActions);
  view.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'INPUT') return;
    const fn = ACTIONS[el.dataset.action];
    if (fn) fn(el);
  });
  view.addEventListener('change', e => {
    if (e.target.dataset.action === 'show-all') { state.showAll = e.target.checked; if (!state.showAll) revealed.clear(); save(); renderCard(''); }
  });
  view.addEventListener('input', e => { const form = e.target.closest('form.calc'); if (form) runCalc(form); });
  view.addEventListener('submit', e => { if (e.target.matches('form.calc')) { e.preventDefault(); runCalc(e.target); } });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeSide();
    if (view.dataset.view !== 'slides' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'checkbox') return;
    const map = { ArrowLeft: 'next', ArrowRight: 'prev', KeyS: 'answer', KeyE: 'why', KeyB: 'bookmark', KeyF: 'flag', KeyD: 'done' };
    const action = map[e.key] || map[e.code];
    if (action) { e.preventDefault(); slideActions[action](); }
    else if (e.key === '/') { e.preventDefault(); slideActions['open-side'](); document.getElementById('search').focus(); }
  });

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  /* الروابط الداخلية تمر من هنا حتى تعمل داخل أي مستضيف */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    go(a.getAttribute('href').slice(1));
  });
  window.addEventListener('hashchange', route);
  route();
})();
