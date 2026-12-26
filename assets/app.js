/* Интерфейс: маршрутизация, экраны, уроки. */
(function () {
  'use strict';

  const A = window.App, C = A.COURSE;
  const { $, $$, esc, wc, fmtNum, fmtTime, pct } = A;
  const view = $('#view');

  const TYPE_LABEL = {
    measure: 'Замер', reader: 'Тренажёр', schulte: 'Внимание', rings: 'Кольца', dots: 'Точки',
    gears: 'Шестерёнки', follow: 'Внимание', rush: 'Чтение', wedge: 'Поле зрения',
    scan: 'Поиск', recall: 'Память', flexmatch: 'Решение', checklist: 'Чек-лист', reflection: 'Дневник'
  };

  const ICONS = {
    measure: '<path d="M12 20a8 8 0 1 1 8-8"/><path d="M12 12l4-4"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    reader: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
    schulte: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17"/>',
    dots: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="3.4" r="1.7" fill="currentColor" stroke="none"/><path d="M6.5 16.5a6 6 0 0 0 11 0"/>',
    gears: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
    follow: '<circle cx="12" cy="12" r="9"/><circle cx="15.5" cy="9.5" r="2.4" fill="currentColor" stroke="none"/><circle cx="8" cy="15" r="1.6" fill="currentColor" stroke="none"/>',
    rush: '<path d="M13 2.5L5.5 13h5l-1.5 8.5L18 10.5h-5l0-8z"/>',
    wedge: '<path d="M3 19h18M6 15h12M8.5 11h7M11 7h2"/>',
    scan: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    recall: '<path d="M9.5 4.5a4 4 0 0 0-4 4c0 1 .4 1.9 1 2.6-.6.7-1 1.6-1 2.9a4 4 0 0 0 4 4h.8V4.5z"/><path d="M14.5 4.5a4 4 0 0 1 4 4c0 1-.4 1.9-1 2.6.6.7 1 1.6 1 2.9a4 4 0 0 1-4 4h-.8V4.5z"/>',
    flexmatch: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/>',
    checklist: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.5l2.5 2.5L16 9.5"/>',
    reflection: '<path d="M4 20l4-1 10-10a2.5 2.5 0 0 0-3.5-3.5L4.5 15.5 4 20z"/><path d="M13.5 6.5l3.5 3.5"/>',
    rings: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="2"/>'
  };

  function icon(type, cls) {
    const body = ICONS[type] || ICONS.reader;
    return '<svg class="' + (cls || 'ex-ic') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  function stepHTML(id, n, title, sub, done) {
    return '<button class="step' + (id === 'theory' ? ' on' : '') + (done ? ' done' : '') + '" data-tab="' + id + '">' +
      '<span class="n">' + (done ? '✓' : n) + '</span>' +
      '<div><b>' + esc(title) + '</b><span class="sub">' + esc(sub) + '</span></div></button>';
  }

  function ringSVG(size, stroke, pct, color, track) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" style="stroke:' + track + '" stroke-width="' + stroke + '"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" style="stroke:' + color + '" stroke-width="' + stroke +
      '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>';
  }

  /* -------------------------------- темы ------------------------------- */
  const THEME_KEY = 'sr14_theme';
  function currentTheme() { return document.documentElement.getAttribute('data-theme') || 'paper'; }
  function applyTheme(t, silent) {
    const root = document.documentElement;
    root.setAttribute('data-theme', t);
    root.style.colorScheme = t === 'graphite' ? 'dark' : 'light';
    try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* noop */ }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'graphite' ? '#0e1014' : (t === 'sand' ? '#f5efe3' : '#3b6ef5'));
    const menu = $('#theme-menu');
    if (menu) menu.hidden = true;
    $$('[data-theme-choice]').forEach(b => b.classList.toggle('on', b.dataset.themeChoice === t));
    // Только перекрасить карточки выбора, не перерисовывая страницу:
    // render() уводит прокрутку в начало, и пользователь теряет место, где был.
    $$('[data-theme-card]').forEach(b => b.classList.toggle('on', b.dataset.themeCard === t));
  }
  function initTheme() {
    applyTheme(currentTheme(), true);
    // Выбор темы живёт на экране «Настройки»; в шапке кнопки темы больше нет.
    $$('[data-theme-choice]').forEach(b => b.addEventListener('click', () => applyTheme(b.dataset.themeChoice)));
  }

  /* ------------------------------- routing ----------------------------- */
  function parseHash() {
    const h = (location.hash || '#/home').replace(/^#/, '');
    const m = h.match(/^\/day\/(\d+)/);
    if (m) return { name: 'day', day: Math.max(1, Math.min(14, +m[1])) };
    if (h === '/progress') return { name: 'progress' };
    if (h === '/settings') return { name: 'settings' };
    if (h === '/train') return { name: 'train' };
    if (h === '/cheat') return { name: 'cheat' };
    return { name: 'home' };
  }

  /* Высота верхней панели → CSS-переменная: к ней «прилипает» панель тренажёра. */
  function syncTopbarHeight() {
    const tb = document.querySelector('.topbar');
    if (tb) document.documentElement.style.setProperty('--topbar-h', Math.round(tb.getBoundingClientRect().height) + 'px');
  }

  function render() {
    syncTopbarHeight();
    window.Train && window.Train.stopAll();
    A.wake.release();
    stopAudio();
    const gaBar = document.getElementById('global-audio');
    if (gaBar) gaBar.hidden = true;
    const r = parseHash();
    $$('.mainnav a').forEach(a => a.classList.remove('on'));
    const nav = $('.mainnav a[data-nav="' + (r.name === 'day' ? 'home' : r.name) + '"]');
    if (nav) nav.classList.add('on');
    const settBtn = $('#btn-settings');
    if (settBtn) settBtn.classList.toggle('on', r.name === 'settings');
    if (r.name === 'settings') renderSettings();
    else if (A.state.mode === 'kids') {
      // Детский режим — это свой экран (квест). Старые взрослые маршруты
      // (#/train, #/day/1 и т.п.) после переключения не должны открывать
      // взрослые страницы: молча возвращаем на квест.
      if (r.name !== 'home') {
        try { history.replaceState(null, '', '#/home'); } catch (e) { /* noop */ }
      }
      renderKids();
    }
    else if (r.name === 'day') renderDay(r.day);
    else if (r.name === 'progress') renderProgress();
    else if (r.name === 'train') renderTrain();
    else if (r.name === 'cheat') renderCheat();
    else renderHome();
    A.renderHud();
    window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  }

  /* -------------------------------- home ------------------------------- */
  function nextDay() {
    for (let d = 1; d <= 14; d++) if (!A.state.days[d]) return d;
    return 14;
  }
  function locked(day) {
    return !(A.state.freeMode || day === 1 || A.state.days[day - 1]);
  }
  function phaseOf(day) {
    return C.phases.find(p => C.lessons[day - 1] && C.lessons[day - 1].phase === p.id) || C.phases[0];
  }

  function heroStat(v, l) {
    return '<div class="hero-stat"><b>' + v + '</b><span>' + l + '</span></div>';
  }

  function renderHome() {
    const st = A.state;
    const nd = nextDay();
    const done = Object.keys(st.days).length;
    const rank = A.rankOf(st.xp);
    const best = st.rec.best;
    const name = st.name ? ', ' + esc(st.name) : '';
    const allDone = done >= 14;

    const daysHTML = C.phases.map(ph => {
      const items = C.lessons.filter(l => l.phase === ph.id).map(l => {
        const isDone = !!st.days[l.day];
        const isLocked = locked(l.day);
        const isCurrent = !isDone && !isLocked && l.day === nd;
        const cls = 'day' + (isDone ? ' done' : '') + (isLocked ? ' locked' : '') + (isCurrent ? ' current' : '');
        const boss = l.exercises.some(e => e.params && e.params.boss);
        const xp = l.exercises.reduce((s, e) => s + e.xp, 0) + l.quiz.xp + 40;
        return '<div class="' + cls + '" data-day="' + l.day + '" role="button" tabindex="0">' +
          '<i class="stripe" style="background:' + ph.color + '"></i>' +
          '<span class="num">ДЕНЬ ' + l.day + '</span>' +
          (isDone ? '<span class="tick">✓</span>' : (isLocked ? '<span class="lock">✕</span>' : '<span class="go">→</span>')) +
          '<span class="t">' + esc(l.title) + '</span>' +
          '<span class="meta"><span class="tag">' + l.minutes + ' мин</span>' +
          (boss ? '<span class="tag boss">босс</span>' : '') +
          '<span>+' + xp + ' XP</span></span>' +
        '</div>';
      }).join('');
      return '<div class="phase-band"><i style="background:' + ph.color + '"></i>' + ph.title +
        ' <span>дни ' + ph.days + ' · ' + esc(ph.desc) + '</span></div>' +
        '<div class="days">' + items + '</div>';
    }).join('');

    const rail = C.phases.map(ph => {
      const ls = C.lessons.filter(l => l.phase === ph.id);
      const dn = ls.filter(l => st.days[l.day]).length;
      const pc = Math.round(dn / ls.length * 100);
      return '<div class="phase-seg" style="--c:' + ph.color + '"><i class="bar-color"></i>' +
        '<b>' + esc(ph.title) + '</b><span>дни ' + ph.days + ' · ' + dn + '/' + ls.length + '</span>' +
        '<div class="fill"><em style="width:' + pc + '%"></em></div></div>';
    }).join('');

    view.innerHTML =
      '<div class="view">' +
      '<section class="hero">' +
        '<svg class="hero-rings" viewBox="0 0 400 400" fill="none" aria-hidden="true">' +
          '<circle cx="200" cy="200" r="130" stroke="#c9d8ff" stroke-width="1.4"/>' +
          '<circle cx="200" cy="200" r="180" stroke="#dbe5ff" stroke-width="1.2"/>' +
          '<circle cx="200" cy="200" r="230" stroke="#e8eeff" stroke-width="1"/>' +
          '<circle cx="200" cy="70" r="7" fill="#3b6ef5"/>' +
          '<circle cx="318" cy="270" r="5" fill="#ff6b2c"/>' +
        '</svg>' +
        '<div class="kicker">14 дней · 20 минут в день · игровой режим</div>' +
        '<h1>Скорость чтения, которая не съедает смысл' + name + '</h1>' +
        '<p class="lead">' + esc(C.meta.tagline) + ' Каждый день — короткая теория, тренажёры и проверка. ' +
        'Задания засчитываются только вместе с пониманием: пролистать быстрее — не значит прочитать.</p>' +
        '<div class="cta-row">' +
          '<a class="btn btn-primary" href="#/day/' + nd + '">' + (allDone ? 'Повторить финальный день' : (done ? 'Продолжить: день ' + nd : 'Начать: день 1')) + ' →</a>' +
          '<button class="btn btn-ghost" data-help>Как играть</button>' +
        '</div>' +
        '<div class="hero-stats">' +
          heroStat(fmtNum(st.xp), 'опыта · ' + rank.name) +
          heroStat(st.streak || 0, 'дней подряд') +
          heroStat(best.wpm || '—', 'лучшая скорость, слов/мин') +
        '</div>' +
      '</section>' +

      '<section class="section" style="margin-top:16px">' +
        '<div class="panel panel-pad" style="display:flex;align-items:center;gap:26px;flex-wrap:wrap">' +
          '<div style="min-width:180px">' +
            '<div style="font-size:10.5px;font-weight:800;letter-spacing:.1em;color:var(--accent)">20 МИНУТ</div>' +
            '<h3 style="font-size:18px;margin-top:3px">Как устроен день</h3>' +
          '</div>' +
          '<div class="flow">' +
            [['1', 'Теория', '3–4 минуты', 'reader'], ['2', 'Практика', '10–12 минут', 'schulte'],
             ['3', 'Проверка', '3 минуты', 'checklist'], ['4', 'Итог', '1–2 минуты', 'reflection']]
              .map(st => '<div class="flow-step"><span class="n">' + st[0] + '</span>' + icon(st[3]) +
                '<div><b>' + st[1] + '</b><span>' + st[2] + '</span></div></div>').join('') +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2>Карта курса</h2>' +
        '<span class="hint">Пройдено ' + done + ' из 14 дней · откроется следующий, когда закроете текущий</span></div>' +
        '<div class="phase-rail">' + rail + '</div>' +
        daysHTML +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2>Ваши цифры</h2><a class="hint" href="#/progress">Весь прогресс →</a></div>' +
        '<div class="tiles">' +
          tile(st.rec.baseline ? st.rec.baseline.wpm : '—', 'стартовая скорость') +
          tile(best.wpm || '—', 'лучшая скорость') +
          tile(best.comp || '—', 'лучшее понимание, %') +
          tile(st.rec.best.eff || '—', 'эффективная скорость') +
        '</div>' +
        '<p class="footer-note" style="margin-top:22px">Версия ' + A.VERSION + ' · ' + A.VERSION_DATE +
        ' · <a href="https://github.com/baikalworks/speed-reading/releases" target="_blank" rel="noopener">история версий и резервные копии</a>' +
        ' · <a href="#" data-restart>начать заново</a></p>' +
      '</section>' +
      '</div>';

    $$('.day', view).forEach(d => {
      const go = () => {
        const day = +d.dataset.day;
        if (locked(day)) {
          A.toast('Сначала закройте день ' + (day - 1), 'bad', '✕');
          return;
        }
        location.hash = '#/day/' + day;
      };
      d.addEventListener('click', go);
      d.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    $('[data-help]', view).addEventListener('click', helpModal);
    $$('[data-restart]', view).forEach(a => a.addEventListener('click', (e) => {
      e.preventDefault();
      confirmReset();
    }));
  }
  function tile(v, l) {
    return '<div class="tile"><b>' + v + '</b><span>' + l + '</span></div>';
  }

  /* -------------------------------- day -------------------------------- */
  function planExtras(L, day, budget) {
    const n = budget <= 20 ? 0 : budget <= 25 ? 1 : budget <= 30 ? 2 : 3;
    if (!n) return [];
    const custom = (A.state.useCustom && (A.state.customText || '').trim().length > 100)
      ? A.state.customText.trim() : '';
    const t = custom ? { text: custom, title: 'Мой текст' } : { textKey: pickTextKey() };
    const pool = [
      { type: 'timedread', title: 'Чтение на время', xp: 25, optional: true,
        instruction: 'Текст на 90 секунд. Успейте дочитать — таймер подгоняет темп.',
        params: Object.assign({ seconds: 90, questions: [] }, t) },
      { type: 'schulte', title: 'Шульте 5×5 — разминка', xp: 15, optional: true,
        instruction: 'Один подход. Взгляд в центре, голову не поворачивайте.',
        params: { size: 5, rounds: 1, targetSec: 55 } },
      { type: 'wedge', title: 'Клин — захват строки', xp: 15, optional: true,
        instruction: 'Один подход, чтение вслух, взгляд в центре строки.',
        params: { rows: 7, targetSec: 35 } },
      { type: 'reader', title: 'RSVP на скорости', xp: 20, optional: true,
        instruction: 'Слова сменяются в темпе 380. Держите ритм, без проговаривания.',
        params: Object.assign({ mode: 'rsvp', wpm: 380, questions: [] }, t) }
    ];
    const out = [];
    for (let i = 0; i < n; i++) out.push(JSON.parse(JSON.stringify(pool[i % pool.length])));
    return out;
  }

  function nextDayNavHTML(day) {
    if (day >= 14) return '<a class="btn btn-ghost" href="#/home">На карту курса</a>';
    const st = A.state;
    const unlocked = A.lessonReady(day) || !!st.days[day];
    if (unlocked) return '<a class="btn btn-ghost" href="#/day/' + (day + 1) + '">День ' + (day + 1) + ' →</a>';
    return '<span class="muted" style="font-size:13px;align-self:center">Следующий день откроется после проверки</span>';
  }

  function updateDayNav() {
    const slot = $('[data-daynav-next]', view);
    if (!slot) return;
    slot.innerHTML = nextDayNavHTML(parseHash().day);
  }

  function renderDay(day) {
    const L = C.lessons[day - 1];
    const st = A.state;
    if (locked(day)) {
      view.innerHTML = '<div class="view"><div class="panel panel-pad" style="text-align:center;padding:46px 30px">' +
        '<div style="font-size:34px;margin-bottom:10px">✕</div>' +
        '<h1 style="font-size:26px;margin-bottom:8px">День ' + day + ' пока закрыт</h1>' +
        '<p class="muted">Сначала завершите день ' + (day - 1) + '. Так курс держит ритм: каждый следующий навык опирается на предыдущий.</p>' +
        '<div style="display:flex;gap:10px;justify-content:center;margin-top:18px">' +
        '<a class="btn btn-primary" href="#/day/' + (day - 1) + '">К дню ' + (day - 1) + '</a>' +
        '<a class="btn btn-ghost" href="#/home">На карту курса</a></div></div></div>';
      return;
    }

    const ph = phaseOf(day);
    const isDone = !!st.days[day];
    const mainEx = L.exercises.filter(e => !(e.params && e.params.boss) && !e.optional);
    const doneCount = mainEx.filter((e) => {
      const idx = L.exercises.indexOf(e);
      const s = st.ex[A.exKey(day, idx)];
      return s && s.done;
    }).length;
    const quizDone = !!st.quiz[day];
    const ready = A.lessonReady(day);
    const totalXp = L.exercises.filter(e => !e.optional).reduce((s, e) => s + e.xp, 0) + L.quiz.xp + 40;
    const extraXp = L.exercises.filter(e => e.optional).reduce((s, e) => s + e.xp, 0);

    view.innerHTML =
      '<div class="view">' +
      '<div class="lesson-head">' +
        // Крупная надпись с номером дня + быстрый переход к следующему дню вверху экрана.
        '<div class="lesson-topline">' +
          '<span class="lesson-daylabel">День ' + day + '</span>' +
          (day < 14
            ? '<a class="btn btn-ghost btn-sm lesson-next" href="#/day/' + (day + 1) + '">День ' + (day + 1) + ' →</a>'
            : '<a class="btn btn-ghost btn-sm lesson-next" href="#/home">На карту курса</a>') +
        '</div>' +
        '<div class="crumbs"><a href="#/home">Курс</a> · ' + ph.title + ' · дни ' + ph.days + '</div>' +
        '<h1>' + esc(L.title) + '</h1>' +
        '<p class="goal">' + esc(L.goal) + '</p>' +
        '<div class="lesson-meta">' +
          '<div class="day-ring" title="Прогресс дня">' +
            ringSVG(46, 5, (doneCount + (quizDone ? 1 : 0)) / (mainEx.length + 1) * 100, 'var(--accent)', 'var(--ring-track)') +
            '<span class="lbl">' + (doneCount + (quizDone ? 1 : 0)) + '/' + (mainEx.length + 1) + '</span>' +
          '</div>' +
          '<span class="tag">' + (st.dailyMinutes || L.minutes) + ' минут</span>' +
          '<span class="tag">до +' + totalXp + ' XP</span>' +
          (extraXp ? '<span class="tag">+' + extraXp + ' XP за дополнительные</span>' : '') +
          (isDone ? '<span class="tag" style="background:var(--green-soft);color:#0b6b51">день закрыт ✓</span>' : '') +
          (L.exercises.some(e => e.params && e.params.boss) ? '<span class="tag boss">есть босс</span>' : '') +
        '</div>' +
      '</div>' +

      (isDone ? '<div class="callout" style="border-color:var(--green);background:var(--green-soft)">' +
        '<b>День пройден</b>Можно повторять упражнения и улучшать личные рекорды. XP за повтор не начисляется.</div>' : '') +

      '<div class="steps">' +
        stepHTML('theory', '1', 'Теория', '3–4 мин', true) +
        '<span class="step-arrow">→</span>' +
        stepHTML('train', '2', 'Практика', doneCount + '/' + mainEx.length, doneCount === mainEx.length) +
        '<span class="step-arrow">→</span>' +
        stepHTML('check', '3', 'Проверка', quizDone ? 'готово' : L.quiz.questions.length + ' вопроса', quizDone) +
        '<span class="step-arrow">→</span>' +
        '<div class="step" style="cursor:default;opacity:.9"><span class="n">' + (isDone ? '✓' : '4') + '</span>' +
          '<div><b>Итог</b><span>' + (isDone ? 'день закрыт' : '+40 XP') + '</span></div></div>' +
      '</div>' +

      '<div data-pane="theory">' + theoryHTML(L) +
        '<div class="next-cta"><button class="btn btn-primary" data-goto="train">К практике →</button></div>' +
      '</div>' +
      '<div data-pane="train" style="display:none">' +
        '<div class="tiles" style="margin-bottom:18px">' +
          tile(doneCount + '/' + mainEx.length, 'упражнений выполнено') +
          tile(L.exercises.length, 'всего заданий') +
          tile(L.quiz.questions.length, 'вопросов проверки') +
        '</div>' +
        // Статус дня — наверху панели «Практика», до списка упражнений.
        // Раньше хост стоял внизу, а его атрибут data-finish совпадал с кнопкой
        // «Готово» тренажёра: updateFin() выбирал ту кнопку и вставлял этот блок
        // посреди панели управления упражнением. Теперь атрибут уникальный.
        '<div data-day-finish style="margin:0 0 18px"></div>' +
        '<div data-exlist></div>' +
        '<div data-planlist></div>' +
        // Проверка доступна всегда: не нужно ждать все упражнения, чтобы заглянуть в вопросы.
        '<div class="row" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px">' +
          '<button class="btn btn-ghost" data-goto="check">Перейти к проверке →</button>' +
        '</div>' +
      '</div>' +
      '<div data-pane="check" style="display:none" data-checkpane></div>' +
      '<div style="margin-top:34px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
        (day > 1 ? '<a class="btn btn-ghost" href="#/day/' + (day - 1) + '">← День ' + (day - 1) + '</a>' : '<span></span>') +
        '<span data-daynav-next>' + nextDayNavHTML(day) + '</span>' +
      '</div>' +
      '</div>';

    // шаги урока
    const steps = $$('.steps .step[data-tab]', view);
    const panes = $$('[data-pane]', view);
    function showTab(name) {
      steps.forEach(b => b.classList.toggle('on', b.dataset.tab === name));
      panes.forEach(p => { p.style.display = p.dataset.pane === name ? '' : 'none'; });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    steps.forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
    $$('[data-goto]', view).forEach(b => b.addEventListener('click', () => showTab(b.dataset.goto)));

    // упражнения: основные, дополнительные и план по выбранному времени
    const list = $('[data-exlist]', view);
    const planHost = $('[data-planlist]', view);
    const plan = planExtras(L, day, st.dailyMinutes || 20);
    const items = L.exercises.map((ex, i) => ({ ex: ex, idx: i, plan: false }))
      .concat(plan.map((ex, i) => ({ ex: ex, idx: 300 + i, plan: true })));
    let planItems = null;
    if (plan.length) {
      planHost.innerHTML = '<div class="section-head" style="margin:28px 0 12px">' +
        '<h2 style="font-size:18px">Ещё ' + plan.length + ' задания по вашему плану</h2>' +
        '<span class="hint">' + (st.dailyMinutes || 20) + ' минут в день · для закрытия дня не обязательны</span></div>' +
        '<div data-planitems></div>';
      planItems = planHost.querySelector('[data-planitems]');
    }
    items.forEach((item) => {
      const ex = item.ex, idx = item.idx;
      const isPlan = item.plan;
      const host = isPlan ? planItems : list;
      const card = document.createElement('div');
      card.className = 'ex';
      const isBoss = !!(ex.params && ex.params.boss);
      const isOpt = !!ex.optional;
      const dayTz = TRAIN_ZOOM[trainZoomIdx()];
      card.style.setProperty('--tz', String(dayTz));
      const saved = st.ex[A.exKey(day, idx)];
      if (saved && saved.done) card.classList.add('done');
      card.innerHTML =
        '<div class="ex-head">' +
          '<span class="kind' + (isBoss ? ' boss' : '') + '">' +
            (isBoss ? 'Босс' : (isPlan ? 'План' : (isOpt ? 'Дополнительно' : (TYPE_LABEL[ex.type] || 'Задание')))) + '</span>' +
          icon(ex.type) +
          '<div><h4>' + esc(ex.title) + '</h4><div class="hint">' + esc(ex.instruction) + '</div></div>' +
          '<span class="xp">' + (saved && saved.done ? '✓ ' : '+') + ex.xp + ' XP</span>' +
          '<span class="ex-zoom" role="group" aria-label="Размер поля">' +
            '<button class="btn btn-ghost btn-sm" data-day-zoom="-1" title="Уменьшить поле" aria-label="Уменьшить поле">−</button>' +
            '<span class="ex-zoom-label">' + Math.round(dayTz * 100) + '%</span>' +
            '<button class="btn btn-ghost btn-sm" data-day-zoom="1" title="Увеличить поле" aria-label="Увеличить поле">+</button>' +
          '</span>' +
        '</div>' +
        '<div class="ex-body"></div>';
      host.appendChild(card);
      const body = card.querySelector('.ex-body');
      // Кнопки масштаба поля — такие же, как в тренажёре (общий state.trainZoom).
      card.querySelectorAll('[data-day-zoom]').forEach(zb => zb.addEventListener('click', () => {
        const cur = trainZoomIdx();
        const nxt = Math.max(0, Math.min(TRAIN_ZOOM.length - 1, cur + Number(zb.dataset.dayZoom)));
        if (nxt === cur) return;
        A.state.trainZoom = nxt; A.save();
        render();
      }));

      const ctx = {
        day: day, idx: idx, ex: ex,
        complete(result, exx, extra) {
          const merged = Object.assign({}, result || {}, extra || {});
          const r = A.completeExercise(day, idx, exx || ex, merged);
          // Слышно и видно: упражнение урока засчитано — фанфары и салют.
          if (A.sound) {
            if (r && r.failed) A.sound.wrong();
            else A.sound.win();
          }
          if (!(r && r.failed) && A.confetti) A.confetti(90);
          if (r && r.failed) {
            card.classList.remove('done');
            card.querySelector('.xp').textContent = '+' + ex.xp + ' XP';
            const retry = document.createElement('button');
            retry.className = 'btn btn-primary btn-sm';
            retry.textContent = 'Попробовать снова';
            retry.style.marginTop = '12px';
            retry.addEventListener('click', () => {
              body.innerHTML = '';
              window.Train[ex.type](body, ex, ctx);
            });
            body.appendChild(retry);
            updateFin();
            refreshTiles();
            return;
          }
          card.classList.add('done');
          card.querySelector('.xp').textContent = '✓ ' + ex.xp + ' XP';
          const sum = summaryLine(ex, merged);
          if (sum) {
            const s = document.createElement('div');
            s.className = 'ex-status';
            s.innerHTML = '<span>✓</span><span>' + esc(sum) + '</span>';
            card.querySelector('.ex-head').appendChild(s);
          }
          updateFin();
          refreshTiles();
          updateDayNav();
        }
      };

      // повторная попытка: босс, который не пройден, показываем заново сразу
      if (saved && saved.done && !(isBoss)) {
        const note = document.createElement('div');
        note.className = 'callout';
        note.style.margin = '0 0 14px';
        note.innerHTML = '<b>Уже выполнено</b>' + esc(summaryLine(ex, saved) || 'Результат сохранён.') +
          ' Можно пройти заново — рекорды обновятся, XP за повтор не начисляется.';
        body.appendChild(note);
        const btn = document.createElement('button');
        btn.className = 'btn btn-ghost btn-sm';
        btn.textContent = 'Пройти заново';
        btn.addEventListener('click', () => {
          body.innerHTML = '';
          window.Train[ex.type](body, ex, ctx);
          btn.remove();
        });
        body.appendChild(btn);
      } else {
        window.Train[ex.type](body, ex, ctx);
      }
    });

    function refreshTiles() {
      const doneN = mainEx.filter((e) => {
        const i = L.exercises.indexOf(e);
        const s = A.state.ex[A.exKey(day, i)];
        return s && s.done;
      }).length;
      const tiles = $$('[data-pane="train"] .tile b');
      if (tiles[0]) tiles[0].textContent = doneN + '/' + mainEx.length;
      const tab = $('.steps [data-tab="train"] .sub');
      if (tab) tab.textContent = doneN + '/' + mainEx.length;
    }

    function updateFin() {
      const host = $('[data-day-finish]', view);
      const readyNow = A.lessonReady(day);
      if (A.state.days[day]) {
        host.innerHTML = '<div class="callout" style="border-color:var(--green);background:var(--green-soft)"><b>День закрыт</b>Возвращайтесь завтра — или повторите тренажёры, чтобы закрепить.</div>';
        return;
      }
      const needEx = mainEx.length - mainEx.filter((e) => {
        const i = L.exercises.indexOf(e); const s = A.state.ex[A.exKey(day, i)]; return s && s.done;
      }).length;
      const quizDone = !!A.state.quiz[day];
      // Всегда показываем, чего именно не хватает, и ведём к нужному шагу.
      // Раньше при непройденной проверке была только серая строчка, и день
      // «не закрывался» без объяснения.
      if (!readyNow) {
        const parts = [];
        if (needEx) parts.push('выполнить упражнений — ' + needEx);
        if (!quizDone) parts.push('пройти проверку дня');
        host.innerHTML = '<div class="callout" style="border-color:#f0d5ab;background:#fff8ee">' +
          '<b>День пока не закрыт</b>Осталось: ' + parts.join(' и ') + '. ' +
          'Кнопка «Закрыть день» появится, когда будет готово и то, и другое.</div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
            (needEx ? '<button class="btn btn-ghost" data-goto="train">К упражнениям →</button>' : '') +
            (!quizDone ? '<button class="btn btn-primary" data-goto="check">К проверке →</button>' : '') +
          '</div>';
        $$('[data-goto]', host).forEach(b => b.addEventListener('click', () => showTab(b.dataset.goto)));
        return;
      }
      host.innerHTML = '<button class="btn btn-primary" data-close-day style="width:100%;padding:15px">' +
        'Закрыть день ' + day + ' и получить +40 XP</button>';
      host.querySelector('[data-close-day]').addEventListener('click', () => {
        A.completeLesson(day);
        setTimeout(render, 260);
      });
    }
    updateFin();

    // quiz
    renderQuiz(day, $('[data-checkpane]', view));
    wireCalc();
    wireTheoryAudio();
  }

  function summaryLine(ex, r) {
    if (!r) return '';
    if (r.wpm) return Math.round(r.wpm) + ' слов/мин · ' + (r.comp != null ? r.comp : '—') + '% понимания';
    if (r.seconds != null && ex.type === 'schulte') return 'лучший раунд ' + r.seconds + ' с';
    if (r.seconds != null && ex.type === 'wedge') return r.seconds + ' с' + (r.ok ? ' · без ошибок' : '');
    if (r.score != null && r.total) return 'верно ' + r.score + ' из ' + r.total;
    if (r.hits != null) return 'ключевых пунктов ' + r.hits + ' из ' + r.total;
    if (r.checked) return 'пунктов отмечено: ' + r.checked;
    if (r.chars) return 'записано ' + r.chars + ' символов';
    return '';
  }

  function wordize(text, start) {
    let i = start;
    const out = String(text).split(/(\s+)/).map(part => {
      if (!part) return '';
      if (/^\s+$/.test(part)) return part;
      i++;
      return '<span class="tw" data-wi="' + (i - 1) + '">' + esc(part) + '</span>';
    }).join('');
    return { html: out, next: i };
  }

  function theoryHTML(L) {
    let wi = 0;
    const blocks = L.theory.map((b, i) => {
      let inner = '';
      if (b.h) {
        const h = wordize(b.h, wi);
        wi = h.next;
        inner += '<h3>' + h.html + '</h3>';
      }
      if (b.p) {
        const p = wordize(b.p, wi);
        wi = p.next;
        inner += '<p>' + p.html + '</p>';
      }
      if (b.list) inner += '<ul>' + b.list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
      return '<div class="block theory-block" data-block="' + (i + 1) + '">' + inner + '</div>';
    }).join('');

    const hasAudio = !!(window.THEORY_AUDIO && window.THEORY_AUDIO[String(L.day)]);
    const player = hasAudio ? '<div class="audio-card" data-theory-audio>' +
      '<button class="play" type="button" aria-label="Слушать теорию"></button>' +
      '<div class="meta"><b>Слушать теорию</b><div class="audio-bar" data-bar><i data-fill></i></div></div>' +
      '<select class="audio-select" data-voice aria-label="Голос">' +
        '<option value="svetlana"' + (A.state.voice !== 'dmitry' ? ' selected' : '') + '>Светлана</option>' +
        '<option value="dmitry"' + (A.state.voice === 'dmitry' ? ' selected' : '') + '>Дмитрий</option>' +
      '</select>' +
      '<select class="audio-select" data-rate aria-label="Скорость">' +
        [1, 1.15, 1.3].map(r => '<option value="' + r + '"' +
          (Math.abs((A.state.audioRate || 1.15) - r) < 0.01 ? ' selected' : '') + '>' +
          String(r).replace('.', ',') + '×</option>').join('') +
      '</select>' +
      '<span class="audio-time" data-time>0:00</span></div>' +
      '<div class="karaoke-hint">Абзац подсвечивается по ходу озвучки, прочитанное становится серым. Можно нажать на любой абзац.</div>' : '';

    const calc = L.fig && L.fig.indexOf('fig_metrics') >= 0
      ? '<div class="calc" data-calc>' +
          '<div class="calc-row"><label>Скорость чтения, слов в минуту</label>' +
            '<input type="number" data-speed value="240" min="60" max="900" step="10"></div>' +
          '<div class="calc-row"><label>Понимание, %</label>' +
            '<input type="number" data-comp value="60" min="0" max="100" step="5"></div>' +
          '<div class="calc-out">Эффективная скорость <b data-eff>144</b> слов/мин</div>' +
          '<p class="calc-note">Это интерактивный калькулятор, а не ваши данные. Подставьте числа из своего замера: ' +
          'скорость × понимание ÷ 100.</p>' +
        '</div>'
      : '';

    const fig = L.fig && L.fig.indexOf('fig_metrics') < 0
      ? '<figure><img src="assets/' + L.fig + '" alt="' + esc(L.fig_caption || '') + '" loading="lazy">' +
        '<figcaption>' + esc(L.fig_caption || '') + '</figcaption></figure>'
      : '';

    return '<div class="theory">' +
      player +
      calc +
      fig +
      blocks +
      (L.bullets && L.bullets.length ? '<div class="bullets"><ul>' + L.bullets.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
      (L.takeaway ? '<div class="callout"><b>Главное за 20 секунд</b>' + esc(L.takeaway) + '</div>' : '') +
      (L.bonus ? '<div class="panel panel-pad" style="margin-top:18px"><h3>Бонус дня</h3><p class="muted" style="margin:0">' + esc(L.bonus) + '</p></div>' : '') +
      '</div>';
  }

  function renderQuiz(day, host) {
    const L = C.lessons[day - 1];
    const prev = A.state.quiz[day];
    host.innerHTML = '<div class="panel panel-pad" style="margin-bottom:16px">' +
      '<h3>Проверка дня ' + day + '</h3>' +
      '<p class="muted" style="margin-bottom:0">' + L.quiz.questions.length + ' вопроса · +' + L.quiz.xp + ' XP за первую попытку. ' +
      'Отвечайте по памяти — подглядывать в текст бессмысленно: проверяется не память о тексте, а усвоение идеи.</p></div>' +
      (prev ? '<div class="callout"><b>Предыдущий результат: ' + prev.score + ' из ' + prev.total + '</b>' +
        'Можно пройти заново — вопросы те же, XP не начисляется.</div>' : '') +
      '<div data-quiz></div>' +
      '<div style="margin-top:16px"><button class="btn btn-ghost" data-goto="train">← Вернуться к практике</button></div>';
    window.Train.askQuestions(host.querySelector('[data-quiz]'), L.quiz.questions, (res) => {
      const before = A.state.quiz[day];
      A.completeQuiz(day, res.score, res.total, L.quiz.xp);
      const box = document.createElement('div');
      box.className = 'result ' + (res.score === res.total ? 'win' : '');
      box.innerHTML = '<h4>' + (res.score === res.total ? 'Идеально' : 'Результат: ' + res.score + ' из ' + res.total) + '</h4>' +
        '<div class="msg">' + (res.score === res.total
          ? 'Материал усвоен. День можно закрывать.'
          : 'Разберите объяснения под вопросами — и возвращайтесь к теории, если тема ещё «не села».') + '</div>';
      host.appendChild(box);
      if (!before) A.toast('+' + L.quiz.xp + ' XP · проверка', 'xp', '✓');
      updateDayNav();
      const t = document.querySelector('.steps [data-tab="check"]');
      if (t && !t.querySelector('.dot') && !t.classList.contains('done')) t.insertAdjacentHTML('beforeend', '<span class="dot"></span>');
      const fin = $('[data-day-finish]', view);
      if (fin) {
        // Кнопка закрытия дня. Обработчик вешаем на ТУ кнопку, которую только что
        // создали: раньше искали [data-close-day] по всему документу, находили
        // старую (или не находили вовсе), и «Закрыть день» не срабатывала.
        if (A.lessonReady(day) && !A.state.days[day]) {
          fin.innerHTML = '<button class="btn btn-primary" data-close-day style="width:100%;padding:15px">Закрыть день ' + day + ' и получить +40 XP</button>';
          const closeBtn = fin.querySelector('[data-close-day]');
          if (closeBtn) closeBtn.addEventListener('click', () => {
            A.completeLesson(day);
            setTimeout(render, 260);
          });
        }
      }
    });
  }

  /* ------------------------------ progress ----------------------------- */
  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function chartSVG(measures) {
    if (!measures.length) {
      return '<div class="empty">Пока нет замеров. Пройдите день 1 — и здесь появится график скорости и понимания.</div>';
    }
    const W = 760, H = 280, P = { l: 46, r: 52, t: 16, b: 34 };
    const cGrid = cssVar('--grid', '#eef1f7');
    const cMuted = cssVar('--muted', '#98a1b3');
    const cAccent = cssVar('--accent', '#3b6ef5');
    const cGreen = cssVar('--green', '#0f9d76');
    const iw = W - P.l - P.r, ih = H - P.t - P.b;
    const n = measures.length;
    const xs = i => n === 1 ? P.l + iw / 2 : P.l + iw * i / (n - 1);
    const ySpeed = v => P.t + ih - Math.min(1, v / 500) * ih;
    const yComp = v => P.t + ih - Math.min(1, v / 100) * ih;
    let g = '';
    for (let i = 0; i <= 4; i++) {
      const y = P.t + ih * i / 4;
      g += '<line x1="' + P.l + '" y1="' + y + '" x2="' + (W - P.r) + '" y2="' + y + '" stroke="' + cGrid + '"/>';
      g += '<text x="' + (P.l - 10) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="' + cMuted + '">' + (500 - 125 * i) + '</text>';
      g += '<text x="' + (W - P.r + 10) + '" y="' + (y + 4) + '" font-size="11" fill="' + cMuted + '">' + (100 - 25 * i) + '</text>';
    }
    const sp = measures.map((m, i) => xs(i) + ',' + ySpeed(m.wpm)).join(' ');
    const cp = measures.map((m, i) => xs(i) + ',' + yComp(m.comp)).join(' ');
    const dots = measures.map((m, i) =>
      '<circle cx="' + xs(i) + '" cy="' + ySpeed(m.wpm) + '" r="4.5" fill="' + cssVar('--panel', '#fff') + '" stroke="' + cAccent + '" stroke-width="2.5">' +
      '<title>День ' + m.day + ': ' + m.wpm + ' слов/мин, ' + m.comp + '%</title></circle>').join('');
    const labels = measures.map((m, i) => '<text x="' + xs(i) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="11" fill="' + cMuted + '">' + (m.label || ('д.' + m.day)) + '</text>').join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;min-width:520px">' +
      g +
      '<polyline points="' + sp + '" fill="none" stroke="' + cAccent + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<polyline points="' + cp + '" fill="none" stroke="' + cGreen + '" stroke-width="2" stroke-dasharray="5 4"/>' +
      dots + labels + '</svg>';
  }

  function renderProgress() {
    const st = A.state;
    const m = st.rec.measures;
    const rank = A.rankOf(st.xp);
    const done = Object.keys(st.days).length;
    const ach = C.achievements;
    const got = ach.filter(a => st.ach[a.id]).length;

    const journalKeys = Object.keys(st.journal).filter(k => (st.journal[k] || '').trim()).sort((a, b) => +a - +b);

    view.innerHTML =
      '<div class="view">' +
      '<div class="section-head" style="margin-top:6px"><h1 style="font-size:30px">Прогресс</h1>' +
      '<span class="hint">' + esc(st.name ? st.name + ' · ' : '') + 'с нами с ' + new Date(st.created).toLocaleDateString('ru-RU') + '</span></div>' +

      '<div class="panel rank-card" style="margin-bottom:16px">' +
        '<div class="rank-ring">' + ringSVG(118, 8, rank.progress, 'var(--accent)', 'var(--ring-track)') +
          '<div class="inner"><b>' + esc(rank.name) + '</b><span>' + Math.round(rank.progress) + '%</span></div></div>' +
        '<div><h2 style="font-size:20px;margin-bottom:4px">' + esc(rank.name) + '</h2>' +
        '<p class="muted" style="margin:0;font-size:14px">' + fmtNum(st.xp) + ' XP' +
        (rank.next ? ' · до ранга «' + esc(rank.next) + '» — ' + fmtNum(Math.max(0, rank.nextAt - st.xp)) + ' XP'
          : ' · высший ранг') + '</p></div>' +
      '</div>' +

      '<div class="tiles" style="margin-bottom:22px">' +
        tile(fmtNum(st.xp), 'опыта · ' + rank.name) +
        tile(done + ' / 14', 'дней закрыто') +
        tile(st.streak || 0, 'текущая серия') +
        tile(st.bestStreak || 0, 'лучшая серия') +
        tile(got + ' / ' + ach.length, 'достижений') +
      '</div>' +

      '<div class="section"><div class="section-head"><h2>Скорость и понимание</h2>' +
      '<span class="hint">Синяя линия — слов/мин, зелёная — понимание, %</span></div>' +
      '<div class="chart-box"><div class="chart-legend"><span><i style="background:#3b6ef5"></i>скорость</span>' +
      '<span><i style="background:#0f9d76"></i>понимание</span></div>' + chartSVG(m) + '</div></div>' +

      '<div class="cheat-grid" style="margin-top:22px">' +
        '<div class="panel panel-pad"><h3>Личные рекорды</h3>' +
          '<div class="formula-row"><span>Стартовая скорость</span><b>' + (st.rec.baseline ? st.rec.baseline.wpm + ' сл/мин' : '—') + '</b></div>' +
          '<div class="formula-row"><span>Стартовое понимание</span><b>' + (st.rec.baseline ? st.rec.baseline.comp + '%' : '—') + '</b></div>' +
          '<div class="formula-row"><span>Лучшая скорость</span><b>' + (st.rec.best.wpm || '—') + ' сл/мин</b></div>' +
          '<div class="formula-row"><span>Лучшее понимание</span><b>' + (st.rec.best.comp || '—') + '%</b></div>' +
          '<div class="formula-row"><span>Эффективная скорость</span><b>' + (st.rec.best.eff || '—') + '</b></div>' +
          '<div class="formula-row"><span>Шульте 5×5</span><b>' + (st.rec.schulte[5] ? st.rec.schulte[5].toFixed(1) + ' с' : '—') + '</b></div>' +
          '<div class="formula-row"><span>Клин</span><b>' + (st.rec.wedge ? st.rec.wedge + ' с' : '—') + '</b></div>' +
        '</div>' +
        '<div class="panel panel-pad"><h3>Достижения</h3><div class="ach-grid" style="grid-template-columns:1fr 1fr">' +
          ach.map(a => '<div class="ach ' + (st.ach[a.id] ? 'on' : 'off') + '"><span class="ic">' + esc(a.icon) + '</span>' +
            '<span><b>' + esc(a.title) + '</b><span>' + esc(a.desc) + '</span></span></div>').join('') +
        '</div></div>' +
      '</div>' +

      '<div class="section"><div class="section-head"><h2>История замеров</h2></div>' +
        '<div class="panel" style="padding:6px 20px 10px;overflow:auto">' +
        (m.length ? '<table class="data"><thead><tr><th>Когда</th><th>Замер</th><th>Слов/мин</th><th>Понимание</th><th>Эффективная</th></tr></thead><tbody>' +
          m.slice().reverse().map(x => '<tr><td>' + new Date(x.at).toLocaleDateString('ru-RU') + ' ' +
            new Date(x.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + '</td><td>' +
            esc(x.label || '—') + '</td><td><b>' + x.wpm + '</b></td><td>' + x.comp + '%</td><td><b>' + x.eff + '</b></td></tr>').join('') +
          '</tbody></table>' : '<p class="empty">Замеров пока нет.</p>') +
        '</div></div>' +

      '<div class="section"><div class="section-head"><h2>Дневник</h2><span class="hint">ваши ответы из уроков</span></div>' +
        '<div class="panel panel-pad">' +
        (journalKeys.length ? journalKeys.map(k => '<div class="journal-item"><div class="when">День ' + k + ' · ' +
          esc(C.lessons[+k - 1].title) + '</div><p>' + esc(st.journal[k]) + '</p></div>').join('')
          : '<p class="empty">Пока пусто. Дневник появляется после рефлексий в уроках 1, 11, 13 и 14.</p>') +
        '</div></div>' +

      '<div class="section"><div class="section-head"><h2>Настройки</h2>' +
      '<span class="hint">тема, время и доступ к дням — вынесены из «Прогресса»</span></div>' +
        '<div class="panel panel-pad" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
          '<a class="btn btn-ghost btn-sm" href="#/settings">Открыть настройки</a>' +
          '<span class="muted" style="font-size:13px">Тема: ' +
            (currentTheme() === 'graphite' ? 'Графит' : currentTheme() === 'sand' ? 'Тёплая бумага' : 'Бумага') +
            ' · ' + (st.dailyMinutes || 20) + ' минут в день' +
            (st.freeMode ? ' · все дни открыты' : '') + '</span>' +
        '</div>' +
        '<p class="footer-note">' + esc(C.meta.note) + '</p>' +
        '<p class="footer-note">Версия ' + A.VERSION + ' · ' + A.VERSION_DATE + '</p></div>' +
      '</div>';

    $('[data-export]', view).addEventListener('click', () => {
      exportProgress();
    });
    const instBtn = $('[data-install]', view);
    if (instBtn) instBtn.addEventListener('click', installHelp);
    $('[data-reset]', view).addEventListener('click', confirmReset);
  }

  /* ------------------------------ настройки ---------------------------- */
  function autoBackupNote() {
    const ab = A.autoBackup;
    if (!ab) return '';
    if (!ab.supported) return 'Автосохранение в файл доступно в Chrome или Edge на компьютере. На телефоне скачивайте копию кнопкой «Скачать прогресс (JSON)».';
    if (!ab.handle) return 'Автосохранение в файл не включено. Включите — и прогресс будет дублироваться в файл на диске, который переживёт очистку данных браузера.';
    return 'Автосохранение включено: файл «' + esc(ab.handle.name) + '»' +
      (ab.lastAt ? ' · последняя запись ' + ab.lastAt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '') + '.';
  }

  function exportProgress() {
    // В файл кладём и сам прогресс, и обёртку с версией: так файл можно
    // проверить глазами и загрузить на любом устройстве.
    const payload = {
      app: 'Скорочтение за 14 дней',
      version: A.VERSION,
      exported: new Date().toISOString(),
      xp: A.state.xp || 0,
      daysDone: Object.keys(A.state.days || {}).length,
      state: A.state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    const stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
    a.href = URL.createObjectURL(blob);
    a.download = 'skorochtenie-progress-' + stamp + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    A.toast('Файл с прогрессом скачан', '', '↓');
  }

  function renderSettings() {
    const st = A.state;
    const themes = [['paper', '#3b6ef5', 'Бумага', 'светлая, синий акцент'],
                    ['graphite', '#0e1014', 'Графит', 'тёмная, для вечера'],
                    ['sand', '#a1521a', 'Тёплая бумага', 'сепия, издательский вид']];
    view.innerHTML =
      '<div class="view">' +
      '<div class="section-head" style="margin-top:6px"><h1 style="font-size:30px">Настройки</h1>' +
      '<span class="hint">изменения сохраняются сразу</span></div>' +

      '<div class="section"><div class="section-head"><h2>Оформление</h2>' +
      '<span class="hint">тема применяется сразу и запоминается</span></div>' +
        '<div class="theme-cards">' +
          themes.map(t => '<button type="button" class="theme-card' + (currentTheme() === t[0] ? ' on' : '') +
            '" data-theme-card="' + t[0] + '"><i style="background:' + t[1] + '"></i>' +
            '<span><b style="display:block;font-size:13px">' + t[2] + '</b>' +
            '<span style="font-size:11.5px;color:var(--muted)">' + t[3] + '</span></span></button>').join('') +
        '</div></div>' +

      '<div class="section"><div class="section-head"><h2>Сколько времени в день</h2></div>' +
        '<div class="panel panel-pad" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
          '<span class="muted" style="font-size:13px">Время в день:</span>' +
          [20, 25, 30, 35, 40].map(m => '<button class="choice' + ((st.dailyMinutes || 20) === m ? ' on' : '') +
            '" data-budget="' + m + '">' + m + '</button>').join('') +
          '<span class="hint" style="margin-left:6px">больше 20 минут — добавляются тренажёры и чтение с таймером</span>' +
        '</div></div>' +

      '<div class="section"><div class="section-head"><h2>Доступ к дням</h2>' +
        '<span class="hint">по умолчанию дни открываются по порядку</span></div>' +
        '<div class="panel panel-pad">' +
          '<label class="switch" style="font-size:14px;color:var(--ink);gap:10px">' +
            '<input type="checkbox" data-free-toggle' + (st.freeMode ? ' checked' : '') + '> Открыть все 14 дней сразу' +
          '</label>' +
          '<p class="muted" style="font-size:13px;margin:8px 0 0">Снятая галочка возвращает последовательный режим: ' +
            'следующий день открывается после закрытия предыдущего.</p>' +
        '</div></div>' +

      '<div class="section"><div class="section-head"><h2>Данные</h2></div>' +
        '<div class="panel panel-pad" style="display:flex;gap:10px;flex-wrap:wrap">' +
          '<button class="btn btn-ghost btn-sm" data-export>Скачать прогресс (JSON)</button>' +
          '<button class="btn btn-ghost btn-sm" data-import>Загрузить прогресс из файла</button>' +
          '<input type="file" accept=".json,application/json" data-import-file hidden>' +
          '<button class="btn btn-ghost btn-sm" data-autobackup>Автосохранение в файл…</button>' +
          (A.autoBackup && A.autoBackup.handle ? '<button class="btn btn-ghost btn-sm" data-autorestore>Восстановить из автосохранения</button>' : '') +
          '<button class="btn btn-ghost btn-sm" data-install>Установить на телефон</button>' +
          '<button class="btn btn-ghost btn-sm" data-reset style="color:#a12a20;border-color:#f3d3cf">Начать заново</button>' +
        '</div>' +
        '<p class="footer-note" data-backup-note style="margin-top:12px">' + autoBackupNote() + '</p>' +
        '<p class="footer-note">Прогресс хранится в этом браузере и привязан к адресу страницы. ' +
        'Очистка в браузере «Cookies и данные сайтов» стирает его вместе с резервными копиями. ' +
        'Чтобы не потерять: включите автосохранение в файл (Chrome/Edge на компьютере) или скачайте файл ' +
        'кнопкой «Скачать прогресс» и при необходимости загрузите его обратно. Дополнительно браузер держит ' +
        'три резервные копии — если основная запись испортится, прогресс восстановится сам.</p>' +
        '<p class="footer-note">' + esc(C.meta.note) + '</p>' +
        '<p class="footer-note">Версия ' + A.VERSION + ' · ' + A.VERSION_DATE + '</p></div>' +
      '</div>';

    $$('[data-theme-card]', view).forEach(b => b.addEventListener('click', () => {
      applyTheme(b.dataset.themeCard);
      A.toast('Тема: ' + b.querySelector('b').textContent, '', '✓');
    }));
    const freeToggle = $('[data-free-toggle]', view);
    if (freeToggle) freeToggle.addEventListener('change', () => {
      A.state.freeMode = freeToggle.checked;
      A.save();
      A.toast(freeToggle.checked ? 'Все дни открыты' : 'Снова последовательный режим', '', '✓');
    });
    $$('[data-budget]', view).forEach(b => b.addEventListener('click', () => {
      A.state.dailyMinutes = +b.dataset.budget;
      A.save();
      $$('[data-budget]', view).forEach(x => x.classList.toggle('on', x === b));
      A.toast('План: ' + b.dataset.budget + ' минут в день', '', '✓');
    }));
    $('[data-export]', view).addEventListener('click', exportProgress);
    // Загрузка прогресса из файла: раньше кнопки не было, и прогресс нельзя
    // было перенести на другое устройство или восстановить после сбоя.
    const importBtn = $('[data-import]', view);
    const importFile = $('[data-import-file]', view);
    if (importBtn && importFile) {
      importBtn.addEventListener('click', () => importFile.click());
      importFile.addEventListener('change', () => {
        const f = importFile.files && importFile.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          try {
            const obj = JSON.parse(String(rd.result || '{}'));
            const s = A.importState(obj);
            A.toast('Прогресс загружен: ' + Math.round(s.xp || 0) + ' XP, дней ' +
              Object.keys(s.days || {}).length, 'ach', '✓');
            setTimeout(render, 300);
          } catch (e) {
            A.toast('Не удалось прочитать файл: ' + e.message, 'bad', '!');
          }
          importFile.value = '';
        };
        rd.readAsText(f);
      });
    }
    const instBtn = $('[data-install]', view);
    if (instBtn) instBtn.addEventListener('click', installHelp);
    $('[data-reset]', view).addEventListener('click', confirmReset);

    /* Автосохранение в файл на диске: переживает очистку данных сайта. */
    const abBtn = $('[data-autobackup]', view);
    if (abBtn) abBtn.addEventListener('click', async () => {
      try {
        const h = await A.autoBackup.pick();
        A.toast('Автосохранение включено: ' + h.name, 'ach', '✓');
        render();
      } catch (e) {
        if (e && e.name === 'AbortError') return;
        A.toast(e && e.message ? e.message : 'Не удалось включить автосохранение', 'bad', '!');
      }
    });
    const arBtn = $('[data-autorestore]', view);
    if (arBtn) arBtn.addEventListener('click', () => {
      A.modal('<h3>Восстановить из автосохранения?</h3>' +
        '<p>Текущий прогресс в браузере заменится копией из файла «' + esc(A.autoBackup.handle.name) + '».</p>' +
        '<div class="row"><button class="btn btn-ghost" data-close>Отмена</button>' +
        '<button class="btn btn-primary" data-yes>Восстановить</button></div>', {
        onMount(root, close) {
          root.querySelector('[data-yes]').addEventListener('click', async () => {
            const ok = await A.autoBackup.ensurePermission();
            const b = ok ? await A.autoBackup.readBackup() : null;
            if (!b || !b.state) { A.toast('Не удалось прочитать файл автосохранения', 'bad', '!'); return; }
            try {
              A.importState(b);
              close();
              render();
              A.toast('Прогресс восстановлен из автосохранения', 'ach', '✓');
            } catch (e) { A.toast('Не удалось восстановить: ' + e.message, 'bad', '!'); }
          });
        }
      });
    });
  }

    /* ------------------------------- тренажёр ---------------------------- */
  const TRAIN_STATE = () => ({
    train: { schulte: 1, wedge: 1, read: 1, rsvp: 1 },
    trainBoost: { schulte: 1, wedge: 1, read: 1, rsvp: 1 },
    trainAccel: false
  });

  /* Уровень «Шестерёнок»: три шестерёнки (бирюзовая/розовая/жёлтая) как в ролике. */
  function gearsLevel(name, total, counts, periods, base, xp) {
    const colors = ['#3fd6c0', '#e356cf', '#f2c84b'];
    const geom = [[30, 57, 30, 1], [72, 26, 24, -1], [74, 70, 19, 1]];
    return {
      name: name, type: 'gears', xp: xp, base: base,
      params: {
        total: total,
        gears: counts.map((c, i) => ({
          count: c, x: geom[i][0], y: geom[i][1], r: geom[i][2],
          dir: geom[i][3], color: colors[i], period: periods[i]
        }))
      }
    };
  }

  function trainTracks() {
    const qA = C.lessons[0].exercises[0].params.questions;
    return [
      { id: 'schulte', title: 'Таблица Шульте', icon: 'schulte',
        desc: 'Находите числа по порядку. Время идёт на убывание: не успели — попробуйте снова.',
        levels: [
          { name: '3×3 · 30', type: 'schulte', xp: 10, base: 30, params: { size: 3 } },
          { name: '4×4 · 40', type: 'schulte', xp: 10, base: 40, params: { size: 4 } },
          { name: '4×4 · 30', type: 'schulte', xp: 15, base: 30, params: { size: 4 } },
          { name: '5×5 · 50', type: 'schulte', xp: 15, base: 50, params: { size: 5 } },
          { name: '5×5 · 40', type: 'schulte', xp: 20, base: 40, params: { size: 5 } },
          { name: '6×6 · 60', type: 'schulte', xp: 25, base: 60, params: { size: 6 } }
        ] },
      { id: 'wedge', title: 'Клин', icon: 'wedge',
        desc: 'Читайте строки вслух, взгляд в центре. Включите точку фокуса, если взгляд соскакивает.',
        levels: [
          { name: '5', type: 'wedge', xp: 10, base: 30, params: { rows: 5 } },
          { name: '6', type: 'wedge', xp: 15, base: 32, params: { rows: 6 } },
          { name: '7', type: 'wedge', xp: 20, base: 35, params: { rows: 7 } },
          { name: '8', type: 'wedge', xp: 25, base: 38, params: { rows: 8 } }
        ] },
      { id: 'read', title: 'Чтение на время', icon: 'reader',
        desc: 'Текст и таймер на убывание. Последние 10 секунд таймер краснеет и мигает.',
        levels: [
          { name: '90', type: 'timedread', xp: 15, base: 90, params: { textKey: 'attention', questions: qA } },
          { name: '75', type: 'timedread', xp: 20, base: 75, params: { textKey: 'attention', questions: qA } },
          { name: '60', type: 'timedread', xp: 25, base: 60, params: { textKey: 'attention', questions: qA } },
          { name: '45', type: 'timedread', xp: 30, base: 45, params: { textKey: 'attention', questions: qA } }
        ] },
      { id: 'rsvp', title: 'RSVP', icon: 'measure',
        desc: 'Слова в центре экрана. Узнавайте без проговаривания, потом проверьте понимание.',
        // Темп снижен вдвое: 300 слов/мин на старте оказалось слишком быстро,
        // текст не успевали понимать. Ускорение стартует от этого же темпа.
        levels: [
          { name: '150', type: 'rsvp', xp: 15, base: 150, params: { textKey: 'attention', questions: qA } },
          { name: '200', type: 'rsvp', xp: 20, base: 200, params: { textKey: 'attention', questions: qA } },
          { name: '250', type: 'rsvp', xp: 25, base: 250, params: { textKey: 'attention', questions: qA } },
          { name: '300', type: 'rsvp', xp: 30, base: 300, params: { textKey: 'attention', questions: qA } }
        ] },
      { id: 'blocks', title: 'Блоки по 4 слова', icon: 'reader', pool: 'adult',
        desc: 'Подсвечиваются четыре слова сразу и сменяются — тот же ритм, что в счёте 1-2-3-4.',
        levels: [
          { name: '240', type: 'reader', xp: 15, base: 240 },
          { name: '300', type: 'reader', xp: 20, base: 300 },
          { name: '360', type: 'reader', xp: 25, base: 360 },
          { name: '420', type: 'reader', xp: 30, base: 420 }
        ] },
      { id: 'rings', title: 'Вращающиеся кольца', icon: 'rings',
        desc: 'Найдите числа по порядку, пока кольца вращаются. Взгляд держите в центре.',
        levels: [
          { name: '1–20', type: 'rings', xp: 15, base: 45, params: { total: 20,
            rings: [{ count: 4, period: 40, dir: 1 }, { count: 6, period: 48, dir: -1 }, { count: 10, period: 56, dir: 1 }] } },
          { name: '1–30', type: 'rings', xp: 20, base: 55, params: { total: 30,
            rings: [{ count: 6, period: 34, dir: 1 }, { count: 10, period: 42, dir: -1 }, { count: 14, period: 50, dir: 1 }], dirEvery: 12 } },
          { name: '1–40', type: 'rings', xp: 25, base: 85, params: { total: 40,
            rings: [{ count: 6, period: 30, dir: 1 }, { count: 10, period: 38, dir: -1 }, { count: 12, period: 46, dir: 1 }, { count: 12, period: 54, dir: -1 }], dirEvery: 10 } },
          { name: '1–40 · вихрь', type: 'rings', xp: 30, base: 75, params: { total: 40,
            rings: [{ count: 6, period: 18, dir: 1 }, { count: 10, period: 22, dir: -1 }, { count: 12, period: 26, dir: 1 }, { count: 12, period: 30, dir: -1 }], dirEvery: 6 } }
        ] },
      { id: 'dots', title: 'Крутящиеся точки', icon: 'dots',
        desc: 'Все точки бегут по кругу в одну сторону, одна — в другую. Найдите одиночку — время остановится в момент находки.',
        levels: [
          { name: '4×4', type: 'dots', xp: 15, base: 20, params: { grid: 4, period: 3.6, orbit: 7, vary: 0 } },
          { name: '5×5', type: 'dots', xp: 20, base: 25, params: { grid: 5, period: 3.0, orbit: 6, vary: 0.15 } },
          { name: '6×6', type: 'dots', xp: 25, base: 30, params: { grid: 6, period: 2.4, orbit: 5, vary: 0.25 } },
          { name: '7×7 · вихрь', type: 'dots', xp: 30, base: 35, params: { grid: 7, period: 1.7, orbit: 4, vary: 0.35 } }
        ] },
      { id: 'gears', title: 'Шестерёнки', icon: 'gears',
        desc: 'Числа на вращающихся шестерёнках. Нажимайте по порядку — красная только цифра 1, дальше ищите сами.',
        levels: [
          gearsLevel('1–12', 12, [6, 4, 2], [30, 26, 22], 45, 15),
          gearsLevel('1–18', 18, [8, 6, 4], [26, 22, 18], 60, 20),
          gearsLevel('1–24', 24, [10, 8, 6], [22, 18, 14], 80, 25),
          gearsLevel('1–30', 30, [12, 10, 8], [18, 15, 12], 100, 30)
        ] },
      { id: 'follow', title: 'Жёлтый шарик', icon: 'follow',
        desc: 'Запомните жёлтый шарик. Потом он полетит по кругу, как биллиардный шар, и будет менять цвет. Когда шарики остановятся — 5 секунд, чтобы нажать на него.',
        levels: [
          { name: '8 шариков', type: 'follow', xp: 15, base: 10, params: { balls: 8, interval: 1000, speed: 0.24 } },
          { name: '10 шариков', type: 'follow', xp: 20, base: 12, params: { balls: 10, interval: 800, speed: 0.30 } },
          { name: '12 шариков', type: 'follow', xp: 25, base: 14, params: { balls: 12, interval: 650, speed: 0.36 } },
          { name: '16 шариков', type: 'follow', xp: 30, base: 16, params: { balls: 16, interval: 500, speed: 0.42 } },
          { name: '20 шариков', type: 'follow', xp: 35, base: 18, params: { balls: 20, interval: 450, speed: 0.46 } }
        ] },
      { id: 'rush', title: 'Скоростной разгон', icon: 'rush',
        desc: 'Слова мелькают в центре, темп растёт от 250 до 750 сл/мин. Не успеваете — жмите «Сбился»; дочитали — ответьте на вопросы.',
        levels: [
          { name: '250→400', type: 'rush', xp: 15, base: 250, params: { startWpm: 250, endWpm: 400 } },
          { name: '250→500', type: 'rush', xp: 20, base: 250, params: { startWpm: 250, endWpm: 500 } },
          { name: '250→600', type: 'rush', xp: 25, base: 250, params: { startWpm: 250, endWpm: 600 } },
          { name: '250→750', type: 'rush', xp: 30, base: 250, params: { startWpm: 250, endWpm: 750 } }
        ] }
    ];
  }

  function trainEff(spec, track) {
    const boost = A.state.trainBoost[track.id] || 1;
    if (spec.type === 'rsvp' || spec.type === 'reader' || spec.type === 'rush') return Math.round(spec.base / boost);
    return Math.max(8, Math.round(spec.base * boost));
  }

  /* Вопросы к тексту: берём из text_questions.js по ключу текста.
     Раньше здесь стояло questions: [] — и «понимание» всегда было 100%. */
  function questionsFor(key) {
    const all = window.TEXT_QUESTIONS || {};
    const qs = all[key];
    if (!qs || !qs.length) return [];
    // Перемешиваем варианты, чтобы правильный ответ не был всегда первым.
    // ВАЖНО: поле называется `a` — именно его читает askQuestions в train.js.
    // Если положить ответ в `answer`, проверка сравнивает с undefined и все
    // ответы считаются неверными.
    return qs.map(q => {
      const idx = q.options.map((o, i) => ({ o: o, i: i }));
      for (let i = idx.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [idx[i], idx[j]] = [idx[j], idx[i]];
      }
      return {
        q: q.q,
        options: idx.map(x => x.o),
        a: idx.findIndex(x => x.i === q.a)
      };
    });
  }

  function trainParams(spec, eff, t) {
    if (spec.type === 'schulte') return { size: spec.params.size, rounds: 1, targetSec: eff, countdown: eff };
    if (spec.type === 'rings') return {
      total: spec.params.total || 40, rings: spec.params.rings,
      dirEvery: spec.params.dirEvery || 0, targetSec: eff, countdown: eff
    };
    if (spec.type === 'dots') return {
      grid: spec.params.grid || 5, targets: spec.params.targets || 3,
      period: spec.params.period || 3, orbit: spec.params.orbit || 6,
      vary: spec.params.vary || 0, targetSec: eff, countdown: eff
    };
    if (spec.type === 'gears') return {
      total: spec.params.total || 30, gears: spec.params.gears, targetSec: eff, countdown: eff
    };
    if (spec.type === 'follow') return {
      balls: spec.params.balls || 8, interval: spec.params.interval || 1000,
      speed: spec.params.speed || 0.25, answer: spec.params.answer || 5,
      targetSec: eff, countdown: eff, moveSec: eff
    };
    if (spec.type === 'wedge') return { rows: spec.params.rows, limit: eff, targetSec: eff };
    const base = t.text ? { text: t.text, title: t.title } : { textKey: t.textKey };
    const qs = t.text ? [] : questionsFor(t.textKey);
    if (spec.type === 'timedread') return Object.assign(base, { seconds: eff, questions: qs });
    if (spec.type === 'reader') return Object.assign(base, { mode: 'pacer', chunk: 4, wpm: eff, questions: qs });
    if (spec.type === 'rush') return Object.assign(base, {
      mode: 'rush',
      startWpm: eff,
      endWpm: Math.round(spec.params.endWpm * eff / (spec.params.startWpm || 250)),
      questions: qs
    });
    return Object.assign(base, { mode: 'rsvp', wpm: eff, questions: qs });
  }

  /* Выбор текста без повторов: идём по перемешанной очереди и запоминаем,
     что уже читали. Раньше был чистый random — один и тот же текст («Река»)
     выпадал несколько раз подряд. */
  function pickTextKey(kind) {
    const keys = Object.keys(C.texts);
    const pool = kind === 'kids'
      ? keys.filter(k => k.indexOf('kid_') === 0)
      : keys.filter(k => k.indexOf('kid_') !== 0 && wc(C.texts[k].text) >= 120 && wc(C.texts[k].text) <= 520);
    if (!pool.length) return 'attention';

    const st = A.state;
    if (!st.textQueue) st.textQueue = {};
    const qkey = 'queue_' + kind;

    // Очередь пуста или в ней остались уже прочитанные — собираем новую.
    let q = Array.isArray(st.textQueue[qkey]) ? st.textQueue[qkey].filter(k => pool.indexOf(k) >= 0) : [];
    if (!q.length) {
      q = pool.slice();
      // Перемешиваем
      for (let i = q.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [q[i], q[j]] = [q[j], q[i]];
      }
    }
    const pick = q.shift();
    st.textQueue[qkey] = q;
    A.save();
    return pick || 'attention';
  }

  function trackUnlocked(track) { return A.state.train[track.id] || 1; }

  function refreshTrackCard(card, track) {
    const unlocked = trackUnlocked(track);
    const isKids = !!card.querySelector('.kid-lvl');
    const sel = isKids ? '.kid-lvl' : '.lvl';
    const done = A.state.trainDone || {};
    card.querySelectorAll(sel).forEach(b => {
      const L = +b.dataset.lvl;
      // Уровень пройден, если он ниже открытого ИЛИ отмечен в trainDone.
      // Без второй проверки последний уровень терял галочку: unlocked уже равен
      // ему, «ниже открытого» не выполнялось, и отметка стиралась при перерисовке.
      const passed = (L < unlocked) || !!done[track.id + ':' + L];
      b.classList.toggle('passed', passed);
      b.classList.toggle('locked', L > unlocked);
      b.disabled = L > unlocked;
      if (isKids) b.textContent = passed ? '✓' : track.levels[L - 1].name;
    });
    const bl = card.querySelector('[data-boost]');
    if (bl) {
      const boost = A.state.trainBoost[track.id] || 1;
      bl.textContent = boost < 0.999 ? 'ускорение ×' + boost.toFixed(2) : '';
    }
  }

  /* ------------------- закреплённая панель тренажёра ------------------ */
  /* Масштаб поля упражнения (кнопки −/+ в заголовке окна). По умолчанию —
     210%: поле занимает почти всю ширину окна упражнения. */
  const TRAIN_ZOOM = [1, 1.2, 1.5, 1.8, 2.1, 2.4];
  function trainZoomIdx() {
    const z = A.state.trainZoom;
    return (typeof z === 'number' && z >= 0 && z < TRAIN_ZOOM.length) ? z : 4;
  }

  /* Синхронизация закреплённой панели: выбранный тренажёр, кнопки уровней,
     строка текущего упражнения. */
  function syncTrainDock(track, trackIdx, level, spec) {
    const dock = document.getElementById('train-dock');
    if (!dock) return;
    const sel = document.getElementById('train-dock-track');
    if (sel) sel.value = String(trackIdx);
    const levels = document.getElementById('train-dock-levels');
    if (levels) {
      const unlocked = trackUnlocked(track);
      const done = A.state.trainDone || {};
      levels.innerHTML = track.levels.map((lv, i) => {
        const L = i + 1;
        const passed = L < unlocked || !!done[track.id + ':' + L];
        return '<button class="lvl' + (passed ? ' passed' : '') + (L > unlocked ? ' locked' : '') +
          '" data-lvl="' + L + '"' + (L > unlocked ? ' disabled' : '') + '>' + esc(lv.name) + '</button>';
      }).join('');
      levels.querySelectorAll('.lvl').forEach(btn => btn.addEventListener('click', () => {
        const grid = document.querySelector('[data-tracks]');
        startTrainer(track, +btn.dataset.lvl, grid ? grid.children[trackIdx] : null, trackIdx);
      }));
    }
    const row = document.getElementById('train-dock-exrow');
    if (row && spec) {
      row.hidden = false;
      const t = row.querySelector('[data-dock-extitle]');
      const x = row.querySelector('[data-dock-expx]');
      if (t) t.textContent = track.title + ' · ' + spec.name;
      if (x) x.textContent = '+' + spec.xp + ' XP';
    }
  }

  /* Переносим панель управления тренажёра (и кнопки результата) из нижней части
     окна упражнения в закреплённый блок наверху. Вызывается после отрисовки
     тренажёра и по MutationObserver — когда «Повторить»/«Заново» перерисовывают
     содержимое .ex-body. */
  function adoptTrainerControls(body) {
    const ctr = document.getElementById('train-dock-controls');
    const acts = document.getElementById('train-dock-actions');
    if (!ctr) return;
    const rc = body.querySelector('.reader-controls:not(.bottom)');
    if (rc && rc.parentElement !== ctr) {
      ctr.innerHTML = '';
      ctr.appendChild(rc);
      // Новая попытка: старые «Повторить/Далее» из прошлого результата убираем.
      if (acts) acts.innerHTML = '';
    }
    body.querySelectorAll('.reader-controls.bottom').forEach(n => n.remove());
    if (acts) {
      const ras = body.querySelectorAll('.result-actions');
      if (ras.length) {
        acts.innerHTML = '';
        ras.forEach(r => { r.style.marginTop = '0'; acts.appendChild(r); });
      }
    }
  }
  function watchTrainerControls(box, body) {
    if (!window.MutationObserver) return;
    if (box.__mo) box.__mo.disconnect();
    box.__mo = new MutationObserver(() => adoptTrainerControls(body));
    box.__mo.observe(body, { childList: true, subtree: true });
  }

  /* Вернуться к выбору тренажёров: скрыть раскрытое упражнение и показать карточки. */
  function collapseTrainer() {
    const tv = document.getElementById('train-view');
    if (!tv) return;
    tv.classList.remove('train-expanded');
    const host = document.getElementById('train-host'); if (host) host.innerHTML = '';
    const cb = tv.querySelector('[data-collapse-trainer]'); if (cb) cb.hidden = true;
    const row = document.getElementById('train-dock-exrow'); if (row) row.hidden = true;
    const ctr = document.getElementById('train-dock-controls'); if (ctr) ctr.innerHTML = '';
    const acts = document.getElementById('train-dock-actions'); if (acts) acts.innerHTML = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* Выбор упражнения из карточки: плавная трансформация «квадратная карточка →
     широкий блок упражнения» через View Transitions (Chrome/Edge). Если API нет —
     обычный переход без анимации. */
  function startTrainerAnim(track, level, card, trackIdx, keyBase) {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tv = document.getElementById('train-view');
    if (!document.startViewTransition || reduce || !card || !tv || tv.classList.contains('train-expanded')) {
      startTrainer(track, level, card, trackIdx, keyBase);
      return;
    }
    card.style.viewTransitionName = 'train-expand';
    const vt = document.startViewTransition(() => {
      startTrainer(track, level, card, trackIdx, keyBase, true);
      const ex = document.querySelector('#train-host .ex');
      card.style.viewTransitionName = '';
      if (ex) ex.style.viewTransitionName = 'train-expand';
    });
    if (vt && vt.finished) vt.finished.catch(() => {}).finally(() => {
      const ex = document.querySelector('#train-host .ex');
      if (ex) ex.style.viewTransitionName = '';
    });
  }

  function startTrainer(track, level, card, trackIdx, keyBase, instantScroll) {
    const spec = track.levels[level - 1];
    if (A.state.trainSel !== track.id) { A.state.trainSel = track.id; A.save(); }
    const zoomIdx = trainZoomIdx();
    const tz = TRAIN_ZOOM[zoomIdx];
    // Автоснижение темпа после трёх неудач подряд (см. complete ниже).
    // Для «временных» тренажёров (цель — секунды) вниз темп = БОЛЬШЕ времени,
    // для «скоростных» (слова в минуту) — МЕНЬШЕ слов. Раньше во всех случаях
    // умножалась цель, и школьте/клин/чтение на время от «снижения» становились
    // только сложнее — это была ошибка направления.
    const slowKey = track.id + ':' + level;
    const slow = (A.state.trainSlow && A.state.trainSlow[slowKey]) || 1;
    const timeBased = spec.type === 'schulte' || spec.type === 'wedge' || spec.type === 'rings' || spec.type === 'timedread' || spec.type === 'gears';
    const eff = Math.round(trainEff(spec, track) * (timeBased ? 1 / slow : slow));
    const custom = (A.state.useCustom && (A.state.customText || '').trim().length > 100)
      ? A.state.customText.trim() : '';
    // «Скоростной разгон» читает текст из оригинального ролика (oOcDZ0wEl0w).
    const rk = track.id === 'rush' ? 'rush_video' : pickTextKey(track.pool);
    const textConf = custom
      ? { text: custom, title: 'Мой текст' }
      : { textKey: rk, title: (C.texts[rk] || {}).title || 'Текст' };
    const ex = {
      type: spec.type === 'rsvp' ? 'reader' : spec.type,
      title: track.title + ' · ' + spec.name,
      instruction: track.desc,
      xp: spec.xp,
      params: trainParams(spec, eff, textConf)
    };
    // Хост тренажёра живёт ВНЕ сетки карточек: в детском режиме карточки лежат
    // в grid, и вставка «после карточки» делала из тренажёра узкую колонку-полоску.
    let host = document.getElementById('train-host') || document.getElementById('kids-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'train-host';
      (document.getElementById('view') || document.body).appendChild(host);
    }
    host.style.margin = '18px 0 4px';
    host.style.width = '100%';
    host.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'ex';
    box.dataset.zoom = zoomIdx;
    box.style.setProperty('--tz', String(tz));
    box.innerHTML = '<div class="ex-head"><span class="kind">Тренажёр</span>' + icon(track.icon) +
      '<div><h4>' + esc(track.title) + ' · уровень ' + level + '</h4>' +
      '<div class="hint">' + esc(track.desc) + '</div></div>' +
      '<span class="xp">+' + spec.xp + ' XP</span>' +
      '<span class="ex-zoom" role="group" aria-label="Размер поля">' +
        '<button class="btn btn-ghost btn-sm" data-zoom="-1" title="Уменьшить поле" aria-label="Уменьшить поле">−</button>' +
        '<span class="ex-zoom-label">' + Math.round(tz * 100) + '%</span>' +
        '<button class="btn btn-ghost btn-sm" data-zoom="1" title="Увеличить поле" aria-label="Увеличить поле">+</button>' +
      '</span></div><div class="ex-body"></div>';
    host.appendChild(box);
    const body = box.querySelector('.ex-body');
    box.querySelectorAll('.ex-zoom [data-zoom]').forEach(zb => zb.addEventListener('click', () => {
      const cur = trainZoomIdx();
      const nxt = Math.max(0, Math.min(TRAIN_ZOOM.length - 1, cur + (+zb.dataset.zoom)));
      if (nxt === cur) { A.toast(nxt === 0 ? 'Минимальный размер поля' : 'Максимальный размер поля', '', 'i'); return; }
      A.state.trainZoom = nxt;
      A.save();
      startTrainer(track, level, card, trackIdx, keyBase);
    }));
    const key = (keyBase || 400) + trackIdx * 10 + (level - 1);
    const ctx = {
      day: 0, idx: key, ex: ex,
      // Переход на следующий уровень из результата — чтобы не листать вверх
      // к карточке. Доступен только если уровень есть.
      next: (level < track.levels.length)
        ? () => startTrainer(track, level + 1, card, trackIdx, keyBase)
        : null,
      complete(result, exx, extra) {
        const r = Object.assign({}, result || {}, extra || {});
        A.completeExercise(0, key, exx || ex, r);
        let pass = false;
        if (spec.type === 'schulte') pass = r.valid !== false && r.seconds <= eff;
        else if (spec.type === 'rings') pass = r.valid !== false && r.found === (spec.params.total || 40);
        else if (spec.type === 'dots') pass = r.valid !== false && r.found === (spec.params.targets || 1);
        else if (spec.type === 'gears') pass = r.valid !== false && r.found === (spec.params.total || 30);
        else if (spec.type === 'follow') pass = r.found === 1;
        else if (spec.type === 'wedge') pass = !!r.pass;
        else if (spec.type === 'timedread') pass = !!r.pass;
        else if (spec.type === 'rsvp' || spec.type === 'reader' || spec.type === 'rush') {
          // Для RSVP и блоков раньше стояло pass = true — уровень засчитывался
          // всегда, даже при нулевом понимании. Теперь нужен результат по вопросам.
          pass = (r.comp == null) ? true : r.comp >= 60;
        }
        else pass = true;

        const st = A.state;
        // Слышно и видно: успех — фанфары и салют (в том числе при повторе),
        // провал — короткий мягкий сигнал. Всё подчиняется кнопке звука в шапке.
        if (A.sound) {
          if (pass) A.sound.win();
          else A.sound.wrong();
        }
        if (pass) A.confetti(80);
        if (pass) {
          if (st.trainAccel) {
            st.trainBoost[track.id] = Math.max(0.6, Math.round((st.trainBoost[track.id] || 1) * 0.9 * 100) / 100);
          }
          const unlocked = st.train[track.id] || 1;
          if (level === unlocked && unlocked < track.levels.length) {
            st.train[track.id] = unlocked + 1;
            A.toast('Уровень ' + (unlocked + 1) + ' открыт', 'ach', '★');
            A.confetti(90);
          } else {
            // Последний уровень раньше не получал галочку: unlocked уже равен ему,
            // и ветка «открыт следующий» не срабатывала. Запоминаем пройденные явно.
            if (level >= unlocked) st.train[track.id] = Math.max(unlocked, level);
            A.toast('Уровень пройден', '', '✓');
          }
          // Отдельная отметка «этот уровень пройден» — для галочек в карточке.
          if (!st.trainDone) st.trainDone = {};
          const key2 = track.id + ':' + level;
          st.trainDone[key2] = true;
          // Прошли — счётчик неудач сбрасываем.
          if (st.trainFails) delete st.trainFails[key2];
        } else {
          st.trainBoost[track.id] = 1;
          // Считаем неудачи: после трёх подряд темп снижаем искусственно,
          // иначе человек застревает и бросает — «не успеваю» вместо тренировки.
          if (!st.trainFails) st.trainFails = {};
          const fkey = track.id + ':' + level;
          st.trainFails[fkey] = (st.trainFails[fkey] || 0) + 1;
          const fails = st.trainFails[fkey];
          if (fails >= 3) {
            if (!st.trainSlow) st.trainSlow = {};
            st.trainSlow[fkey] = Math.max(0.55, (st.trainSlow[fkey] || 1) * 0.85);
            st.trainFails[fkey] = 0;
            A.toast('Темп снижен на 15% — так вы дойдёте до конца', 'ach', '↓');
            refreshTrackCard(card, track);
          } else {
            A.toast('Пока не хватает — попробуйте ещё раз (' + fails + ' из 3)', 'bad', '↺');
          }
        }
        A.save();
        refreshTrackCard(card, track);
        syncTrainDock(track, trackIdx, level, spec);
        // В детском режиме после прохождения уровня сразу открываем следующий
        // кусок истории и стикер — без перезахода на экран.
        if (A.state.mode === 'kids') refreshKidsQuest();
      }
    };
    window.Train[ex.type](body, ex, ctx);
    adoptTrainerControls(body);
    watchTrainerControls(box, body);
    syncTrainDock(track, trackIdx, level, spec);
    // Прокручиваем к тренажёру: верх окна — сразу под закреплённой панелью.
    // В раскрытом виде карточки выбора скрыты: окно упражнения — на всю ширину.
    const tv = document.getElementById('train-view');
    if (tv) {
      tv.classList.add('train-expanded');
      const cb = tv.querySelector('[data-collapse-trainer]');
      if (cb) cb.hidden = false;
    }
    const tbEl = document.querySelector('.topbar');
    const dockEl = document.getElementById('train-dock');
    const tbH = tbEl ? tbEl.getBoundingClientRect().height : 0;
    const dockH = dockEl ? dockEl.getBoundingClientRect().height : 0;
    const head = box.getBoundingClientRect().top + window.pageYOffset;
    window.scrollTo({ top: Math.max(0, head - tbH - dockH - 14), behavior: instantScroll ? 'auto' : 'smooth' });
    box.classList.add('fresh');
    setTimeout(() => box.classList.remove('fresh'), 1600);
  }

  function renderTrain() {
    const st = A.state;
    if (!st.train) st.train = {};
    if (!st.trainBoost) st.trainBoost = {};
    const tracks = trainTracks();
    const selIdx = Math.max(0, tracks.findIndex(t => t.id === st.trainSel));
    view.innerHTML =
      '<div class="view" id="train-view">' +
      /* Закреплённая панель: заголовок с настройками, выбор упражнения и кнопки. */
      '<div class="train-dock" id="train-dock">' +
        '<div class="train-dock-row">' +
          '<h1>Тренажёр</h1>' +
          '<button class="btn btn-ghost btn-sm" data-collapse-trainer hidden>← Все тренажёры</button>' +
          '<span class="hint">уровень открывается после прохождения предыдущего</span>' +
          '<label class="switch" style="margin-left:auto"><input type="checkbox" data-accel' + (st.trainAccel ? ' checked' : '') + '> Ускорение</label>' +
          '<button class="btn btn-ghost btn-sm" data-custom-toggle>Свой текст</button>' +
        '</div>' +
        '<div class="train-dock-row">' +
          '<select class="ts-track" id="train-dock-track" data-track-select aria-label="Тренажёр">' +
            tracks.map((t, i) => '<option value="' + i + '"' + (i === selIdx ? ' selected' : '') + '>' + esc(t.title) + '</option>').join('') +
          '</select>' +
          '<div class="train-dock-levels" id="train-dock-levels" data-dock-levels></div>' +
        '</div>' +
        '<div class="train-dock-row train-dock-exrow" id="train-dock-exrow" data-dock-exrow hidden>' +
          '<b data-dock-extitle></b><span class="xp" data-dock-expx></span>' +
        '</div>' +
        '<div class="train-dock-controls" id="train-dock-controls" data-dock-controls></div>' +
        '<div class="train-dock-actions" id="train-dock-actions" data-dock-actions></div>' +
      '</div>' +
      '<div class="panel panel-pad" data-custom-panel style="margin-bottom:18px">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
          '<b style="font-size:14px">Свой текст</b>' +
          '<span class="hint">вставьте текст или загрузите .txt — он пойдёт в «Чтение на время» и RSVP</span>' +
          '<label class="switch" style="margin-left:auto"><input type="checkbox" data-usecustom' + (st.useCustom ? ' checked' : '') + '> использовать мой текст</label>' +
        '</div>' +
        '<textarea class="input" data-custom rows="3" style="margin-top:10px" placeholder="Вставьте сюда свой текст (не меньше 100 символов)…">' + esc(st.customText || '') + '</textarea>' +
        '<div style="display:flex;gap:12px;align-items:center;margin-top:8px;flex-wrap:wrap">' +
          '<button class="btn btn-ghost btn-sm" data-savecustom>Сохранить</button>' +
          '<input type="file" accept=".txt,text/plain" data-file style="font-size:12px">' +
          '<span class="muted" data-customlen>' + (st.customText || '').length + ' символов</span>' +
        '</div>' +
      '</div>' +
      '<div class="train-grid" data-tracks></div>' +
      '<div id="train-host" style="margin-top:22px"></div>' +
      '<div class="train-tail" aria-hidden="true"></div>' +
      '</div>';

    const dockSel = $('#train-dock-track', view);
    if (dockSel) dockSel.addEventListener('change', () => {
      const i = +dockSel.value || 0;
      st.trainSel = tracks[i].id;
      A.save();
      syncTrainDock(tracks[i], i);
    });
    const customToggle = $('[data-custom-toggle]', view);
    if (customToggle) customToggle.addEventListener('click', () => {
      const panel = $('[data-custom-panel]', view);
      if (panel) panel.hidden = !panel.hidden;
    });
    const collapseBtn = $('[data-collapse-trainer]', view);
    if (collapseBtn) collapseBtn.addEventListener('click', collapseTrainer);
    syncTrainDock(tracks[selIdx], selIdx);

    const grid = $('[data-tracks]', view);
    tracks.forEach((track, trackIdx) => {
      const unlocked = trackUnlocked(track);
      const boost = A.state.trainBoost[track.id] || 1;
      const card = document.createElement('div');
      card.className = 'track';
      card.innerHTML =
        '<div class="head">' + icon(track.icon) + '<h3>' + esc(track.title) + '</h3></div>' +
        '<p>' + esc(track.desc) + '</p>' +
        '<div class="levels">' + track.levels.map((lv, i) =>
          '<button class="lvl' + (i + 1 < unlocked ? ' passed' : '') + (i + 1 > unlocked ? ' locked' : '') +
          '" data-lvl="' + (i + 1) + '"' + (i + 1 > unlocked ? ' disabled' : '') + '>' + esc(lv.name) + '</button>').join('') +
        '</div>' +
        '<div class="row"><span class="muted" style="font-size:12px">уровень ' + unlocked + ' из ' + track.levels.length + '</span>' +
        '<span class="boost" data-boost>' + (boost < 0.999 ? 'ускорение ×' + boost.toFixed(2) : '') + '</span></div>';
      grid.appendChild(card);
      card.querySelectorAll('.lvl').forEach(btn => {
        btn.addEventListener('click', () => startTrainerAnim(track, +btn.dataset.lvl, card, trackIdx));
      });
    });

    const accel = $('[data-accel]', view);
    if (accel) accel.addEventListener('change', () => {
      A.state.trainAccel = accel.checked;
      if (!accel.checked) {
        Object.keys(A.state.trainBoost).forEach(k => { A.state.trainBoost[k] = 1; });
      }
      A.save();
      tracks.forEach((t, i) => refreshTrackCard(grid.children[i], t));
    });

    const custom = $('[data-custom]', view);
    const customLen = $('[data-customlen]', view);
    if (custom) custom.addEventListener('input', () => {
      customLen.textContent = custom.value.length + ' символов';
    });
    const saveCustom = $('[data-savecustom]', view);
    if (saveCustom) saveCustom.addEventListener('click', () => {
      A.state.customText = custom.value.trim();
      A.save();
      A.toast(A.state.customText.length > 100 ? 'Текст сохранён' : 'Текст слишком короткий — нужно от 100 символов', A.state.customText.length > 100 ? '' : 'bad', '✓');
      renderTrain();
    });
    const fileInput = $('[data-file]', view);
    if (fileInput) fileInput.addEventListener('change', () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        custom.value = String(reader.result || '').slice(0, 20000);
        customLen.textContent = custom.value.length + ' символов';
        A.toast('Файл загружен — нажмите «Сохранить»', '', '↓');
      };
      reader.readAsText(f);
    });
    const useCustom = $('[data-usecustom]', view);
    if (useCustom) useCustom.addEventListener('change', () => {
      A.state.useCustom = useCustom.checked;
      A.save();
      if (useCustom.checked && (A.state.customText || '').length < 100) {
        A.toast('Сначала сохраните текст длиннее 100 символов', 'bad', '!');
      }
    });
  }

  function kidsGames() {
    return [
      { id: 'k_schulte', title: 'Найди числа', emoji: '🔢', icon: 'schulte', pool: 'kids',
        desc: 'Нажимай числа по порядку. Чем больше поле — тем интереснее.',
        levels: [
          { name: '3×3', type: 'schulte', xp: 5, base: 40, params: { size: 3 } },
          { name: '4×4', type: 'schulte', xp: 5, base: 50, params: { size: 4 } },
          { name: '5×5', type: 'schulte', xp: 10, base: 65, params: { size: 5 } },
          { name: '6×6', type: 'schulte', xp: 10, base: 85, params: { size: 6 } }
        ] },
      { id: 'k_wedge', title: 'Строчки', emoji: '👀', icon: 'wedge', pool: 'kids',
        desc: 'Читай строчки вслух, глазки держи в центре.',
        levels: [
          { name: '4', type: 'wedge', xp: 5, base: 40, params: { rows: 4 } },
          { name: '5', type: 'wedge', xp: 5, base: 42, params: { rows: 5 } },
          { name: '6', type: 'wedge', xp: 10, base: 45, params: { rows: 6 } },
          { name: '7', type: 'wedge', xp: 10, base: 48, params: { rows: 7 } }
        ] },
      { id: 'k_read', title: 'Успей прочитать', emoji: '⏱', icon: 'reader', pool: 'kids',
        desc: 'Короткая история и таймер. Прочитайте её быстрее отведённого времени.',
        levels: [
          { name: '60', type: 'timedread', xp: 5, base: 60 },
          { name: '50', type: 'timedread', xp: 5, base: 50 },
          { name: '40', type: 'timedread', xp: 10, base: 40 },
          { name: '30', type: 'timedread', xp: 10, base: 30 }
        ] },
      { id: 'k_rsvp', title: 'Быстрые слова', emoji: '💬', icon: 'measure', pool: 'kids',
        desc: 'Слова мелькают в центре. Узнавай их без запинки.',
        levels: [
          { name: '180', type: 'rsvp', xp: 5, base: 180 },
          { name: '240', type: 'rsvp', xp: 5, base: 240 },
          { name: '300', type: 'rsvp', xp: 10, base: 300 },
          { name: '360', type: 'rsvp', xp: 10, base: 360 }
        ] },
      { id: 'k_odd', title: 'Найди лишнее', emoji: '🔍', icon: 'odd', pool: 'kids',
        desc: 'Одно предложение не из этой истории. Найди его!',
        levels: [
          { name: '1', type: 'odd', xp: 5, base: 30, params: { randomText: true } },
          { name: '2', type: 'odd', xp: 5, base: 30, params: { randomText: true } },
          { name: '3', type: 'odd', xp: 10, base: 30, params: { randomText: true } },
          { name: '4', type: 'odd', xp: 10, base: 30, params: { randomText: true } }
        ] },
      { id: 'k_order', title: 'Собери историю', emoji: '🧩', icon: 'order', pool: 'kids',
        desc: 'Части рассказа перемешались. Расставь их по порядку.',
        levels: [
          { name: '1', type: 'order', xp: 5, base: 30, params: { randomText: true } },
          { name: '2', type: 'order', xp: 5, base: 30, params: { randomText: true } },
          { name: '3', type: 'order', xp: 10, base: 30, params: { randomText: true } },
          { name: '4', type: 'order', xp: 10, base: 30, params: { randomText: true } }
        ] },
      { id: 'k_rings', title: 'Кольца', emoji: '🌀', icon: 'rings',
        desc: 'Числа кружатся на кольцах. Нажимай по порядку — найди все!',
        levels: [
          { name: '1–12', type: 'rings', xp: 5, base: 30, params: { total: 12,
            rings: [{ count: 4, period: 40, dir: 1 }, { count: 8, period: 48, dir: -1 }] } },
          { name: '1–16', type: 'rings', xp: 5, base: 35, params: { total: 16,
            rings: [{ count: 6, period: 36, dir: 1 }, { count: 10, period: 44, dir: -1 }] } },
          { name: '1–20', type: 'rings', xp: 10, base: 40, params: { total: 20,
            rings: [{ count: 4, period: 30, dir: 1 }, { count: 6, period: 36, dir: -1 }, { count: 10, period: 42, dir: 1 }], dirEvery: 12 } },
          { name: '1–24', type: 'rings', xp: 10, base: 45, params: { total: 24,
            rings: [{ count: 6, period: 24, dir: 1 }, { count: 8, period: 28, dir: -1 }, { count: 10, period: 32, dir: 1 }], dirEvery: 8 } }
        ] },
      { id: 'k_dots', title: 'Точки', emoji: '🎯', icon: 'dots',
        desc: 'Все точки бегут в одну сторону, одна — наоборот. Найди её!',
        levels: [
          { name: '3×3', type: 'dots', xp: 5, base: 12, params: { grid: 3, period: 4.0, orbit: 8, vary: 0 } },
          { name: '4×4', type: 'dots', xp: 5, base: 15, params: { grid: 4, period: 3.4, orbit: 7, vary: 0 } },
          { name: '5×5', type: 'dots', xp: 10, base: 18, params: { grid: 5, period: 2.8, orbit: 6, vary: 0.1 } },
          { name: '6×6', type: 'dots', xp: 10, base: 22, params: { grid: 6, period: 2.2, orbit: 5, vary: 0.2 } }
        ] }
    ];
  }

  /* Сколько уровней всего и сколько пройдено — по всем играм. */
  function kidsProgress() {
    const st = A.state;
    if (!st.train) st.train = {};
    const games = kidsGames();
    let done = 0, total = 0;
    games.forEach(g => {
      total += g.levels.length;
      // Уровень пройден, если открыт следующий или отмечен в trainDone.
      const unlocked = st.train[g.id] || 1;
      g.levels.forEach((lv, li) => {
        const passed = (li + 1 < unlocked) || (st.trainDone && st.trainDone[g.id + ':' + (li + 1)]);
        if (passed) done++;
      });
    });
    return { done, total, games };
  }

  /* Текст истории и стикеры — общие для полной перерисовки квеста и для
     точечного обновления после прохождения уровня. */
  function kidsStoryHTML(Q, st, done) {
    const shownParts = Math.min(Q.parts.length, done);
    const storyHTML = Q.parts.slice(0, shownParts).map((p, i) =>
      '<p class="quest-part"><span class="qnum">' + (i + 1) + '</span>' + esc(p) + '</p>').join('');
    const lockedCount = Q.parts.length - shownParts;
    return (storyHTML || '<p class="empty">Пока пусто. Пройди первый уровень — и появится первая подсказка.</p>') +
      (lockedCount ? '<p class="quest-locked">🔒 Ещё ' + lockedCount +
        ' ' + plural(lockedCount, 'подсказка', 'подсказки', 'подсказок') + ' спрятано</p>' : '') +
      (shownParts >= Q.parts.length && Q.final
        ? '<div class="quest-final"><b>Разгадка</b>' + esc(Q.final) + '</div>' : '');
  }

  function kidsStickersHTML(Q, st, games) {
    return (Q.stickers || []).map(s => {
      const gid = 'k_' + s.id;
      const g = games.find(x => x.id === gid);
      if (!g) return '';
      const doneLevels = g.levels.filter((lv, li) =>
        (st.trainDone && st.trainDone[gid + ':' + (li + 1)]) ||
        ((st.train[gid] || 1) > li + 1)
      ).length;
      const got = doneLevels >= g.levels.length;
      return '<div class="sticker' + (got ? ' on' : '') + '">' +
        '<span class="se">' + (got ? s.emoji : '🔒') + '</span>' +
        '<b>' + esc(got ? s.title : '???') + '</b>' +
        '<span class="sh">' + esc(got ? s.hint : 'пройди все 4 уровня') + '</span></div>';
    }).join('');
  }

  /* Точечно обновляет игру-квест после прохождения уровня: обновить историю,
     стикеры и полоску прогресса, не перерисовывая весь экран (и не теряя
     результат тренажёра в #kids-host). */
  function refreshKidsQuest() {
    if (A.state.mode !== 'kids' || !view.querySelector('.quest-block')) return;
    const st = A.state;
    if (!st.train) st.train = {};
    const Q = window.KIDS_QUEST || { parts: [], stickers: [] };
    const { done, total, games } = kidsProgress();
    const bar = view.querySelector('.quest-bar i');
    if (bar) bar.style.width = Math.round(done / total * 100) + '%';
    const span = view.querySelector('.kids-stars span');
    if (span) span.textContent = done;
    const blocks = view.querySelectorAll('.quest-block');
    if (blocks[0]) {
      const story = blocks[0].querySelector('.quest-story');
      if (story) story.innerHTML = kidsStoryHTML(Q, st, done);
    }
    if (blocks[1]) {
      const grid = blocks[1].querySelector('.sticker-grid');
      if (grid) grid.innerHTML = kidsStickersHTML(Q, st, games);
    }
    // В карточках игр галочки обновляются в refreshTrackCard; здесь только
    // история/стикеры/счётчик, поэтому ничего не трогаем.
  }

  function renderKids() {
    const st = A.state;
    if (!st.train) st.train = {};
    const Q = window.KIDS_QUEST || { parts: [], stickers: [], title: 'Квест' };
    const { done, total, games } = kidsProgress();
    const name = st.name ? ', ' + esc(st.name) : '';

    // История и стикеры — общие помощники (их же использует точечное
    // обновление после прохождения уровня в refreshKidsQuest).
    const storyInside = kidsStoryHTML(Q, st, done);
    const stickerHTML = kidsStickersHTML(Q, st, games);

    const pctDone = Math.round(done / total * 100);

    view.innerHTML =
      '<div class="view">' +
      '<div class="kids-hero">' +
        '<h1>Привет' + name + '! Тайна старого фонаря</h1>' +
        '<p>' + esc(Q.intro || '') + '</p>' +
        '<div class="quest-bar"><i style="width:' + pctDone + '%"></i></div>' +
        '<div class="kids-stars">🔦 <span>' + done + '</span> из ' + total + ' подсказок найдено</div>' +
      '</div>' +

      '<div class="kids-grid">' +
        games.map((g, i) => {
          const unlocked = st.train[g.id] || 1;
          return '<div class="kid-card">' +
            '<div class="top"><span class="emoji">' + g.emoji + '</span><h3>' + esc(g.title) + '</h3></div>' +
            '<p>' + esc(g.desc) + '</p>' +
            '<div class="kid-levels">' + g.levels.map((lv, li) => {
              const passed = (li + 1 < unlocked) || (st.trainDone && st.trainDone[g.id + ':' + (li + 1)]);
              return '<button class="kid-lvl' + (passed ? ' passed' : '') + (li + 1 > unlocked ? ' locked' : '') +
                '" data-game="' + i + '" data-lvl="' + (li + 1) + '"' + (li + 1 > unlocked ? ' disabled' : '') + '>' +
                (passed ? '✓' : esc(lv.name)) + '</button>';
            }).join('') +
            '</div></div>';
        }).join('') +
      '</div>' +

      '<div class="quest-block">' +
        '<div class="section-head"><h2>История</h2>' +
        '<span class="hint">каждый пройденный уровень открывает кусочек</span></div>' +
        '<div class="panel panel-pad quest-story">' +
          storyInside +
        '</div>' +
      '</div>' +

      '<div class="quest-block">' +
        '<div class="section-head"><h2>Стикеры</h2>' +
        '<span class="hint">за каждую игру, где пройдены все 4 уровня</span></div>' +
        '<div class="sticker-grid">' + stickerHTML + '</div>' +
      '</div>' +

      '<div id="kids-host" style="margin-top:20px"></div>' +
      '</div>';

    $$('.kid-lvl', view).forEach(btn => {
      btn.addEventListener('click', () => {
        const g = games[+btn.dataset.game];
        const card = btn.closest('.kid-card');
        startTrainer(g, +btn.dataset.lvl, card, +btn.dataset.game, 500);
      });
    });
  }

  function plural(n, one, few, many) {
    const m = Math.abs(n) % 100, k = m % 10;
    if (m > 10 && m < 20) return many;
    if (k === 1) return one;
    if (k >= 2 && k <= 4) return few;
    return many;
  }

  /* -------------------------------- аудио ------------------------------ */
  let taAudio = null;
  const taState = { index: 0, playing: false, list: [] };
  const PLAY_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';

  function stopAudio() {
    if (taAudio) { try { taAudio.pause(); } catch (e) { /* noop */ } }
    taAudio = null;
    taState.playing = false;
    if (typeof taStopLoop === 'function') taStopLoop();
  }
  function clock(sec) {
    if (!isFinite(sec)) return '0:00';
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function taSetBlock(i) {
    $$('.theory-block', view).forEach((el, n) => {
      el.classList.toggle('speaking', n === i);
      el.classList.toggle('read', n < i);
    });
  }
  let taRaf = null;
  function taStopLoop() {
    if (taRaf) cancelAnimationFrame(taRaf);
    taRaf = null;
  }
  function taClearWords() {
    $$('.theory-block .tw', view).forEach(s => s.classList.remove('cur', 'read'));
  }

  function wireTheoryAudio() {
    const card = $('[data-theory-audio]', view);
    if (!card) return;
    const day = parseHash().day;
    const archive = (window.THEORY_AUDIO || {})[String(day)];
    if (!archive) return;

    let voice = A.state.voice === 'dmitry' ? 'dmitry' : 'svetlana';
    let rate = A.state.audioRate || 1.15;
    taState.list = archive[voice] || [];
    taState.index = 0;

    const btn = card.querySelector('.play');
    const bar = card.querySelector('[data-bar]');
    const fill = card.querySelector('[data-fill]');
    const time = card.querySelector('[data-time]');
    const voiceSel = card.querySelector('[data-voice]');
    const rateSel = card.querySelector('[data-rate]');
    btn.innerHTML = PLAY_ICON;
    const total = taState.list.reduce((s, x) => s + (x.dur || 0), 0);
    time.textContent = '0:00 / ' + clock(total);

    const ga = $('#global-audio');
    const gaFill = ga ? ga.querySelector('[data-ga-fill]') : null;
    const gaTime = ga ? ga.querySelector('[data-ga-time]') : null;
    const gaStop = ga ? ga.querySelector('[data-ga-stop]') : null;
    const totalAll = () => taState.list.reduce((s, x) => s + (x.dur || 0), 0);
    function gaShow(on) { if (ga) ga.hidden = !on; }
    function gaUpdate(seg) {
      if (!gaFill || !taAudio) return;
      const all = totalAll() || 1;
      const before = taState.list.slice(0, taState.index).reduce((s, x) => s + (x.dur || 0), 0);
      const cur = before + Math.min(taAudio.currentTime || 0, seg.dur || 0);
      gaFill.style.width = Math.min(100, cur / all * 100) + '%';
      if (gaTime) gaTime.textContent = clock(cur) + ' / ' + clock(all);
    }
    if (gaStop) gaStop.addEventListener('click', () => {
      stopAudio();
      taSetBlock(-1);
      taClearWords();
      gaShow(false);
      btn.innerHTML = PLAY_ICON;
      fill.style.width = '0%';
      time.textContent = '0:00 / ' + clock(totalAll());
    });

    function playFrom(i, autoplay) {
      stopAudio();
      if (i < 0 || i >= taState.list.length) return;
      taState.index = i;
      taSetBlock(i);
      taClearWords();
      const seg = taState.list[i];
      const blockEl = $$('.theory-block', view)[i];
      const spans = blockEl ? Array.from(blockEl.querySelectorAll('.tw')) : [];
      const times = Array.isArray(seg.times) ? seg.times : [];
      let lastWi = -2;
      const a = new Audio('assets/audio/' + seg.src);
      taAudio = a;
      a.playbackRate = rate;
      gaShow(true);

      function tickWords() {
        if (!taAudio) { taRaf = null; return; }
        if (times.length && spans.length) {
          const ms = taAudio.currentTime * 1000;
          let wi = -1;
          for (let k = 0; k < times.length; k++) {
            if (times[k] <= ms) wi = k;
            else break;
          }
          if (wi !== lastWi) {
            for (let k = 0; k < spans.length; k++) {
              spans[k].classList.toggle('read', k < wi);
              spans[k].classList.toggle('cur', k === wi);
            }
            lastWi = wi;
            // Ведём экран за читаемым словом: при озвучке теории текст уезжает
            // вниз, и без прокрутки слушатель теряет место.
            const curWord = spans[wi];
            if (curWord && taState.playing) {
              const r = curWord.getBoundingClientRect();
              if (r.top < 140 || r.bottom > window.innerHeight - 160) {
                window.scrollTo({ top: window.pageYOffset + r.top - window.innerHeight / 2, behavior: 'smooth' });
              }
            }
          }
        }
        taRaf = requestAnimationFrame(tickWords);
      }
      taRaf = requestAnimationFrame(tickWords);
      a.addEventListener('timeupdate', () => {
        const pct = a.duration ? a.currentTime / a.duration * 100 : 0;
        fill.style.width = pct + '%';
        time.textContent = clock(a.currentTime) + ' / ' + clock(a.duration || seg.dur);
        gaUpdate(seg);
      });
      a.addEventListener('ended', () => {
        if (taState.index + 1 < taState.list.length) playFrom(taState.index + 1, true);
        else {
          taState.playing = false;
          btn.innerHTML = PLAY_ICON;
          fill.style.width = '0%';
          time.textContent = '0:00 / ' + clock(totalAll());
          taSetBlock(-1);
          taClearWords();
          gaShow(false);
        }
      });
      if (autoplay) {
        const p = a.play();
        if (p && p.catch) p.catch(() => { taState.playing = false; btn.innerHTML = PLAY_ICON; });
        taState.playing = true;
        btn.innerHTML = PAUSE_ICON;
      }
    }

    btn.addEventListener('click', () => {
      if (taState.playing && taAudio) {
        taAudio.pause();
        taState.playing = false;
        btn.innerHTML = PLAY_ICON;
      } else if (taAudio) {
        taAudio.play();
        taState.playing = true;
        btn.innerHTML = PAUSE_ICON;
      } else {
        playFrom(0, true);
      }
    });

    bar.addEventListener('click', (e) => {
      if (!taAudio || !taAudio.duration) return;
      const r = bar.getBoundingClientRect();
      taAudio.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * taAudio.duration;
    });

    voiceSel.addEventListener('change', () => {
      voice = voiceSel.value;
      A.state.voice = voice;
      A.save();
      taState.list = archive[voice] || [];
      stopAudio();
      taSetBlock(-1);
      taClearWords();
      gaShow(false);
      fill.style.width = '0%';
      time.textContent = '0:00 / ' + clock(taState.list.reduce((s, x) => s + (x.dur || 0), 0));
      btn.innerHTML = PLAY_ICON;
    });

    rateSel.addEventListener('change', () => {
      rate = +rateSel.value;
      A.state.audioRate = rate;
      A.save();
      if (taAudio) taAudio.playbackRate = rate;
    });

    $$('.theory-block', view).forEach((el, n) => {
      el.style.cursor = 'pointer';
      el.addEventListener('click', () => playFrom(n, true));
    });
  }

  function wireCalc() {
    const box = $('[data-calc]', view);
    if (!box) return;
    const sp = box.querySelector('[data-speed]');
    const cp = box.querySelector('[data-comp]');
    const out = box.querySelector('[data-eff]');
    const upd = () => {
      const v = Math.max(0, Math.min(100, +cp.value || 0));
      out.textContent = Math.round((+sp.value || 0) * v / 100);
    };
    sp.addEventListener('input', upd);
    cp.addEventListener('input', upd);
    upd();
  }

  /* -------------------------------- cheat ------------------------------ */
  function renderCheat() {
    const ch = C.cheat;
    view.innerHTML =
      '<div class="view">' +
      '<div class="section-head" style="margin-top:6px"><h1 style="font-size:30px">Шпаргалка</h1>' +
      '<span class="hint">всё, что нужно помнить между занятиями</span></div>' +

      '<div class="cheat-grid">' +
        '<div class="panel panel-pad"><h3>Формулы</h3>' +
          ch.formulas.map(r => '<div class="formula-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join('') +
        '</div>' +
        '<div class="panel panel-pad"><h3>10 правил</h3><ol class="rule-list">' +
          ch.rules.map(r => '<li>' + esc(r) + '</li>').join('') + '</ol></div>' +
      '</div>' +

      '<div class="section"><div class="section-head"><h2>Техники и дозировка</h2>' +
      '<span class="hint">что тренирует, сколько делать и где предел</span></div>' +
      '<div class="panel" style="padding:8px 20px 14px;overflow:auto"><table class="data"><thead><tr>' +
      ch.techniques.cols.map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
      ch.techniques.rows.map(r => '<tr>' + r.map((c, i) => '<td>' + (i === 0 ? '<b>' + esc(c) + '</b>' : esc(c)) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div></div>' +

      '<div class="section"><div class="section-head"><h2>Мифы о скорочтении</h2></div>' +
        '<div class="cheat-grid">' +
        ch.myths.map(m => '<div class="myth"><div class="m">' + esc(m.m) + '</div><div class="t">' + esc(m.t) + '</div></div>').join('') +
        '</div></div>' +

      '<div class="section"><div class="section-head"><h2>Словарь</h2></div>' +
        '<div class="panel" style="padding:8px 20px 14px"><table class="data"><tbody>' +
        ch.glossary.map(g => '<tr><td style="width:230px"><b>' + esc(g[0]) + '</b></td><td>' + esc(g[1]) + '</td></tr>').join('') +
        '</tbody></table></div></div>' +
      '</div>';
  }

  /* -------------------------------- modals ----------------------------- */
  function confirmReset() {
    A.modal('<h3>Начать курс заново?</h3>' +
      '<p>Сбросятся опыт, достижения, замеры, записи дневника и выбранный план. Отменить это нельзя.</p>' +
      '<p class="muted" style="font-size:13px">Курс откроется с первого дня, прогресс начнётся с чистого листа.</p>' +
      '<div class="row"><button class="btn btn-ghost" data-close>Отмена</button>' +
      '<button class="btn btn-primary" data-yes style="background:#d92d20">Начать заново</button></div>', {
      onMount(root, close) {
        root.querySelector('[data-yes]').addEventListener('click', () => {
          A.reset();
          close();
          location.hash = '#/home';
          setTimeout(() => { render(); onboarding(); A.toast('Начинаем заново', '', '↺'); }, 60);
        });
      }
    });
  }

  function initMode() {
    const st = A.state;
    const btn = $('#btn-mode');
    const lbl = btn && btn.querySelector('.mode-label');
    const sync = () => {
      document.body.setAttribute('data-mode', A.state.mode === 'kids' ? 'kids' : 'adult');
      // Раньше подпись показывала, куда переключимся, — и путала: в детском
      // режиме было написано «Взрослый», а рядом шли уроки. Теперь подпись
      // называет ТЕКУЩИЙ режим.
      if (lbl) lbl.textContent = A.state.mode === 'kids' ? 'Детский' : 'Взрослый';
      if (btn) {
        btn.title = A.state.mode === 'kids'
          ? 'Сейчас детский режим. Нажмите, чтобы переключить на взрослый'
          : 'Сейчас взрослый режим. Нажмите, чтобы включить детский';
        btn.classList.toggle('is-kids', A.state.mode === 'kids');
      }
    };
    sync();
    if (!btn) return;
    btn.addEventListener('click', () => {
      const toKids = A.state.mode !== 'kids';
      A.modal('<h3>' + (toKids ? 'Детский режим' : 'Взрослый режим') + '</h3>' +
        '<p>' + (toKids
          ? 'Игры без теории: числа, строчки, чтение на время и быстрые слова. Подходит для 6–12 лет.'
          : 'Курс с теорией, практикой и проверками.') + '</p>' +
        '<p class="muted" style="font-size:13px">Прогресс каждого режима хранится отдельно.</p>' +
        '<div class="row"><button class="btn btn-ghost" data-close>Отмена</button>' +
        '<button class="btn btn-primary" data-yes>Переключить</button></div>', {
        onMount(root, close) {
          root.querySelector('[data-yes]').addEventListener('click', () => {
            A.state.mode = toKids ? 'kids' : 'adult';
            if (toKids && (A.state.dailyMinutes || 20) > 15) A.state.dailyMinutes = 10;
            A.save();
            close();
            sync();
            location.hash = '#/home';
            render();
          });
        }
      });
    });
  }

  function helpModal() {
    A.modal(
      '<h3>Как устроен курс</h3>' +
      '<p><b>20 минут в день.</b> Теория → тренажёры → проверка. День закрывается, когда выполнены все упражнения и пройдена проверка.</p>' +
      '<p><b>XP и ранги.</b> За упражнения дают опыт, за закрытый день — бонус. Опыт двигает ранг: от Новичка до Легенды.</p>' +
      '<p><b>Серия дней.</b> Занимайтесь ежедневно — серия растёт. Пропуск обнуляет серию, но не прогресс.</p>' +
      '<p><b>Боссы.</b> Три испытания на скорость и понимание. Победа даёт много опыта; проигрыш ничего не отнимает.</p>' +
      '<p><b>Честные правила.</b> Скорость засчитывается только при понимании от 70%. Подсматривать в текст при ответах бессмысленно: вы обманываете только свой прогресс.</p>' +
      '<p class="muted" style="font-size:12.5px;margin-top:14px">Версия ' + A.VERSION + ' от ' + A.VERSION_DATE + '.</p>' +
      '<div class="row"><button class="btn btn-primary" data-close>Понятно</button></div>'
    );
  }

  function onboarding() {
    const mins = [20, 25, 30, 35, 40];
    const chosenMin = A.state.dailyMinutes || 20;
    const chosenTheme = currentTheme();
    A.modal(
      '<h3>Настроим курс под вас</h3>' +
      '<p class="muted" style="font-size:13px">Пара вопросов. Всё можно изменить позже.</p>' +
      '<div style="font-weight:700;font-size:14px;margin-top:6px">Кто будет заниматься?</div>' +
      '<div class="mode-cards" data-modes>' +
        '<button type="button" class="mode-card on" data-mode="adult"><b>Взрослый 15+</b><span>теория, практика, проверки</span></button>' +
        '<button type="button" class="mode-card" data-mode="kids"><b>Ребёнок 6–12</b><span>игры без теории</span></button>' +
      '</div>' +
      '<div style="font-weight:700;font-size:14px;margin-top:16px">Как вас зовут?</div>' +
      '<input class="input" id="ob-name" maxlength="24" placeholder="Например, Анна" autocomplete="off" style="margin-top:8px">' +
      '<div data-time-block>' +
        '<div style="font-weight:700;font-size:14px;margin-top:18px">Сколько времени в день готовы уделять?</div>' +
        '<div class="choice-row" data-mins>' + mins.map(m =>
          '<button type="button" class="choice' + (m === chosenMin ? ' on' : '') + '" data-min="' + m + '">' +
          (m === 20 ? '20 минут' : m + ' минут') + '</button>').join('') + '</div>' +
        '<p class="muted" style="font-size:12.5px;margin:2px 0 0">20 минут — базовая программа. Больше — добавим тренажёры и чтение с таймером.</p>' +
      '</div>' +
      '<div style="font-weight:700;font-size:14px;margin-top:18px">Тема оформления</div>' +
      '<div class="theme-cards" data-themes>' +
        [['paper', '#3b6ef5', 'Бумага'], ['graphite', '#0e1014', 'Графит'], ['sand', '#a1521a', 'Тёплая']]
          .map(t => '<button type="button" class="theme-card' + (t[0] === chosenTheme ? ' on' : '') +
            '" data-theme-pick="' + t[0] + '"><i style="background:' + t[1] + '"></i>' + t[2] + '</button>').join('') +
      '</div>' +
      '<div class="row"><button class="btn btn-ghost" data-skip>Пропустить</button>' +
      '<button class="btn btn-primary" data-save>Начать</button></div>' +
      '<p class="muted" style="font-size:12.5px;margin-top:10px">Уже занимались? ' +
      '<a href="#" data-ob-restore>Восстановить прогресс из файла</a></p>', {
      dismissable: false,
      onMount(root, close) {
        let min = chosenMin;
        let mode = A.state.mode === 'kids' ? 'kids' : 'adult';
        root.querySelectorAll('[data-modes] [data-mode]').forEach(b => {
          b.classList.toggle('on', b.dataset.mode === mode);
          b.addEventListener('click', () => {
            mode = b.dataset.mode;
            root.querySelectorAll('[data-modes] [data-mode]').forEach(x => x.classList.toggle('on', x === b));
            const tb = root.querySelector('[data-time-block]');
            if (tb) tb.style.display = mode === 'kids' ? 'none' : '';
          });
        });
        const tb = root.querySelector('[data-time-block]');
        if (tb && mode === 'kids') tb.style.display = 'none';
        root.querySelectorAll('[data-min]').forEach(b => b.addEventListener('click', () => {
          min = +b.dataset.min;
          root.querySelectorAll('[data-min]').forEach(x => x.classList.toggle('on', x === b));
        }));
        root.querySelectorAll('[data-theme-pick]').forEach(b => b.addEventListener('click', () => {
          root.querySelectorAll('[data-theme-pick]').forEach(x => x.classList.toggle('on', x === b));
          applyTheme(b.dataset.themePick, true);
        }));
        const inp = root.querySelector('#ob-name');
        inp.focus();
        const save = () => {
          const v = inp.value.trim();
          A.state.mode = mode;
          A.state.dailyMinutes = mode === 'kids' ? 10 : min;
          if (v) A.state.name = v;
          A.save();
          document.body.setAttribute('data-mode', mode === 'kids' ? 'kids' : 'adult');
          const ml = document.querySelector('#btn-mode .mode-label');
          if (ml) ml.textContent = mode === 'kids' ? 'Взрослый' : 'Детский';
          close();
          render();
          A.toast(mode === 'kids' ? 'Детский режим: 10 минут в день' : 'План: ' + min + ' минут в день', '', '✓');
        };
        root.querySelector('[data-save]').addEventListener('click', save);
        root.querySelector('[data-skip]').addEventListener('click', close);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
        // Если данные сайта стёрли, прогресс можно вернуть из файла резервной копии.
        const restoreLink = root.querySelector('[data-ob-restore]');
        if (restoreLink) restoreLink.addEventListener('click', (e) => {
          e.preventDefault();
          const inp2 = document.createElement('input');
          inp2.type = 'file'; inp2.accept = '.json,application/json';
          inp2.addEventListener('change', () => {
            const f = inp2.files && inp2.files[0];
            if (!f) return;
            const rd = new FileReader();
            rd.onload = () => {
              try {
                const obj = JSON.parse(String(rd.result || '{}'));
                const s = A.importState(obj);
                close();
                render();
                A.toast('Прогресс восстановлен: ' + Math.round(s.xp || 0) + ' XP, дней ' +
                  Object.keys(s.days || {}).length, 'ach', '✓');
              } catch (err) {
                A.toast('Не удалось прочитать файл: ' + err.message, 'bad', '!');
              }
            };
            rd.readAsText(f);
          });
          inp2.click();
        });
      }
    });
  }

  /* --------------------------------- PWA ------------------------------- */
  function installHelp() {
    const ua = navigator.userAgent;
    const isIOS = /iphone|ipad|ipod/i.test(ua);
    const isAndroid = /android/i.test(ua);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    if (standalone) {
      A.toast('Курс уже установлен на устройство', 'ach', '✓');
      return;
    }
    const body = isIOS
      ? '<p>В Safari нажмите <b>«Поделиться»</b> (квадрат со стрелкой) → <b>«На экран „Домой“»</b> → «Добавить».</p>'
      : (isAndroid
        ? '<p>В Chrome откройте меню <b>⋮</b> → <b>«Установить приложение»</b> или «Добавить на главный экран».</p>'
        : '<p>В Chrome или Edge нажмите значок установки в адресной строке либо меню <b>⋮</b> → <b>«Установить приложение»</b>.</p>');
    A.modal('<h3>Установить курс на телефон</h3>' + body +
      '<p class="muted" style="font-size:13px">Установка доступна по HTTPS или на localhost. После установки курс открывается без адресной строки и работает офлайн.</p>' +
      '<div class="row"><button class="btn btn-primary" data-close>Понятно</button></div>');
  }

  function initPWA() {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const bar = document.getElementById('install-bar');
    const hideBar = () => { if (bar) bar.hidden = true; };

    let deferred = null;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferred = e;
      let dismissed = false;
      try { dismissed = localStorage.getItem('sr14_install_dismissed') === '1'; } catch (err) {}
      if (!dismissed && bar && !standalone) bar.hidden = false;
    });
    const btn = document.getElementById('btn-install');
    if (btn) btn.addEventListener('click', async () => {
      if (!deferred) { hideBar(); installHelp(); return; }
      deferred.prompt();
      try { await deferred.userChoice; } catch (err) { /* noop */ }
      deferred = null;
      hideBar();
    });
    const closeBtn = document.getElementById('btn-install-close');
    if (closeBtn) closeBtn.addEventListener('click', () => {
      hideBar();
      try { localStorage.setItem('sr14_install_dismissed', '1'); } catch (err) {}
    });
    window.addEventListener('appinstalled', () => {
      hideBar();
      A.toast('Курс установлен на устройство', 'ach', '✓');
    });

    function offerUpdate(reg) {
      A.modal('<h3>Доступна новая версия</h3><p>Обновите курс, чтобы получить исправления. Прогресс сохранится.</p>' +
        '<div class="row"><button class="btn btn-ghost" data-close>Позже</button>' +
        '<button class="btn btn-primary" data-upd>Обновить</button></div>', {
        onMount(root, close) {
          root.querySelector('[data-upd]').addEventListener('click', () => {
            close();
            if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
          });
        }
      });
    }

    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        location.reload();
      });
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' }).then((reg) => {
          const check = () => { if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg); };
          check();
          // Принудительно проверяем обновление при каждом открытии: иначе
          // телефон может неделями показывать старую версию из кэша.
          try { reg.update(); } catch (e) { /* noop */ }
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => { if (nw.state === 'installed') check(); });
          });
        }).catch(() => { /* без SW курс работает как обычный сайт */ });
      });
    }

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIOS && !standalone) {
      let shown = false;
      try { shown = localStorage.getItem('sr14_ios_hint') === '1'; } catch (err) {}
      if (!shown) {
        setTimeout(() => {
          A.modal('<h3>Установить на iPhone</h3>' +
            '<p>В Safari нажмите <b>«Поделиться»</b> (квадрат со стрелкой), затем <b>«На экран „Домой“»</b> и подтвердите «Добавить».</p>' +
            '<p class="muted" style="font-size:13px">После этого курс откроется как приложение — без адресной строки и с офлайн-доступом.</p>' +
            '<div class="row"><button class="btn btn-primary" data-close>Понятно</button></div>', {
            onClose() { try { localStorage.setItem('sr14_ios_hint', '1'); } catch (err) {} }
          });
        }, 7000);
      }
    }
  }

  /* ------------------------------- startup ----------------------------- */
  A.load();
  A.renderHud();
  initTheme();
  initMode();
  initPWA();
  if (!location.hash) location.hash = '#/home';
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', syncTopbarHeight);
  document.getElementById('btn-help').addEventListener('click', helpModal);
  /* Кнопка звука в шапке: единый переключатель для всех тренажёров. */
  const soundBtn = document.getElementById('btn-sound');
  function syncSoundBtn() {
    if (!soundBtn) return;
    const on = A.sound.on;
    const ico = document.getElementById('sound-ico');
    if (ico) ico.textContent = on ? '🔊' : '🔇';
    soundBtn.title = on ? 'Звук: вкл — нажмите, чтобы выключить' : 'Звук: выкл — нажмите, чтобы включить';
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.classList.toggle('sound-off', !on);
  }
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      const on = A.sound.toggle();
      syncSoundBtn();
      if (on) A.sound.tick(1);
    });
  }
  syncSoundBtn();
  const settBtn0 = document.getElementById('btn-settings');
  if (settBtn0) settBtn0.addEventListener('click', () => { location.hash = '#/settings'; });
  render();
  // Старая вкладка пытается сохранить устаревшее состояние — core.js не даёт
  // ему затереть более новое (rev) и шлёт это событие. Подхватываем актуальное.
  window.addEventListener('sr14-stale', () => {
    if (document.visibilityState === 'hidden') return;
    if (window.__sr14StaleReload) return;
    window.__sr14StaleReload = true;
    try { A.toast('Прогресс обновлён в другой вкладке — обновляю страницу', '', '↺'); } catch (e) {}
    setTimeout(() => { window.__sr14StaleReload = false; location.reload(); }, 900);
  });
  if (A.hadRestore && A.hadRestore()) {
    A.toast('Прогресс восстановлен из резервной копии', 'ach', '↺');
  }
  // Разбор потери прогресса 25–26.12.2026: основную запись перезаписала старая
  // копия (271 XP), но в LevelDB Chrome сохранился снимок 996 XP. Файл
  // assets/recovery_996.json — точный снимок того прогресса. Предложение
  // показываем только для ЭТОГО повреждённого состояния (created + xp < 996).
  (function offerRescue996() {
    try {
      const s = A.state;
      const low = (s.xp || 0) < 996 && !Object.keys(s.days || {}).length &&
        s.created === '2026-12-24T14:47:01.134Z';
      if (!low || !window.fetch) return;
      fetch('assets/recovery_996.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(data => {
        if (!data || !data.state) return;
        A.modal('<h3>Найден ваш прежний прогресс</h3>' +
          '<p>От 25 декабря: <b>996 XP</b>, 39 упражнений, проверки дней 1–4, лучший замер 187 слов/мин.</p>' +
          '<p class="muted" style="font-size:13px">Сейчас показано 271 XP — старая копия перезаписала основную запись. Восстановить прежний прогресс?</p>' +
          '<div class="row"><button class="btn btn-ghost" data-close>Оставить как есть</button>' +
          '<button class="btn btn-primary" data-rescue>Восстановить прогресс</button></div>', {
          onMount(root, close) {
            const b = root.querySelector('[data-rescue]');
            if (b) b.addEventListener('click', () => {
              try { A.importState(data); close(); location.reload(); }
              catch (e) { A.toast('Не удалось восстановить: ' + e.message, 'bad', '!'); }
            });
          }
        });
      }).catch(() => {});
    } catch (e) { /* noop */ }
  })();
  // Телефон убивает вкладку в фоне без предупреждения: сохраняем при уходе
  // со страницы и при сворачивании, иначе последние действия теряются.
  window.addEventListener('pagehide', () => { try { A.save(); } catch (e) {} });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { try { A.save(); } catch (e) {} }
  });
  // Просим браузер не вытеснять данные сайта автоматически (если он согласен).
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}

  /* Автосохранение в файл: подхватываем ссылку на файл; если прогресс в браузере
     пуст, предлагаем восстановить его из копии на диске. */
  (async () => {
    try { if (A.autoBackup) await A.autoBackup.init(); } catch (e) {}
    const st0 = A.state;
    const empty = !st0.name && !st0.xp && !Object.keys(st0.days || {}).length;
    if (!empty) {
      if (A.autoBackup && A.autoBackup.handle) A.autoBackup.schedule();
      return;
    }
    const ab = A.autoBackup;
    if (ab && ab.handle) {
      let restored = false;
      A.modal('<h3>Восстановить прогресс?</h3>' +
        '<p>В браузере прогресс пуст, но есть автосохранение в файле «' + esc(ab.handle.name) + '».</p>' +
        '<div class="row"><button class="btn btn-ghost" data-close>Начать с нуля</button>' +
        '<button class="btn btn-primary" data-restore>Восстановить</button></div>', {
        dismissable: false,
        onClose() { if (!restored) onboarding(); },
        onMount(root, close) {
          root.querySelector('[data-restore]').addEventListener('click', async () => {
            const ok = await ab.ensurePermission();
            const b = ok ? await ab.readBackup() : null;
            if (!b || !b.state) { A.toast('Не удалось прочитать файл резервной копии', 'bad', '!'); return; }
            const has = (b.state.xp || 0) > 0 || Object.keys(b.state.days || {}).length > 0;
            if (!has) { close(); return; }
            try {
              A.importState(b);
              restored = true;
              close();
              render();
              A.toast('Прогресс восстановлен из файла', 'ach', '✓');
            } catch (e) { A.toast('Не удалось восстановить: ' + e.message, 'bad', '!'); }
          });
        }
      });
      return;
    }
    onboarding();
  })();
})();
