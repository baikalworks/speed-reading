/* Тренажёры: интерактивные упражнения курса. */
(function () {
  'use strict';

  const A = window.App;
  const { $, esc, wc, fmtTime, pct } = A;

  const timers = [];
  function every(fn, ms) { const id = setInterval(fn, ms); timers.push(id); return id; }
  function after(fn, ms) { const id = setTimeout(fn, ms); timers.push(id); return id; }
  function stopAll() {
    timers.forEach(id => { clearInterval(id); clearTimeout(id); });
    timers.length = 0;
  }

  /* Все звуки идут через A.sound: переключатель в шапке выключает их разом. */
  function metroClick(accent) {
    if (!A.sound || !A.sound.on) return;
    const c = A.sound.ensure();
    if (!c) return;
    A.sound.tone(accent ? 620 : 880, c.currentTime, 0.06, 0.035, 'sine');
  }

  function beep(freq, dur, gain) {
    if (!A.sound || !A.sound.on) return;
    const c = A.sound.ensure();
    if (!c) return;
    A.sound.tone(freq, c.currentTime + 0.01, dur || 0.1, gain || 0.06, 'sine');
  }

  /* Тик на последних 10 секундах: один короткий звук на каждую секунду.
     sec = floor(left) совпадает с тем, что видит пользователь в таймере 00:NN. */
  function tickDanger(timeEl, left) {
    if (!timeEl) return;
    const sec = Math.floor(left);
    if (sec > 10 || sec <= 0) { timeEl.__tickSec = 0; return; }
    if (sec !== timeEl.__tickSec) {
      timeEl.__tickSec = sec;
      if (A.sound) A.sound.tick(sec);
    }
  }

  function el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function textParas(text) {
    return String(text).split(/\n+/).map(p => p.trim()).filter(Boolean)
      .map(p => '<p>' + esc(p) + '</p>').join('');
  }
  function resultBox(host, opt) {
    const box = el('div', 'result ' + (opt.tone || ''));
    box.innerHTML =
      '<h4>' + esc(opt.title) + '</h4>' +
      (opt.nums && opt.nums.length
        ? '<div class="nums">' + opt.nums.map(n =>
            '<div><b>' + esc(n.v) + '</b><span>' + esc(n.l) + '</span></div>').join('') + '</div>'
        : '') +
      (opt.msg ? '<div class="msg">' + opt.msg + '</div>' : '');
    host.appendChild(box);
    return box;
  }
  function letters(i) { return String.fromCharCode(1040 + i); }

  /* Кнопки под результатом: «Повторить» всегда, «Далее» — если есть куда идти.
     Раньше после результата приходилось прокручивать наверх к выбору уровня. */
  function resultActions(box, onAgain, onNext) {
    if (!box) return;
    const row = el('div', 'result-actions');
    row.style.cssText = 'margin-top:16px;display:flex;gap:10px;flex-wrap:wrap';
    if (onAgain) {
      const a = el('button', 'btn btn-primary btn-sm');
      a.textContent = '↺ Повторить';
      a.addEventListener('click', onAgain);
      row.appendChild(a);
    }
    if (onNext) {
      const n = el('button', 'btn btn-ghost btn-sm');
      n.textContent = 'Далее →';
      n.addEventListener('click', onNext);
      row.appendChild(n);
    }
    if (row.children.length) box.appendChild(row);
  }

  /* ---------------------------- questions ---------------------------- */
  function askQuestions(host, questions, onDone, opts) {
    opts = opts || {};
    if (!questions || !questions.length) { if (onDone) onDone({ score: 0, total: 0 }); return; }
    const wrap = el('div', 'quiz');
    wrap.innerHTML = questions.map((q, qi) =>
      '<div class="quiz-q" data-q="' + qi + '">' +
        '<div class="qt"><span class="qn">' + (qi + 1) + '.</span><span>' + esc(q.q) + '</span></div>' +
        '<div class="opts">' + q.options.map((o, oi) =>
          '<label class="opt" data-o="' + oi + '"><input type="radio" name="q' + qi + '" value="' + oi + '">' +
          '<span class="k">' + letters(oi) + '</span><span class="ot">' + esc(o) + '</span></label>').join('') +
        '</div>' +
      '</div>').join('') +
      '<div class="quiz-actions"><button class="btn btn-primary" data-check>Проверить ответы</button>' +
      '<span class="muted" data-count>Выбрано 0 из ' + questions.length + '</span></div>';
    host.appendChild(wrap);

    let answered = 0;
    wrap.addEventListener('click', (e) => {
      const opt = e.target.closest('.opt');
      if (opt && !wrap.dataset.done) {
        const q = opt.closest('.quiz-q');
        Array.from(q.querySelectorAll('.opt')).forEach(o => { o.classList.remove('sel'); });
        opt.classList.add('sel');
        const checked = wrap.querySelectorAll('.quiz-q .opt.sel').length;
        wrap.querySelector('[data-count]').textContent = 'Выбрано ' + checked + ' из ' + questions.length;
        answered = checked;
      }
    });

    wrap.querySelector('[data-check]').addEventListener('click', () => {
      if (wrap.dataset.done) return;
      wrap.dataset.done = '1';
      const timedOut = wrap.dataset.timedout === '1';
      let score = 0, skipped = 0;
      questions.forEach((q, qi) => {
        const qEl = wrap.querySelector('.quiz-q[data-q="' + qi + '"]');
        const sel = qEl.querySelector('.opt.sel');
        const chosen = sel ? +sel.dataset.o : -1;
        if (chosen < 0) skipped++;
        qEl.querySelectorAll('.opt').forEach((o, oi) => {
          o.style.cursor = 'default';
          // При таймауте для вопроса без выбора НЕ подсвечиваем правильный
          // вариант: экран не должен выглядеть так, будто ответ дан и засчитан.
          if (oi === q.a && !(timedOut && chosen < 0)) o.classList.add('right');
          if (chosen === oi && chosen !== q.a) o.classList.add('wrong');
        });
        if (chosen === q.a) score++;
        if (timedOut && chosen < 0) {
          const n = el('div', 'why');
          n.style.cssText = 'font-size:13px;color:#5f6673;margin-top:8px;line-height:1.5';
          n.textContent = 'Время вышло — ответ не выбран.';
          qEl.appendChild(n);
        } else if (q.explain) {
          const why = el('div', 'why');
          why.style.cssText = 'font-size:13px;color:#5f6673;margin-top:8px;line-height:1.5';
          why.innerHTML = '<b>Почему:</b> ' + esc(q.explain);
          qEl.appendChild(why);
        }
      });
      wrap.querySelector('[data-check]').style.display = 'none';
      wrap.querySelector('[data-count]').textContent = timedOut
        ? 'Время вышло: верно ' + score + ' из ' + questions.length + (skipped ? ', без ответа ' + skipped : '')
        : 'Правильно: ' + score + ' из ' + questions.length;
      // Слышно и видно: все верно — фанфары и салют; есть ошибки — мягкий сигнал.
      const allRight = questions.length > 0 && score === questions.length;
      if (allRight) {
        if (A.sound) A.sound.win();
        if (A.confetti) A.confetti(110);
      } else if (A.sound) {
        A.sound.wrong();
      }
      // Явный итог под вопросами: понятно, сколько верно и что дальше.
      const sum = el('div', 'quiz-sum ' + (score === questions.length ? 'allright' : ''));
      sum.style.cssText = 'margin-top:14px;padding:12px 14px;border-radius:12px;font-weight:700;' +
        (score === questions.length
          ? 'background:var(--green-soft);color:#0b6b51'
          : 'background:#fff8ee;color:#8a5a00');
      sum.textContent = timedOut
        ? 'Время вышло: верно ' + score + ' из ' + questions.length + (skipped ? ', без ответа ' + skipped : '') + '.'
        : (score === questions.length
          ? '✓ Все ответы верные — ' + score + ' из ' + questions.length
          : 'Верно ' + score + ' из ' + questions.length +
            '. Зелёным отмечены правильные варианты, красным — ваши ошибки.');
      wrap.appendChild(sum);
      if (onDone) onDone({ score: score, total: questions.length, skipped: skipped, timedOut: timedOut });
    });
  }

  /* ------------------------------ measure ----------------------------- */
  function measure(body, ex, ctx) {
    const p = ex.params;
    const txt = A.COURSE.texts[p.textKey];
    const words = wc(txt.text);
    const boss = !!p.boss;

    body.innerHTML =
      (boss ? '<div class="callout" style="border-color:#ff6b2c;background:var(--orange-soft)"><b>Бой с боссом</b>' +
        'Нужно: от ' + p.targetWpm + ' слов/мин при понимании от ' + p.minComp + '%. Рекорд не обязателен — попытку можно повторить.</div>' : '') +
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-pause disabled>Пауза</button>' +
        '<button class="btn btn-ghost" data-finish disabled>Готово</button>' +
        '<button class="btn btn-ghost btn-sm" data-restart>Заново</button>' +
        '<div class="timer" data-timer>00:00</div>' +
        '<span class="muted" data-hint>Текст: ' + words + ' слов. Читайте в своём темпе.</span>' +
      '</div>' +
      '<div class="reader-frame" data-frame><div class="reader-text" data-text>' + textParas(txt.text) + '</div></div>' +
      '<div class="reader-controls bottom">' +
        '<button class="btn btn-ghost" data-pause2>Пауза</button>' +
        '<button class="btn btn-primary" data-finish2>Готово</button>' +
        '<button class="btn btn-ghost btn-sm" data-restart2>Заново</button>' +
      '</div>' +
      '<div data-q></div>';

    const frame = body.querySelector('[data-frame]');
    const textEl = body.querySelector('[data-text]');
    const timerEl = body.querySelector('[data-timer]');
    const startBtn = body.querySelector('[data-start]');
    const pauseBtn = body.querySelector('[data-pause]');
    const finBtn = body.querySelector('[data-finish]');
    const restartBtn = body.querySelector('[data-restart]');
    const pause2 = body.querySelector('[data-pause2]');
    const fin2 = body.querySelector('[data-finish2]');
    const restart2 = body.querySelector('[data-restart2]');
    const hint = body.querySelector('[data-hint]');
    const initialHint = hint.textContent;
    let elapsed = 0, startedAt = 0, running = false, tick = null, done = false;

    function syncBottom() {}
    if (pause2) pause2.addEventListener('click', () => pauseBtn.click());
    if (fin2) fin2.addEventListener('click', () => finBtn.click());
    if (restart2) restart2.addEventListener('click', () => restartBtn.click());

    const shown = () => elapsed + (running ? (performance.now() - startedAt) / 1000 : 0);

    function startTick() {
      clearInterval(tick);
      tick = every(() => { timerEl.textContent = fmtTime(shown()); }, 200);
    }

    startBtn.addEventListener('click', () => {
      if (done) return;
      elapsed = 0;
      startedAt = performance.now();
      running = true;
      A.wake.request();
      startBtn.disabled = true;
      pauseBtn.disabled = false;
      finBtn.disabled = false;
      pauseBtn.textContent = 'Пауза';
      frame.scrollTop = 0;
      startTick();
      hint.textContent = 'Идёт замер. Один проход, без возвратов.';
      timerEl.classList.add('run');
    });

    pauseBtn.addEventListener('click', () => {
      if (done) return;
      if (running) {
        elapsed += (performance.now() - startedAt) / 1000;
        running = false;
        clearInterval(tick);
        pauseBtn.textContent = 'Продолжить';
        timerEl.classList.remove('run');
        hint.textContent = 'Пауза. Таймер остановлен — можно вернуться к тексту.';
        A.wake.release();
      } else {
        startedAt = performance.now();
        running = true;
        pauseBtn.textContent = 'Пауза';
        startTick();
        hint.textContent = 'Идёт замер. Один проход, без возвратов.';
        timerEl.classList.add('run');
        A.wake.request();
      }
    });

    restartBtn.addEventListener('click', () => {
      clearInterval(tick);
      running = false;
      A.wake.release();
      body.innerHTML = '';
      measure(body, ex, ctx);
    });

    finBtn.addEventListener('click', () => {
      if (done) return;
      done = true;
      if (running) elapsed += (performance.now() - startedAt) / 1000;
      running = false;
      A.wake.release();
      clearInterval(tick);
      const sec = Math.max(1, elapsed);
      const wpm = words / (sec / 60);
      finBtn.disabled = true;
      startBtn.disabled = true;
      pauseBtn.disabled = true;
      timerEl.textContent = fmtTime(sec);
      timerEl.classList.remove('run');
      textEl.classList.add('hidden');
      hint.textContent = initialHint;
      const note = el('p', 'muted');
      note.style.margin = '10px 2px 0';
      note.textContent = 'Текст скрыт. ' + Math.round(wpm) + ' слов/мин · отвечайте по памяти.';
      frame.after(note);

      const qhost = body.querySelector('[data-q]');
      askQuestions(qhost, p.questions, (res) => {
        const comp = p.questions.length ? pct(res.score, res.total) : 100;
        const eff = Math.round(wpm * comp / 100);
        const pass = wpm >= (p.targetWpm || 0) && comp >= (p.minComp || 0);
        const base = A.state.rec.baseline;
        let msg;
        if (boss) {
          msg = pass
            ? 'Босс повержен. Скорость и понимание в норме — можно двигаться дальше.'
            : 'Пока не хватает: нужно ' + p.targetWpm + ' слов/мин и ' + p.minComp + '% понимания. ' +
              'Это не провал — перечитайте теорию дня и попробуйте снова.';
        } else if (base) {
          const diff = Math.round((eff - base.eff));
          msg = 'База: ' + base.wpm + ' слов/мин при ' + base.comp + '%. Эффективная скорость: ' + eff +
            ' (' + (diff >= 0 ? '+' : '') + diff + ' к базе).';
        } else {
          msg = 'Это ваша точка отсчёта. Дальше все замеры будут сравниваться с ней.';
        }
        resultBox(body, {
          tone: boss ? (pass ? 'win' : 'lose') : '',
          title: boss ? (pass ? 'Победа' : 'Попытка засчитана') : 'Результат замера',
          nums: [
            { v: Math.round(wpm), l: 'слов/мин' },
            { v: comp + '%', l: 'понимание' },
            { v: eff, l: 'эффективная' }
          ],
          msg: esc(msg)
        });
        const rec = { wpm: wpm, comp: comp, eff: eff, pass: pass, day: ctx.day, label: p.label };
        A.pushMeasure(rec);
        ctx.complete(rec, ex, { wpm: Math.round(wpm), comp: comp, eff: eff, pass: pass, seconds: Math.round(sec) });
      });
    });
  }

  /* ------------------------------ reader ------------------------------ */
  function reader(body, ex, ctx) {
    const p = ex.params;
    const txt = { text: p.text || ((A.COURSE.texts[p.textKey] || {}).text || '') };
    const mode = p.mode || 'plain';
    const words = wc(txt.text);
    const titleNote = {
      plain: 'Читайте в удобном темпе. Когда закончите — «Готово».',
      count: 'Читайте, проговаривая про себя «один-два-три-четыре». Счётчик поможет держать ритм.',
      chunk: 'Читайте блоками: одна остановка глаза — один блок.',
      onepass: 'Один проход. Не возвращайтесь к прочитанному — ведите пальцем под строкой.',
      pacer: 'Держитесь за подсветку. Она задаёт темп — не обгоняйте и не отставайте.',
      rsvp: 'Слова появляются в центре. Не проговаривайте — узнавайте.'
    }[mode] || '';

    if (mode === 'pacer' || mode === 'rsvp') {
      body.innerHTML =
        '<div class="reader-controls">' +
          '<button class="btn btn-primary" data-start>Старт</button>' +
          '<button class="btn btn-ghost" data-pause disabled>Пауза</button>' +
          '<button class="btn btn-ghost" data-finish disabled>Готово</button>' +
          (mode === 'rsvp' ? '<button class="btn btn-ghost" data-accel title="Темп растёт от начала текста к концу">Ускорение</button>' : '') +
          '<button class="btn btn-ghost btn-sm" data-restart>Заново</button>' +
          '<div class="timer" data-timer>00:00</div>' +
          '<span class="muted" data-rate-hint>' + esc(titleNote) + '</span>' +
        '</div>' +
        '<div class="bar" style="height:6px;margin:0 0 14px"><i data-progress style="width:0"></i></div>' +
        (mode === 'rsvp'
          ? '<div class="rsvp-stage" data-stage><small>Нажмите «Старт»</small></div>'
          : '<div class="reader-frame" data-frame><div class="reader-text" data-text></div></div>') +
        '<div data-q></div>';
      runPaced(body, ex, ctx, mode, words, txt, titleNote);
      return;
    }

    // текстовые режимы
    let textHTML = textParas(txt.text);
    if (mode === 'chunk' && p.marks) {
      textHTML = String(txt.text).split(/\n+/).filter(Boolean).map(par => {
        const ws = par.trim().split(/\s+/);
        const out = [];
        for (let i = 0; i < ws.length; i++) {
          out.push(esc(ws[i]));
          if ((i + 1) % (p.chunkSize || 2) === 0 && i < ws.length - 1) out.push('<span class="chunk-mark"> / </span>');
        }
        return '<p>' + out.join(' ') + '</p>';
      }).join('');
    }

    // Кнопки «Старт/Пауза» — вплотную к самому упражнению: после инструкций
    // и демо, непосредственно перед полем чтения (раньше были в самом верху).
    const topControls =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-pause disabled>Пауза</button>' +
        '<button class="btn btn-ghost" data-finish disabled>Готово</button>' +
        '<button class="btn btn-ghost btn-sm" data-restart>Заново</button>' +
        '<div class="timer" data-timer>00:00</div>' +
        (mode === 'chunk' && p.marks ? '<button class="btn btn-ghost btn-sm" data-marks>Убрать метки</button>' : '') +
        '<span class="muted">' + esc(titleNote) + '</span>' +
      '</div>';
    const countExtras = mode === 'count' ? (
        '<div class="callout"><b>Что делать</b>Читайте текст и одновременно проговаривайте про себя «один-два-три-четыре», ' +
        'ровно по одному числу на удар. Счёт занимает речевой канал: проговаривать слова становится труднее, и глаза начинают вести быстрее. ' +
        'Числа не связаны со словами текста — это два независимых потока.</div>' +
        '<div class="count-demo"><div class="demo-line">' +
          ['Чтение', 'становится', 'быстрее,', 'когда', 'речь', 'не', 'успевает', 'за', 'глазами.']
            .map(w => '<span class="w">' + w + '</span>').join(' ') +
        '</div><div class="demo-counter">Счёт: <b>1 · 2 · 3 · 4</b> — одно число на удар</div></div>' +
        '<div class="count-tools"><span class="beat-lamp" data-lamp></span>' +
          '<button class="btn btn-ghost btn-sm" data-sound>Звук: вкл</button>' +
          '<span class="muted" style="font-size:12px">Удар каждые 0,62 с, тихий и ровный</span></div>' +
        '<div class="count-badge">Считайте про себя: <span class="n" data-count>1</span></div>'
      ) : '';

    body.innerHTML =
      countExtras +
      topControls +
      '<div class="reader-frame" data-frame><div class="reader-text" data-text>' + textHTML + '</div></div>' +
      '<div class="reader-controls bottom">' +
        '<button class="btn btn-ghost" data-pause3>Пауза</button>' +
        '<button class="btn btn-primary" data-finish3>Готово</button>' +
        '<button class="btn btn-ghost btn-sm" data-restart3>Заново</button>' +
      '</div>' +
      '<div data-returns></div>' +
      '<div data-q></div>';

    const frame = body.querySelector('[data-frame]');
    const textEl = body.querySelector('[data-text]');
    const timerEl = body.querySelector('[data-timer]');
    const startBtn = body.querySelector('[data-start]');
    const pauseBtn = body.querySelector('[data-pause]');
    const finBtn = body.querySelector('[data-finish]');
    const restartBtn = body.querySelector('[data-restart]');
    const pause3 = body.querySelector('[data-pause3]');
    const fin3 = body.querySelector('[data-finish3]');
    const restart3 = body.querySelector('[data-restart3]');
    if (pause3) pause3.addEventListener('click', () => pauseBtn.click());
    if (fin3) fin3.addEventListener('click', () => finBtn.click());
    if (restart3) restart3.addEventListener('click', () => restartBtn.click());
    let elapsed = 0, startedAt = 0, running = false, tick = null, countTick = null, done = false;
    let beatStart = null, beatStop = null;

    const shown = () => elapsed + (running ? (performance.now() - startedAt) / 1000 : 0);
    function startTick() {
      clearInterval(tick);
      tick = every(() => { timerEl.textContent = fmtTime(shown()); }, 200);
    }

    if (mode === 'count') {
      const badge = body.querySelector('[data-count]');
      const lamp = body.querySelector('[data-lamp]');
      const soundBtn = body.querySelector('[data-sound]');
      let metroOn = true;
      let n = 1, beat = 0;
      soundBtn.addEventListener('click', () => {
        metroOn = !metroOn;
        soundBtn.textContent = 'Звук: ' + (metroOn ? 'вкл' : 'выкл');
      });
      beatStart = () => {
        clearInterval(countTick);
        countTick = every(() => {
          n = n % 4 + 1;
          badge.textContent = n;
          lamp.classList.add('on');
          setTimeout(() => lamp.classList.remove('on'), 130);
          if (metroOn) metroClick(beat % 4 === 0);
          beat++;
        }, 620);
      };
      beatStop = () => clearInterval(countTick);
    }

    startBtn.addEventListener('click', () => {
      if (done) return;
      elapsed = 0;
      startedAt = performance.now();
      running = true;
      A.wake.request();
      startBtn.disabled = true;
      pauseBtn.disabled = false;
      finBtn.disabled = false;
      pauseBtn.textContent = 'Пауза';
      frame.scrollTop = 0;
      startTick();
      timerEl.classList.add('run');
      if (beatStart) beatStart();
    });

    pauseBtn.addEventListener('click', () => {
      if (done) return;
      if (running) {
        elapsed += (performance.now() - startedAt) / 1000;
        running = false;
        clearInterval(tick);
        if (beatStop) beatStop();
        pauseBtn.textContent = 'Продолжить';
        timerEl.classList.remove('run');
        A.wake.release();
      } else {
        startedAt = performance.now();
        running = true;
        pauseBtn.textContent = 'Пауза';
        startTick();
        timerEl.classList.add('run');
        if (beatStart) beatStart();
        A.wake.request();
      }
    });

    restartBtn.addEventListener('click', () => {
      clearInterval(tick);
      clearInterval(countTick);
      running = false;
      A.wake.release();
      body.innerHTML = '';
      reader(body, ex, ctx);
    });

    finBtn.addEventListener('click', () => {
      if (done) return;
      done = true;
      if (running) elapsed += (performance.now() - startedAt) / 1000;
      running = false;
      A.wake.release();
      clearInterval(tick);
      if (beatStop) beatStop();
      const sec = Math.max(1, elapsed);
      const wpm = words / (sec / 60);
      finBtn.disabled = true;
      pauseBtn.disabled = true;
      timerEl.textContent = fmtTime(sec);
      timerEl.classList.remove('run');
      textEl.classList.add('hidden');

      let returns = null;
      if (p.countReturns) {
        const box = body.querySelector('[data-returns]');
        box.innerHTML = '<div class="callout"><b>Сколько раз захотелось вернуться назад?</b>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
          ['0', '1–2', '3–5', 'больше 5'].map((v, i) =>
            '<button class="btn btn-ghost btn-sm" data-ret="' + i + '">' + v + '</button>').join('') + '</div></div>';
        box.querySelectorAll('[data-ret]').forEach(b => b.addEventListener('click', () => {
          returns = ['0', '1–2', '3–5', 'больше 5'][+b.dataset.ret];
          box.innerHTML = '<p class="muted" style="font-size:13px">Возвратов: <b>' + esc(returns) +
            '</b>. Норма для одного прохода — 0–2. Всё, что больше, — привычка перечитывать.</p>';
          goQuestions();
        }));
      } else {
        goQuestions();
      }

      function goQuestions() {
        const qhost = body.querySelector('[data-q]');
        if (!p.questions.length) {
          resultBox(body, {
            title: 'Готово',
            nums: [{ v: Math.round(wpm), l: 'слов/мин' }],
            msg: esc('Темп: ' + Math.round(wpm) + ' слов/мин. Понимание в тренажёре не проверяется — только скорость и удержание ритма.')
          });
          ctx.complete({ wpm: Math.round(wpm), comp: null, eff: null, seconds: Math.round(sec), returns: returns }, ex, {});
          return;
        }
        askQuestions(qhost, p.questions, (res) => {
          const comp = p.questions.length ? pct(res.score, res.total) : 100;
          const eff = Math.round(wpm * comp / 100);
          const best = A.state.rec.measures.length ? A.state.rec.best : null;
          const nums = [
            { v: Math.round(wpm), l: 'слов/мин' },
            { v: comp + '%', l: 'понимание' }
          ];
          if (p.questions.length) nums.push({ v: eff, l: 'эффективная' });
          let msg = 'Темп: ' + Math.round(wpm) + ' слов/мин. ';
          if (comp >= 70) msg += 'Понимание в норме — темп можно удерживать.';
          else msg += 'Понимание ниже 70%: для этого текста темп стоит снизить.';
          if (returns) msg += ' Возвратов за проход: ' + returns + '.';
          if (mode === 'onepass' && returns && returns !== '0') msg += ' Цель следующего прохода — ноль.';
          resultBox(body, {
            title: 'Готово',
            nums: nums,
            msg: esc(msg)
          });
          ctx.complete({ wpm: Math.round(wpm), comp: comp, eff: eff, seconds: Math.round(sec), returns: returns }, ex, {});
        });
      }
    });

    const marksBtn = body.querySelector('[data-marks]');
    if (marksBtn) {
      const marked = () => String(txt.text).split(/\n+/).filter(Boolean).map(par => {
        const ws = par.trim().split(/\s+/);
        const out = [];
        for (let i = 0; i < ws.length; i++) {
          out.push(esc(ws[i]));
          if ((i + 1) % (p.chunkSize || 2) === 0 && i < ws.length - 1) out.push('<span class="chunk-mark"> / </span>');
        }
        return '<p>' + out.join(' ') + '</p>';
      }).join('');
      let withMarks = true;
      marksBtn.addEventListener('click', () => {
        withMarks = !withMarks;
        textEl.innerHTML = withMarks ? marked() : textParas(txt.text);
        marksBtn.textContent = withMarks ? 'Убрать метки' : 'Вернуть метки';
      });
    }
  }

  /* -------------------------- paced (pacer/rsvp) ---------------------- */
  function runPaced(body, ex, ctx, mode, wordsCount, txt, note) {
    const p = ex.params;
    const wpm = p.wpm || 350;
    const stage = body.querySelector('[data-stage]');
    const frame = body.querySelector('[data-frame]');
    const textEl = body.querySelector('[data-text]');
    const timerEl = body.querySelector('[data-timer]');
    const startBtn = body.querySelector('[data-start]');
    const pauseBtn = body.querySelector('[data-pause]');
    const finBtn = body.querySelector('[data-finish]');
    const progEl = body.querySelector('[data-progress]');
    const qhost = body.querySelector('[data-q]');

    const flat = String(txt.text).split(/\n+/).filter(Boolean)
      .reduce((acc, par) => acc.concat(par.trim().split(/\s+/)), []);
    const total = flat.length;
    const chunk = p.chunk || (mode === 'pacer' ? (wpm < 300 ? 2 : (wpm < 380 ? 3 : 4)) : 1);
    const baseStepMs = chunk / wpm * 60000;

    // Ускорение по градиенту: в начале текста темп равен стартовому,
    // к последнему слову он доходит до ACCEL_TO × стартового.
    // Кнопка включает и выключает режим; темп пересчитывается на каждом шаге.
    const ACCEL_TO = 2.6;
    let accel = false;
    let stepMs = baseStepMs;

    const accelBtn = body.querySelector('[data-accel]');
    const rateHint = body.querySelector('[data-rate-hint]');
    function currentStepMs() {
      if (!accel || mode !== 'rsvp') return baseStepMs;
      const k = total > 1 ? ptr / (total - 1) : 0;          // 0 → начало, 1 → конец
      const speedMul = 1 + (ACCEL_TO - 1) * k;              // насколько быстрее
      return baseStepMs / speedMul;
    }
    function updateHint() {
      if (rateHint && mode === 'rsvp') {
        const eff = Math.round(wpm * (accel ? 1 + (ACCEL_TO - 1) * (total > 1 ? ptr / (total - 1) : 0) : 1));
        rateHint.textContent = accel
          ? 'Темп растёт: ' + wpm + ' → ' + Math.round(wpm * ACCEL_TO) + ' сл/мин, сейчас ≈ ' + eff
          : note;
      }
    }

    let ptr = 0, running = false, done = false, elapsed = 0, startAt = 0;
    let stepper = null, ticker = null, spans = [];

    if (mode === 'pacer') {
      // Собираем слова в группы по chunk и оборачиваем каждую в неделимый блок:
      // иначе четвёрка слов рвётся на переносе строки — три слова справа,
      // одно слева, и подсветка выглядит сломанной.
      let idx = 0;
      const groups = [];
      String(txt.text).split(/\n+/).filter(Boolean).forEach(par => {
        const ws = par.trim().split(/\s+/);
        for (let i = 0; i < ws.length; i += chunk) groups.push(ws.slice(i, i + chunk));
      });
      textEl.innerHTML = groups.map((g, gi) =>
        '<span class="pace-chunk" data-g="' + gi + '">' +
          g.map(w => '<span class="pace-word" data-i="' + (idx++) + '">' + esc(w) + '</span>').join(' ') +
        '</span>').join(' ');
      spans = Array.from(textEl.querySelectorAll('.pace-chunk'));
    }

    function paint() {
      if (mode === 'pacer' && frame) {
        // Подсвечиваем целую группу целиком — она не разрывается по строкам.
        const cur = Math.floor(ptr / chunk);
        spans.forEach((sp, gi) => sp.classList.toggle('on', gi === cur));
        const first = spans[cur];
        if (first) {
          const box = first.getBoundingClientRect();
          const fr = frame.getBoundingClientRect();
          if (box.top < fr.top + 20 || box.bottom > fr.bottom - 20) {
            frame.scrollTop += box.top - fr.top - frame.clientHeight / 2 + box.height / 2;
          }
        }
      } else if (stage) {
        stage.innerHTML = '<div>' + esc(flat[ptr] || '') + '</div><small>' +
          Math.round(ptr / total * 100) + '%</small>';
      }
      if (progEl) progEl.style.width = Math.min(100, ptr / total * 100) + '%';
      updateHint();
    }

    function step() {
      ptr += chunk;
      if (ptr >= total) { finish(); return; }
      paint();
      // Пересобираем интервал под новый темп: в режиме ускорения он меняется.
      if (accel && mode === 'rsvp' && running) {
        clearInterval(stepper);
        stepMs = currentStepMs();
        stepper = setInterval(step, stepMs);
        timers.push(stepper);
      }
    }

    function startClock() {
      startAt = performance.now() - elapsed * 1000;
      ticker = setInterval(() => {
        elapsed = (performance.now() - startAt) / 1000;
        timerEl.textContent = fmtTime(elapsed);
      }, 200);
      timers.push(ticker);
      stepMs = currentStepMs();
      clearInterval(stepper);
      stepper = setInterval(step, stepMs);
      timers.push(stepper);
    }
    function stopClock() {
      clearInterval(ticker); clearInterval(stepper);
      ticker = stepper = null;
    }

    if (accelBtn) accelBtn.addEventListener('click', () => {
      accel = !accel;
      accelBtn.textContent = accel ? 'Ускорение: вкл' : 'Ускорение';
      accelBtn.classList.toggle('btn-primary', accel);
      accelBtn.classList.toggle('btn-ghost', !accel);
      updateHint();
      if (running) {
        clearInterval(stepper);
        stepMs = currentStepMs();
        stepper = setInterval(step, stepMs);
        timers.push(stepper);
      }
    });

    function start() {
      if (done || running) return;
      running = true;
      A.wake.request();
      startBtn.disabled = true;
      pauseBtn.disabled = false;
      if (finBtn) finBtn.disabled = false;
      pauseBtn.textContent = 'Пауза';
      // Первое слово показываем сразу: иначе текст начинается со второго,
      // и начало фразы теряется.
      paint();
      startClock();
    }

    function pause() {
      if (!running) return;
      running = false;
      stopClock();
      A.wake.release();
      pauseBtn.textContent = 'Продолжить';
      pauseBtn.dataset.resume = '1';
    }

    // «Готово» — остановиться, когда дочитали: раньше выйти из RSVP/блоков
    // можно было только дождавшись конца текста.
    if (finBtn) finBtn.addEventListener('click', () => { if (!done) finish(true); });

    function finish(early) {
      if (done) return;
      done = true;
      running = false;
      stopClock();
      A.wake.release();
      startBtn.disabled = true;
      pauseBtn.disabled = true;
      if (finBtn) finBtn.disabled = true;
      if (mode === 'pacer') {
        spans.forEach(sp => sp.classList.remove('on'));
        if (frame) frame.scrollTop = 0;
      } else if (stage) {
        stage.innerHTML = '<small>Готово. Ответьте на вопросы.</small>';
      }
      timerEl.textContent = fmtTime(elapsed);
      // При досрочной остановке считаем только реально показанные слова,
      // иначе темп получается завышенным.
      const shownWords = early ? Math.min(total, ptr + chunk) : total;
      const realWpm = Math.round(shownWords / Math.max(0.05, elapsed / 60));
      askQuestions(qhost, p.questions, (res) => {
        const comp = p.questions.length ? pct(res.score, res.total) : 100;
        const eff = Math.round(realWpm * comp / 100);
        const box = resultBox(body, {
          title: 'Тренажёр пройден',
          nums: [
            { v: realWpm, l: 'фактический темп' },
            { v: wpm, l: 'целевой темп' },
            { v: comp + '%', l: 'понимание' }
          ],
          msg: esc(comp >= 70
            ? 'Понимание держится. Темп чуть выше привычного — это и есть тренировка.'
            : 'Понимание просело. На следующем проходе снизьте темп или прочитайте текст обычным способом.')
        });
        // Кнопка «Повторить» прямо в результате: раньше после текста оставалась
        // только «Заново» в панели сверху, и её приходилось искать.
        const again = document.createElement('div');
        again.style.cssText = 'margin-top:14px;display:flex;gap:10px;flex-wrap:wrap';
        again.innerHTML = '<button class="btn btn-primary btn-sm" data-again>↺ Повторить</button>';
        box.appendChild(again);
        again.querySelector('[data-again]').addEventListener('click', () => {
          stopClock();
          A.wake.release();
          body.innerHTML = '';
          reader(body, ex, ctx);
        });
        ctx.complete({ wpm: realWpm, comp: comp, eff: eff, seconds: Math.round(elapsed) }, ex, {});
      });
    }

    startBtn.addEventListener('click', start);
    pauseBtn.addEventListener('click', () => {
      if (pauseBtn.dataset.resume) {
        pauseBtn.dataset.resume = '';
        pauseBtn.textContent = 'Пауза';
        running = true;
        A.wake.request();
        startClock();
      } else pause();
    });
    const restartBtn = body.querySelector('[data-restart]');
    if (restartBtn) restartBtn.addEventListener('click', () => {
      stopClock();
      A.wake.release();
      body.innerHTML = '';
      reader(body, ex, ctx);
    });
  }

  /* ----------------------------- timed read --------------------------- */
  function timedread(body, ex, ctx) {
    const p = ex.params;
    const source = p.text || ((A.COURSE.texts[p.textKey] || {}).text || '');
    const txt = { text: source, title: p.title || 'Текст' };
    const limit = p.seconds || 60;
    const words = wc(txt.text);
    const qs = [];

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт · ' + limit + ' с</button>' +
        '<button class="btn btn-ghost" data-finish disabled>Готово</button>' +
        '<button class="btn btn-ghost" data-restart>Заново</button>' +
        // «Далее» в панели управления: после успешного чтения сразу на следующий уровень.
        (ctx.next ? '<button class="btn btn-primary" data-next disabled>Далее →</button>' : '') +
        '<div class="timer" data-timer>' + fmtTime(limit) + '</div>' +
        '<span class="muted" data-hint>Прочитайте текст за ' + limit + ' секунд. Нажмите «Готово», когда дочитаете.</span>' +
      '</div>' +
      '<div class="reader-frame" data-frame><div class="reader-text" data-text>' + textParas(txt.text) + '</div></div>' +
      '<div data-q></div>';

    const frame = body.querySelector('[data-frame]');
    const textEl = body.querySelector('[data-text]');
    const timerEl = body.querySelector('[data-timer]');
    const startBtn = body.querySelector('[data-start]');
    const finBtn = body.querySelector('[data-finish]');
    const restartBtn = body.querySelector('[data-restart]');
    const nextBtn = body.querySelector('[data-next]');
    let t0 = 0, tick = null, finished = false, lastBeep = 99;

    function retryTimed() {
      clearInterval(tick);
      A.wake.release();
      body.innerHTML = '';
      timedread(body, ex, ctx);
    }
    if (nextBtn) nextBtn.addEventListener('click', () => {
      if (!ctx.next || nextBtn.disabled) return;
      clearInterval(tick);
      A.wake.release();
      ctx.next();
    });

    restartBtn.addEventListener('click', () => {
      clearInterval(tick);
      A.wake.release();
      body.innerHTML = '';
      timedread(body, ex, ctx);
    });

    // Остановиться можно самому, как только дочитали: иначе кнопка «Старт»
    // гасла и оставалось только ждать нуля.
    finBtn.addEventListener('click', () => { if (!finished) finish(false); });

    startBtn.addEventListener('click', () => {
      t0 = performance.now();
      finished = false;
      A.wake.request();
      startBtn.disabled = true;
      finBtn.disabled = false;
      frame.scrollTop = 0;
      timerEl.classList.remove('danger');
      tick = every(() => {
        const left = Math.max(0, limit - (performance.now() - t0) / 1000);
        timerEl.textContent = fmtTime(left);
        timerEl.classList.toggle('danger', left < 11);
        tickDanger(timerEl, left);
        if (left <= 0) finish(true);
      }, 100);
      timers.push(tick);
    });

    function finish(timeout) {
      if (finished) return;
      finished = true;
      clearInterval(tick);
      A.wake.release();
      const sec = Math.min(limit, (performance.now() - t0) / 1000);
      timerEl.classList.remove('danger');
      timerEl.textContent = fmtTime(Math.max(0, limit - sec));
      textEl.classList.add('hidden');
      startBtn.disabled = true;
      finBtn.disabled = true;
      const qhost = body.querySelector('[data-q]');

      if (timeout) {
        const tbox = resultBox(body, {
          tone: 'lose',
          title: 'Время вышло',
          nums: [{ v: limit + ' с', l: 'лимит' }, { v: Math.round(words / (sec / 60)), l: 'темп' }],
          msg: 'Не успели дочитать — попробуйте ещё раз или отключите ускорение.'
        });
        resultActions(tbox, retryTimed);
        ctx.complete({ wpm: Math.round(words / (sec / 60)), comp: 0, pass: false, timeout: true, seconds: Math.round(sec) }, ex, {});
        return;
      }

      const wpm = Math.round(words / (sec / 60));
      // Защита от накрутки: нажать «Готово» через секунду и получить 9000 слов/мин
      // нельзя — результат ниже предела считается нечестным и не засчитывается.
      const honest = sec >= Math.min(limit * 0.35, 12);
      if (!honest) {
        const tbox = resultBox(body, {
          tone: 'lose',
          title: 'Слишком быстро для честного замера',
          nums: [{ v: Math.round(sec) + ' с', l: 'время' }, { v: words, l: 'слов в тексте' }],
          msg: 'Прочитайте текст полностью и только потом нажимайте «Готово». ' +
               'Результат не записан, попробуйте снова.'
        });
        resultActions(tbox, retryTimed);
        ctx.complete({ wpm: wpm, comp: null, pass: false, tooFast: true, seconds: Math.round(sec) }, ex, {});
        return;
      }
      const box = resultBox(body, {
        tone: 'win',
        title: 'Успели прочитать',
        nums: [
          { v: wpm, l: 'слов/мин' },
          { v: Math.round(sec) + ' с', l: 'потрачено' },
          { v: (limit - sec).toFixed(1) + ' с', l: 'запас' }
        ],
        msg: heapLeft(limit - sec) + ' В следующий раз лимит будет меньше — так растёт темп.'
      });
      // Успех: «Повторить» и «Далее» в результате + активная «Далее» в панели.
      const onNext = ctx.next ? () => { ctx.next(); } : null;
      resultActions(box, retryTimed, onNext);
      if (nextBtn) nextBtn.disabled = false;
      ctx.complete({ wpm: wpm, comp: null, pass: true, seconds: Math.round(sec) }, ex, {});
    }

    /* Понятная фраза вместо «прочитан до нуля»: таймер останавливается,
       когда нажали «Готово», поэтому «до нуля» противоречило запасу. */
    function heapLeft(left) {
      if (left >= 10) return 'Вы дочитали раньше срока — осталось ' + Math.round(left) + ' с.';
      if (left >= 1) return 'Вы уложились почти впритык, запас ' + left.toFixed(1) + ' с.';
      return 'Вы дочитали ровно к концу времени.';
    }
  }

  /* Случайный текст без повторов: идём по очереди, чтобы один и тот же
     текст не выпадал несколько раз подряд. */
  function pickRandomText() {
    const keys = Object.keys(A.COURSE.texts).filter(k => {
      const n = wc(A.COURSE.texts[k].text);
      return k.indexOf('kid_') !== 0 && n >= 120 && n <= 520;
    });
    if (!keys.length) return A.COURSE.texts.attention;
    const st = A.state;
    if (!st.textQueue) st.textQueue = {};
    let q = Array.isArray(st.textQueue.rand) ? st.textQueue.rand.filter(k => keys.indexOf(k) >= 0) : [];
    if (!q.length) {
      q = keys.slice();
      for (let i = q.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [q[i], q[j]] = [q[j], q[i]];
      }
    }
    const k = q.shift();
    st.textQueue.rand = q;
    try { A.save(); } catch (e) { /* noop */ }
    return A.COURSE.texts[k] || A.COURSE.texts.attention;
  }

  /* --------------------------- маска (антирегрессия) ------------------ */
  /* Показываем одну строку-окно: текст плавно едет вверх, прочитанное уходит
     под маску. Раньше был затемняющий градиент по всему тексту — читалось
     как «полоска посередине», а не как движение строки. */
  function mask(body, ex, ctx) {
    const p = ex.params;
    const txt = p.text ? { text: p.text } : (p.randomText ? pickRandomText() : A.COURSE.texts[p.textKey]);
    const limit = p.seconds || 60;
    const words = wc(txt.text);
    const lines = linesOf(txt.text);

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт · ' + limit + ' с</button>' +
        '<button class="btn btn-ghost" data-finish disabled>Стоп</button>' +
        '<button class="btn btn-ghost" data-restart>Заново</button>' +
        '<div class="timer" data-timer>' + fmtTime(limit) + '</div>' +
        '<span class="muted">Строка едет вверх. Вернуться к прочитанному нельзя.</span>' +
      '</div>' +
      '<div class="mask-window" data-frame>' +
        '<div class="mask-track" data-track>' +
          lines.map(l => '<div class="mask-line">' + esc(l) + '</div>').join('') +
        '</div>' +
        '<div class="mask-guide"></div>' +
      '</div>' +
      '<div data-res></div>';

    const frame = body.querySelector('[data-frame]');
    const track = body.querySelector('[data-track]');
    const timerEl = body.querySelector('[data-timer]');
    const startBtn = body.querySelector('[data-start]');
    const finBtn = body.querySelector('[data-finish]');
    const restartBtn = body.querySelector('[data-restart]');
    let raf = null, t0 = 0, done = false, lastBeep = 99;

    restartBtn.addEventListener('click', () => {
      if (raf) cancelAnimationFrame(raf);
      A.wake.release();
      body.innerHTML = '';
      mask(body, ex, ctx);
    });

    // Дочитали раньше таймера — останавливаем сами, а не ждём нуля.
    finBtn.addEventListener('click', () => { if (!done) finish(); });

    function finish() {
      if (done) return;
      done = true;
      if (raf) cancelAnimationFrame(raf);
      A.wake.release();
      startBtn.disabled = true;
      finBtn.disabled = true;
      timerEl.classList.remove('danger');
      const sec = t0 ? Math.min(limit, (performance.now() - t0) / 1000) : limit;
      const wpm = Math.round(words / (Math.max(1, sec) / 60));
      // Та же защита, что в «Успей прочитать»: мгновенное «Готово» — не результат.
      const honest = sec >= Math.min(limit * 0.35, 12);
      resultBox(body.querySelector('[data-res]'), {
        tone: honest ? 'win' : 'lose',
        title: honest ? 'Прочитано без возвратов' : 'Слишком быстро для честного замера',
        nums: [{ v: wpm, l: 'слов/мин' }, { v: Math.round(sec) + ' с', l: 'время' }],
        msg: honest
          ? 'Маска не позволяла вернуться — значит, текст прочитан один раз. Это и есть навык.'
          : 'Дочитайте текст полностью, потом нажимайте «Стоп». Результат не записан.'
      });
      ctx.complete({ wpm: wpm, comp: null, pass: honest, tooFast: !honest, seconds: Math.round(sec) }, ex, {});
    }

    startBtn.addEventListener('click', () => {
      t0 = performance.now();
      done = false;
      A.wake.request();
      startBtn.disabled = true;
      finBtn.disabled = false;
      frame.scrollTop = 0;
      track.style.transform = 'translateY(0)';
      timerEl.classList.remove('danger');
      const firstLine = track.firstElementChild;
      const lineH = firstLine ? firstLine.getBoundingClientRect().height : 46;
      // Строки сменяются шагом — на высоту строки. При плавном движении
      // на середине всегда видны части двух строк, а нужна ровно одна.
      const perLine = limit / Math.max(1, lines.length);
      let shown = -1;
      const loop = () => {
        if (done) return;
        const elapsed = (performance.now() - t0) / 1000;
        const left = Math.max(0, limit - elapsed);
        timerEl.textContent = fmtTime(left);
        // В «Чтении с маской» на последних секундах таймер НЕ краснеет и НЕ тикает
        // (просьба владельца): здесь важно только «без возвратов», без давления таймера.
        const idx = Math.min(lines.length - 1, Math.floor(elapsed / perLine));
        if (idx !== shown) {
          shown = idx;
          track.style.transform = 'translateY(' + (-idx * lineH) + 'px)';
        }
        if (left <= 0) { finish(); return; }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
  }

  /* Разбивает текст на строки примерно по 42 символа — для оконного чтения. */
  function linesOf(text) {
    const out = [];
    String(text).split(/\n+/).filter(Boolean).forEach(par => {
      const ws = par.trim().split(/\s+/);
      let line = '';
      ws.forEach(w => {
        if ((line + ' ' + w).trim().length > 42 && line) { out.push(line.trim()); line = w; }
        else line = (line + ' ' + w).trim();
      });
      if (line) out.push(line.trim());
    });
    return out;
  }

  /* ------------------------- лишнее предложение ----------------------- */
  function odd(body, ex, ctx) {
    const p = ex.params;
    const txt = p.randomText ? pickRandomText() : A.COURSE.texts[p.textKey];
    const others = Object.keys(A.COURSE.texts).filter(k => A.COURSE.texts[k].text !== txt.text);
    const other = A.COURSE.texts[others[Math.floor(Math.random() * others.length)]];
    const sents = (String(txt.text).match(/[^.!?]+[.!?]+/g) || [txt.text]).map(s => s.trim()).filter(Boolean);
    const picked = sents.slice(0, 6);
    const alienPool = (String(other.text).match(/[^.!?]+[.!?]+/g) || []).map(s => s.trim());
    const alien = alienPool[Math.floor(Math.random() * alienPool.length)] || 'Это предложение не относится к тексту.';
    const pos = Math.floor(Math.random() * (picked.length + 1));
    const list = picked.slice();
    list.splice(pos, 0, alien);

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<div class="timer" data-timer>00:00</div>' +
        '<button class="btn btn-ghost btn-sm" data-giveup disabled>Сдаться</button>' +
        '<span class="muted" data-hint>Нажмите «Старт», затем найдите предложение, которое не относится к тексту.</span>' +
      '</div>' +
      '<div class="panel panel-pad odd-list" data-list>' +
        list.map((s, i) => '<p class="odd-sent" data-i="' + i + '">' + esc(s) + '</p>').join('') +
      '</div>' +
      '<div data-res></div>';

    // Раньше таймер и клики работали сразу при открытии — упражнение «начиналось само».
    // Теперь до нажатия «Старт» идёт 00:00, предложения не выбираются, «Сдаться» disabled.
    const startBtn = body.querySelector('[data-start]');
    let t0 = 0;
    let done = false, wrong = 0, started = false, tick = null;

    startBtn.addEventListener('click', () => {
      if (started || done) return;
      started = true;
      t0 = performance.now();
      startBtn.disabled = true;
      giveUp.disabled = false;
      clearInterval(tick);
      tick = every(() => { const el = body.querySelector('[data-timer]'); if (el) el.textContent = fmtTime((performance.now() - t0) / 1000); }, 200);
    });

    // Выход без ответа: иначе таймер идёт бесконечно и упражнение нельзя закончить.
    const giveUp = body.querySelector('[data-giveup]');
    if (giveUp) giveUp.addEventListener('click', () => {
      if (done || !started) return;
      done = true;
      clearInterval(tick);
      startBtn.disabled = true;
      const sec = (performance.now() - t0) / 1000;
      const correct = body.querySelector('.odd-sent[data-i="' + pos + '"]');
      if (correct) correct.classList.add('ok');
      resultBox(body.querySelector('[data-res]'), {
        tone: 'lose',
        title: 'Не нашли лишнее',
        nums: [{ v: sec.toFixed(1) + ' с', l: 'время' }, { v: wrong, l: 'промахов' }],
        msg: 'Лишнее предложение подсвечено зелёным. В следующий раз читайте по смыслу: ' +
          'чужое предложение обычно не связано с предыдущим.'
      });
      ctx.complete({ seconds: +sec.toFixed(1), errors: wrong, pass: false, gaveUp: true }, ex, {});
    });

    body.querySelectorAll('.odd-sent').forEach(el => el.addEventListener('click', () => {
      if (done || !started) return;
      const i = +el.dataset.i;
      if (i === pos) {
        done = true;
        clearInterval(tick);
        startBtn.disabled = true;
        el.classList.add('ok');
        const sec = (performance.now() - t0) / 1000;
        resultBox(body.querySelector('[data-res]'), {
          tone: 'win',
          title: 'Нашли лишнее',
          nums: [{ v: sec.toFixed(1) + ' с', l: 'время' }, { v: wrong, l: 'промахов' }],
          msg: 'Чужое предложение выбивается по смыслу. Такой навык помогает быстро отбрасывать лишнее при чтении.'
        });
        ctx.complete({ seconds: +sec.toFixed(1), errors: wrong, pass: true }, ex, {});
      } else {
        wrong++;
        el.classList.add('bad');
        setTimeout(() => el.classList.remove('bad'), 500);
      }
    }));
  }

  /* --------------------------- порядок частей ------------------------- */
  function order(body, ex, ctx) {
    const p = ex.params;
    const txt = p.randomText ? pickRandomText() : A.COURSE.texts[p.textKey];
    const sents = (String(txt.text).match(/[^.!?]+[.!?]+/g) || [txt.text]).map(s => s.trim()).filter(Boolean);
    const parts = [];
    const per = Math.max(1, Math.ceil(sents.length / 4));
    for (let i = 0; i < sents.length; i += per) parts.push(sents.slice(i, i + per).join(' '));
    const correct = parts.slice(0, 4);
    const shuffled = correct.map((s, i) => ({ s: s, i: i })).sort(() => Math.random() - 0.5);

    body.innerHTML =
      '<div class="reader-controls"><span class="muted">Соберите части текста в правильном порядке.</span></div>' +
      '<div class="panel panel-pad" data-parts>' +
        shuffled.map((o, k) => '<button class="order-item" data-k="' + k + '" data-i="' + o.i + '">' + esc(o.s) + '</button>').join('') +
      '</div>' +
      '<div class="panel panel-pad" style="margin-top:10px"><b style="font-size:13px">Ваш порядок</b><div data-picked style="margin-top:6px"></div></div>' +
      '<div data-res></div>';

    const picked = [];
    const host = body.querySelector('[data-picked]');
    body.querySelectorAll('.order-item').forEach(btn => btn.addEventListener('click', () => {
      if (btn.disabled) return;
      btn.disabled = true;
      btn.classList.add('used');
      picked.push(+btn.dataset.i);
      host.innerHTML = picked.map((i, n) => '<span class="order-chip">' + (n + 1) + '</span>').join('');
      if (picked.length === correct.length) {
        const ok = picked.every((v, i) => v === i);
        resultBox(body.querySelector('[data-res]'), {
          tone: ok ? 'win' : '',
          title: ok ? 'Порядок верный' : 'Порядок другой',
          nums: [{ v: correct.length, l: 'частей' }],
          msg: ok ? 'Структура текста собрана правильно.' : 'Попробуйте ещё раз: части идут по смыслу, от общего к частному.'
        });
        ctx.complete({ seconds: 0, pass: ok }, ex, {});
      }
    }));
  }

  /* --------------------------- счётчик возвратов ---------------------- */
  function tally(body, ex, ctx) {
    const p = ex.params;
    const txt = p.randomText ? pickRandomText() : A.COURSE.texts[p.textKey];
    const words = wc(txt.text);

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-finish disabled>Готово</button>' +
        '<button class="btn btn-ghost btn-sm" data-restart>Заново</button>' +
        '<div class="timer" data-timer>00:00</div>' +
      '</div>' +
      '<div class="reader-frame" data-frame><div class="reader-text" data-text>' + textParas(txt.text) + '</div></div>' +
      '<div class="tally-bar"><button class="btn btn-ghost" data-ret>Я вернулся назад · <b data-n>0</b></button>' +
        '<span class="muted" style="font-size:12.5px">Каждый возврат — плюс один. Цель: ноль.</span></div>' +
      '<div data-res></div>';

    let t0 = 0, tick = null, returns = 0, started = false, done = false;
    const nEl = body.querySelector('[data-n]');
    const startBtn = body.querySelector('[data-start]');
    const finBtn = body.querySelector('[data-finish]');

    startBtn.addEventListener('click', () => {
      started = true; returns = 0; done = false;
      nEl.textContent = '0';
      t0 = performance.now();
      startBtn.disabled = true; finBtn.disabled = false;
      A.wake.request();
      tick = every(() => { body.querySelector('[data-timer]').textContent = fmtTime((performance.now() - t0) / 1000); }, 200);
      timers.push(tick);
    });

    body.querySelector('[data-ret]').addEventListener('click', () => {
      if (!started || done) return;
      returns++;
      nEl.textContent = returns;
    });

    body.querySelector('[data-restart]').addEventListener('click', () => {
      clearInterval(tick); A.wake.release(); body.innerHTML = ''; tally(body, ex, ctx);
    });

    finBtn.addEventListener('click', () => {
      if (!started || done) return;
      done = true;
      clearInterval(tick);
      A.wake.release();
      const sec = Math.max(1, (performance.now() - t0) / 1000);
      const wpm = Math.round(words / (sec / 60));
      body.querySelector('[data-text]').classList.add('hidden');
      resultBox(body.querySelector('[data-res]'), {
        tone: returns === 0 ? 'win' : '',
        title: returns === 0 ? 'Без возвратов' : 'Возвраты есть',
        nums: [
          { v: wpm, l: 'слов/мин' },
          { v: returns, l: 'возвратов' },
          { v: sec.toFixed(0) + ' с', l: 'время' }
        ],
        msg: returns === 0 ? 'Один проход, ноль возвратов — именно так читают быстро.' : 'Возвраты — привычка. В следующий раз попробуйте дочитать до конца, даже если смысл ускользает.'
      });
      ctx.complete({ wpm: wpm, returns: returns, pass: returns === 0, seconds: Math.round(sec) }, ex, {});
    });
  }

  /* ------------------------------ schulte ----------------------------- */
  function schulte(body, ex, ctx) {
    const p = ex.params;
    const n = p.size || 5;
    const total = n * n;
    const rounds = p.rounds || 1;
    const target = p.targetSec || 60;
    const limit = p.countdown || 0;

    body.innerHTML =
      // Кнопка «Старт» — в панели управления сверху (её переносим в закреплённый блок).
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-go>Старт</button>' +
        '<span class="muted">Найдите числа от 1 до ' + total + ' по порядку — на время.</span>' +
      '</div>' +
      '<div class="schulte-wrap">' +
        '<div><div class="schulte" data-grid style="grid-template-columns:repeat(' + n + ',1fr)"></div></div>' +
        '<div class="schulte-side">' +
          '<div class="lbl">Раунд</div><div class="big" data-round>1 / ' + rounds + '</div>' +
          '<div class="lbl" style="margin-top:14px">' + (limit ? 'Осталось' : 'Время') + '</div>' +
          '<div class="big" data-time>' + (limit ? fmtTime(limit) : '00:00') + '</div>' +
          '<div class="lbl" style="margin-top:14px">Лучший</div><div class="big" data-best>—</div>' +
          '<div class="schulte-next">Ищите: <b data-next>1</b></div>' +
          '<button class="btn btn-ghost btn-sm" data-stop disabled style="margin-top:12px">Стоп</button>' +
          '<p class="muted" style="font-size:12.5px;margin-top:14px">Держите взгляд в центре. Голову не поворачивайте.</p>' +
        '</div>' +
      '</div>' +
      '<div data-msg></div>';

    const grid = body.querySelector('[data-grid]');
    const roundEl = body.querySelector('[data-round]');
    const timeEl = body.querySelector('[data-time]');
    const bestEl = body.querySelector('[data-best]');
    const nextEl = body.querySelector('[data-next]');
    const stopBtn = body.querySelector('[data-stop]');
    const msg = body.querySelector('[data-msg]');
    const goBtn = body.querySelector('[data-go]');

    let round = 1, next = 1, t0 = 0, tick = null, times = [], errors = 0, started = false;

    function build() {
      const nums = Array.from({ length: total }, (_, i) => i + 1);
      for (let i = nums.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [nums[i], nums[j]] = [nums[j], nums[i]];
      }
      grid.innerHTML = nums.map(v => '<button data-v="' + v + '">' + v + '</button>').join('');
    }

    function startRound() {
      next = 1; errors = 0; started = true;
      A.wake.request();
      build();
      nextEl.textContent = '1';
      roundEl.textContent = round + ' / ' + rounds;
      if (goBtn) goBtn.disabled = true;
      if (stopBtn) stopBtn.disabled = false;
      t0 = performance.now();
      clearInterval(tick);
      timeEl.classList.remove('danger');
      tick = every(() => {
        if (limit) {
          const left = Math.max(0, limit - (performance.now() - t0) / 1000);
          timeEl.textContent = fmtTime(left);
          timeEl.classList.toggle('danger', left < 11);
          tickDanger(timeEl, left);
          if (left <= 0 && started) finishAll(limit, true);
        } else {
          timeEl.textContent = fmtTime((performance.now() - t0) / 1000);
        }
      }, 200);
      timers.push(tick);
    }

    // Остановка раунда: время замирает, найденные числа остаются отмеченными.
    if (stopBtn) stopBtn.addEventListener('click', () => {
      if (!started) return;
      clearInterval(tick);
      A.wake.release();
      started = false;
      stopBtn.disabled = true;
      timeEl.classList.remove('danger');
      msg.innerHTML = '<div class="callout"><b>Остановлено</b>Найдено ' + Math.min(total, next - 1) +
        ' из ' + total + ' чисел за ' + fmtTime((performance.now() - t0) / 1000) + '. ' +
        'Нажмите «Заново», чтобы начать раунд снова.</div>';
      if (goBtn) { goBtn.disabled = false; goBtn.textContent = 'Заново'; }
    });

    grid.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !started) return;
      const v = +b.dataset.v;
      if (v === next) {
        b.classList.add('hit');
        b.disabled = true;
        next++;
        nextEl.textContent = next > total ? '✓' : next;
        if (next > total) {
          const sec = (performance.now() - t0) / 1000;
          times.push(sec);
          clearInterval(tick);
          b.classList.remove('hit');
          if (round < rounds) {
            round++;
            msg.innerHTML = '<div class="result"><h4>Раунд ' + (round - 1) + ': ' + sec.toFixed(1) + ' с</h4>' +
              '<div class="msg">Отдохните 5 секунд и нажмите «Следующий раунд».</div></div>';
            if (goBtn) { goBtn.disabled = false; goBtn.textContent = 'Следующий раунд'; }
            started = false;
          } else {
            finishAll(sec);
          }
        }
      } else {
        errors++;
        b.classList.add('miss');
        setTimeout(() => b.classList.remove('miss'), 320);
      }
    });

    function finishAll(lastSec, timeout) {
      started = false;
      A.wake.release();
      clearInterval(tick);
      if (goBtn) goBtn.disabled = true;
      timeEl.classList.remove('danger');
      if (timeout) {
        bestEl.textContent = limit + ' с';
        const tbox = resultBox(body, {
          tone: 'lose',
          title: 'Время вышло',
          nums: [{ v: limit + ' с', l: 'лимит' }, { v: errors, l: 'ошибок' }],
          msg: 'Не успели найти все числа. Попробуйте ещё раз или начните с уровня проще.'
        });
        resultActions(tbox, () => { body.innerHTML = ''; schulte(body, ex, ctx); });
        ctx.complete({ seconds: limit, errors: errors, valid: false, timeout: true }, ex, {});
        msg.innerHTML = '';
        return;
      }
      const best = Math.min.apply(null, times);
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      const valid = best >= 2; // защита от случайных/автоматических кликов
      const prev = A.state.rec.schulte[n];
      if (valid && (!prev || best < prev)) A.state.rec.schulte[n] = best;
      bestEl.textContent = best.toFixed(1) + ' с';
      const box = resultBox(body, {
        tone: best <= target && valid ? 'win' : '',
        title: !valid ? 'Слишком быстро для честного прохода'
          : (best <= target ? 'Быстрее норматива' : 'Раунд завершён'),
        nums: [
          { v: best.toFixed(1) + ' с', l: 'лучший раунд' },
          { v: avg.toFixed(1) + ' с', l: 'среднее' },
          { v: errors, l: 'ошибок' }
        ],
        msg: !valid
          ? 'Результат не записан. Нажимайте числа руками и ищите их взглядом — упражнение работает только так.'
          : ('Норматив для новичка — ' + target + ' секунд. ' +
            (prev ? 'Ваш прежний рекорд: ' + prev.toFixed(1) + ' с.' : 'Это первый результат, он уже записан.'))
      });
      // Зачёт уровня: честный результат и время в пределах норматива.
      // Тогда после результата показываем «Далее →» (как у других тренажёров).
      const passedSchulte = valid && +best.toFixed(1) <= target;
      resultActions(box, () => { body.innerHTML = ''; schulte(body, ex, ctx); },
        (passedSchulte && ctx.next) ? ctx.next : null);
      ctx.complete({ seconds: +best.toFixed(1), errors: errors, valid: valid }, ex, {});
      msg.innerHTML = '';
    }

    msg.innerHTML = '<div class="callout"><b>Готовы?</b> Нажмите «Старт», чтобы начать раунд: числа от 1 до ' + total + ' по порядку.</div>';
    if (goBtn) goBtn.addEventListener('click', () => { msg.innerHTML = ''; startRound(); });
  }

  /* ------------------------------- rings ------------------------------ */
  /* «Вращающиеся кольца» — идея из короткого ролика: числа от 1 до 40
     разбросаны по концентрическим кольцам, кольца крутятся с разной
     скоростью и в разные стороны (на поздних уровнях ещё и меняют
     направление). Надо нажимать числа по порядку, держа взгляд в центре.
     Тренирует концентрацию, рабочую память и гибкость — всё сразу. */
  const DEFAULT_RINGS_40 = [
    { count: 6, period: 32, dir: 1 },
    { count: 10, period: 38, dir: -1 },
    { count: 12, period: 44, dir: 1 },
    { count: 12, period: 50, dir: -1 }
  ];

  function rings(body, ex, ctx) {
    const p = ex.params || {};
    const total = p.total || 40;
    const ringDefs = (p.rings && p.rings.length) ? p.rings : DEFAULT_RINGS_40;
    const limit = p.countdown || p.targetSec || 60;
    const dirEvery = p.dirEvery || 0;

    // Количество чисел на кольцах подгоняем под total (последнее забирает остаток).
    const counts = ringDefs.map(d => Math.max(1, d.count || 1));
    let sum = counts.reduce((a, b) => a + b, 0);
    if (sum < total) counts[counts.length - 1] += total - sum;
    while (sum > total && counts[counts.length - 1] > 1) { counts[counts.length - 1]--; sum--; }

    const nRings = ringDefs.length;
    // Радиусы в ПРОЦЕНТАХ от ширины сцены: от внутреннего кольца к внешнему.
    // 44% максимум, чтобы крайние кнопки не выходили за сцену.
    const radii = ringDefs.map((_, i) => 44 * (i + 1) / nRings);

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-stop disabled>Стоп</button>' +
        '<div class="timer" data-timer>' + fmtTime(limit) + '</div>' +
        '<span class="muted">Числа кружатся на кольцах. Ищите: <b data-next>1</b></span>' +
      '</div>' +
      '<div class="rings-box">' +
        '<div class="rings-stage" data-stage>' +
          ringDefs.map((_, i) => '<div class="rings-ring" data-ring="' + i + '"></div>').join('') +
        '</div>' +
        '<div class="rings-meta">' +
          '<span>Найдено: <b data-found>0 / ' + total + '</b></span>' +
          '<span>Ошибок: <b data-err>0</b></span>' +
        '</div>' +
      '</div>' +
      '<div data-msg></div>';

    const stage = body.querySelector('[data-stage]');
    const ringsEls = Array.from(stage.querySelectorAll('.rings-ring'));
    const startBtn = body.querySelector('[data-start]');
    const stopBtn = body.querySelector('[data-stop]');
    const timeEl = body.querySelector('[data-timer]');
    const nextEl = body.querySelector('[data-next]');
    const foundEl = body.querySelector('[data-found]');
    const errEl = body.querySelector('[data-err]');
    const msg = body.querySelector('[data-msg]');

    let next = 1, errors = 0, started = false, t0 = 0, tick = null;
    let raf = null, lastFrame = 0, flipIndex = 0;
    let angles = [], dirs = [], speeds = [], ringBtns = [];

    function build() {
      const nums = Array.from({ length: total }, (_, i) => i + 1);
      for (let i = nums.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [nums[i], nums[j]] = [nums[j], nums[i]];
      }
      let k = 0;
      ringBtns = [];
      ringsEls.forEach((ringEl, ri) => {
        const count = Math.min(counts[ri], total - k);
        const r = radii[ri];
        const offset = Math.random() * 360;
        ringEl.innerHTML = '';
        const arr = [];
        for (let i = 0; i < count; i++) {
          const num = nums[k++];
          const rad = (offset + (360 / count) * i) * Math.PI / 180;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ring-num';
          b.dataset.v = num;
          b.textContent = num;
          b.style.left = (50 + r * Math.cos(rad)).toFixed(2) + '%';
          b.style.top = (50 + r * Math.sin(rad)).toFixed(2) + '%';
          ringEl.appendChild(b);
          arr.push(b);
        }
        ringBtns[ri] = arr;
      });
    }

    // Кольцо вращается целиком, а числа внутри — контр-вращением,
    // чтобы оставаться прямыми (как в ролике).
    function applyAngles() {
      for (let i = 0; i < ringsEls.length; i++) {
        ringsEls[i].style.transform = 'rotate(' + angles[i].toFixed(1) + 'deg)';
        const arr = ringBtns[i] || [];
        for (let k = 0; k < arr.length; k++) {
          arr[k].style.transform = 'translate(-50%,-50%) rotate(' + (-angles[i]).toFixed(1) + 'deg)';
        }
      }
    }

    function frame(now) {
      if (!started) { raf = null; return; }
      if (!body.isConnected) { started = false; raf = null; return; }
      const dt = Math.min(0.1, (now - lastFrame) / 1000);
      lastFrame = now;
      const elapsed = (now - t0) / 1000;
      // На поздних уровнях направление колец периодически меняется.
      if (dirEvery > 0) {
        const idx = Math.floor(elapsed / dirEvery);
        if (idx !== flipIndex) {
          flipIndex = idx;
          for (let i = 0; i < dirs.length; i++) dirs[i] = -dirs[i];
        }
      }
      for (let i = 0; i < ringsEls.length; i++) {
        angles[i] += dirs[i] * speeds[i] * dt;
      }
      applyAngles();
      raf = requestAnimationFrame(frame);
    }

    function startRound() {
      if (started) return;
      next = 1; errors = 0; started = true;
      A.wake.request();
      build();
      dirs = ringDefs.map(d => (d.dir === -1 ? -1 : 1));
      speeds = ringDefs.map(d => 360 / (d.period || 40));
      angles = ringDefs.map(() => Math.random() * 360);
      applyAngles();
      nextEl.textContent = '1';
      foundEl.textContent = '0 / ' + total;
      errEl.textContent = '0';
      startBtn.disabled = true;
      stopBtn.disabled = false;
      timeEl.classList.remove('danger');
      msg.innerHTML = '';
      t0 = performance.now();
      lastFrame = t0;
      flipIndex = 0;
      clearInterval(tick);
      tick = every(() => {
        const left = Math.max(0, limit - (performance.now() - t0) / 1000);
        timeEl.textContent = fmtTime(left);
        timeEl.classList.toggle('danger', left < 11);
        tickDanger(timeEl, left);
        if (left <= 0 && started) finishAll(limit, true);
      }, 200);
      timers.push(tick);
      raf = requestAnimationFrame(frame);
    }

    stopBtn.addEventListener('click', () => {
      if (!started) return;
      started = false;
      A.wake.release();
      clearInterval(tick);
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      stopBtn.disabled = true;
      startBtn.disabled = false;
      timeEl.classList.remove('danger');
      msg.innerHTML = '<div class="callout"><b>Остановлено</b>Найдено ' + (next - 1) + ' из ' + total +
        ' чисел за ' + fmtTime((performance.now() - t0) / 1000) + '. Нажмите «Старт», чтобы начать снова.</div>';
    });

    stage.addEventListener('click', (e) => {
      const b = e.target.closest('button.ring-num');
      if (!b || !started) return;
      const v = +b.dataset.v;
      if (v === next) {
        b.classList.add('hit');
        b.disabled = true;
        next++;
        nextEl.textContent = next > total ? '✓' : next;
        foundEl.textContent = Math.min(total, next - 1) + ' / ' + total;
        if (next > total) {
          const sec = (performance.now() - t0) / 1000;
          finishAll(sec);
        }
      } else {
        errors++;
        errEl.textContent = errors;
        b.classList.add('miss');
        setTimeout(() => b.classList.remove('miss'), 320);
      }
    });

    function finishAll(sec, timeout) {
      started = false;
      A.wake.release();
      clearInterval(tick);
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      startBtn.disabled = true;
      stopBtn.disabled = true;
      timeEl.classList.remove('danger');
      const foundN = Math.min(total, next - 1);
      timeEl.textContent = timeout ? '00:00' : fmtTime(Math.max(0, limit - sec));

      if (timeout) {
        const box = resultBox(body, {
          tone: 'lose',
          title: 'Время вышло',
          nums: [
            { v: foundN + ' / ' + total, l: 'найдено' },
            { v: errors, l: 'ошибок' }
          ],
          msg: 'Дошли до числа ' + foundN + ' из ' + total + '. Попробуйте ещё раз — с каждым разом получится дальше.'
        });
        resultActions(box, () => { body.innerHTML = ''; rings(body, ex, ctx); });
        ctx.complete({ seconds: limit, found: foundN, total: total, errors: errors, valid: false, timeout: true }, ex, {});
        return;
      }

      const valid = sec >= 1.5;
      const box = resultBox(body, {
        tone: valid ? 'win' : 'lose',
        title: !valid ? 'Слишком быстро для честного прохода' : 'Все числа найдены',
        nums: [
          { v: foundN + ' / ' + total, l: 'найдено' },
          { v: sec.toFixed(1) + ' с', l: 'время' },
          { v: errors, l: 'ошибок' }
        ],
        msg: !valid
          ? 'Результат не записан. Нажимайте числа руками — упражнение работает только так.'
          : 'Кольца не помешали. На следующем уровне чисел больше или они быстрее.'
      });
      resultActions(box, () => { body.innerHTML = ''; rings(body, ex, ctx); }, (valid && ctx.next) ? ctx.next : null);
      ctx.complete({ seconds: +sec.toFixed(1), found: foundN, total: total, errors: errors, valid: valid }, ex, {});
    }

    startBtn.addEventListener('click', startRound);
    // Показываем поле сразу, до старта: числа уже видны, кольца стоят.
    // На старте поле перемешивается заново и кольца раскручиваются.
    dirs = ringDefs.map(d => (d.dir === -1 ? -1 : 1));
    speeds = ringDefs.map(d => 360 / (d.period || 40));
    angles = ringDefs.map(() => Math.random() * 360);
    build();
    applyAngles();
    msg.innerHTML = '<div class="callout"><b>Готовы?</b> Числа от 1 до ' + total +
      ' кружатся на кольцах. Нажмите «Старт» и собирайте их по порядку.</div>';
  }

  /* ------------------------------- dots ------------------------------- */
  /* «Крутящиеся точки»: каждая точка бегает по маленькой окружности
     вокруг своего места. Все — в одну сторону, одна — в другую. Надо
     найти одиночку. Идея из ролика «Найди точку, которая крутится в
     другую сторону». С каждым уровнем поле гуще, точки быстрее и
     мельче, а времени — меньше по обратному отсчёту. */
  function dots(body, ex, ctx) {
    const p = ex.params || {};
    const gridN = p.grid || 5;
    // Одна особенная точка за попытку: нашёл — время остановилось.
    const targets = 1;
    const period = p.period || 3;
    const orbit = p.orbit || 6;
    const vary = p.vary || 0;
    const limit = p.countdown || p.targetSec || 60;

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-stop disabled>Стоп</button>' +
        '<div class="timer" data-timer>' + fmtTime(limit) + '</div>' +
        '<span class="muted">Найдите точку, которая крутится в другую сторону — ту, что бежит против всех.</span>' +
      '</div>' +
      '<div class="dots-box">' +
        '<canvas class="dots-canvas" data-stage aria-label="Поле точек"></canvas>' +
        '<div class="rings-meta">' +
          '<span>Найдено: <b data-found>0 / ' + targets + '</b></span>' +
          '<span>Ошибок: <b data-err>0</b></span>' +
        '</div>' +
      '</div>' +
      '<div data-msg></div>';

    const stage = body.querySelector('[data-stage]');
    const c2 = stage.getContext('2d');
    const startBtn = body.querySelector('[data-start]');
    const stopBtn = body.querySelector('[data-stop]');
    const timeEl = body.querySelector('[data-timer]');
    const foundEl = body.querySelector('[data-found]');
    const errEl = body.querySelector('[data-err]');
    const msg = body.querySelector('[data-msg]');

    let size = 360, dpr = 1, started = false, t0 = 0, tick = null, raf = null;
    let found = 0, errors = 0, dotsArr = [], oddIdx = -1, oddFlashAt = 0;
    let clickLock = 0;

    function fit() {
      const w = Math.round(stage.clientWidth) || 360;
      size = Math.max(240, Math.min(1005, w));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      stage.width = Math.round(size * dpr);
      stage.height = Math.round(size * dpr);
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function buildField() {
      const n = gridN;
      const pad = Math.max(22, size * 0.09);
      const step = (size - pad * 2) / Math.max(1, n - 1);
      dotsArr = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          dotsArr.push({
            x: pad + c * step + (Math.random() - 0.5) * step * 0.22,
            y: pad + r * step + (Math.random() - 0.5) * step * 0.22,
            phase: Math.random() * Math.PI * 2,
            dir: 1,
            period: period * (1 + (Math.random() - 0.5) * vary),
            px: 0, py: 0
          });
        }
      }
      oddIdx = (Math.random() * dotsArr.length) | 0;
      dotsArr[oddIdx].dir = -1;
      oddFlashAt = 0;
    }

    function draw(now) {
      const t = started ? Math.max(0, (now - t0) / 1000) : 0;
      c2.clearRect(0, 0, size, size);
      const dotR = Math.max(2.4, size * 0.0078);
      for (let i = 0; i < dotsArr.length; i++) {
        const d = dotsArr[i];
        const a = d.phase + d.dir * 2 * Math.PI * t / Math.max(0.5, d.period);
        d.px = d.x + orbit * Math.cos(a);
        d.py = d.y + orbit * Math.sin(a);
        c2.beginPath();
        c2.arc(d.px, d.py, dotR, 0, Math.PI * 2);
        c2.fillStyle = (i === oddIdx && oddFlashAt) ? '#7fe0b0' : 'rgba(244,247,252,0.92)';
        c2.fill();
      }
      if (oddFlashAt) {
        const k = Math.max(0, 1 - (now - oddFlashAt) / 380);
        if (k > 0) {
          const d = dotsArr[oddIdx];
          c2.beginPath();
          c2.arc(d.px, d.py, dotR + (1 - k) * 18 + 4, 0, Math.PI * 2);
          c2.strokeStyle = 'rgba(127,224,176,' + (0.9 * k) + ')';
          c2.lineWidth = 2.5;
          c2.stroke();
        } else {
          oddFlashAt = 0;
        }
      }
    }

    function loop(now) {
      if (!started) { raf = null; return; }
      if (!body.isConnected) { started = false; raf = null; return; }
      draw(now);
      if (started) raf = requestAnimationFrame(loop);
    }

    function finishAll(sec, timeout) {
      started = false;
      A.wake.release();
      clearInterval(tick);
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      startBtn.disabled = false;
      stopBtn.disabled = true;
      timeEl.classList.remove('danger');

      if (timeout) {
        timeEl.textContent = '00:00';
        const box = resultBox(body, {
          tone: 'lose',
          title: 'Время вышло',
          nums: [
            { v: errors, l: 'ошибок' }
          ],
          msg: 'Не успели найти особую точку за ' + limit + ' секунд. Попробуйте ещё раз — поле будет новым.'
        });
        resultActions(box, () => { body.innerHTML = ''; dots(body, ex, ctx); });
        ctx.complete({ seconds: limit, found: 0, total: targets, errors: errors, valid: false, timeout: true }, ex, {});
        return;
      }

      // Время остановлено в момент находки: показываем, за сколько нашли.
      timeEl.textContent = fmtTime(Math.max(0, limit - sec));
      const valid = sec >= 1.5;
      const box = resultBox(body, {
        tone: valid ? 'win' : 'lose',
        title: !valid ? 'Слишком быстро для честного прохода' : 'Точка найдена',
        nums: [
          { v: sec.toFixed(1) + ' с', l: 'нашли за' },
          { v: errors, l: 'ошибок' }
        ],
        msg: !valid
          ? 'Результат не записан. Ищите глазами и не спешите.'
          : 'Время остановилось в момент находки. На следующем уровне поле гуще и точки быстрее.'
      });
      resultActions(box, () => { body.innerHTML = ''; dots(body, ex, ctx); }, (valid && ctx.next) ? ctx.next : null);
      ctx.complete({ seconds: +sec.toFixed(1), found: found, total: targets, errors: errors, valid: valid }, ex, {});
    }

    function startRound() {
      if (started) return;
      // Если уже был результат — убираем его: «Старт» после финиша начинает заново.
      body.querySelectorAll('.result').forEach(el => el.remove());
      fit();
      started = true;
      found = 0; errors = 0;
      oddFlashAt = 0;
      A.wake.request();
      foundEl.textContent = '0 / ' + targets;
      errEl.textContent = '0';
      startBtn.disabled = true;
      stopBtn.disabled = false;
      timeEl.classList.remove('danger');
      msg.innerHTML = '';
      t0 = performance.now();
      buildField();
      draw(t0);
      clearInterval(tick);
      tick = every(() => {
        const left = Math.max(0, limit - (performance.now() - t0) / 1000);
        timeEl.textContent = fmtTime(left);
        timeEl.classList.toggle('danger', left < 11);
        tickDanger(timeEl, left);
        if (left <= 0 && started) finishAll(limit, true);
      }, 200);
      raf = requestAnimationFrame(loop);
    }

    stopBtn.addEventListener('click', () => {
      if (!started) return;
      started = false;
      A.wake.release();
      clearInterval(tick);
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      stopBtn.disabled = true;
      startBtn.disabled = false;
      timeEl.classList.remove('danger');
      msg.innerHTML = '<div class="callout"><b>Остановлено</b>Найдено ' + found + ' из ' + targets +
        ' точек за ' + fmtTime((performance.now() - t0) / 1000) + '. Нажмите «Старт», чтобы начать снова.</div>';
    });

    stage.addEventListener('pointerdown', (e) => {
      if (!started) return;
      const now = performance.now();
      if (clickLock > now) return;
      const r = stage.getBoundingClientRect();
      const k = size / Math.max(1, r.width);
      const x = (e.clientX - r.left) * k;
      const y = (e.clientY - r.top) * (size / Math.max(1, r.height));
      let best = -1, bestD = 1e9;
      for (let i = 0; i < dotsArr.length; i++) {
        const d = dotsArr[i];
        const dd = (d.px - x) * (d.px - x) + (d.py - y) * (d.py - y);
        if (dd < bestD) { bestD = dd; best = i; }
      }
      const hitR = Math.max(16, (size / Math.max(2, gridN - 1)) * 0.34);
      if (best < 0 || bestD > hitR * hitR) return; // мимо — не ошибка
      clickLock = now + 160;
      if (best === oddIdx) {
        found++;
        oddFlashAt = now;
        foundEl.textContent = found + ' / ' + targets;
        const sec = (performance.now() - t0) / 1000;
        // Оставляем зелёную вспышку на замершем поле и сразу останавливаем таймер.
        draw(now);
        finishAll(sec, false);
      } else {
        errors++;
        errEl.textContent = errors;
      }
    });

    // Отладочный доступ для автотестов: какой узел «особенный» и где точки.
    // На игру не влияет; используется только тестами в браузере.
    stage._dbg = function () {
      return { dots: dotsArr, odd: oddIdx, size: size, started: started, found: found, targets: targets };
    };

    startBtn.addEventListener('click', startRound);
    // Поле показываем сразу: до старта точки стоят, после старта — бегут.
    fit();
    buildField();
    draw(performance.now());
    msg.innerHTML = '<div class="callout"><b>Готовы?</b> Все точки бегут по кругу в одну сторону, а одна — наоборот. ' +
      'Нажмите «Старт» и найдите её — время остановится в момент находки.</div>';
  }

  /* ------------------------------- gears ------------------------------ */
  /* «Шестерёнки»: числа от 1 до N разбросаны по вращающимся шестерёнкам.
     В ролике — 1–30 на трёх шестерёнках (бирюзовая, розовая, жёлтая) за
     40 секунд, следующее число подсвечено красным. Нажимать по порядку. */
  const DEFAULT_GEARS = [
    { count: 12, x: 30, y: 57, r: 30, dir: 1, color: '#3fd6c0' },
    { count: 10, x: 72, y: 26, r: 24, dir: -1, color: '#e356cf' },
    { count: 8, x: 74, y: 70, r: 19, dir: 1, color: '#f2c84b' }
  ];

  function gears(body, ex, ctx) {
    const p = ex.params || {};
    const total = p.total || 30;
    const gearDefs = (p.gears && p.gears.length) ? p.gears : DEFAULT_GEARS;
    const limit = p.countdown || p.targetSec || 40;
    const g = gearDefs;

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-stop disabled>Стоп</button>' +
        '<div class="timer" data-timer>' + fmtTime(limit) + '</div>' +
        '<span class="muted">Найдите числа по порядку. Ищите: <b data-next>1</b></span>' +
      '</div>' +
      '<div class="gears-box">' +
        '<canvas class="gears-canvas" data-stage aria-label="Поле с шестерёнками"></canvas>' +
        '<div class="rings-meta">' +
          '<span>Найдено: <b data-found>0 / ' + total + '</b></span>' +
          '<span>Ошибок: <b data-err>0</b></span>' +
        '</div>' +
      '</div>' +
      '<div data-msg></div>';

    const stage = body.querySelector('[data-stage]');
    const c2 = stage.getContext('2d');
    const startBtn = body.querySelector('[data-start]');
    const stopBtn = body.querySelector('[data-stop]');
    const timeEl = body.querySelector('[data-timer]');
    const nextEl = body.querySelector('[data-next]');
    const foundEl = body.querySelector('[data-found]');
    const errEl = body.querySelector('[data-err]');
    const msg = body.querySelector('[data-msg]');

    let size = 360, dpr = 1, started = false, t0 = 0, tick = null, raf = null;
    let next = 1, errors = 0, nums = [], angles = [], clickLock = 0;

    function fit() {
      const w = Math.round(stage.clientWidth) || 360;
      size = Math.max(240, Math.min(1005, w));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      stage.width = Math.round(size * dpr);
      stage.height = Math.round(size * dpr);
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function build() {
      const counts = g.map(x => Math.max(1, x.count || 1));
      let sum = counts.reduce((a, b) => a + b, 0);
      if (sum < total) counts[counts.length - 1] += total - sum;
      while (sum > total && counts[counts.length - 1] > 1) { counts[counts.length - 1]--; sum--; }
      const arr = Array.from({ length: total }, (_, i) => i + 1);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      nums = [];
      let k = 0;
      g.forEach((gear, gi) => {
        const count = counts[gi];
        const offset = Math.random() * Math.PI * 2;
        for (let i = 0; i < count; i++) {
          nums.push({ v: arr[k++], gi: gi, ang: offset + i * Math.PI * 2 / count, found: false, px: 0, py: 0 });
        }
      });
      nums.sort((a, b) => a.v - b.v);
    }

    function gearPath(cx, cy, R, teeth, toothH) {
      const step = Math.PI * 2 / teeth;
      c2.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step, a1 = a0 + step * 0.5, a2 = a0 + step;
        if (i === 0) c2.moveTo(cx + R * Math.cos(a0), cy + R * Math.sin(a0));
        else c2.lineTo(cx + R * Math.cos(a0), cy + R * Math.sin(a0));
        c2.arc(cx, cy, R, a0, a1, false);
        c2.lineTo(cx + (R - toothH) * Math.cos(a1), cy + (R - toothH) * Math.sin(a1));
        c2.arc(cx, cy, R - toothH, a1, a2, false);
      }
      c2.closePath();
    }

    function gearAngle(gear, gi, tt) {
      return angles[gi] + tt * (gear.dir === -1 ? -1 : 1) * 2 * Math.PI / (gear.period || 24);
    }

    function draw(now) {
      const tt = started ? Math.max(0, (now - t0) / 1000) : 0;
      c2.clearRect(0, 0, size, size);
      const lw = Math.max(1.6, size * 0.005);
      g.forEach((gear, gi) => {
        const cx = gear.x / 100 * size, cy = gear.y / 100 * size, R = gear.r / 100 * size;
        const teeth = Math.max(8, Math.round(R / 7));
        c2.save();
        c2.translate(cx, cy);
        c2.rotate(gearAngle(gear, gi, tt));
        c2.translate(-cx, -cy);
        c2.strokeStyle = gear.color;
        c2.lineWidth = lw;
        c2.shadowColor = gear.color;
        c2.shadowBlur = size * 0.025;
        gearPath(cx, cy, R, teeth, Math.max(4, R * 0.09));
        c2.stroke();
        c2.restore();
        c2.beginPath();
        c2.arc(cx, cy, R * 0.55, 0, Math.PI * 2);
        c2.strokeStyle = 'rgba(255,255,255,.10)';
        c2.lineWidth = 1;
        c2.stroke();
        c2.beginPath();
        c2.arc(cx, cy, Math.max(3, R * 0.08), 0, Math.PI * 2);
        c2.fillStyle = gear.color;
        c2.fill();
      });
      const fs = Math.max(11, Math.round(size * 0.036));
      c2.font = '700 ' + fs + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      nums.forEach(n => {
        const gear = g[n.gi];
        const cx = gear.x / 100 * size, cy = gear.y / 100 * size, R = gear.r / 100 * size;
        const a = n.ang + gearAngle(gear, n.gi, tt);
        const orbit = R * 0.72;
        n.px = cx + orbit * Math.cos(a);
        n.py = cy + orbit * Math.sin(a);
        if (n.found) c2.fillStyle = 'rgba(244,247,252,.16)';
        else if (n.v === 1) c2.fillStyle = '#ff5c5c';
        else c2.fillStyle = 'rgba(244,247,252,.94)';
        c2.fillText(String(n.v), n.px, n.py);
      });
    }

    function loop(now) {
      if (!started) { raf = null; return; }
      if (!body.isConnected) { started = false; raf = null; return; }
      draw(now);
      raf = requestAnimationFrame(loop);
    }

    function finishAll(now, timeout) {
      started = false;
      A.wake.release();
      clearInterval(tick);
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      // «Старт» оставляем активным: после финиша можно сразу начать заново.
      startBtn.disabled = false;
      stopBtn.disabled = true;
      timeEl.classList.remove('danger');
      const foundN = Math.min(total, next - 1);
      const sec = timeout ? limit : (now - t0) / 1000;
      timeEl.textContent = timeout ? '00:00' : fmtTime(Math.max(0, limit - sec));

      if (timeout) {
        const box = resultBox(body, {
          tone: 'lose',
          title: 'Время вышло',
          nums: [
            { v: foundN + ' / ' + total, l: 'найдено' },
            { v: errors, l: 'ошибок' }
          ],
          msg: 'Дошли до числа ' + foundN + ' из ' + total + '. Попробуйте ещё раз — глаз привыкнет к шестерёнкам.'
        });
        resultActions(box, () => { body.innerHTML = ''; gears(body, ex, ctx); });
        ctx.complete({ seconds: limit, found: foundN, total: total, errors: errors, valid: false, timeout: true }, ex, {});
        return;
      }

      const valid = sec >= 1.5;
      const box = resultBox(body, {
        tone: valid ? 'win' : 'lose',
        title: !valid ? 'Слишком быстро для честного прохода' : 'Все числа найдены',
        nums: [
          { v: foundN + ' / ' + total, l: 'найдено' },
          { v: sec.toFixed(1) + ' с', l: 'время' },
          { v: errors, l: 'ошибок' }
        ],
        msg: !valid
          ? 'Результат не записан. Ищите глазами и не спешите.'
          : 'Шестерёнки не помешали. На следующем уровне чисел больше и они быстрее.'
      });
      resultActions(box, () => { body.innerHTML = ''; gears(body, ex, ctx); }, (valid && ctx.next) ? ctx.next : null);
      ctx.complete({ seconds: +sec.toFixed(1), found: foundN, total: total, errors: errors, valid: valid }, ex, {});
    }

    function startRound() {
      if (started) return;
      body.querySelectorAll('.result').forEach(el => el.remove());
      fit();
      started = true;
      next = 1; errors = 0;
      A.wake.request();
      angles = g.map(() => Math.random() * Math.PI * 2);
      build();
      nextEl.textContent = '1';
      foundEl.textContent = '0 / ' + total;
      errEl.textContent = '0';
      startBtn.disabled = true;
      stopBtn.disabled = false;
      timeEl.classList.remove('danger');
      msg.innerHTML = '';
      t0 = performance.now();
      draw(t0);
      clearInterval(tick);
      tick = every(() => {
        const left = Math.max(0, limit - (performance.now() - t0) / 1000);
        timeEl.textContent = fmtTime(left);
        timeEl.classList.toggle('danger', left < 11);
        tickDanger(timeEl, left);
        if (left <= 0 && started) finishAll(performance.now(), true);
      }, 200);
      raf = requestAnimationFrame(loop);
    }

    stopBtn.addEventListener('click', () => {
      if (!started) return;
      started = false;
      A.wake.release();
      clearInterval(tick);
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      stopBtn.disabled = true;
      startBtn.disabled = false;
      timeEl.classList.remove('danger');
      msg.innerHTML = '<div class="callout"><b>Остановлено</b>Найдено ' + Math.min(total, next - 1) + ' из ' + total +
        ' чисел за ' + fmtTime((performance.now() - t0) / 1000) + '. Нажмите «Старт», чтобы начать снова.</div>';
    });

    stage.addEventListener('pointerdown', (e) => {
      if (!started) return;
      const now = performance.now();
      if (clickLock > now) return;
      const r = stage.getBoundingClientRect();
      const k = size / Math.max(1, r.width);
      const x = (e.clientX - r.left) * k;
      const y = (e.clientY - r.top) * (size / Math.max(1, r.height));
      let best = null, bestD = 1e9;
      for (let i = 0; i < nums.length; i++) {
        const n = nums[i];
        if (n.found) continue;
        const dd = (n.px - x) * (n.px - x) + (n.py - y) * (n.py - y);
        if (dd < bestD) { bestD = dd; best = n; }
      }
      const hitR = Math.max(15, size * 0.044);
      if (!best || bestD > hitR * hitR) return;
      clickLock = now + 130;
      if (best.v === next) {
        best.found = true;
        next++;
        nextEl.textContent = next > total ? '✓' : next;
        foundEl.textContent = Math.min(total, next - 1) + ' / ' + total;
        if (next > total) finishAll(now, false);
      } else {
        errors++;
        errEl.textContent = errors;
      }
    });

    // Отладочный доступ для автотестов (на игру не влияет).
    stage._dbg = function () {
      return {
        nums: nums.map(n => ({ v: n.v, x: n.px, y: n.py, found: n.found })),
        next: next, total: total, size: size, started: started, gears: g
      };
    };

    startBtn.addEventListener('click', startRound);
    // Поле показываем сразу; на старте оно перемешивается заново.
    angles = g.map(() => Math.random() * Math.PI * 2);
    fit();
    build();
    draw(performance.now());
    msg.innerHTML = '<div class="callout"><b>Готовы?</b> Числа от 1 до ' + total +
      ' на вращающихся шестерёнках. Нажмите «Старт» и собирайте их по порядку — красная только цифра 1, дальше ищите сами.</div>';
  }

  /* ------------------------------- follow ----------------------------- */
  /* «Жёлтый шарик»: запомните жёлтый шарик, затем все шарики (и цель тоже)
     начинают летать по кругу, сталкиваться как биллиардные шары (равные массы,
     угол отражения = угол падения) и менять цвет. Время движения не показываем.
     Когда шарики останавливаются — 5 секунд, чтобы нажать на тот шарик, за
     которым следили. Идея из ролика «Тест тренажер на удержание внимания». */
  const FOLLOW_COLORS = ['#ff5b5b', '#4cd97a', '#49a8ff', '#b06bff', '#ffd24a', '#36d6c7', '#ff8a3d', '#ff6fd1'];

  function follow(body, ex, ctx) {
    const p = ex.params || {};
    const ballsN = p.balls || 8;
    const interval = p.interval || 1000;
    const moveSec = p.moveSec || p.targetSec || p.countdown || 12;
    const answerSec = p.answer || 5;
    const speedN = p.speed || 0.25;   // доля диаметра поля в секунду
    const showMs = p.show || 1400;

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-stop disabled>Стоп</button>' +
        '<div class="timer" data-timer>—</div>' +
        '<span class="muted">Следите за жёлтым шариком — он летает и меняет цвет.</span>' +
        '<label class="switch" title="Шарики постепенно разгоняются к концу полёта; за успешный проход с этой опцией — +50% XP">' +
          '<input type="checkbox" data-faccel' + (A.state && A.state.followAccel ? ' checked' : '') + '> Ускорение ×2 </label>' +
      '</div>' +
      '<div class="follow-box">' +
        '<canvas class="follow-canvas" data-stage aria-label="Шарики"></canvas>' +
        '<div class="rings-meta">' +
          '<span>Шариков: <b>' + ballsN + '</b></span>' +
          '<span>Сейчас: <b data-phase>запомните цель</b></span>' +
        '</div>' +
      '</div>' +
      '<div data-msg></div>';

    const stage = body.querySelector('[data-stage]');
    const c2 = stage.getContext('2d');
    const startBtn = body.querySelector('[data-start]');
    const stopBtn = body.querySelector('[data-stop]');
    const timeEl = body.querySelector('[data-timer]');
    const phaseEl = body.querySelector('[data-phase]');
    const msg = body.querySelector('[data-msg]');
    const accelBox = body.querySelector('[data-faccel]');
    if (accelBox) accelBox.addEventListener('change', () => {
      A.state.followAccel = accelBox.checked;
      A.save();
    });

    let size = 360, dpr = 1, phase = 'idle', t0 = 0, tick = null, raf = null;
    let balls = [], targetIdx = -1, ballR = 16;
    let lastFrame = 0, tTrack = 0, ansAt = 0, lastRecolor = 0, nextNudge = 0;
    let chosenIdx = -1, appliedMul = 1;

    function fit() {
      const w = Math.round(stage.clientWidth) || 360;
      size = Math.max(240, Math.min(1005, w));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      stage.width = Math.round(size * dpr);
      stage.height = Math.round(size * dpr);
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function randColor(exceptYellow) {
      const pal = exceptYellow ? FOLLOW_COLORS.filter(c => c !== '#ffd24a') : FOLLOW_COLORS;
      return pal[(Math.random() * pal.length) | 0];
    }

    function buildField() {
      // Чем больше шариков, тем они мельче — иначе 16 штук не расставить.
      ballR = Math.max(9, size * 0.045 * Math.sqrt(10 / ballsN));
      const cx = size / 2, cy = size / 2;
      const R = size * 0.455 - ballR - 2;
      const pos = [];
      let tries = 0;
      while (pos.length < ballsN && tries < 12000) {
        tries++;
        const a = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random()) * R;
        const x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
        if (pos.every(q => (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) > (ballR * 2.15) * (ballR * 2.15))) {
          pos.push({ x: x, y: y });
        }
      }
      const vbase = size * speedN;
      balls = pos.map(q => {
        const a = Math.random() * Math.PI * 2;
        const sp = vbase * (0.85 + Math.random() * 0.3);
        return { x: q.x, y: q.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color: randColor(true) };
      });
      if (!balls.length) balls = [{ x: cx, y: cy, vx: 0, vy: 0, color: '#ffd24a' }];
      targetIdx = (Math.random() * balls.length) | 0;
      balls[targetIdx].color = '#ffd24a';
      lastFrame = 0;
      tTrack = 0;
      lastRecolor = 0;
      nextNudge = 0;
    }

    function boundaryR() { return size * 0.465 - ballR - 2; }

    // Физика: стенки — зеркальное отражение (угол падения = угол отражения),
    // шарики — упругие столкновения равных масс (обмен нормальными составляющими).
    function step(dt) {
      const cx = size / 2, cy = size / 2;
      const Rb = boundaryR();
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const dx = b.x - cx, dy = b.y - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > Rb && d > 0) {
          const nx = dx / d, ny = dy / d;
          const vn = b.vx * nx + b.vy * ny;
          if (vn > 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; }
          b.x = cx + nx * Rb;
          b.y = cy + ny * Rb;
        }
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < balls.length; i++) {
          for (let j = i + 1; j < balls.length; j++) {
            const a = balls[i], b = balls[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
            const minD = ballR * 2;
            if (d < minD) {
              const nx = dx / d, ny = dy / d;
              const overlap = (minD - d) / 2;
              a.x -= nx * overlap; a.y -= ny * overlap;
              b.x += nx * overlap; b.y += ny * overlap;
              const vrel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
              if (vrel > 0) {
                a.vx -= vrel * nx; a.vy -= vrel * ny;
                b.vx += vrel * nx; b.vy += vrel * ny;
              }
            }
          }
        }
      }
    }

    // Раз в ~секунду случайный шарик слегка меняет направление — «постоянно
    // меняет направление», и траектории не зацикливаются.
    function nudge() {
      if (!balls.length || phase !== 'track') return;
      const k = (Math.random() * balls.length) | 0;
      const a = (Math.random() - 0.5) * 1.2;
      const cs = Math.cos(a), sn = Math.sin(a);
      const b = balls[k];
      const vx = b.vx * cs - b.vy * sn;
      const vy = b.vx * sn + b.vy * cs;
      b.vx = vx; b.vy = vy;
    }

    function draw(now) {
      c2.clearRect(0, 0, size, size);
      c2.beginPath();
      c2.arc(size / 2, size / 2, size * 0.465, 0, Math.PI * 2);
      c2.strokeStyle = 'rgba(244,247,252,.35)';
      c2.lineWidth = Math.max(1.5, size * 0.005);
      c2.stroke();
      const highlight = phase === 'idle' || phase === 'show';
      const doneView = phase === 'done';
      balls.forEach((b, i) => {
        const isT = i === targetIdx;
        c2.save();
        if (highlight && isT) { c2.shadowColor = '#ffd24a'; c2.shadowBlur = size * 0.06; }
        else if (doneView && isT) { c2.shadowColor = '#3ee08a'; c2.shadowBlur = size * 0.09; }
        else { c2.shadowColor = b.color; c2.shadowBlur = size * 0.015; }
        c2.beginPath();
        c2.arc(b.x, b.y, ballR, 0, Math.PI * 2);
        c2.fillStyle = b.color;
        c2.fill();
        c2.restore();
        if ((highlight || doneView) && isT) {
          const pulse = doneView ? 1 : 0.5 + 0.5 * Math.sin(now / 170);
          c2.beginPath();
          c2.arc(b.x, b.y, ballR + 6 + pulse * 5, 0, Math.PI * 2);
          c2.strokeStyle = doneView ? 'rgba(62,224,138,.95)' : 'rgba(255,210,74,.9)';
          c2.lineWidth = 2;
          c2.stroke();
        }
      });
    }

    function loop(now) {
      if (phase !== 'show' && phase !== 'track' && phase !== 'idle' && phase !== 'answer') { raf = null; return; }
      if (!body.isConnected) { phase = 'idle'; raf = null; return; }
      if (phase === 'track') {
        const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
        lastFrame = now;
        step(dt);
        if (now >= nextNudge) {
          nudge();
          nextNudge = now + 700 + Math.random() * 800;
        }
      } else {
        lastFrame = now;
      }
      draw(now);
      raf = requestAnimationFrame(loop);
    }

    function stopLoop() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }

    function setPhase(ph) {
      phase = ph;
      phaseEl.textContent = ph === 'idle' ? 'запомните цель'
        : ph === 'show' ? 'запоминайте жёлтый'
        : ph === 'track' ? 'держите взглядом'
        : ph === 'answer' ? 'нажмите на шарик'
        : 'готово';
    }

    function finishRound(result) {
      stopLoop();
      clearInterval(tick);
      tick = null;
      A.wake.release();
      startBtn.disabled = false;   // после финиша «Старт» снова работает
      stopBtn.disabled = true;
      timeEl.classList.remove('danger');
      const ok = result === 'ok';
      const timeout = result === 'timeout';
      // Наглядно показываем ответ: правильный шарик — ярко-зелёный с ореолом,
      // остальные остаются серыми; ошибочно выбранный — красный.
      balls.forEach((b, i) => { b.color = i === targetIdx ? '#3ee08a' : '#5a6472'; });
      if (result === 'wrong' && chosenIdx >= 0 && chosenIdx !== targetIdx) balls[chosenIdx].color = '#ff6b6b';
      setPhase('done');
      draw(performance.now());
      const title = ok ? 'Шарик найден!' : timeout ? 'Не успели' : 'Не тот шарик';
      const baseMsg = ok
        ? 'Взгляд держался за целью — это и есть устойчивое внимание.'
        : timeout
          ? 'На ответ было ' + answerSec + ' секунд. Правильный шарик подсвечен зелёным — в следующий раз успейте нажать.'
          : 'Нужен был тот шарик, за которым следили, — он подсвечен зелёным, ваш выбор красным. Попробуйте ещё раз, не отводя глаз от цели.';
      // «Ускорение»: за успешный проход с включённой опцией — +50% опыта (первый зачёт).
      const accel = !!(A.state && A.state.followAccel);
      const alreadyDone = !!(A.state && A.state.ex && A.exKey && A.state.ex[A.exKey(0, ctx.idx)]);
      const baseXp = ex.xp || 0;
      const bonusXp = accel && ok && !alreadyDone ? Math.round(baseXp * 0.5) : 0;
      const msgText = baseMsg + (bonusXp > 0 ? ' Бонус за ускорение: +' + bonusXp + ' XP.' : '');
      const nums = timeout
        ? [{ v: balls.length, l: 'шариков' }, { v: answerSec + ' с', l: 'на ответ' }]
        : [{ v: balls.length, l: 'шариков' }, { v: ok ? 'точно' : 'мимо', l: 'ответ' }];
      if (bonusXp > 0) nums.push({ v: '+' + bonusXp + ' XP', l: 'бонус за ускорение' });
      const box = resultBox(body, { tone: ok ? 'win' : 'lose', title: title, nums: nums, msg: msgText });
      // Крупное сообщение рядом с полем — видно сразу, без прокрутки.
      msg.innerHTML = ok
        ? '<div class="callout" style="border-color:var(--green);background:var(--green-soft)"><b>✓ Верно!</b> Это был тот самый шарик — он подсвечен зелёным.</div>'
        : timeout
          ? '<div class="callout"><b>Время вышло.</b> Правильный шарик подсвечен зелёным.</div>'
          : '<div class="callout" style="border-color:#f3b4ae;background:#fef3f2"><b>✗ Не тот шарик.</b> Правильный подсвечен зелёным, ваш выбор — красным.</div>';
      resultActions(box, () => { body.innerHTML = ''; follow(body, ex, ctx); }, (ok && ctx.next) ? ctx.next : null);
      try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* noop */ }
      const exx = bonusXp ? Object.assign({}, ex, { xp: baseXp + bonusXp, title: ex.title + ' · ускорение +50% XP' }) : ex;
      ctx.complete({ seconds: moveSec, found: ok ? 1 : 0, total: 1, errors: result === 'wrong' ? 1 : 0, valid: true, timeout: timeout }, exx, {});
    }

    function enterAnswer(now) {
      setPhase('answer');
      phase = 'answer';
      stopLoop();
      ansAt = now;
      // Цвета гасим: ответ — по памяти о месте, а не по цвету.
      balls.forEach(b => { b.color = '#5a6472'; });
      draw(now);
      timeEl.__tickSec = 0;
      timeEl.textContent = fmtTime(answerSec);
      stopBtn.disabled = true;
      msg.innerHTML = '<div class="callout"><b>Шарики остановились!</b> Где был жёлтый шарик? ' +
        'У вас ' + answerSec + ' секунд — нажмите на тот шарик, за которым следили.</div>';
      // Отдельный обратный отсчёт на ответ.
      clearInterval(tick);
      tick = every(() => {
        if (phase !== 'answer') return;
        const left = Math.max(0, answerSec - (performance.now() - ansAt) / 1000);
        timeEl.textContent = fmtTime(left);
        timeEl.classList.toggle('danger', left < 11);
        tickDanger(timeEl, left);
        if (phaseEl) phaseEl.textContent = 'ищите шарик — ' + fmtTime(left);
        if (left <= 0) finishRound('timeout');
      }, 100);
    }

    function startRound() {
      if (phase === 'show' || phase === 'track' || phase === 'answer') return;
      body.querySelectorAll('.result').forEach(el => el.remove());
      chosenIdx = -1;
      appliedMul = 1;
      fit();
      buildField();
      setPhase('show');
      A.wake.request();
      startBtn.disabled = true;
      stopBtn.disabled = false;
      timeEl.textContent = '—';
      timeEl.classList.remove('danger');
      msg.innerHTML = '';
      t0 = performance.now();
      lastFrame = t0;
      draw(t0);
      stopLoop();
      raf = requestAnimationFrame(loop);
      clearInterval(tick);
      tick = every(() => {
        const now = performance.now();
        if (phase === 'show') {
          if (now - t0 >= showMs) {
            setPhase('track');
            phase = 'track';
            tTrack = now;
            lastFrame = now;
            lastRecolor = 0;
            nextNudge = now + 700 + Math.random() * 800;
            // Сразу убираем жёлтый: дальше цвет цели не подсказывает.
            balls.forEach(b => { b.color = randColor(false); });
            draw(now);
          }
          return;
        }
        if (phase === 'track') {
          const trackElapsed = (now - tTrack) / 1000;
          if (trackElapsed - lastRecolor >= interval / 1000) {
            lastRecolor = trackElapsed;
            balls.forEach(b => { b.color = randColor(false); });
          }
          // «Ускорение» по градиенту: к концу полёта скорость шариков растёт ×1 → ×2.
          const wantMul = (A.state && A.state.followAccel)
            ? Math.pow(2, Math.min(1, trackElapsed / Math.max(0.1, moveSec))) : 1;
          if (Math.abs(wantMul - appliedMul) > 0.0005) {
            const ratio = wantMul / appliedMul;
            balls.forEach(b => { b.vx *= ratio; b.vy *= ratio; });
            appliedMul = wantMul;
          }
          if (trackElapsed >= moveSec) enterAnswer(now);
        }
      }, 100);
    }

    stopBtn.addEventListener('click', () => {
      if (phase !== 'show' && phase !== 'track') return;
      stopLoop();
      clearInterval(tick);
      tick = null;
      A.wake.release();
      setPhase('idle');
      stopBtn.disabled = true;
      startBtn.disabled = false;
      timeEl.classList.remove('danger');
      timeEl.textContent = '—';
      msg.innerHTML = '<div class="callout"><b>Остановлено</b>Нажмите «Старт», чтобы попробовать снова.</div>';
      buildField();
      draw(performance.now());
    });

    stage.addEventListener('pointerdown', (e) => {
      if (phase !== 'answer') return;
      const r = stage.getBoundingClientRect();
      const k = size / Math.max(1, r.width);
      const x = (e.clientX - r.left) * k;
      const y = (e.clientY - r.top) * (size / Math.max(1, r.height));
      let best = -1, bestD = 1e9;
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        const dd = (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y);
        if (dd < bestD) { bestD = dd; best = i; }
      }
      const hitR = ballR + Math.max(10, size * 0.02);
      if (best < 0 || bestD > hitR * hitR) return;
      chosenIdx = best;
      finishRound(best === targetIdx ? 'ok' : 'wrong');
    });

    // Отладочный доступ для автотестов (на игру не влияет).
    stage._dbg = function () {
      return {
        balls: balls.map(b => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, color: b.color })),
        target: targetIdx, size: size, phase: phase, ballR: ballR,
        chosen: chosenIdx, accel: !!(A.state && A.state.followAccel), mul: appliedMul
      };
    };

    startBtn.addEventListener('click', startRound);
    // Показываем поле сразу: цель подсвечена, пока не нажали «Старт».
    setPhase('idle');
    fit();
    buildField();
    draw(performance.now());
    msg.innerHTML = '<div class="callout"><b>Готовы?</b> Запомните жёлтый шарик. ' +
      'Потом он полетит по кругу, будет сталкиваться с другими и менять цвет. ' +
      'Когда шарики остановятся — 5 секунд, чтобы нажать на него.</div>';
  }

  /* ------------------------------- rush ------------------------------- */
  /* «Скоростной разгон»: слова мелькают в центре, темп растёт от 250 до
     750 сл/мин (ролик «На какой скорости ты сломаешься?»). Не успеваете —
     жмите «Сбился»: покажем скорость, на которой сошли. Дочитали до конца —
     отвечаете на вопросы о тексте. Таймер — обратный отсчёт остатка. */
  function rush(body, ex, ctx) {
    const p = ex.params || {};
    const txt = { text: p.text || ((A.COURSE.texts[p.textKey] || {}).text || ''), title: p.title || 'Текст' };
    const startWpm = p.startWpm || 250;
    const endWpm = p.endWpm || 750;
    const flat = String(txt.text).split(/\n+/).filter(Boolean)
      .reduce((acc, par) => acc.concat(par.trim().split(/\s+/)), []);
    const total = flat.length;
    const speedAt = (i) => {
      if (total <= 1) return startWpm;
      return startWpm + (endWpm - startWpm) * (i / (total - 1));
    };
    const cum = [0];
    for (let i = 0; i < total; i++) cum.push(cum[i] + 60000 / Math.max(60, speedAt(i)));
    const totalMs = cum[total];

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-pause disabled>Пауза</button>' +
        '<button class="btn btn-ghost" data-lost disabled title="Не успеваю читать">Сбился</button>' +
        '<button class="btn btn-ghost btn-sm" data-restart>Заново</button>' +
        '<div class="timer" data-timer>' + fmtTime(totalMs / 1000) + '</div>' +
        '<span class="muted" data-rate>Темп: ' + startWpm + ' → ' + endWpm + ' сл/мин</span>' +
      '</div>' +
      '<div class="bar" style="height:6px;margin:0 0 14px"><i data-progress style="width:0"></i></div>' +
      '<div class="rsvp-stage" data-stage><small>Нажмите «Старт»</small></div>' +
      '<div data-q></div>';

    const stage = body.querySelector('[data-stage]');
    const timerEl = body.querySelector('[data-timer]');
    const rateEl = body.querySelector('[data-rate]');
    const startBtn = body.querySelector('[data-start]');
    const pauseBtn = body.querySelector('[data-pause]');
    const lostBtn = body.querySelector('[data-lost]');
    const progEl = body.querySelector('[data-progress]');
    const qhost = body.querySelector('[data-q]');
    const restartBtn = body.querySelector('[data-restart]');

    let ptr = 0, running = false, done = false, startedAt = 0, stepper = null;

    /* Первая гласная — красным, а над и под ней короткие риски по её оси:
       взгляд «прилипает» к одному месту, как в оригинальном ролике. */
    const RUSH_VOWELS = 'аеёиоуыэюяaeiouy';
    function rushWordHTML(w) {
      let vi = -1;
      for (let i = 0; i < w.length; i++) {
        if (RUSH_VOWELS.indexOf(w[i].toLowerCase()) >= 0) { vi = i; break; }
      }
      // Опора — красная гласная: она всегда в центре, слово выравнивается
      // вокруг неё: начало уходит влево, конец — вправо.
      if (vi < 0) return '<span class="rush-word rush-nov"><span>' + esc(w) + '</span></span>';
      return '<span class="rush-word">' +
        '<span class="rush-pre">' + esc(w.slice(0, vi)) + '</span>' +
        '<span class="rush-v">' + esc(w[vi]) + '</span>' +
        '<span class="rush-post">' + esc(w.slice(vi + 1)) + '</span>' +
      '</span>';
    }

    function paint() {
      const w = flat[ptr] || '';
      stage.innerHTML = '<div class="rush-word-wrap">' + rushWordHTML(w) + '</div><small>' + Math.round(ptr / Math.max(1, total) * 100) + '%</small>';
      if (progEl) progEl.style.width = Math.min(100, ptr / Math.max(1, total) * 100) + '%';
      if (rateEl) rateEl.textContent = 'Темп: ' + startWpm + ' → ' + endWpm + ' сл/мин · сейчас ' + Math.round(speedAt(ptr)) + ' сл/мин';
      timerEl.textContent = fmtTime(Math.max(0, (totalMs - cum[ptr]) / 1000));
    }

    function schedule() {
      clearInterval(stepper);
      const ms = 60000 / Math.max(60, speedAt(ptr));
      stepper = setInterval(step, ms);
      timers.push(stepper);
    }

    function step() {
      if (!running || done) return;
      ptr++;
      if (ptr >= total) { finish(); return; }
      paint();
      schedule();
    }

    function start() {
      if (done || running) return;
      running = true;
      startedAt = performance.now();
      A.wake.request();
      startBtn.disabled = true;
      pauseBtn.disabled = false;
      lostBtn.disabled = false;
      pauseBtn.textContent = 'Пауза';
      pauseBtn.dataset.resume = '';
      paint();
      schedule();
    }

    function stopAllTimers() {
      clearInterval(stepper);
      stepper = null;
    }

    function loseTrack() {
      if (done) return;
      done = true;
      running = false;
      stopAllTimers();
      A.wake.release();
      startBtn.disabled = true;
      pauseBtn.disabled = true;
      lostBtn.disabled = true;
      const seconds = Math.max(0.1, (performance.now() - startedAt) / 1000);
      const wpmNow = Math.round(speedAt(Math.min(total - 1, ptr)));
      timerEl.textContent = '00:00';
      stage.innerHTML = '<small>Сбились на ' + wpmNow + ' сл/мин</small>';
      const box = resultBox(body, {
        tone: 'lose',
        title: 'Сбились на ' + wpmNow + ' сл/мин',
        nums: [
          { v: wpmNow, l: 'скорость' },
          { v: Math.round((ptr + 1) / Math.max(1, total) * 100) + '%', l: 'прочитано' },
          { v: fmtTime(seconds), l: 'время' }
        ],
        msg: 'Это нормальная граница: сейчас она такая, через неделю сдвинется. Попробуйте ещё раз — дочитайте с пониманием.'
      });
      resultActions(box, () => { body.innerHTML = ''; rush(body, ex, ctx); });
      ctx.complete({ wpm: wpmNow, comp: 0, eff: 0, lost: true, seconds: Math.round(seconds) }, ex, {});
    }

    function finish() {
      if (done) return;
      done = true;
      running = false;
      stopAllTimers();
      A.wake.release();
      startBtn.disabled = true;
      pauseBtn.disabled = true;
      lostBtn.disabled = true;
      timerEl.textContent = fmtTime(0);
      if (progEl) progEl.style.width = '100%';
      const seconds = Math.max(0.1, (performance.now() - startedAt) / 1000);
      stage.innerHTML = '<small>Готово. Ответьте на вопросы.</small>';
      askQuestions(qhost, p.questions || [], (res) => {
        const qs = p.questions || [];
        const comp = qs.length ? pct(res.score, res.total) : 100;
        const box = resultBox(body, {
          tone: comp >= 60 ? 'win' : 'lose',
          title: comp >= 60 ? 'Разгон пройден' : 'Понимание не удержалось',
          nums: [
            { v: endWpm, l: 'финишная скорость' },
            { v: comp + '%', l: 'понимание' },
            { v: fmtTime(seconds), l: 'время' }
          ],
          msg: comp >= 60
            ? 'Дошли до ' + endWpm + ' сл/мин и поняли текст — это и есть рабочий темп.'
            : 'На такой скорости слова обгоняют смысл. Попробуйте ещё раз; если снова не выходит — вернитесь к чтению на время.'
        });
        resultActions(box, () => { body.innerHTML = ''; rush(body, ex, ctx); }, (comp >= 60 && ctx.next) ? ctx.next : null);
        ctx.complete({ wpm: endWpm, comp: comp, eff: Math.round(endWpm * comp / 100), seconds: Math.round(seconds) }, ex, {});
      });
    }

    startBtn.addEventListener('click', start);
    pauseBtn.addEventListener('click', () => {
      if (done) return;
      if (pauseBtn.dataset.resume) {
        pauseBtn.dataset.resume = '';
        pauseBtn.textContent = 'Пауза';
        running = true;
        A.wake.request();
        schedule();
      } else {
        running = false;
        pauseBtn.dataset.resume = '1';
        pauseBtn.textContent = 'Продолжить';
        stopAllTimers();
        A.wake.release();
      }
    });
    lostBtn.addEventListener('click', loseTrack);
    restartBtn.addEventListener('click', () => {
      stopAllTimers();
      A.wake.release();
      body.innerHTML = '';
      rush(body, ex, ctx);
    });
  }

  /* ------------------------------- wedge ------------------------------ */
  function wedge(body, ex, ctx) {
    const p = ex.params;
    const rows = p.rows || 7;
    const target = p.targetSec || 35;
    const limit = p.limit || 0;
    let rowsHTML = '';
    for (let i = 0; i < rows; i++) {
      const len = i + 3;
      const s = Array.from({ length: len }, () => (Math.random() * 10) | 0).join('');
      rowsHTML += '<div class="wedge-row">' + s.split('').join(' ') + '</div>';
    }

    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт</button>' +
        '<button class="btn btn-ghost" data-finish disabled>Готово</button>' +
        '<button class="btn btn-ghost btn-sm" data-restart>Заново</button>' +
        '<button class="btn btn-ghost btn-sm" data-dot-toggle>Точка фокуса</button>' +
        '<div class="timer" data-timer>' + (limit ? fmtTime(limit) : '00:00') + '</div>' +
        '<span class="muted">Взгляд — в центр строки.</span>' +
      '</div>' +
      '<div class="wedge-wrap"><span class="focus-dot" data-dot hidden></span><div class="wedge">' + rowsHTML + '</div></div>' +
      '<div data-res></div>';

    const timerEl = body.querySelector('[data-timer]');
    const startBtn = body.querySelector('[data-start]');
    const finBtn = body.querySelector('[data-finish]');
    const restartBtn = body.querySelector('[data-restart]');
    const dot = body.querySelector('[data-dot]');
    const dotBtn = body.querySelector('[data-dot-toggle]');
    let t0 = 0, tick = null, finished = false, lastBeep = 99;

    dotBtn.addEventListener('click', () => {
      dot.hidden = !dot.hidden;
      dotBtn.classList.toggle('btn-primary', !dot.hidden);
      dotBtn.classList.toggle('btn-ghost', dot.hidden);
    });

    function timeLeft() { return limit ? Math.max(0, limit - (performance.now() - t0) / 1000) : (performance.now() - t0) / 1000; }

    startBtn.addEventListener('click', () => {
      t0 = performance.now();
      finished = false;
      A.wake.request();
      startBtn.disabled = true;
      finBtn.disabled = false;
      timerEl.classList.remove('danger');
      tick = every(() => {
        const left = timeLeft();
        timerEl.textContent = limit ? fmtTime(left) : fmtTime(left);
        if (limit) {
          timerEl.classList.toggle('danger', left < 11);
          tickDanger(timerEl, left);
          if (left <= 0) finish(true);
        }
      }, 200);
      timers.push(tick);
    });

    restartBtn.addEventListener('click', () => {
      clearInterval(tick);
      A.wake.release();
      body.innerHTML = '';
      wedge(body, ex, ctx);
    });

    finBtn.addEventListener('click', () => finish(false));

    function finish(timeout) {
      if (finished) return;
      finished = true;
      clearInterval(tick);
      A.wake.release();
      finBtn.disabled = true;
      startBtn.disabled = true;
      timerEl.classList.remove('danger');
      const sec = Math.min(limit || 9999, (performance.now() - t0) / 1000);
      timerEl.textContent = fmtTime(limit ? Math.max(0, limit - sec) : sec);
      const res = body.querySelector('[data-res]');

      if (timeout) {
        res.innerHTML = '';
        resultBox(res, {
          tone: 'lose',
          title: 'Время вышло',
          nums: [{ v: limit + ' с', l: 'лимит' }],
          msg: 'Не успели — это нормально на первом уровне. Попробуйте заново или уменьшите сложность.'
        });
        ctx.complete({ seconds: limit, ok: false, timeout: true }, ex, {});
        return;
      }

      res.innerHTML = '<div class="callout"><b>Самопроверка</b>Прочитали все строки без ошибок и остановок внутри строки?</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:6px"><button class="btn btn-primary btn-sm" data-ok="1">Да</button>' +
        '<button class="btn btn-ghost btn-sm" data-ok="0">Были ошибки</button></div>';
      res.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', () => {
        const ok = b.dataset.ok === '1';
        const pass = ok && (!limit || sec <= limit);
        res.innerHTML = '';
        resultBox(res, {
          tone: pass ? 'win' : '',
          title: ok ? 'Чистое чтение' : 'Есть над чем работать',
          nums: [
            { v: sec.toFixed(1) + ' с', l: 'время' },
            { v: (limit || target) + ' с', l: 'норматив' }
          ],
          msg: ok
            ? 'Строки прочитаны без остановок внутри — захват расширяется.'
            : 'Ошибки внутри строки — норма для начала. Держите взгляд в центре и включите точку фокуса.'
        });
        ctx.complete({ seconds: +sec.toFixed(1), ok: ok, pass: pass }, ex, {});
      }));
    }
  }

  /* -------------------------------- scan ------------------------------ */
  function scan(body, ex, ctx) {
    const p = ex.params;
    const txt = A.COURSE.texts[p.textKey];
    const limit = p.seconds || 60;
    body.innerHTML =
      '<div class="reader-controls">' +
        '<button class="btn btn-primary" data-start>Старт · ' + limit + ' с</button>' +
        '<button class="btn btn-ghost" data-stop disabled>Стоп</button>' +
        '<div class="timer" data-timer>' + fmtTime(limit) + '</div>' +
        '<span class="muted">Найдите ответы в тексте. Читать всё подряд не нужно.</span>' +
      '</div>' +
      '<div class="reader-frame" style="max-height:300px"><div class="reader-text" data-text>' + textParas(txt.text) + '</div></div>' +
      '<div data-q style="margin-top:16px"></div>';
    const qhost = body.querySelector('[data-q]');
    const timerEl = body.querySelector('[data-timer]');
    const startBtn = body.querySelector('[data-start]');
    const stopBtn = body.querySelector('[data-stop]');
    let left = limit, iv = null, finished = false;

    qhost.innerHTML = '<div class="muted" style="font-size:14px">Вопросы появятся после старта.</div>';

    // Остановка: время больше не тает, можно спокойно ответить на вопросы.
    stopBtn.addEventListener('click', () => {
      if (finished || stopBtn.disabled) return;
      clearInterval(iv);
      A.wake.release();
      stopBtn.disabled = true;
      timerEl.textContent = fmtTime(Math.max(0, left));
      timerEl.classList.remove('danger');
      const note = qhost.querySelector('[data-stopped]');
      if (!note) {
        qhost.insertAdjacentHTML('afterbegin',
          '<div class="callout" data-stopped style="margin-bottom:12px"><b>Время остановлено</b>' +
          'Отвечайте на вопросы спокойно — таймер больше не идёт.</div>');
      }
    });

    startBtn.addEventListener('click', () => {
      startBtn.disabled = true;
      stopBtn.disabled = false;
      A.wake.request();
      qhost.innerHTML = '';
      askQuestions(qhost, p.questions, (res) => {
        clearInterval(iv);
        A.wake.release();
        stopBtn.disabled = true;
        if (finished) return;
        finished = true;
        const timeUp = !!res.timedOut;
        const nums = [
          { v: res.score + '/' + res.total, l: 'верных ответов' },
          { v: fmtTime(limit - left), l: 'затрачено' }
        ];
        if (res.skipped) nums.push({ v: res.skipped, l: 'без ответа' });
        const box = resultBox(body, {
          tone: timeUp ? 'lose' : (res.score === res.total ? 'win' : ''),
          title: timeUp ? 'Время вышло' : 'Сканирование завершено',
          nums: nums,
          msg: timeUp
            ? 'Время вышло — ' + (res.skipped ? 'вы не успели ответить на ' + res.skipped + ' из ' + res.total + ' вопросов. ' : '') +
              'Неотвеченные вопросы не подсвечены как правильные. Попробуйте ещё раз: отвечайте по мере поиска.'
            : (res.score === res.total
              ? 'Вы нашли всё, не читая текст целиком. Именно так работает режим поиска.'
              : 'Часть ответов ускользнула. Попробуйте сначала выписать ключевые слова вопроса, а потом вести глаз по цифрам и заголовкам.')
        });
        // Можно сразу повторить попытку, не разыскивая упражнение заново.
        resultActions(box, () => { body.innerHTML = ''; scan(body, ex, ctx); });
        ctx.complete({ score: res.score, total: res.total, seconds: limit - left,
          skipped: res.skipped || 0, timeout: timeUp }, ex, {});
      });
      qhost.querySelector('.quiz-actions') && (qhost.querySelector('.quiz-actions').style.visibility = 'visible');
      iv = setInterval(() => {
        left--;
        timerEl.textContent = fmtTime(Math.max(0, left));
        if (left <= 0) {
          clearInterval(iv);
          // Сообщаем askQuestions, что это авто-проверка по таймауту: для вопросов
          // без выбранного ответа правильные варианты зелёным не подсвечиваются.
          const wrap = qhost.querySelector('.quiz');
          if (wrap) wrap.dataset.timedout = '1';
          const btn = qhost.querySelector('[data-check]');
          if (btn) btn.click();
        }
      }, 1000);
      timers.push(iv);
    });
  }

  /* ------------------------------- recall ----------------------------- */
  function recall(body, ex, ctx) {
    const p = ex.params;
    const txt = A.COURSE.texts[p.textKey];
    const limit = p.seconds || 120;
    body.innerHTML =
      '<div class="callout"><b>Сначала прочитайте текст</b>Один раз, внимательно. Потом текст скроется, и вы напишете всё, что запомнили.</div>' +
      '<div class="reader-frame" style="max-height:340px"><div class="reader-text" data-text>' + textParas(txt.text) + '</div></div>' +
      '<div style="margin-top:14px"><button class="btn btn-primary" data-hide>Скрыть текст и вспомнить</button></div>' +
      '<div data-stage></div>';

    const stage = body.querySelector('[data-stage]');
    body.querySelector('[data-hide]').addEventListener('click', (e) => {
      e.target.disabled = true;
      A.wake.request();
      body.querySelector('[data-text]').classList.add('hidden');
      stage.innerHTML =
        '<div class="reader-controls" style="margin-top:16px"><div class="timer" data-timer>' + fmtTime(limit) + '</div>' +
        '<span class="muted">Пишите свободно, без остановок. Детали тоже считаются.</span></div>' +
        '<textarea class="input" data-ta rows="7" placeholder="Что вы запомнили? Факты, идеи, примеры…"></textarea>' +
        '<div style="margin-top:12px;display:flex;gap:10px;align-items:center">' +
        '<button class="btn btn-primary" data-check>Проверить</button><span class="muted" data-chars>0 символов</span></div>';
      const ta = stage.querySelector('[data-ta]');
      const chars = stage.querySelector('[data-chars]');
      ta.addEventListener('input', () => { chars.textContent = ta.value.length + ' символов'; });
      let left = limit;
      const iv = setInterval(() => {
        left--;
        stage.querySelector('[data-timer]').textContent = fmtTime(Math.max(0, left));
        if (left <= 0) { clearInterval(iv); check(); }
      }, 1000);
      timers.push(iv);

      function check() {
        clearInterval(iv);
        A.wake.release();
        const answer = ta.value.toLowerCase().replace(/ё/g, 'е');
        const hits = p.keywords.filter(k => answer.includes(k.toLowerCase().replace(/ё/g, 'е').slice(0, 6)));
        const score = hits.length;
        const total = p.keywords.length;
        ta.disabled = true;
        stage.querySelector('[data-check]').disabled = true;
        resultBox(stage, {
          tone: score >= Math.ceil(total * 0.6) ? 'win' : '',
          title: 'Припоминание: ' + score + ' из ' + total + ' ключевых пунктов',
          nums: [
            { v: score + '/' + total, l: 'ключевых пунктов' },
            { v: ta.value.trim().split(/\s+/).filter(Boolean).length, l: 'слов написано' }
          ],
          msg: (score === total ? 'Отлично: вы восстановили весь каркас текста. '
            : 'Не страшно. Именно провал показывает, что стоит повторить. ') +
            'Не хватило: <b>' + esc(p.keywords.filter(k => hits.indexOf(k) < 0).join(', ')) + '</b>.'
        });
        ctx.complete({ hits: score, total: total, words: ta.value.trim().split(/\s+/).filter(Boolean).length }, ex, {});
      }
      stage.querySelector('[data-check]').addEventListener('click', check);
    });
  }

  /* ----------------------------- flexmatch ---------------------------- */
  function flexmatch(body, ex, ctx) {
    const p = ex.params;
    let answered = 0, correct = 0;
    body.innerHTML = '<div data-list></div><div data-res></div>';
    const list = body.querySelector('[data-list]');
    p.pairs.forEach((pair, i) => {
      const row = el('div', 'ex');
      row.style.marginBottom = '12px';
      row.innerHTML =
        '<div class="ex-body" style="padding:14px 16px">' +
          '<div style="font-weight:700;margin-bottom:10px">' + (i + 1) + '. ' + esc(pair.scenario) + '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            p.modes.map(m => '<button class="btn btn-ghost btn-sm" data-mode="' + m.id + '">' + esc(m.label) + '</button>').join('') +
          '</div><div data-fb style="font-size:13px;margin-top:8px"></div>' +
        '</div>';
      list.appendChild(row);
      row.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
        if (row.dataset.done) return;
        row.dataset.done = '1';
        answered++;
        const ok = b.dataset.mode === pair.answer;
        if (ok) correct++;
        row.querySelectorAll('[data-mode]').forEach(x => {
          x.disabled = true;
          if (x.dataset.mode === pair.answer) x.style.cssText = 'background:#e6f7f1;border-color:#9fdcc8;color:#0b6b51;font-weight:700';
        });
        if (!ok) b.style.cssText = 'background:#fef3f2;border-color:#f3b4ae;color:#a12a20';
        row.querySelector('[data-fb]').innerHTML = (ok ? '✓ Верно. ' : '✗ Не совсем. ') + esc(pair.explain);
        row.querySelector('[data-fb]').style.color = ok ? '#0b6b51' : '#a12a20';
        if (answered === p.pairs.length) finish();
      }));
    });

    function finish() {
      const res = body.querySelector('[data-res]');
      resultBox(res, {
        tone: correct === p.pairs.length ? 'win' : '',
        title: 'Режимы выбраны: ' + correct + ' из ' + p.pairs.length,
        nums: [
          { v: correct + '/' + p.pairs.length, l: 'верно' }
        ],
        msg: 'Правило простое: сначала цель и цена ошибки, потом скорость. Договор — глубоко, новость — просмотром.'
      });
      ctx.complete({ score: correct, total: p.pairs.length }, ex, {});
    }
  }

  /* ----------------------------- checklist ---------------------------- */
  function checklist(body, ex, ctx) {
    const p = ex.params;
    body.innerHTML =
      '<div data-list>' + p.items.map((it, i) =>
        '<label class="opt" style="margin-bottom:8px" data-i="' + i + '">' +
        '<input type="checkbox"><span class="k">' + (i + 1) + '</span><span>' + esc(it) + '</span></label>').join('') + '</div>' +
      '<div style="margin-top:14px;display:flex;gap:12px;align-items:center">' +
      '<button class="btn btn-primary" data-done disabled>Отметить выполненным</button>' +
      '<span class="muted" data-count>0 из ' + p.items.length + '</span></div>' +
      '<div data-res></div>';
    const boxes = Array.from(body.querySelectorAll('input[type=checkbox]'));
    const btn = body.querySelector('[data-done]');
    const cnt = body.querySelector('[data-count]');
    function upd() {
      boxes.forEach(b => b.closest('.opt').classList.toggle('sel', b.checked));
      const n = boxes.filter(b => b.checked).length;
      cnt.textContent = n + ' из ' + p.items.length;
      btn.disabled = n < p.items.length;
    }
    boxes.forEach(b => b.addEventListener('change', upd));
    btn.addEventListener('click', () => {
      btn.disabled = true;
      boxes.forEach(b => b.disabled = true);
      resultBox(body.querySelector('[data-res]'), {
        tone: 'win',
        title: 'Шаг зафиксирован',
        msg: 'Чек-лист — это не отчёт, а сигнал: действие выполнено. Возвращайтесь к нему, когда начнёте сомневаться в прогрессе.'
      });
      ctx.complete({ checked: boxes.length }, ex, {});
    });
  }

  /* ---------------------------- reflection ---------------------------- */
  function reflection(body, ex, ctx) {
    const p = ex.params;
    const day = ctx.day;
    const saved = A.state.journal[day] || '';
    body.innerHTML =
      '<div style="font-weight:700;margin-bottom:8px">' + esc(p.prompt) + '</div>' +
      '<textarea class="input" rows="5" data-ta placeholder="' + esc(p.placeholder || '') + '">' + esc(saved) + '</textarea>' +
      '<div style="margin-top:10px;display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
      '<button class="btn btn-primary" data-save>Сохранить</button>' +
      '<span class="muted" data-count>' + saved.length + ' символов · минимум ' + p.minChars + '</span></div>' +
      '<div data-res></div>';
    const ta = body.querySelector('[data-ta]');
    const cnt = body.querySelector('[data-count]');
    const btn = body.querySelector('[data-save]');
    ta.addEventListener('input', () => {
      A.state.journal[day] = ta.value;
      A.save();
      cnt.textContent = ta.value.length + ' символов · минимум ' + p.minChars;
      btn.disabled = ta.value.trim().length < p.minChars;
    });
    btn.disabled = (saved.trim().length < p.minChars);
    btn.addEventListener('click', () => {
      A.state.journal[day] = ta.value;
      A.save();
      btn.disabled = true;
      ta.disabled = true;
      resultBox(body.querySelector('[data-res]'), {
        tone: 'win',
        title: 'Записано',
        msg: 'Ответ сохранён в дневнике (раздел «Прогресс»). К нему стоит вернуться в конце курса.'
      });
      ctx.complete({ chars: ta.value.length }, ex, {});
    });
  }

  window.Train = {
    measure, reader, timedread, mask, odd, order, tally, schulte, rings, dots, gears, follow, rush,
    wedge, scan, recall, flexmatch, checklist, reflection,
    askQuestions, stopAll, resultBox, textParas
  };
})();
