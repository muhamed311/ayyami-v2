/* أيامي — شاشة اليوم */
(() => {
  'use strict';

  const AR = '٠١٢٣٤٥٦٧٨٩';
  const ar = n => String(n).replace(/[0-9]/g, d => AR[+d]);
  const group = n => ar(n).replace(/\B(?=(?:[٠-٩]{3})+(?![٠-٩]))/g, '٬');

  const PRAYERS = [
    { id: 'fajr',    name: 'الفجر',   t: '05:12' },
    { id: 'dhuhr',   name: 'الظهر',   t: '11:52' },
    { id: 'asr',     name: 'العصر',   t: '14:52' },
    { id: 'maghrib', name: 'المغرب',  t: '17:05' },
    { id: 'isha',    name: 'العشاء',  t: '18:25' }
  ];

  const HABITS = [
    { id: 'quran', name: 'ورد القرآن',    meta: '٢٠ دقيقة · جزء' },
    { id: 'dates', name: 'التمر سبع حبات', meta: 'مع القهوة السادة' },
    { id: 'study', name: 'مذاكرة',         meta: 'ساعة على الأقل' },
    { id: 'sport', name: 'رياضة',          meta: '٢٠ دقيقة مشي' },
    { id: 'sleep', name: 'النوم قبل ١٢',   meta: '٧ ساعات كفاية' }
  ];

  const TASKS = [
    { id: 't1', name: 'بوليصة شحن لعميل أخميم', meta: '٩:٣٠ ص' },
    { id: 't2', name: 'مراجعة أهداف الأسبوع',    meta: '٤:٠٠ م' },
    { id: 't3', name: 'مكالمة مع عميل جديد',     meta: '٧:٠٠ م' }
  ];

  const GOALS = [
    { name: 'أول ٣ عملاء للتصميم', pct: 33, sub: '١ من ٣ · اتبعت العرض لعميلين' },
    { name: 'تعلّم JavaScript',     pct: 20, sub: 'خلصت HTML و CSS' },
    { name: 'وزن ٧٥ كجم',           pct: 45, sub: 'ناقص ٦ كجم' }
  ];

  const MONEY = { left: 3280, in: 6400, out: 3120, spark: [.34, .52, .40, .68, .58, .95] };

  const STORE = 'ayyami.v2.day';
  const todayKey = () => new Date().toISOString().slice(0, 10);

  /* ---------- الحالة ---------- */
  let state = { day: todayKey(), done: { fajr: 1, quran: 1, dates: 1, sport: 1 } };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (raw && raw.day === todayKey() && raw.done) state = raw;
  } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} };

  /* ---------- أدوات ---------- */
  const h12 = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    const suffix = h < 12 ? 'ص' : 'م';
    const hr = h % 12 === 0 ? 12 : h % 12;
    return `${ar(hr)}:${ar(String(m).padStart(2, '0'))} ${suffix}`;
  };

  function buildRow(item, cls, withTime) {
    const li = document.createElement('li');
    li.className = 'row' + (cls ? ' ' + cls : '') + (state.done[item.id] ? ' on' : '');
    li.innerHTML =
      `<button class="mark" type="button" role="switch" aria-checked="${state.done[item.id] ? 'true' : 'false'}" aria-label="${item.name}"></button>` +
      `<div class="row-main"><span class="row-name">${item.name}</span>` +
      (item.meta || withTime ? `<span class="row-meta">${item.meta || h12(item.t)}</span>` : '') +
      `</div>`;
    const btn = li.querySelector('.mark');
    btn.addEventListener('click', () => {
      if (state.done[item.id]) delete state.done[item.id];
      else state.done[item.id] = 1;
      li.classList.toggle('on', !!state.done[item.id]);
      btn.setAttribute('aria-checked', state.done[item.id] ? 'true' : 'false');
      save();
      renderScore();
      renderCounts();
    });
    return li;
  }

  /* ---------- الرسم ---------- */
  const prayerRows = document.getElementById('prayerRows');
  PRAYERS.forEach(p => prayerRows.appendChild(buildRow(p, '', true)));

  const habitRows = document.getElementById('habitRows');
  HABITS.forEach(h => habitRows.appendChild(buildRow(h, 'habit')));

  const taskRows = document.getElementById('taskRows');
  TASKS.forEach(t => taskRows.appendChild(buildRow(t)));

  const goalList = document.getElementById('goalList');
  GOALS.forEach(g => {
    const li = document.createElement('li');
    li.className = 'goal reveal';
    li.innerHTML =
      `<div class="goal-top"><span class="goal-name">${g.name}</span><span class="goal-pct">${ar(g.pct)}٪</span></div>` +
      `<div class="track-line"><i data-pct="${g.pct}"></i></div>` +
      `<p class="goal-sub">${g.sub}</p>`;
    goalList.appendChild(li);
  });

  document.getElementById('moneyLeft').textContent = group(MONEY.left);

  const spark = document.getElementById('spark');
  MONEY.spark.forEach((v, i) => {
    const b = document.createElement('i');
    b.dataset.h = String(Math.round(v * 100));
    if (i === MONEY.spark.length - 1) b.className = 'now';
    spark.appendChild(b);
  });

  /* ---------- النتيجة ---------- */
  const RING_LEN = 616;
  const ring = document.getElementById('ring');
  const ringGlow = document.querySelector('.bar-glow');
  const scoreNum = document.getElementById('scoreNum');
  let shown = 0;

  function countTo(target) {
    const from = shown;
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

  function renderScore() {
    const total = PRAYERS.length + HABITS.length;
    const done = [...PRAYERS, ...HABITS].filter(i => state.done[i.id]).length;
    countTo(done);
    const offset = RING_LEN - (RING_LEN * done) / total;
    ring.style.strokeDashoffset = offset;
    ringGlow.style.strokeDashoffset = offset;
  }

  function renderCounts() {
    const p = PRAYERS.filter(i => state.done[i.id]).length;
    const h = HABITS.filter(i => state.done[i.id]).length;
    const t = TASKS.filter(i => state.done[i.id]).length;
    document.getElementById('prayerCount').textContent = `${ar(p)} من ${ar(PRAYERS.length)}`;
    const topScore = document.getElementById('topScore');
    if (topScore) topScore.textContent = ar(p + h);
    document.getElementById('habitCount').textContent = `${ar(h)} من ${ar(HABITS.length)}`;
    document.getElementById('taskCount').textContent = `${ar(t)} من ${ar(TASKS.length)}`;
  }

  /* ---------- التاريخ والتحية ---------- */
  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 16 ? 'صباح الخير،' : 'مساء الخير،';
  document.querySelector('.hero h1').innerHTML = `${greet}<br><em id="nameLine">محمد</em>`;

  const dayFmt = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  const fullFmt = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    document.getElementById('heroDate').textContent = fullFmt.format(now);

  /* ---------- الصلاة الجاية ---------- */
  function nextPrayer() {
    const n = new Date();
    const mins = n.getHours() * 60 + n.getMinutes();
    for (const p of PRAYERS) {
      const [h, m] = p.t.split(':').map(Number);
      if (h * 60 + m > mins) return { p, left: h * 60 + m - mins };
    }
    const [h, m] = PRAYERS[0].t.split(':').map(Number);
    return { p: PRAYERS[0], left: 24 * 60 - mins + h * 60 + m };
  }

  function renderNext() {
    const { p, left } = nextPrayer();
    document.getElementById('npName').textContent = p.name;
    document.getElementById('npTime').textContent = h12(p.t);
    const hh = Math.floor(left / 60), mm = left % 60;
    const txt = hh > 0 ? `بعد ${ar(hh)} ساعة${mm ? ' و' + ar(mm) + ' دقيقة' : ''}` : `بعد ${ar(mm)} دقيقة`;
    document.getElementById('npLeft').textContent = txt;
  }

  /* ---------- سلسلة الأيام ---------- */
  const streakDots = document.getElementById('streakDots');
  if (streakDots) {
    for (let i = 0; i < 7; i++) {
      const d = document.createElement('i');
      if (i < 7) d.className = 'on';
      if (i === 6) d.className = 'on now';
      streakDots.appendChild(d);
    }
  }

  /* ---------- خط اليوم ---------- */
  const dayline = document.getElementById('dayline');
  if (dayline) {
    const n = new Date();
    const pct = ((n.getHours() * 60 + n.getMinutes()) / 1440) * 100;
    setTimeout(() => { dayline.style.width = pct.toFixed(2) + '%'; }, 80);
  }

  /* ---------- الظهور عند التمرير ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
      const bar = e.target.querySelector?.('.track-line i');
      if (bar) requestAnimationFrame(() => { bar.style.width = bar.dataset.pct + '%'; });
      if (e.target === document.getElementById('money')) {
        document.querySelectorAll('.spark i').forEach((b, i) => {
          setTimeout(() => { b.style.height = b.dataset.h + '%'; }, 120 + i * 90);
        });
      }
    });
  }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ---------- الهيدر ---------- */
  const top = document.querySelector('.top');
  const onScroll = () => top.classList.toggle('stuck', window.scrollY > 12);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- البداية ---------- */
  const still = new URLSearchParams(location.search).has('still');
  if (still) {
    document.body.classList.add('still');
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
    document.querySelectorAll('.track-line i').forEach(b => { b.style.width = b.dataset.pct + '%'; });
    document.querySelectorAll('.spark i').forEach(b => { b.style.height = b.dataset.h + '%'; });
    const total0 = PRAYERS.length + HABITS.length;
    const done0 = [...PRAYERS, ...HABITS].filter(i => state.done[i.id]).length;
    const off0 = RING_LEN - (RING_LEN * done0) / total0;
    ring.style.strokeDashoffset = off0;
    ringGlow.style.strokeDashoffset = off0;
    shown = done0;
    scoreNum.textContent = ar(done0);
  } else {
    renderScore();
    setTimeout(() => renderScore(), 60);
  }

  renderCounts();
  renderNext();
  setInterval(renderNext, 30000);
})();
