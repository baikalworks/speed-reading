/* Ядро приложения: состояние, XP, ранги, достижения, уведомления. */
(function () {
  'use strict';

  const COURSE = window.COURSE;
  const KEY = 'speedread14_v1';
  const VERSION = '1.34.0';
  const VERSION_DATE = '26.12.2026';

  const RANKS = COURSE.ranks;
  const ACH = COURSE.achievements;

  /* ------------------------------ helpers ------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function wc(text) {
    const m = String(text).match(/[A-Za-zА-Яа-яЁё0-9]+(?:[-'][A-Za-zА-Яа-яЁё0-9]+)*/g);
    return m ? m.length : 0;
  }
  function fmtTime(sec) {
    sec = Math.max(0, sec);
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function dayDiff(a, b) {
    const pa = new Date(a + 'T12:00:00'), pb = new Date(b + 'T12:00:00');
    return Math.round((pb - pa) / 86400000);
  }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }

  /* ------------------------------- store ------------------------------- */
  const blank = () => ({
    v: 1, name: '', created: new Date().toISOString(),
    xp: 0, streak: 0, bestStreak: 0, lastDay: null,
    dailyMinutes: 20, voice: 'svetlana', audioRate: 1.15,
    mode: 'adult', kids: {},
    train: {}, trainBoost: {}, trainAccel: false, customText: '', useCustom: false,
    days: {}, ex: {}, quiz: {}, boss: {}, ach: {},
    rec: { baseline: null, best: { wpm: 0, comp: 0, eff: 0 }, measures: [], schulte: {}, wedge: null },
    journal: {}, cheatSeen: false
  });

  let state;
  let memoryOnly = false;

  /* --- резервные копии прогресса ---------------------------------------
     Раньше была одна запись: сбой записи или очистка ключа стирали всё.
     Теперь держим три снимка по кругу и всегда можем откатиться.
     Объявлено ДО load(), иначе при первом запуске будет ReferenceError. */
  const BACKUP_KEYS = [KEY + '_bak1', KEY + '_bak2', KEY + '_bak3'];
  /* «Лучшая копия»: обновляется, только если состояние не хуже уже записанного
     по шкале прогресса. Защищает от откатa, если основную запись перезапишет
     старая вкладка или восстановленная из bfcache страница. */
  const BEST_KEY = KEY + '_best';
  let lastBackup = 0;

  function stateScore(s) {
    if (!s || typeof s !== 'object') return -1;
    return (s.xp || 0) +
      Object.keys(s.days || {}).length * 1000 +
      Object.keys(s.quiz || {}).length * 100 +
      Object.keys(s.ex || {}).length * 15;
  }
  function unwrapState(o) {
    if (!o || typeof o !== 'object') return null;
    const s = (o.state && typeof o.state === 'object') ? o.state : o;
    return (s && typeof s === 'object') ? s : null;
  }
  function readStored(k) {
    try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  }
  function normalizeState(parsed) {
    const s = Object.assign(blank(), parsed || {});
    s.rec = Object.assign(blank().rec, s.rec || {});
    return s;
  }
  function rememberBest(s) {
    try {
      const prev = unwrapState(readStored(BEST_KEY));
      if (!prev || stateScore(s) >= stateScore(prev)) localStorage.setItem(BEST_KEY, JSON.stringify(s));
    } catch (e) { /* noop */ }
  }

  function load() {
    // Кандидаты: основная запись, три резервные и «лучшая копия». Берём ту,
    // где больше rev (номер сохранения); для старых данных без rev — ту,
    // где больше пройдено. Так основная запись, перезаписанная старым
    // состоянием, не убивает прогресс: его подхватит копия получше.
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { memoryOnly = true; }
    let main = null;
    if (raw) { const o = unwrapState(readStored(KEY)); if (o) main = normalizeState(o); }
    let best = main, src = main ? 'main' : null;
    const consider = (o, label) => {
      const s = unwrapState(o); if (!s) return;
      const cand = normalizeState(s);
      if (!best) { best = cand; src = label; return; }
      const cr = cand.rev || 0, br = best.rev || 0;
      if (cr > br || (cr === br && stateScore(cand) > stateScore(best))) { best = cand; src = label; }
    };
    for (let i = 0; i < BACKUP_KEYS.length; i++) consider(readStored(BACKUP_KEYS[i]), 'bak' + (i + 1));
    consider(readStored(BEST_KEY), 'best');

    if (!best) { state = blank(); return; }
    state = best;
    if (src && src !== 'main') {
      restoredFromBackup = true;
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* noop */ }
    }
    // НЕ крутим резервные копии при каждой загрузке: раньше каждый reload
    // сдвигал bak1..3 и мог вытеснить хорошую копию плохой.
    try { rememberBest(state); } catch (e) { /* noop */ }
  }

  function hasBackup() {
    try {
      return BACKUP_KEYS.some(k => !!localStorage.getItem(k));
    } catch (e) { return false; }
  }

  function backup() {
    const now = Date.now();
    if (now - lastBackup < 60000) return;   // не чаще раза в минуту
    lastBackup = now;
    backupNow();
  }

  /* Снимок без ограничения по времени — нужен при загрузке и при импорте. */
  function backupNow() {
    try {
      const data = JSON.stringify({ at: new Date().toISOString(), state: state });
      // сдвигаем: bak3 ← bak2 ← bak1 ← текущее
      try { localStorage.setItem(BACKUP_KEYS[2], localStorage.getItem(BACKUP_KEYS[1]) || ''); } catch (e) {}
      try { localStorage.setItem(BACKUP_KEYS[1], localStorage.getItem(BACKUP_KEYS[0]) || ''); } catch (e) {}
      try { localStorage.setItem(BACKUP_KEYS[0], data); } catch (e) {}
    } catch (e) { /* место кончилось — не страшно */ }
  }

  // Флаг для сообщения: при загрузке DOM ещё не готов, toast звать нельзя.
  // Объявлен ДО restoreFromBackup — иначе там будет ReferenceError.
  let restoredFromBackup = false;
  function hadRestore() { return restoredFromBackup; }

  function restoreFromBackup() {
    for (let i = 0; i < BACKUP_KEYS.length; i++) {
      try {
        const raw = localStorage.getItem(BACKUP_KEYS[i]);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.state && (parsed.state.xp || Object.keys(parsed.state.days || {}).length)) {
          const s = Object.assign(blank(), parsed.state);
          s.rec = Object.assign(blank().rec, s.rec || {});
          restoredFromBackup = true;
          return s;
        }
      } catch (e) { /* битая копия — берём следующую */ }
    }
    return null;
  }

  function save() {
    if (memoryOnly) return;
    // Защита от старой вкладки / восстановленной из bfcache страницы:
    // в localStorage уже более новое состояние (rev больше) — НЕ ЗАТИРАЕМ его.
    let storedRev = 0;
    try { const o = readStored(KEY); if (o && typeof o.rev === 'number') storedRev = o.rev; } catch (e) {}
    if (storedRev > (state.rev || 0)) {
      try { window.dispatchEvent(new CustomEvent('sr14-stale')); } catch (e) {}
      return;
    }
    state.rev = Math.max(storedRev, state.rev || 0) + 1;
    state.savedAt = new Date().toISOString();
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      backup();
      rememberBest(state);
      // Дублируем прогресс в файл на диске (если автосохранение включено).
      try { autoBackup.schedule(); } catch (e) { /* noop */ }
    } catch (e) {
      memoryOnly = true;
      // Место кончилось: чистим старые копии и пробуем ещё раз.
      try {
        BACKUP_KEYS.forEach(k => localStorage.removeItem(k));
        localStorage.setItem(KEY, JSON.stringify(state));
        memoryOnly = false;
      } catch (e2) { /* уже ничего не сделать */ }
    }
  }

  /* Полная замена состояния из файла (импорт прогресса). */
  function importState(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('не похоже на файл прогресса');
    if (obj.state) return importState(obj.state);  // файл из резервной копии
    const merged = Object.assign(blank(), obj);
    merged.rec = Object.assign(blank().rec, obj.rec || {});
    // Импорт — явное действие пользователя: его результат должен стать самым
    // новым, даже если по объёму меньше прежнего прогресса.
    let maxRev = 0;
    try { const m = readStored(KEY); maxRev = Math.max(maxRev, (m && m.rev) || 0); } catch (e) {}
    for (let i = 0; i < BACKUP_KEYS.length; i++) {
      try { const b = unwrapState(readStored(BACKUP_KEYS[i])); maxRev = Math.max(maxRev, (b && b.rev) || 0); } catch (e) {}
    }
    try { const b = unwrapState(readStored(BEST_KEY)); maxRev = Math.max(maxRev, (b && b.rev) || 0); } catch (e) {}
    state = merged;
    state.rev = Math.max(maxRev, state.rev || 0);
    save();
    try { backupNow(); } catch (e) { /* noop */ }
    return state;
  }

  /* ------------------------------- ranks ------------------------------- */
  function rankOf(xp) {
    let i = 0;
    for (let k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].min) i = k;
    const cur = RANKS[i], next = RANKS[i + 1] || null;
    const progress = next ? Math.min(100, Math.max(0, (xp - cur.min) / (next.min - cur.min) * 100)) : 100;
    return { i, name: cur.name, next: next ? next.name : null, nextAt: next ? next.min : cur.min, progress };
  }

  /* ------------------------------ gamify ------------------------------- */
  function toast(text, kind, icon) {
    const host = $('#toasts');
    if (!host) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.innerHTML = '<span class="ic">' + esc(icon || '+') + '</span><span>' + esc(text) + '</span>';
    host.appendChild(t);
    setTimeout(() => {
      t.style.transition = 'opacity .35s, transform .35s';
      t.style.opacity = '0';
      t.style.transform = 'translateY(8px)';
      setTimeout(() => t.remove(), 380);
    }, 3200);
  }

  let lastRank = null;
  function addXP(n, label) {
    if (!n) return;
    const before = rankOf(state.xp).i;
    state.xp += n;
    save();
    renderHud();
    toast('+' + n + ' XP' + (label ? ' · ' + label : ''), 'xp', '+');
    const after = rankOf(state.xp).i;
    if (before !== after && lastRank !== null) {
      const r = rankOf(state.xp);
      toast('Новый ранг: ' + r.name, 'rank', '★');
      confetti(90);
    }
    lastRank = after;
  }

  const ACH_ICON = {};
  ACH.forEach(a => { ACH_ICON[a.id] = a.icon; });

  function unlock(id) {
    if (state.ach[id]) return false;
    const meta = ACH.find(a => a.id === id);
    if (!meta) return false;
    state.ach[id] = new Date().toISOString();
    save();
    toast('Достижение: ' + meta.title, 'ach', meta.icon);
    confetti(70);
    return true;
  }

  function checkAchievements() {
    if (Object.keys(state.days).length > 0) unlock('first_lesson');
    if (state.streak >= 3) unlock('streak_3');
    if (state.streak >= 7) unlock('streak_7');
    if (state.rec.schulte[5] && state.rec.schulte[5] <= 45) unlock('schulte_45');
    if (state.rec.best.wpm >= 300 && state.rec.best.comp >= 70) unlock('speed_300');
    if (state.rec.best.wpm >= 400 && state.rec.best.comp >= 70) unlock('speed_400');
    if (state.rec.best.comp >= 90) unlock('comp_90');
    if (state.boss[1]) unlock('boss_1');
    if (state.boss[2]) unlock('boss_2');
    if (state.boss[3]) unlock('boss_3');
    Object.keys(state.quiz).forEach(d => {
      const q = state.quiz[d];
      if (q && q.total && q.score === q.total) unlock('perfect_quiz');
    });
    if (Object.keys(state.days).length >= COURSE.lessons.length) unlock('all_lessons');
  }

  /* ------------------------------ records ------------------------------ */
  function pushMeasure(rec) {
    const m = {
      at: new Date().toISOString(),
      day: rec.day, label: rec.label || '',
      wpm: Math.round(rec.wpm), comp: Math.round(rec.comp),
      eff: Math.round(rec.eff), pass: !!rec.pass
    };
    state.rec.measures.push(m);
    if (!state.rec.baseline) state.rec.baseline = m;
    if (m.wpm > state.rec.best.wpm) {
      state.rec.best.wpm = m.wpm;
      state.rec.best.comp = m.comp;
      state.rec.best.eff = m.eff;
    }
    if (m.comp > state.rec.best.comp) state.rec.best.comp = m.comp;
    save();
    return m;
  }

  function exKey(day, idx) { return 'd' + day + 'e' + idx; }

  function completeExercise(day, idx, ex, result) {
    const key = exKey(day, idx);
    const isBoss = !!(ex.params && ex.params.boss);
    const success = !isBoss || !!(result && result.pass);
    const first = !state.ex[key];
    const prev = state.ex[key] || {};
    state.ex[key] = Object.assign({ done: success, at: new Date().toISOString() }, result || {});
    let gained = 0;
    if (first && success) { gained = ex.xp || 0; }
    if (gained) { state.xp += gained; }
    save();
    if (gained) {
      renderHud();
      toast('+' + gained + ' XP · ' + ex.title, 'xp', '+');
      const before = rankOf(state.xp - gained).i, after = rankOf(state.xp).i;
      if (before !== after && lastRank !== null) {
        toast('Новый ранг: ' + rankOf(state.xp).name, 'rank', '★');
        confetti(90);
      }
      lastRank = after;
    }
    if (ex.type === 'measure' && result && result.wpm) {
      result.day = day;
      if (isBoss && result.pass) {
        const n = day <= 3 ? 1 : (day <= 8 ? 2 : 3);
        state.boss[n] = true;
        save();
        confetti(140);
        toast('Босс побеждён!', 'ach', '⚔');
      }
    }
    checkAchievements();
    return { first: first, gained: gained, prev: prev, failed: !success };
  }

  function completeQuiz(day, score, total, xp) {
    const first = !state.quiz[day];
    state.quiz[day] = { score: score, total: total, at: new Date().toISOString() };
    let gained = 0;
    if (first) { gained = xp || 0; state.xp += gained; }
    save();
    if (gained) {
      renderHud();
      toast('+' + gained + ' XP · проверка', 'xp', '✓');
    }
    checkAchievements();
    return { first: first, gained: gained };
  }

  function lessonReady(day) {
    const L = COURSE.lessons[day - 1];
    if (!L) return false;
    const main = L.exercises.filter((e, i) => !e.params.boss && !e.optional);
    const allEx = main.every((e) => {
      const idx = L.exercises.indexOf(e);
      return state.ex[exKey(day, idx)] && state.ex[exKey(day, idx)].done;
    });
    return allEx && !!state.quiz[day];
  }

  function completeLesson(day) {
    if (state.days[day]) return false;
    state.days[day] = { done: true, at: new Date().toISOString() };
    const today = todayKey();
    if (state.lastDay === today) {
      /* уже занимались сегодня — серия не меняется */
    } else if (state.lastDay && dayDiff(state.lastDay, today) === 1) {
      state.streak += 1;
    } else if (!state.lastDay) {
      state.streak = 1;
    } else {
      state.streak = 1;
    }
    state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
    state.lastDay = today;
    state.xp += 40;
    save();
    renderHud();
    toast('День ' + day + ' закрыт · +40 XP', 'ach', '✓');
    confetti(120);
    checkAchievements();
    return true;
  }

  /* ------------------------------- hud -------------------------------- */
  function renderHud() {
    const r = rankOf(state.xp);
    const rankEl = $('#hud-rank'), xpEl = $('#hud-xp'), barEl = $('#hud-bar'), st = $('#hud-streak');
    if (!rankEl) return;
    const bv = $('#brand-version');
    if (bv) bv.textContent = 'v' + VERSION;
    rankEl.textContent = r.name;
    xpEl.textContent = fmtNum(state.xp) + ' XP';
    barEl.style.width = r.progress + '%';
    st.textContent = state.streak || 0;
    const wrap = st.parentElement;
    wrap.title = 'Серия: ' + (state.streak || 0) + ' дн. Лучшая: ' + (state.bestStreak || 0);
  }

  /* ------------------------------ confetti ----------------------------- */
  const cv = document.getElementById('fx');
  let fxParticles = [], fxRaf = null;
  function confetti(n) {
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    cv.style.display = 'block';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#3b6ef5', '#ff6b2c', '#0f9d76', '#7c3aed', '#ffc94d'];
    for (let i = 0; i < (n || 80); i++) {
      fxParticles.push({
        x: innerWidth * (0.2 + Math.random() * 0.6),
        y: innerHeight * 0.35 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 9,
        vy: -Math.random() * 9 - 3,
        g: 0.22 + Math.random() * 0.12,
        s: 3 + Math.random() * 5,
        c: colors[(Math.random() * colors.length) | 0],
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        life: 90 + Math.random() * 40
      });
    }
    if (!fxRaf) tick();
    function tick() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      fxParticles = fxParticles.filter(p => p.life > 0 && p.y < innerHeight + 40);
      fxParticles.forEach(p => {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 40));
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
        ctx.restore();
      });
      if (fxParticles.length) { fxRaf = requestAnimationFrame(tick); }
      else { fxRaf = null; cv.style.display = 'none'; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
  }

  /* ----------------------------- wake lock ---------------------------- */
  /* Не даём экрану телефона гаснуть во время замера или чтения под темп. */
  const wake = {
    sentinel: null,
    wanted: false,
    async request() {
      this.wanted = true;
      if (!('wakeLock' in navigator) || this.sentinel) return;
      try {
        this.sentinel = await navigator.wakeLock.request('screen');
        this.sentinel.addEventListener('release', () => { this.sentinel = null; });
      } catch (e) { this.sentinel = null; }
    },
    release() {
      this.wanted = false;
      if (!this.sentinel) return;
      try { this.sentinel.release(); } catch (e) { /* noop */ }
      this.sentinel = null;
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wake.wanted) wake.request();
  });

  /* ------------------------------- modal ------------------------------ */
  function modal(html, opts) {
    opts = opts || {};
    const root = $('#modal-root');
    root.innerHTML = '<div class="modal-back"><div class="modal">' + html + '</div></div>';
    const back = root.firstChild;
    back.addEventListener('click', (e) => { if (e.target === back && opts.dismissable !== false) close(); });
    function close() { root.innerHTML = ''; if (opts.onClose) opts.onClose(); }
    $$('[data-close]', root).forEach(b => b.addEventListener('click', close));
    if (opts.onMount) opts.onMount(root.querySelector('.modal'), close);
    return close;
  }

  /* ------------------------------- звук ------------------------------- */
  /* Короткие синтезированные сигналы (WebAudio): фанфары за успех, мягкий
     сигнал ошибки, «тик» на последних секундах. Звук по умолчанию включён;
     выключение сохраняется в localStorage('sr14_sound') = '0'. */
  const sound = {
    ctx: null,
    on: (() => { try { return localStorage.getItem('sr14_sound') !== '0'; } catch (e) { return true; } })(),
    ensure() {
      if (!this.on) return null;
      try {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      } catch (e) { return null; }
    },
    setOn(v) {
      this.on = !!v;
      try { localStorage.setItem('sr14_sound', this.on ? '1' : '0'); } catch (e) { /* noop */ }
      if (!this.on) { try { if (this.ctx) this.ctx.suspend(); } catch (e) { /* noop */ } }
    },
    toggle() { this.setOn(!this.on); return this.on; },
    tone(freq, at, dur, gain, type) {
      const c = this.ensure();
      if (!c) return;
      try {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, at);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(gain || 0.06, at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g); g.connect(c.destination);
        o.start(at); o.stop(at + dur + 0.04);
      } catch (e) { /* noop */ }
    },
    /* Фанфары: мажорное арпеджио и финальный аккорд. */
    win() {
      const c = this.ensure();
      if (!c) return;
      const t = c.currentTime + 0.02;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, t + i * 0.11, 0.22, 0.085, 'triangle'));
      this.tone(1318.5, t + 0.46, 0.55, 0.075, 'triangle');
      this.tone(659.25, t + 0.46, 0.55, 0.04, 'sine');
      this.tone(783.99, t + 0.46, 0.55, 0.04, 'sine');
    },
    /* Мягкий сигнал ошибки — две нисходящие ноты. */
    wrong() {
      const c = this.ensure();
      if (!c) return;
      const t = c.currentTime + 0.02;
      this.tone(311.1, t, 0.18, 0.06, 'sine');
      this.tone(246.9, t + 0.16, 0.28, 0.06, 'sine');
    },
    /* Тик на последних секундах: к нулю тон выше. */
    tick(secLeft) {
      const c = this.ensure();
      if (!c) return;
      const t = c.currentTime + 0.01;
      const f = 700 + (10 - Math.max(1, Math.min(10, secLeft || 10))) * 50;
      this.tone(f, t, 0.09, 0.07, 'square');
    }
  };

  /* ------------------- автосохранение прогресса в файл ------------------ */
  /* localStorage может стереть очистка браузера («Cookies и данные сайтов»).
     Три резервные копии лежат там же и стираются вместе с ним. Поэтому умеем
     дублировать прогресс в обычный файл на диске (File System Access API,
     Chrome/Edge на компьютере): файл переживает очистку данных сайта.
     Ссылку на файл (FileSystemFileHandle) храним в IndexedDB. */
  function idbOpen() {
    return new Promise((resolve, reject) => {
      try {
        const req = indexedDB.open('sr14_fs', 1);
        req.onupgradeneeded = () => { try { req.result.createObjectStore('kv'); } catch (e) {} };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('indexedDB'));
      } catch (e) { reject(e); }
    });
  }
  async function idbGet(key) {
    try {
      const db = await idbOpen();
      return await new Promise((resolve) => {
        const tx = db.transaction('kv', 'readonly');
        const r = tx.objectStore('kv').get(key);
        r.onsuccess = () => resolve(r.result || null);
        r.onerror = () => resolve(null);
      });
    } catch (e) { return null; }
  }
  async function idbSet(key, val) {
    try {
      const db = await idbOpen();
      await new Promise((resolve) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (e) { /* noop */ }
  }

  const autoBackup = {
    handle: null,
    supported: typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function',
    timer: 0,
    lastAt: null,
    _armed: false,
    async init() {
      if (!this.supported) return;
      this.handle = await idbGet('backupHandle');
    },
    async pick() {
      if (!this.supported) throw new Error('Браузер не поддерживает автосохранение в файл');
      const h = await window.showSaveFilePicker({
        suggestedName: 'skorochtenie-progress.json',
        types: [{ description: 'Прогресс курса', accept: { 'application/json': ['.json'] } }]
      });
      this.handle = h;
      await idbSet('backupHandle', h);
      await this.writeNow();
      return h;
    },
    payload() {
      return {
        app: 'Скорочтение за 14 дней', version: VERSION,
        exported: new Date().toISOString(),
        xp: state.xp || 0, daysDone: Object.keys(state.days || {}).length,
        state: state
      };
    },
    async writeNow() {
      if (!this.handle) return false;
      try {
        const perm = await this.handle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted') { this.armPermission(); return false; }
        const w = await this.handle.createWritable();
        await w.write(JSON.stringify(this.payload(), null, 2));
        await w.close();
        this.lastAt = new Date();
        return true;
      } catch (e) { return false; }
    },
    schedule() {
      if (!this.handle) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { this.writeNow(); }, 1200);
    },
    /* После перезапуска браузера доступ к файлу может снова спроситься.
       Спрашиваем его по следующему клику пользователя (жест нужен по правилам API). */
    armPermission() {
      if (this._armed) return;
      this._armed = true;
      const fn = async () => {
        document.removeEventListener('pointerdown', fn, true);
        this._armed = false;
        try {
          const p = await this.handle.queryPermission({ mode: 'readwrite' });
          if (p === 'granted' || await this.handle.requestPermission({ mode: 'readwrite' }) === 'granted') {
            this.writeNow();
          }
        } catch (e) { /* noop */ }
      };
      document.addEventListener('pointerdown', fn, true);
    },
    async ensurePermission() {
      if (!this.handle) return false;
      try {
        let p = await this.handle.queryPermission({ mode: 'readwrite' });
        if (p !== 'granted') p = await this.handle.requestPermission({ mode: 'readwrite' });
        return p === 'granted';
      } catch (e) { return false; }
    },
    async readBackup() {
      if (!this.handle) return null;
      try {
        const f = await this.handle.getFile();
        const obj = JSON.parse(await f.text());
        return obj && obj.state ? obj : null;
      } catch (e) { return null; }
    }
  };

  // Другая вкладка сохранила более новое состояние — подтягиваем его.
  try {
    window.addEventListener('storage', (e) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const o = JSON.parse(e.newValue);
        if ((o.rev || 0) > (state.rev || 0) && document.visibilityState === 'visible') location.reload();
      } catch (err) { /* noop */ }
    });
  } catch (e) { /* noop */ }

  /* ------------------------------ exports ----------------------------- */
  window.App = {
    COURSE, RANKS, ACH, ACH_ICON, VERSION, VERSION_DATE,
    $, $$, esc, wc, fmtTime, fmtNum, pct, todayKey, dayDiff,
    get state() { return state; },
    save, load, importState, hadRestore,
    reset() {
      state = blank();
      try { const o = readStored(KEY); state.rev = (o && o.rev) || 0; } catch (e) {}
      // «Начать заново» должно стирать и резервные копии, и «лучшую копию»,
      // иначе при следующем запуске старый прогресс вернётся из копии.
      try { BACKUP_KEYS.forEach(k => localStorage.removeItem(k)); } catch (e) { /* noop */ }
      try { localStorage.removeItem(BEST_KEY); } catch (e) { /* noop */ }
      save();
    },
    rankOf, addXP, unlock, checkAchievements,
    pushMeasure, completeExercise, completeQuiz, completeLesson, lessonReady, exKey,
    renderHud, toast, confetti, modal, wake, sound, autoBackup
  };
})();

