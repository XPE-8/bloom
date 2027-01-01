/* ==========================================================================
   Bloom 2027 — Privacy Mode + 4-Digit PIN Lock, Floating Quick-Capture FAB
   (+ Voice-to-Text!), & Fullscreen Zen Mode with Guided Breathing Circle!
   ========================================================================== */
(function () {
  const { dateKey, uid, escapeHTML } = window.BloomData;

  /* ---- 1. Privacy Blur Toggle ---- */
  function applyPrivacy() {
    const on = Boolean(App.state && App.state.settings && App.state.settings.privacyMode);
    document.documentElement.setAttribute('data-privacy', on ? 'true' : 'false');
    const btn = document.getElementById('sidebar-privacy-btn');
    if (btn) {
      btn.classList.toggle('active', on);
      btn.innerHTML = window.icon ? icon(on ? 'eyeOff' : 'eye') : (on ? 'Off' : 'On');
      btn.title = on ? 'Privacy blur ON (click to reveal)' : 'Privacy blur OFF (hide ₹ & journal)';
    }
  }
  function togglePrivacy() {
    App.state.settings.privacyMode = !App.state.settings.privacyMode;
    applyPrivacy();
    App.save();
    App.toast(App.state.settings.privacyMode ? 'Privacy blur ON' : 'Privacy blur OFF');
  }

  /* ---- 2. Optional 4-Digit PIN Lock ---- */
  function showPinLockIfEnabled() {
    const pin = App.state && App.state.settings && App.state.settings.lockPin;
    if (!pin || pin.length !== 4) return;
    if (sessionStorage.getItem('bloom2027_unlocked') === '1') return;

    let entered = '';
    const ov = document.createElement('div');
    ov.className = 'pin-overlay';
    ov.innerHTML = `
      <div class="pin-card glass-panel">
        <div class="brand-year" style="font-size:34px;">2027</div>
        <div style="font-size:13.5px;font-weight:700;color:var(--text-secondary);">Enter your 4-digit PIN</div>
        <div class="pin-dots" id="pin-dots">
          <span class="pin-dot"></span><span class="pin-dot"></span><span class="pin-dot"></span><span class="pin-dot"></span>
        </div>
        <div class="pin-pad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⌫'].map((k) =>
            `<button class="pin-key" data-pkey="${k}">${k}</button>`
          ).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    const updateDots = () => {
      ov.querySelectorAll('.pin-dot').forEach((d, i) => d.classList.toggle('filled', i < entered.length));
    };
    ov.querySelectorAll('[data-pkey]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.pkey;
        if (k === 'C') entered = '';
        else if (k === '⌫') entered = entered.slice(0, -1);
        else if (entered.length < 4) entered += k;
        updateDots();
        if (window.AudioFX) AudioFX.sfx.click();
        if (entered.length === 4) {
          if (entered === pin) {
            sessionStorage.setItem('bloom2027_unlocked', '1');
            if (window.AudioFX) AudioFX.sfx.celebrate();
            ov.remove();
          } else {
            const dots = ov.querySelector('#pin-dots');
            dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
            entered = '';
            setTimeout(updateDots, 260);
          }
        }
      });
    });
  }

  /* ---- 3. Floating Quick-Capture FAB (+ Voice-to-Text Smart Parser!) ---- */
  let captureOpen = false;
  let captureType = 'smart'; // smart | todo | expense | income | note
  let recognition = null;

  function parseAndSaveQuick(text, forcedType) {
    const clean = text.trim();
    if (!clean) return;
    const dKey = App.selectedDate || dateKey();
    const lower = clean.toLowerCase();

    if (forcedType === 'smart') {
      if (lower === 'water' || lower === '+water' || lower.includes('drank water')) {
        const h = App.getHealth(dKey);
        h.water++;
        AudioFX.sfx.water();
        if (window.Pet3D) Pet3D.react('water');
        App.save(); App.renderPage();
        return App.toast(`+1 glass of water (${h.water}/${App.state.settings.waterGoal || 8}) 💧`);
      }
      const expMatch = clean.match(/^(?:spent|paid|expense|bought)?\s*(\d+(?:\.\d+)?)\s+(?:on\s+)?(.+)$/i);
      if (expMatch && /spent|paid|expense|bought|coffee|food|uber|lunch|dinner/i.test(clean)) {
        const amt = Number(expMatch[1]);
        const title = expMatch[2].trim();
        App.state.transactions.unshift({ id: uid('tx'), date: dKey, title, amount: amt, type: 'expense', category: 'General', icon: '🛍️' });
        AudioFX.sfx.coin(1);
        App.save(); App.renderPage();
        return App.toast(`Logged expense: ${App.money(amt)} · ${title}`);
      }
      const incMatch = clean.match(/^(?:income|earned|salary|got)\s+(\d+(?:\.\d+)?)\s*(.*)$/i);
      if (incMatch) {
        const amt = Number(incMatch[1]);
        const title = incMatch[2].trim() || 'Income';
        App.state.transactions.unshift({ id: uid('tx'), date: dKey, title, amount: amt, type: 'income', category: 'Work', icon: '💰' });
        AudioFX.sfx.coin(2);
        App.save(); App.renderPage();
        return App.toast(`Logged income: +${App.money(amt)} · ${title}`);
      }
    }

    if (forcedType === 'expense' || forcedType === 'income') {
      const m = clean.match(/(\d+(?:\.\d+)?)/);
      const amt = m ? Number(m[1]) : 0;
      const title = clean.replace(/(\d+(?:\.\d+)?)/, '').trim() || (forcedType === 'income' ? 'Income' : 'Expense');
      if (!amt) return App.toast('Include an amount (e.g. "coffee 150")');
      App.state.transactions.unshift({ id: uid('tx'), date: dKey, title, amount: amt, type: forcedType, category: 'General', icon: forcedType === 'income' ? '💰' : '🛍️' });
      AudioFX.sfx.coin(1);
      App.save(); App.renderPage();
      return App.toast(`Logged ${forcedType}: ${App.money(amt)} · ${title}`);
    }

    if (forcedType === 'note') {
      if (!App.state.journals[dKey]) App.state.journals[dKey] = { morning: '', evening: '', wins: '' };
      App.state.journals[dKey].evening = (App.state.journals[dKey].evening ? App.state.journals[dKey].evening + '\n' : '') + clean;
      AudioFX.sfx.click();
      App.save(); App.renderPage();
      return App.toast('Saved note to today’s journal 📝');
    }

    // Default -> To-do on selected date!
    if (!App.state.todos[dKey]) App.state.todos[dKey] = [];
    App.state.todos[dKey].push({ id: uid('t'), text: clean, done: false, priority: 'med', tag: 'Quick', estimate: '', subtasks: [] });
    AudioFX.sfx.tick(0);
    App.save(); App.renderPage();
    App.toast(`Added to-do: ${clean}`);
  }

  function closeQuickCapture() {
    captureOpen = false;
    const old = document.getElementById('quick-capture-sheet');
    if (old) old.remove();
    if (recognition) { try { recognition.stop(); } catch (e) {} recognition = null; }
  }

  function toggleQuickCapture() {
    if (captureOpen) { closeQuickCapture(); return; }
    captureOpen = true;
    const sheet = document.createElement('div');
    sheet.id = 'quick-capture-sheet';
    sheet.className = 'quick-capture-sheet';
    sheet.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:13.5px;display:inline-flex;align-items:center;gap:6px;">${window.icon ? icon('zap') : ''} Quick Capture</strong>
        <button class="icon-btn" style="width:26px;height:26px;" id="qc-close">${icon('x')}</button>
      </div>
      <div class="chip-wrap" id="qc-types">
        ${[['smart', '✨ Smart'], ['todo', 'Task'], ['expense', 'Expense'], ['income', 'Income'], ['note', 'Note']].map(([k, l]) =>
          `<button class="chip chip-btn ${captureType === k ? 'active' : ''}" data-qct="${k}">${l}</button>`
        ).join('')}
      </div>
      <form id="qc-form" style="display:flex;gap:6px;">
        <input class="input" id="qc-input" placeholder="e.g. 'spent 150 coffee', 'water', or a task..." style="flex:1;padding:9px 11px;font-size:12.5px;" />
        <button type="button" class="icon-btn mic-btn" id="qc-mic" title="Voice input" style="width:38px;height:38px;">🎤</button>
        <button type="submit" class="btn btn-primary btn-xs">Add</button>
      </form>
    `;
    document.body.appendChild(sheet);
    const inp = sheet.querySelector('#qc-input');
    setTimeout(() => inp.focus(), 40);

    sheet.querySelector('#qc-close').addEventListener('click', closeQuickCapture);
    sheet.querySelectorAll('[data-qct]').forEach((b) => {
      b.addEventListener('click', () => {
        captureType = b.dataset.qct;
        sheet.querySelectorAll('[data-qct]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
      });
    });
    sheet.querySelector('#qc-form').addEventListener('submit', (e) => {
      e.preventDefault();
      parseAndSaveQuick(inp.value, captureType);
      inp.value = '';
      closeQuickCapture();
    });

    const micBtn = sheet.querySelector('#qc-mic');
    micBtn.addEventListener('click', () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return App.toast('Voice input isn’t supported in this browser — type instead!');
      if (recognition) { try { recognition.stop(); } catch (e) {} return; }
      recognition = new SR();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      micBtn.classList.add('recording');
      recognition.onresult = (ev) => {
        const spoken = ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
        inp.value = spoken;
      };
      recognition.onerror = () => App.toast('Could not hear voice clearly');
      recognition.onend = () => { micBtn.classList.remove('recording'); recognition = null; };
      recognition.start();
    });
  }

  function mountFAB() {
    if (document.getElementById('quick-fab')) return;
    const fab = document.createElement('button');
    fab.id = 'quick-fab';
    fab.className = 'quick-fab';
    fab.title = 'Quick Capture (Q)';
    fab.setAttribute('aria-label', 'Quick capture task, expense, or voice note');
    fab.innerHTML = icon('plus');
    fab.addEventListener('click', toggleQuickCapture);
    document.body.appendChild(fab);
  }

  /* ---- 4. Fullscreen Zen Mode + Guided Breathing Circle ---- */
  let zenInterval = null;
  let breathTimeout = null;
  let breathRunning = false;

  function openZenMode() {
    if (document.getElementById('zen-overlay')) return;
    const s = App.state.settings;
    const sceneKey = Scene.getActiveSceneKey(s.scene);
    const seasonKey = Scene.getActiveSeasonKey(s.season, App.selectedDate);
    const ov = document.createElement('div');
    ov.id = 'zen-overlay';
    ov.className = 'zen-overlay';
    ov.innerHTML = `
      <div class="zen-bg">${Scene.renderMountainSVG({ sceneKey, seasonKey, mini: true, showClimber: false, uid: 'zen' })}</div>
      <div class="zen-top">
        <span class="hero-pill">🧘 Zen Mode · ${escapeHTML(App.state.profile.word || 'Bloom')}</span>
        <button class="btn btn-glass btn-sm" id="zen-exit-btn">${icon('x')} Exit Zen</button>
      </div>
      <div class="zen-center">
        <div class="zen-clock" id="zen-clock">${new Date().toTimeString().slice(0, 5)}</div>
        <div class="zen-word">Breathe in the alpine calm</div>
        <div class="breath-orb-wrap">
          <div class="breath-orb" id="zen-orb"></div>
          <span class="breath-label" id="zen-breath-lbl">Ready</span>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-primary btn-sm" id="zen-breath-box">Box 4-4-4-4</button>
          <button class="btn btn-glass btn-sm" id="zen-breath-478">Calm 4-7-8</button>
          <button class="btn btn-soft btn-sm" id="zen-breath-stop">Stop</button>
        </div>
      </div>
      <div class="zen-bottom">
        <button class="btn btn-glass btn-xs" data-zamb="rain">🌧️ Rain</button>
        <button class="btn btn-glass btn-xs" data-zamb="fire">🔥 Fire</button>
        <button class="btn btn-glass btn-xs" data-zamb="wind">🍃 Wind</button>
        <button class="btn btn-glass btn-xs" data-zamb="pad">✨ Warm Pad</button>
        <button class="btn btn-soft btn-xs" id="zen-mute">Mute</button>
      </div>
    `;
    document.body.appendChild(ov);

    const stopBreath = () => {
      breathRunning = false;
      clearTimeout(breathTimeout);
      const orb = ov.querySelector('#zen-orb');
      const lbl = ov.querySelector('#zen-breath-lbl');
      if (orb) orb.className = 'breath-orb';
      if (lbl) lbl.textContent = 'Ready';
    };

    const runCycle = (steps) => {
      stopBreath();
      breathRunning = true;
      let i = 0;
      const orb = ov.querySelector('#zen-orb');
      const lbl = ov.querySelector('#zen-breath-lbl');
      const next = () => {
        if (!breathRunning) return;
        const [text, cls, secs] = steps[i % steps.length];
        lbl.textContent = text;
        orb.style.transitionDuration = `${secs}s`;
        orb.className = `breath-orb ${cls}`;
        if (window.AudioFX) AudioFX.sfx.breathCue ? AudioFX.sfx.breathCue() : AudioFX.sfx.click();
        i++;
        breathTimeout = setTimeout(next, secs * 1000);
      };
      next();
    };

    ov.querySelector('#zen-breath-box').addEventListener('click', () => runCycle([['Inhale', 'expand', 4], ['Hold', 'hold', 4], ['Exhale', 'shrink', 4], ['Rest', '', 4]]));
    ov.querySelector('#zen-breath-478').addEventListener('click', () => runCycle([['Inhale', 'expand', 4], ['Hold', 'hold', 7], ['Exhale', 'shrink', 8]]));
    ov.querySelector('#zen-breath-stop').addEventListener('click', stopBreath);

    ov.querySelectorAll('[data-zamb]').forEach((b) => {
      b.addEventListener('click', () => {
        const ch = b.dataset.zamb;
        const cur = AudioFX.getAmbientVolumes()[ch] || 0;
        AudioFX.setAmbient(ch, cur > 0 ? 0 : 0.45);
        b.classList.toggle('btn-primary', cur <= 0);
        b.classList.toggle('btn-glass', cur > 0);
      });
    });
    ov.querySelector('#zen-mute').addEventListener('click', () => {
      AudioFX.stopAllAmbient();
      ov.querySelectorAll('[data-zamb]').forEach((b) => { b.classList.remove('btn-primary'); b.classList.add('btn-glass'); });
    });

    zenInterval = setInterval(() => {
      const el = ov.querySelector('#zen-clock');
      if (el) el.textContent = new Date().toTimeString().slice(0, 5);
    }, 5000);

    const closeZen = () => {
      stopBreath();
      clearInterval(zenInterval);
      ov.remove();
    };
    ov.querySelector('#zen-exit-btn').addEventListener('click', closeZen);
    window.__closeZenMode = closeZen;
  }

  window.Features = {
    applyPrivacy,
    togglePrivacy,
    showPinLockIfEnabled,
    mountFAB,
    toggleQuickCapture,
    closeQuickCapture,
    openZenMode
  };
})();
