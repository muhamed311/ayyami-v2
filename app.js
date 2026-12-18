/* أيامي — شاشة اليوم + لوحة التحكم */
(() => {
  'use strict';

  const AR = '٠١٢٣٤٥٦٧٨٩';
  const ar = n => String(n).replace(/[0-9]/g, d => AR[+d]);
  const $ = id => document.getElementById(id);

  /* ============ البيانات الافتراضية ============ */
  const DEFAULT_CFG = {
    name: 'محمد',
    greetM: 'صباح الخير،',
    greetE: 'مساء الخير،',
    lede: 'عشر عادات صغيرة، ويوم واحد. ابدأ بواحدة وخلي الباقي يمشي وراها.',
    prayersTitle: 'الصلوات الخمس',
    habitsTitle: 'عادات اليوم',
    autoTimes: true,
    city: 'سوهاج',
    lat: 26.5591,
    lng: 31.6957,
    prayers: [
      { id: 'fajr',    name: 'الفجر',   time: '05:12' },
      { id: 'dhuhr',   name: 'الظهر',   time: '11:52' },
      { id: 'asr',     name: 'العصر',   time: '14:52' },
      { id: 'maghrib', name: 'المغرب',  time: '17:05' },
      { id: 'isha',    name: 'العشاء',  time: '18:25' }
    ],
    habits: [
      { id: 'quran', name: 'ورد القرآن',    meta: '٢٠ دقيقة · جزء' },
      { id: 'dates', name: 'التمر سبع حبات', meta: 'مع القهوة السادة' },
      { id: 'study', name: 'مذاكرة',         meta: 'ساعة على الأقل' },
      { id: 'sport', name: 'رياضة',          meta: '٢٠ دقيقة مشي' },
      { id: 'sleep', name: 'النوم قبل ١٢',   meta: '٧ ساعات كفاية' }
    ]
  };

  const LS_CFG = 'ayyami.v2.cfg';
  const LS_DAY = 'ayyami.v2.day';
  const LS_THEME = 'ayyami.v2.theme';
  const LS_TIMES = 'ayyami.v2.times';
  const LS_HIST = 'ayyami.v2.history';

  const readJSON = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const clone = o => JSON.parse(JSON.stringify(o));
  const uid = () => 'x' + Math.random().toString(36).slice(2, 8);

  const pad2 = n => String(n).padStart(2, '0');
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };

  /* ============ الحالة ============ */
  let day = todayKey();
  let cfg = normalize(readJSON(LS_CFG));
  let done = {};
  {
    const saved = readJSON(LS_DAY);
    if (saved && saved.day === day) done = saved.done || {};
    else if (!saved) done = { fajr: 1, quran: 1, dates: 1, sport: 1 }; /* أول مرة بس */
  }

  let liveTimes = null;
  let hist = readJSON(LS_HIST) || {};
  const tOf = (p) => (cfg.autoTimes && liveTimes && liveTimes[p.id]) ? liveTimes[p.id] : p.time;
  const timesKey = () => todayKey() + '|' + cfg.lat + ',' + cfg.lng;

  function normalize(raw) {
    const base = clone(DEFAULT_CFG);
    if (!raw || typeof raw !== 'object') return base;
    const out = Object.assign(base, raw);
    out.prayers = Array.isArray(raw.prayers) ? raw.prayers.filter(p => p && p.name) : base.prayers;
    out.habits = Array.isArray(raw.habits) ? raw.habits.filter(h => h && h.name) : base.habits;
    out.prayers.forEach(p => { if (!p.id) p.id = uid(); if (!/^\d\d:\d\d$/.test(p.time || '')) p.time = '12:00'; });
    out.autoTimes = raw.autoTimes !== false;
    out.lat = Number(raw.lat) || base.lat;
    out.lng = Number(raw.lng) || base.lng;
    if (!out.city) out.city = base.city;
    out.habits.forEach(h => { if (!h.id) h.id = uid(); });
    return out;
  }

  const saveLocal = () => { writeJSON(LS_CFG, cfg); writeJSON(LS_DAY, { day, done }); recordToday(); };

  /* ============ أدوات ============ */
  const h12 = (hhmm) => {
    const [h, m] = String(hhmm).split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return '';
    const suffix = h < 12 ? 'ص' : 'م';
    const hr = h % 12 === 0 ? 12 : h % 12;
    return `${ar(hr)}:${ar(pad2(m))} ${suffix}`;
  };
  const mins = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return (h || 0) * 60 + (m || 0); };

  /* ============ الرسم ============ */
  const RING_LEN = 616;
  const ring = $('ring');
  const ringGlow = document.querySelector('.bar-glow');
  const scoreNum = $('scoreNum');
  let shown = -1;

  const totalItems = () => cfg.prayers.length + cfg.habits.length;
  const doneCount = () => [...cfg.prayers, ...cfg.habits].filter(i => done[i.id]).length;

  function countTo(target) {
    const from = shown < 0 ? 0 : shown;
    shown = target;
    const start = performance.now();
    const dur = 620;
    (function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      scoreNum.textContent = ar(Math.round(from + (target - from) * eased));
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  function paintRing(n) {
    const t = Math.max(1, totalItems());
    const offset = RING_LEN - (RING_LEN * n) / t;
    ring.style.strokeDashoffset = offset;
    ringGlow.style.strokeDashoffset = offset;
  }

  function renderScore(animate = true) {
    const n = doneCount();
    if (animate) countTo(n); else { shown = n; scoreNum.textContent = ar(n); }
    paintRing(n);
  }

  function rowEl(item, kind) {
    const li = document.createElement('li');
    li.className = 'row' + (kind === 'habit' ? ' habit' : '') + (done[item.id] ? ' on' : '');
    const meta = kind === 'habit' ? (item.meta || '') : h12(tOf(item));
    li.innerHTML =
      `<button class="mark" type="button" role="switch" aria-checked="${done[item.id] ? 'true' : 'false'}" aria-label="${esc(item.name)}"></button>` +
      `<div class="row-main"><span class="row-name">${esc(item.name)}</span>` +
      (meta ? `<span class="row-meta">${esc(meta)}</span>` : '') +
      `</div>`;
    li.querySelector('.mark').addEventListener('click', () => {
      if (done[item.id]) delete done[item.id];
      else done[item.id] = 1;
      li.classList.toggle('on', !!done[item.id]);
      li.querySelector('.mark').setAttribute('aria-checked', done[item.id] ? 'true' : 'false');
      saveLocal(); renderScore(); renderCounts(); persistState();
    });
    return li;
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function renderRows() {
    const pr = $('prayerRows'), hr = $('habitRows');
    pr.innerHTML = ''; hr.innerHTML = '';
    cfg.prayers.forEach(p => pr.appendChild(rowEl(p, 'prayer')));
    cfg.habits.forEach(h => hr.appendChild(rowEl(h, 'habit')));
  }

  function renderCounts() {
    const p = cfg.prayers.filter(i => done[i.id]).length;
    const h = cfg.habits.filter(i => done[i.id]).length;
    $('prayerCount').textContent = `${ar(p)} من ${ar(cfg.prayers.length)}`;
    $('habitCount').textContent = `${ar(h)} من ${ar(cfg.habits.length)}`;
    $('topScore').textContent = ar(p + h);
    $('topTotal').textContent = ar(totalItems());
    $('dialTotal').textContent = ar(totalItems());
  }

  function renderNext() {
    const now = new Date();
    const m = now.getHours() * 60 + now.getMinutes();
    const sorted = [...cfg.prayers].sort((a, b) => mins(tOf(a)) - mins(tOf(b)));
    const box = document.querySelector('.hero-side');
    if (!sorted.length) { box.style.display = 'none'; return; }
    box.style.display = '';
    let next = sorted.find(p => mins(tOf(p)) > m);
    let left;
    if (next) left = mins(tOf(next)) - m;
    else { next = sorted[0]; left = 24 * 60 - m + mins(tOf(next)); }
    $('npName').textContent = next.name;
    $('npTime').textContent = h12(tOf(next));
    const hh = Math.floor(left / 60), mm = left % 60;
    $('npLeft').textContent = hh > 0 ? `بعد ${ar(hh)} ساعة${mm ? ' و' + ar(mm) + ' دقيقة' : ''}` : `بعد ${ar(mm)} دقيقة`;
  }

  function renderHeader() {
    $('nameLine').textContent = cfg.name || '';
    const h = new Date().getHours();
    $('greetLine').textContent = h < 16 ? (cfg.greetM || 'صباح الخير،') : (cfg.greetE || 'مساء الخير،');
    $('ledeLine').textContent = cfg.lede || '';
    $('prayersTitle').textContent = cfg.prayersTitle || 'الصلوات الخمس';
    $('habitsTitle').textContent = cfg.habitsTitle || 'عادات اليوم';
  }

  function renderAll(animate = true) {
    renderHeader(); renderRows(); renderCounts(); renderScore(animate); renderNext();
  }

  /* ============ التاريخ + خط اليوم + السلسلة ============ */
  const now0 = new Date();
  $('heroDate').textContent = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now0);

  const dayline = $('dayline');
  setTimeout(() => {
    const pct = ((now0.getHours() * 60 + now0.getMinutes()) / 1440) * 100;
    dayline.style.width = pct.toFixed(2) + '%';
  }, 80);


  /* ============ الوضع الليلي/النهاري ============ */
  const themeBtn = $('themeBtn');
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(t, remember) {
    document.documentElement.setAttribute('data-theme', t);
    if (themeMeta) themeMeta.setAttribute('content', t === 'light' ? '#F8F3E9' : '#0B0907');
    themeBtn.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
    themeBtn.setAttribute('aria-label', t === 'light' ? 'الوضع الليلي' : 'الوضع النهاري');
    if (remember) { try { localStorage.setItem(LS_THEME, t); } catch (e) {} }
  }
  themeBtn.addEventListener('click', () => {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light', true);
  });
  applyTheme(document.documentElement.getAttribute('data-theme') || 'dark', false);

  /* ============ الظهور عند التمرير ============ */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  const top = document.querySelector('.top');
  const onScroll = () => top.classList.toggle('stuck', window.scrollY > 12);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ============ لوحة التحكم ============ */
  const sheet = $('sheet');
  const backdrop = $('sheetBackdrop');
  const cloudStateEl = $('cloudState');
  const saveMsg = $('saveMsg');
  const authBox = $('authBox');
  const authMsg = $('authMsg');
  const modeHint = $('modeHint');
  let dirty = false;

  function openSheet() {
    fillForm();
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() {
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    backdrop.hidden = true;
    document.body.style.overflow = '';
    dirty = false;
  }
  $('adminLink').addEventListener('click', openSheet);
  $('sheetClose').addEventListener('click', closeSheet);
  backdrop.addEventListener('click', closeSheet);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('open')) closeSheet(); });
  if (new URLSearchParams(location.search).get('admin') === '1') setTimeout(openSheet, 400);

  function fillForm() {
    $('inName').value = cfg.name || '';
    $('inGreetM').value = cfg.greetM || '';
    $('inGreetE').value = cfg.greetE || '';
    $('inLede').value = cfg.lede || '';
    if ($('inAuto')) $('inAuto').checked = cfg.autoTimes !== false;
    if ($('inCity')) $('inCity').value = cfg.city || '';
    if ($('inLat')) $('inLat').value = cfg.lat;
    if ($('inLng')) $('inLng').value = cfg.lng;
    renderEditor();
  }

  function renderEditor() {
    const box = $('edPrayers'), box2 = $('edHabits');
    box.innerHTML = ''; box2.innerHTML = '';
    cfg.prayers.forEach((p, i) => box.appendChild(editRow(p, 'prayers', i, true)));
    cfg.habits.forEach((h, i) => box2.appendChild(editRow(h, 'habits', i, false)));
  }

  function editRow(item, list, i, withTime) {
    const li = document.createElement('li');
    li.className = 'edit-row';
    li.innerHTML =
      `<input class="e-name" type="text" value="${esc(item.name)}" aria-label="الاسم">` +
      (withTime
        ? `<input class="e-time" type="time" value="${esc(cfg.autoTimes ? tOf(item) : (item.time || '12:00'))}" aria-label="الوقت"${cfg.autoTimes ? ' disabled' : ''}>`
        : `<input class="e-meta" type="text" value="${esc(item.meta || '')}" placeholder="وصف قصير" aria-label="وصف">`) +
      `<div class="edit-tools">` +
        `<button type="button" data-act="up" data-list="${list}" data-i="${i}" aria-label="فوق">↑</button>` +
        `<button type="button" data-act="down" data-list="${list}" data-i="${i}" aria-label="تحت">↓</button>` +
        `<button type="button" class="del" data-act="del" data-list="${list}" data-i="${i}" aria-label="حذف">✕</button>` +
      `</div>`;
    li.querySelector('.e-name').addEventListener('input', e => { cfg[list][i].name = e.target.value; dirty = true; });
    if (withTime) li.querySelector('.e-time').addEventListener('input', e => { cfg[list][i].time = e.target.value; dirty = true; });
    else li.querySelector('.e-meta').addEventListener('input', e => { cfg[list][i].meta = e.target.value; dirty = true; });
    return li;
  }

  sheet.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const { act, list, i } = btn.dataset;
    const idx = +i;
    if (act === 'del') cfg[list].splice(idx, 1);
    if (act === 'up' && idx > 0) [cfg[list][idx - 1], cfg[list][idx]] = [cfg[list][idx], cfg[list][idx - 1]];
    if (act === 'down' && idx < cfg[list].length - 1) [cfg[list][idx + 1], cfg[list][idx]] = [cfg[list][idx], cfg[list][idx + 1]];
    dirty = true;
    renderEditor(); renderAll(false);
  });

  document.querySelectorAll('[data-add]').forEach(btn => btn.addEventListener('click', () => {
    const list = btn.dataset.add;
    if (list === 'prayers') cfg.prayers.push({ id: uid(), name: 'صلاة جديدة', time: '12:00' });
    else cfg.habits.push({ id: uid(), name: 'عادة جديدة', meta: '' });
    dirty = true;
    renderEditor(); renderAll(false);
  }));

  [['inName', 'name'], ['inGreetM', 'greetM'], ['inGreetE', 'greetE'], ['inLede', 'lede']].forEach(([id, key]) => {
    $(id).addEventListener('input', e => { cfg[key] = e.target.value; dirty = true; renderHeader(); });
  });

  function flash(el, txt, ok = true) {
    el.textContent = txt;
    el.classList.toggle('bad', !ok);
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.textContent = ''; }, 4000);
  }

  $('saveBtn').addEventListener('click', async () => {
    dirty = false;
    saveLocal();
    renderAll(false);
    const r = await pushAll();
    flash(saveMsg, r.msg, r.ok);
  });

  $('resetBtn').addEventListener('click', async () => {
    cfg = clone(DEFAULT_CFG);
    dirty = true;
    fillForm(); renderAll(false);
    const r = await pushAll();
    flash(saveMsg, r.msg, r.ok);
  });

  /* ============ مواقيت الصلاة التلقائية (Aladhan) ============ */
  function setTimesState(kind) {
    const el = $('timesState');
    const city = cfg.city || 'سوهاج';
    const txt = {
      ok: 'مواقيت تلقائية من Aladhan — ' + city,
      cache: 'مواقيت محفوظة لليوم — ' + city,
      err: 'مفيش اتصال — بستخدم آخر مواقيت محفوظة',
      manual: 'مواقيت يدوية — زي ما كتبتها'
    }[kind] || '';
    if (el) { el.textContent = txt; el.dataset.kind = kind; }
    const fn = $('footNote');
    if (fn) fn.textContent = cfg.autoTimes === false
      ? 'مواقيت مكتوبة يدويًا'
      : 'مواقيت ' + city + ' · Aladhan · الهيئة المصرية العامة للمساحة';
  }

  function applyTimes(map, kind) {
    liveTimes = map || null;
    renderRows(); renderCounts(); renderScore(false); renderNext();
    setTimesState(kind);
  }

  async function fetchTimes() {
    if (cfg.autoTimes === false) return;
    const d = new Date();
    const dmy = pad2(d.getDate()) + '-' + pad2(d.getMonth() + 1) + '-' + d.getFullYear();
    const url = 'https://api.aladhan.com/v1/timings/' + dmy + '?latitude=' + cfg.lat + '&longitude=' + cfg.lng + '&method=5';
    const key = timesKey();
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const t = data && data.data && data.data.timings;
      if (!t) throw new Error('no timings');
      const map = {};
      [['fajr', t.Fajr], ['dhuhr', t.Dhuhr], ['asr', t.Asr], ['maghrib', t.Maghrib], ['isha', t.Isha]].forEach(([k, v]) => {
        const s = String(v || '').trim().slice(0, 5);
        if (/^\d\d:\d\d$/.test(s)) map[k] = s;
      });
      if (!Object.keys(map).length) throw new Error('empty');
      writeJSON(LS_TIMES, { key: key, times: map, city: cfg.city, at: Date.now() });
      applyTimes(map, 'ok');
    } catch (e) {
      const cached = readJSON(LS_TIMES);
      if (cached && cached.times) applyTimes(cached.times, 'err');
      else setTimesState('err');
    }
  }

  function bootTimes() {
    if (cfg.autoTimes === false) { liveTimes = null; setTimesState('manual'); return; }
    const cached = readJSON(LS_TIMES);
    if (cached && cached.times) liveTimes = cached.times;
    if (cached && cached.key === timesKey()) { setTimesState('cache'); return; }
    fetchTimes();
  }

  function timesChanged() {
    if (cfg.autoTimes === false) { liveTimes = null; renderEditor(); renderAll(false); setTimesState('manual'); return; }
    const cached = readJSON(LS_TIMES);
    liveTimes = (cached && cached.key === timesKey()) ? cached.times : null;
    renderEditor(); renderAll(false); setTimesState(liveTimes ? 'cache' : 'ok');
    fetchTimes();
  }

  [['inAuto', 'autoTimes'], ['inCity', 'city'], ['inLat', 'lat'], ['inLng', 'lng']].forEach(([id, key]) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('change', e => {
      cfg[key] = (key === 'autoTimes') ? e.target.checked
        : (key === 'lat' || key === 'lng') ? (Number(e.target.value) || DEFAULT_CFG[key])
        : e.target.value;
      dirty = true;
      timesChanged();
    });
  });

  /* ============ سجل الأيام ============ */
  const dateKey = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const nameOf = (id) => {
    const it = [...cfg.prayers, ...cfg.habits].find(x => x.id === id);
    return it ? it.name : '';
  };

  let dayTimer = null;

  function recordToday(allowPush) {
    const items = Object.keys(done).filter(k => done[k]);
    const rec = { items: items, n: items.length, total: totalItems() };
    const prev = hist[day];
    if (prev && JSON.stringify(prev) === JSON.stringify(rec)) return;
    hist[day] = rec;
    writeJSON(LS_HIST, hist);
    if (allowPush !== false) {
      clearTimeout(dayTimer);
      dayTimer = setTimeout(pushDay, 800);
    }
    renderLog();
  }

  async function pushDay() {
    if (!cloud) return;
    const rec = hist[day];
    if (!rec) return;
    try {
      const dref = cloud.fsMod.doc(cloud.db, 'ayyami', FB.roomId || 'main', 'days', day);
      await cloud.fsMod.setDoc(dref, { doneItems: rec.items, done: rec.n, total: rec.total, updatedAt: Date.now() }, { merge: true });
      const el = $('logState');
      if (el) { el.textContent = 'السجل متزامن'; el.dataset.kind = 'ok'; }
    } catch (e) {
      const el = $('logState');
      if (el) { el.textContent = describeError(e); el.dataset.kind = 'err'; }
    }
  }

  async function loadHistory() {
    if (!cloud) { renderLog(); return; }
    try {
      const col = cloud.fsMod.collection(cloud.db, 'ayyami', FB.roomId || 'main', 'days');
      const snap = await cloud.fsMod.getDocs(col);
      snap.forEach(d => {
        const v = d.data() || {};
        const items = Array.isArray(v.doneItems) ? v.doneItems : [];
        hist[d.id] = { items: items, n: items.length, total: Number(v.total) || totalItems() };
      });
      writeJSON(LS_HIST, hist);
      const el = $('logState');
      if (el) { el.textContent = 'السجل متزامن'; el.dataset.kind = 'ok'; }
    } catch (e) {
      const el = $('logState');
      if (el) { el.textContent = 'السجل محفوظ على الجهاز — ' + describeError(e); el.dataset.kind = 'err'; }
    }
    renderLog();
  }

  function computeLog() {
    const keys = Object.keys(hist).filter(k => hist[k] && hist[k].total > 0);
    const full = keys.filter(k => hist[k].n >= hist[k].total).sort();
    const half = keys.filter(k => hist[k].n * 2 < hist[k].total);
    let best = 0, run = 0, prev = null;
    full.forEach(k => {
      const d = new Date(k + 'T00:00:00');
      if (prev && (d - prev) === 86400000) run++; else run = 1;
      if (run > best) best = run;
      prev = d;
    });
    let cur = 0;
    const t = new Date();
    for (let i = 0; i < 400; i++) {
      const k = dateKey(t);
      const h = hist[k];
      if (h && h.total > 0 && h.n >= h.total) cur++;
      else if (i > 0) break;
      t.setDate(t.getDate() - 1);
    }
    return { cur: cur, best: best, full: full.length, half: half.length };
  }

  function showDay(k) {
    const h = hist[k] || { items: [], n: 0, total: totalItems() };
    const d = new Date(k + 'T00:00:00');
    const label = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
    const names = (h.items || []).map(nameOf).filter(Boolean);
    $('calNote').textContent = h.n
      ? label + ' — ' + ar(h.n) + ' من ' + ar(h.total) + (names.length ? ' · ' + names.join('، ') : '')
      : label + ' — مفيش تعليم';
  }

  function renderLog() {
    const s = computeLog();
    const nowD = new Date();
    const elapsed = nowD.getDate();
    const monthPrefix = nowD.getFullYear() + '-' + pad2(nowD.getMonth() + 1) + '-';
    const fullThisMonth = Object.keys(hist).filter(k =>
      k.indexOf(monthPrefix) === 0 && hist[k] && hist[k].total > 0 && hist[k].n >= hist[k].total
    ).length;
    if ($('logLine')) {
      $('logLine').innerHTML = fullThisMonth
        ? 'التزمت <b>' + ar(fullThisMonth) + '</b> يوم من <b>' + ar(elapsed) + '</b>'
        : 'من <b>' + ar(elapsed) + '</b> يوم، لسه مفيش يوم كامل';
    }
    if ($('logCount')) $('logCount').textContent = '';

    const cal = $('cal');
    if (!cal) return;
    const now = new Date();
    const y = now.getFullYear(), mo = now.getMonth();
    if ($('calTitle')) {
      $('calTitle').textContent = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(new Date(y, mo, 1));
    }
    cal.innerHTML = '';
    const first = new Date(y, mo, 1);
    const offset = (first.getDay() + 1) % 7;
    const daysInMonth = new Date(y, mo + 1, 0).getDate();
    for (let i = 0; i < offset; i++) {
      const b = document.createElement('span');
      b.className = 'cell blank';
      cal.appendChild(b);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(y, mo, d);
      const k = dateKey(dt);
      const h = hist[k];
      const total = (h && h.total) || totalItems();
      const n = h ? h.n : 0;
      const lv = n <= 0 ? 0 : (n >= total ? 2 : 1);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cell' + (k === day ? ' today' : '');
      b.dataset.lv = lv;
      b.setAttribute('aria-label', k + ' — ' + n + ' من ' + total);
      b.textContent = ar(d);
      b.addEventListener('click', () => showDay(k));
      cal.appendChild(b);
    }
  }

  /* ============ Firebase ============ */
  const FB = window.AYYAMI_FIREBASE || {};
  const cloudOn = !!(FB.apiKey && FB.projectId && FB.appId);
  let cloud = null;
  let authed = false;
  let pushedOnce = false;
  let authResolved = false;

  function describeError(e) {
    const code = String((e && (e.code || e.message)) || '');
    if (code.indexOf('permission-denied') > -1) return 'قواعد Firestore لسه مقفولة — افتح Firestore ← Rules والصق القواعد';
    if (code.indexOf('failed-precondition') > -1 || code.indexOf('unavailable') > -1 || code.indexOf('not-found') > -1) return 'Firestore مش مفعّل في المشروع — فعّله من Firebase Console';
    if (code.indexOf('auth/') > -1) return 'مشكلة في الدخول: ' + code;
    return code || 'خطأ غير معروف';
  }

  function setCloudState(kind, extra) {
    if (!cloudOn) {
      cloudStateEl.textContent = 'الحفظ دلوقتي في المتصفح بس — عشان تفتح من أي جهاز املا firebase-config.js';
      cloudStateEl.dataset.kind = 'local';
      modeHint.textContent = 'لما تضيف مفاتيح Firebase، كل تعديل هيتحفظ في السحابة ويفتح على أي جهاز.';
      return;
    }
    const map = {
      cloud: 'متصل بالسحابة ✓',
      ready: 'السحابة جاهزة — سجّل الدخول عشان تحفظ',
      error: 'مشكلة في الاتصال: ' + (extra || ''),
      local: 'الحفظ في المتصفح بس'
    };
    cloudStateEl.textContent = map[kind] || '';
    cloudStateEl.dataset.kind = kind;
  }

  const gate = $('gate'), gateForm = $('gateForm'), gateCheck = $('gateCheck'),
        gateMsg = $('gateMsg'), gateBtn = $('gateBtn'),
        gateEmail = $('gateEmail'), gatePass = $('gatePass'), gateTheme = $('gateTheme');

  function authError(code) {
    const c = String(code || '');
    if (c.indexOf('invalid-email') > -1) return 'البريد مش مكتوب صح';
    if (c.indexOf('user-not-found') > -1 || c.indexOf('wrong-password') > -1 || c.indexOf('invalid-credential') > -1) return 'البريد أو كلمة السر مش صح';
    if (c.indexOf('too-many-requests') > -1) return 'محاولات كتير — استنى شوية وجرب تاني';
    if (c.indexOf('network') > -1) return 'مفيش اتصال بالنت';
    return 'مش قادر أدخل — ' + c;
  }

  function gateLogin() {
    gateMsg.textContent = '';
    const email = (gateEmail.value || '').trim();
    const pass = gatePass.value || '';
    if (!email || !pass) { gateMsg.textContent = 'اكتب البريد وكلمة السر'; return; }
    gateBtn.disabled = true;
    gateBtn.textContent = 'بيدخل…';
    cloud.authMod.signInWithEmailAndPassword(cloud.auth, email, pass)
      .catch(e => { gateMsg.textContent = authError(e.code); })
      .then(() => { gateBtn.disabled = false; gateBtn.textContent = 'دخول'; });
  }

  if (gateBtn) gateBtn.addEventListener('click', gateLogin);
  if (gatePass) gatePass.addEventListener('keydown', e => { if (e.key === 'Enter') gateLogin(); });
  if (gateEmail) gateEmail.addEventListener('keydown', e => { if (e.key === 'Enter') gateLogin(); });
  if (gateTheme) gateTheme.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(next, true);
  });

  function setGate(state) {
    if (!gate) return;
    if (state === 'checking') {
      gate.hidden = false; gateForm.hidden = true; gateCheck.hidden = false;
      document.body.classList.add('gated');
    } else if (state === 'login') {
      gate.hidden = false; gateForm.hidden = false; gateCheck.hidden = true;
      document.body.classList.add('gated');
    } else {
      gate.hidden = true;
      document.body.classList.remove('gated');
    }
  }

  let syncStarted = false;
  function startCloudSync() {
    if (syncStarted || !cloud) return;
    syncStarted = true;
    cloud.fsMod.onSnapshot(cloud.ref, (snap) => {
      if (!snap.exists()) return;
      const d = snap.data() || {};
      if (sheet.classList.contains('open') && dirty) return;
      if (d.cfg) { cfg = normalize(d.cfg); writeJSON(LS_CFG, cfg); }
      if (d.doneDay === day && d.doneItems) { done = d.doneItems; writeJSON(LS_DAY, { day, done }); }
      renderAll(false);
      if (sheet.classList.contains('open')) fillForm();
      setCloudState('cloud');
    }, (err) => setCloudState('error', describeError(err)));
    loadHistory();
  }

  async function initCloud() {
    if (!cloudOn) {
      setCloudState('local');
      if (gateCheck) gateCheck.textContent = 'إعدادات Firebase ناقصة — لازم المفاتيح في firebase-config.js';
      return;
    }
    setGate('checking');
    setTimeout(() => { if (!authResolved) setGate('login'); }, 3500);
    try {
      const V = 'https://www.gstatic.com/firebasejs/10.12.5/';
      const appMod = await import(V + 'firebase-app.js');
      const fsMod = await import(V + 'firebase-firestore.js');
      const authMod = await import(V + 'firebase-auth.js');
      const app = appMod.initializeApp(FB);
      const db = fsMod.getFirestore(app);
      const auth = authMod.getAuth(app);
      const ref = fsMod.doc(db, 'ayyami', FB.roomId || 'main');
      cloud = { fsMod, authMod, db, auth, ref };
      authBox.hidden = true;
      setCloudState('ready');


      authMod.onAuthStateChanged(auth, (u) => {
        authed = !!u;
        authResolved = true;
        setGate(u ? 'in' : 'login');
        if (u) {
          authMsg.textContent = 'مسجّل دخول: ' + (u.email || '');
          authMsg.classList.remove('bad');
          startCloudSync();
          if (!pushedOnce) { pushedOnce = true; setTimeout(pushDay, 700); }
        } else if (!authMsg.textContent) {
          authMsg.textContent = '';
        }
        setCloudState(u ? 'cloud' : 'ready');
      });
    } catch (e) {
      setCloudState('error', describeError(e));
    }
  }

  $('authBtn').addEventListener('click', async () => {
    if (!cloud) return;
    const email = $('authEmail').value.trim();
    const pass = $('authPass').value;
    if (!email || !pass) { authMsg.textContent = 'اكتب البريد وكلمة السر'; authMsg.classList.add('bad'); return; }
    authMsg.textContent = 'بيدخل…';
    try {
      await cloud.authMod.signInWithEmailAndPassword(cloud.auth, email, pass);
      authMsg.textContent = 'تم الدخول ✓';
      authMsg.classList.remove('bad');
      $('authPass').value = '';
      setCloudState('cloud');
    } catch (e) {
      authMsg.textContent = 'مش قادر أدخل: ' + (e.code || e.message);
      authMsg.classList.add('bad');
    }
  });

  async function pushAll() {
    saveLocal();
    if (!cloud) return { ok: true, msg: 'اتحفظ في المتصفح' };
    try {
      await cloud.fsMod.setDoc(cloud.ref, { cfg, doneDay: day, doneItems: done, updatedAt: Date.now() }, { merge: true });
      return { ok: true, msg: 'اتحفظ في السحابة ✓' };
    } catch (e) {
      const denied = String(e.code || '').includes('permission-denied');
      return { ok: false, msg: denied ? 'محتاج تسجّل الدخول الأول عشان تحفظ' : 'مش قادر أحفظ: ' + describeError(e) };
    }
  }

  let pushTimer = null;
  function persistState() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { pushAll(); }, 900);
  }

  /* ============ البداية ============ */
  renderAll(false);
  bootTimes();
  recordToday(false);
  renderLog();
  initCloud();
  setInterval(renderNext, 30000);

  const still = new URLSearchParams(location.search).has('still');
  if (still) {
    document.body.classList.add('still');
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
    renderAll(false);
  }
})();
