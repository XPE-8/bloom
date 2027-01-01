/* ==========================================================================
   Bloom 2027 — Focus & Pomodoro Studio + 17-Sound Procedural Mixer
   Features: 25/5 Pomodoro · 50/10 Deep Work · Custom Focus/Break Timer ·
             Work/Break Auto Cycle · Daily Focus Goal · Full-Screen Mode ·
             Distraction-Free Mode · Prioritized To-Do List · Focus Stats ·
             17-Sound Mixer w/ Categories & Save Favourite Combinations
   ========================================================================== */
(function () {
  const { dateKey, addDays, uid, escapeHTML } = window.BloomData;

  let mode = 'pomodoro'; // pomodoro | deep | sprint | custom
  let phase = 'focus';   // focus | break
  let soundCat = 'all';  // all | nature | noise | music | places | active
  let remainingSec = 25 * 60;
  let totalSec = 25 * 60;
  let running = false;
  let interval = null;
  let sessionTag = 'Deep Work';
  let linkedVal = '';
  let autoCycle = true;
  let breakReminder = true;
  let distractionFree = false;

  const MODES = {
    pomodoro: { label: '25 / 5', full: 'Pomodoro 25/5', focus: 25, brk: 5 },
    deep: { label: '50 / 10', full: 'Deep Work 50/10', focus: 50, brk: 10 },
    sprint: { label: '15 / 3', full: 'Quick Sprint 15/3', focus: 15, brk: 3 },
    custom: { label: 'Custom', full: 'Custom Timer', focus: 35, brk: 7 }
  };

  const SOUNDS = [
    { id: 'rain', cat: 'nature', emoji: '🌧️', name: 'Rain sounds', desc: 'Gentle steady rain' },
    { id: 'heavy_rain', cat: 'nature', emoji: '☔', name: 'Heavy rain', desc: 'Full downpour wash' },
    { id: 'thunder', cat: 'nature', emoji: '⛈️', name: 'Thunderstorm', desc: 'Rain + distant thunder' },
    { id: 'ocean', cat: 'nature', emoji: '🌊', name: 'Ocean waves', desc: 'Rolling coastal swell' },
    { id: 'forest', cat: 'nature', emoji: '🌲', name: 'Forest ambience', desc: 'Breeze in pines' },
    { id: 'birds', cat: 'nature', emoji: '🐦', name: 'Birds chirping', desc: 'Soft morning song' },
    { id: 'river', cat: 'nature', emoji: '🏞️', name: 'River sounds', desc: 'Babbling stream' },
    { id: 'fire', cat: 'places', emoji: '🔥', name: 'Fireplace', desc: 'Warm hearth crackle' },
    { id: 'cafe', cat: 'places', emoji: '☕', name: 'Coffee shop', desc: 'Soft murmur & clinks' },
    { id: 'library', cat: 'places', emoji: '📚', name: 'Library ambience', desc: 'Hushed room & pages' },
    { id: 'fan', cat: 'places', emoji: '🌀', name: 'Fan sounds', desc: 'Steady box-fan hum' },
    { id: 'white', cat: 'noise', emoji: '⬜', name: 'White noise', desc: 'Crisp masking hiss' },
    { id: 'brown', cat: 'noise', emoji: '🟫', name: 'Brown noise', desc: 'Deep focus rumble' },
    { id: 'pink', cat: 'noise', emoji: '🌸', name: 'Pink noise', desc: 'Balanced soft noise' },
    { id: 'piano', cat: 'music', emoji: '🎹', name: 'Soft piano', desc: 'Gentle felt-piano notes' },
    { id: 'lofi', cat: 'music', emoji: '🎧', name: 'Lo-fi beats', desc: 'Muted Rhodes & pulse' },
    { id: 'ambient', cat: 'music', emoji: '✨', name: 'Ambient music', desc: 'Warm ethereal chords' }
  ];

  const BUILTIN_PRESETS = [
    { name: 'Rainy Library', mix: { rain: 0.45, library: 0.4 } },
    { name: 'Cozy Cabin', mix: { fire: 0.55, thunder: 0.25 } },
    { name: 'Lo-Fi Study', mix: { lofi: 0.5, rain: 0.28 } },
    { name: 'Ocean Calm', mix: { ocean: 0.55, piano: 0.35 } }
  ];

  function getModeMins(m = mode) {
    if (m === 'custom') {
      const s = App.state.settings || {};
      return { focus: Math.max(1, Number(s.pomodoroFocusMins) || 35), brk: Math.max(1, Number(s.pomodoroBreakMins) || 7) };
    }
    return { focus: MODES[m].focus, brk: MODES[m].brk };
  }

  function fmt(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateClockDOM() {
    const text = fmt(remainingSec);
    const clk = document.getElementById('focus-clock');
    const fsClk = document.getElementById('fs-focus-clock');
    const arc = document.getElementById('focus-arc');
    if (clk) clk.textContent = text;
    if (fsClk) fsClk.textContent = text;
    if (arc) {
      const c = 2 * Math.PI * 108;
      arc.setAttribute('stroke-dashoffset', String(c * (1 - (totalSec > 0 ? remainingSec / totalSec : 0))));
    }
  }

  function notifyBreak(msg) {
    if (!breakReminder) return;
    App.toast(msg);
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Bloom Focus Studio', { body: msg }); } catch (e) {}
    }
  }

  function finishPhase() {
    clearInterval(interval);
    running = false;
    const dKey = App.selectedDate || dateKey();
    const mins = Math.max(1, Math.round(totalSec / 60));
    AudioFX.sfx.timerDone();

    if (phase === 'focus') {
      Effects.burstConfetti(window.innerWidth * 0.5, window.innerHeight * 0.35, 85);
      let linkedLabel = '';
      if (linkedVal && linkedVal.startsWith('todo:')) {
        const t = (App.state.todos[dKey] || []).find((x) => x.id === linkedVal.slice(5));
        if (t) { linkedLabel = t.text; if (!t.done) t.done = true; }
      }
      if (!App.state.focusSessions) App.state.focusSessions = [];
      App.state.focusSessions.unshift({ id: uid('f'), date: dKey, minutes: mins, tag: sessionTag, linkedTitle: linkedLabel });
      App.addXP(mins, null, `${mins}m Focus`);
      App.save();

      if (window.Rewards) {
        Rewards.showTaskCheckup({
          title: linkedLabel || `${MODES[mode].full} Session`,
          kind: 'FOCUS COMPLETE',
          xp: mins,
          coins: Math.max(6, Math.round(mins / 3))
        });
      }

      if (autoCycle) {
        phase = 'break';
        const bm = getModeMins().brk;
        totalSec = bm * 60;
        remainingSec = totalSec;
        notifyBreak(`Time for a ${bm}m break — rest your eyes & stretch!`);
      } else {
        remainingSec = getModeMins().focus * 60;
        totalSec = remainingSec;
      }
    } else {
      phase = 'focus';
      const fm = getModeMins().focus;
      totalSec = fm * 60;
      remainingSec = totalSec;
      notifyBreak(`Break finished — ready for ${fm}m of calm focus!`);
    }
    if (App.activePage === 'focus') App.renderPage();
  }

  function applyMix(mixObj) {
    AudioFX.stopAllAmbient();
    Object.entries(mixObj || {}).forEach(([id, val]) => {
      if (val > 0) AudioFX.setAmbient(id, Number(val));
    });
  }

  function openFullscreenFocus() {
    if (document.getElementById('fs-focus-overlay')) return;
    const dKey = App.selectedDate || dateKey();
    const linkedTodo = linkedVal.startsWith('todo:')
      ? (App.state.todos[dKey] || []).find((x) => x.id === linkedVal.slice(5))
      : null;
    const ov = document.createElement('div');
    ov.id = 'fs-focus-overlay';
    ov.className = 'fs-focus-overlay';
    ov.innerHTML = `
      <div class="fs-focus-top">
        <span class="mono-tag">${phase === 'focus' ? 'DEEP FOCUS · DISTRACTION FREE' : 'REST & BREATHE BREAK'}</span>
        <button class="btn btn-glass btn-sm" id="fs-exit-btn">${icon('x')} Exit full-screen</button>
      </div>
      <div class="fs-focus-center">
        ${linkedTodo ? `<div class="fs-task-pill">${escapeHTML(linkedTodo.text)}</div>` : `<div class="mono-tag" style="color:var(--accent);">${escapeHTML(sessionTag)}</div>`}
        <div class="fs-clock" id="fs-focus-clock">${fmt(remainingSec)}</div>
        <div style="display:flex;gap:10px;">
          <button class="btn btn-primary" id="fs-toggle-btn">${running ? 'Pause' : 'Start'}</button>
          <button class="btn btn-glass" id="fs-reset-btn">Reset</button>
          <button class="btn btn-soft" id="fs-skip-btn">${phase === 'focus' ? 'Finish & break' : 'Back to focus'}</button>
        </div>
      </div>
      <div class="fs-focus-bottom">
        ${BUILTIN_PRESETS.map((p, i) => `<button class="btn btn-glass btn-xs" data-fspreset="${i}">${p.name}</button>`).join('')}
        <button class="btn btn-soft btn-xs" id="fs-mute-btn">Mute</button>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector('#fs-exit-btn').addEventListener('click', () => ov.remove());
    ov.querySelector('#fs-toggle-btn').addEventListener('click', (e) => {
      if (running) { clearInterval(interval); running = false; e.currentTarget.textContent = 'Start'; }
      else {
        running = true; e.currentTarget.textContent = 'Pause';
        interval = setInterval(() => { remainingSec--; updateClockDOM(); if (remainingSec <= 0) { ov.remove(); finishPhase(); } }, 1000);
      }
      if (App.activePage === 'focus') App.renderPage();
    });
    ov.querySelector('#fs-reset-btn').addEventListener('click', () => {
      clearInterval(interval); running = false;
      remainingSec = totalSec; updateClockDOM();
      ov.querySelector('#fs-toggle-btn').textContent = 'Start';
    });
    ov.querySelector('#fs-skip-btn').addEventListener('click', () => { ov.remove(); finishPhase(); });
    ov.querySelectorAll('[data-fspreset]').forEach((b) => b.addEventListener('click', () => {
      const p = BUILTIN_PRESETS[Number(b.dataset.fspreset)];
      applyMix(p.mix); App.toast(`Mix: ${p.name}`);
    }));
    ov.querySelector('#fs-mute-btn').addEventListener('click', () => { AudioFX.stopAllAmbient(); App.toast('Audio muted'); });
  }

  function render(container) {
    const state = App.state;
    const s = state.settings;
    if (!Array.isArray(state.soundMixes)) state.soundMixes = [];
    if (!s.focusGoalMins) s.focusGoalMins = 120;
    const dKey = App.selectedDate || dateKey();
    const sceneKey = Scene.getActiveSceneKey(s.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    const sessions = state.focusSessions || [];
    const todayMins = sessions.filter((x) => x.date === dKey).reduce((a, b) => a + (b.minutes || 0), 0);
    const weekStart = addDays(dKey, -6);
    const weekMins = sessions.filter((x) => x.date >= weekStart && x.date <= dKey).reduce((a, b) => a + (b.minutes || 0), 0);
    const avgMins = sessions.length ? Math.round(sessions.reduce((a, b) => a + (b.minutes || 0), 0) / sessions.length) : 0;
    const goalPct = Math.min(100, Math.round((todayMins / Math.max(1, s.focusGoalMins)) * 100));
    const todos = (state.todos[dKey] || []).slice().sort((a, b) => {
      const rank = { high: 0, med: 1, low: 2 };
      return Number(a.done) - Number(b.done) || (rank[a.priority || 'med'] - rank[b.priority || 'med']);
    });

    const vols = AudioFX.getAmbientVolumes();
    const activeSoundCount = SOUNDS.filter((sn) => (vols[sn.id] || 0) > 0.01).length;
    const shownSounds = SOUNDS.filter((sn) => {
      if (soundCat === 'all') return true;
      if (soundCat === 'active') return (vols[sn.id] || 0) > 0.01;
      return sn.cat === soundCat;
    });

    const c = 2 * Math.PI * 108;
    const pct = totalSec > 0 ? remainingSec / totalSec : 1;
    const weekDays = [];
    for (let i = 6; i >= 0; i--) {
      const k = addDays(dKey, -i);
      const mins = sessions.filter((x) => x.date === k).reduce((a, b) => a + b.minutes, 0);
      weekDays.push({ k, label: new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' }), mins });
    }
    const maxW = Math.max(s.focusGoalMins || 60, ...weekDays.map((w) => w.mins));

    container.innerHTML = `
      <div class="page-stack ${distractionFree ? 'focus-df-mode' : ''}">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'focus' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">${phase === 'focus' ? 'FOCUS & POMODORO' : 'REST BREAK'}</div>
            <h1 class="page-title">Focus Studio</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${todayMins}m</div>
            <div class="kpi-sub">of ${s.focusGoalMins}m goal (${goalPct}%)</div>
          </div>
        </section>

        <!-- Clean Top Controls: Modes + Distraction-Free + Full-Screen -->
        <div class="focus-top-strip reveal reveal-1">
          <div class="pill-tabs">
            ${Object.entries(MODES).map(([k, v]) => `
              <button class="pill-tab ${mode === k ? 'active' : ''}" data-fmode="${k}">${v.label}</button>
            `).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button class="btn ${distractionFree ? 'btn-primary' : 'btn-glass'} btn-xs" id="df-toggle-btn">${distractionFree ? 'Show panels' : 'Distraction-free'}</button>
            <button class="btn btn-soft btn-xs" id="fs-open-btn">Full-screen focus</button>
          </div>
        </div>

        <div class="focus-grid ${distractionFree ? 'df-single' : ''}">
          <!-- Timer Card -->
          <section class="glass-card focus-timer-card reveal reveal-1">
            ${mode === 'custom' ? `
              <div style="display:flex;gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap;justify-content:center;">
                <label class="muted" style="font-size:11.5px;font-weight:700;">Focus <input class="input" type="number" id="cust-fm" min="1" max="180" value="${s.pomodoroFocusMins || 35}" style="width:62px;padding:5px 8px;display:inline-block;" />m</label>
                <label class="muted" style="font-size:11.5px;font-weight:700;">Break <input class="input" type="number" id="cust-bm" min="1" max="60" value="${s.pomodoroBreakMins || 7}" style="width:58px;padding:5px 8px;display:inline-block;" />m</label>
                <button class="btn btn-glass btn-xs" id="cust-apply-btn">Set</button>
              </div>` : ''}

            <div class="mono-tag" style="color:var(--accent);margin-bottom:4px;">${phase === 'focus' ? 'WORK SESSION' : 'BREAK TIME'}</div>

            <div class="timer-ring-shell ${running ? 'running' : ''}">
              <div class="timer-breathe"></div>
              <svg viewBox="0 0 248 248">
                <circle cx="124" cy="124" r="108" fill="none" stroke="var(--ring-track)" stroke-width="9"/>
                <circle id="focus-arc" cx="124" cy="124" r="108" fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round"
                  stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(2)}" style="transition:stroke-dashoffset 0.7s linear;"/>
              </svg>
              <div class="timer-readout">
                <div class="timer-clock" id="focus-clock">${fmt(remainingSec)}</div>
                <div class="timer-phase">${running ? (phase === 'focus' ? 'Deep flow' : 'Rest eyes') : MODES[mode].full}</div>
              </div>
            </div>

            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-bottom:12px;">
              ${['Deep Work', 'Study', 'Reading', 'Creative', 'Admin'].map((t) =>
                `<button class="chip chip-btn ${sessionTag === t ? 'active' : ''}" data-ftag="${t}">${t}</button>`
              ).join('')}
            </div>

            <div class="timer-controls">
              <button class="btn btn-primary" id="focus-toggle-btn">${running ? `${icon('pause')} Pause` : `${icon('play')} Start`}</button>
              <button class="btn btn-glass btn-sm" id="focus-plus5-btn">+5m</button>
              <button class="btn btn-glass btn-sm" id="focus-reset-btn">Reset</button>
              <button class="btn btn-soft btn-sm" id="focus-finish-btn">Finish</button>
            </div>

            <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;margin-top:16px;font-size:12px;font-weight:600;color:var(--text-secondary);">
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="fc-auto" ${autoCycle ? 'checked' : ''} /> Auto work/break switch</label>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="fc-brem" ${breakReminder ? 'checked' : ''} /> Break reminders</label>
            </div>
          </section>

          <!-- Prioritized Focus To-Do List + Daily Focus Goal (hidden in distraction-free mode) -->
          ${!distractionFree ? `
            <div style="display:flex;flex-direction:column;gap:18px;">
              <section class="glass-card reveal reveal-2">
                <div class="section-header" style="margin-bottom:10px;">
                  <div><h2 class="section-title">Daily focus goal</h2><div class="section-sub">${todayMins} of ${s.focusGoalMins} minutes today</div></div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <input class="input" type="number" id="fg-inp" value="${s.focusGoalMins}" min="15" step="15" style="width:74px;padding:6px 8px;font-size:12px;" />
                    <button class="btn btn-glass btn-xs" id="fg-save-btn">Goal</button>
                  </div>
                </div>
                <div class="mini-progress-track" style="height:7px;margin-bottom:12px;"><div class="mini-progress-fill" style="width:${goalPct}%;"></div></div>
                <div class="health-kpi-strip" style="grid-template-columns:repeat(3,1fr);">
                  <div class="hkpi"><span class="mono-tag">TODAY</span><strong>${todayMins}m</strong></div>
                  <div class="hkpi"><span class="mono-tag">7 DAYS</span><strong>${weekMins}m</strong></div>
                  <div class="hkpi"><span class="mono-tag">AVG</span><strong>${avgMins}m</strong></div>
                </div>
              </section>

              <section class="glass-card reveal reveal-3">
                <div class="section-header" style="margin-bottom:10px;">
                  <div><h2 class="section-title">Focus tasks</h2><div class="section-sub">Prioritized & synced with Today</div></div>
                </div>
                <form id="ftodo-form" style="display:flex;gap:6px;margin-bottom:10px;">
                  <input class="input" id="ftodo-inp" placeholder="Add a priority task..." style="flex:1;padding:8px 11px;font-size:12.5px;" />
                  <select class="select" id="ftodo-prio" style="width:82px;padding:8px;">
                    <option value="high">High</option>
                    <option value="med" selected>Med</option>
                    <option value="low">Low</option>
                  </select>
                  <button class="btn btn-primary btn-xs" type="submit">Add</button>
                </form>
                <div class="todo-list" style="max-height:220px;overflow-y:auto;">
                  ${todos.map((t) => {
                    const isLinked = linkedVal === `todo:${t.id}`;
                    return `
                      <div class="todo-item ${t.done ? 'done' : ''}" style="padding:8px 10px;border-color:${isLinked ? 'var(--accent)' : ''};">
                        <button class="todo-checkbox" data-fttog="${t.id}">${icon('check')}</button>
                        <div class="todo-text-col">
                          <div class="todo-text" style="font-size:12.5px;">${escapeHTML(t.text)}</div>
                          <div class="todo-tags"><span class="priority-dot prio-${t.priority || 'med'}"></span><span class="muted" style="font-size:10px;text-transform:uppercase;">${t.priority || 'med'}</span></div>
                        </div>
                        <button class="btn ${isLinked ? 'btn-primary' : 'btn-glass'} btn-xs" data-ftlink="${t.id}">${isLinked ? 'Active' : 'Focus'}</button>
                      </div>`;
                  }).join('') || `<div class="muted" style="font-size:12px;text-align:center;padding:12px;">Add a task above to lock it onto your timer.</div>`}
                </div>
              </section>
            </div>` : ''}
        </div>

        <!-- 17-Sound Procedural Focus Sound Library & Custom Mixer -->
        <section class="glass-card reveal reveal-2">
          <div class="section-header" style="margin-bottom:12px;">
            <div>
              <h2 class="section-title">Sound Library & Mixer</h2>
              <div class="section-sub">17 live browser-generated sounds · ${activeSoundCount} active · mix individual volumes</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <button class="btn btn-soft btn-xs" id="save-mix-btn">+ Save current mix</button>
              <button class="btn btn-glass btn-xs" id="mute-ambient-btn">Mute all</button>
            </div>
          </div>

          <!-- Curated & Saved Favourite Combinations -->
          <div class="chip-wrap" style="margin-bottom:12px;">
            ${BUILTIN_PRESETS.map((p, i) => `<button class="chip chip-btn" data-preset="${i}">${p.name}</button>`).join('')}
            ${state.soundMixes.map((m) => `
              <span class="chip chip-btn active" style="gap:6px;" data-savedmix="${m.id}">
                <span>${escapeHTML(m.name)}</span>
                <button data-delmix="${m.id}" style="opacity:0.8;font-size:12px;" aria-label="Remove mix">×</button>
              </span>
            `).join('')}
          </div>

          <!-- Category Filter Tabs (Keeps 17-sound mixer ultra clean!) -->
          <div class="pill-tabs" style="margin-bottom:14px;overflow-x:auto;max-width:100%;">
            ${[['all', 'All (17)'], ['nature', 'Nature'], ['noise', 'Noise'], ['music', 'Music'], ['places', 'Places'], ['active', `Active (${activeSoundCount})`]].map(([k, l]) =>
              `<button class="pill-tab ${soundCat === k ? 'active' : ''}" data-scat="${k}">${l}</button>`
            ).join('')}
          </div>

          <div class="sound-cards-grid">
            ${shownSounds.map((sn) => {
              const v = Math.round((vols[sn.id] || 0) * 100);
              return `
                <div class="sound-tile ${v > 0 ? 'active' : ''}" data-srow="${sn.id}">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span style="font-size:18px;">${sn.emoji}</span>
                      <div>
                        <div style="font-size:12.5px;font-weight:700;line-height:1.2;">${sn.name}</div>
                        <div class="muted" style="font-size:10.5px;">${sn.desc}</div>
                      </div>
                    </div>
                    <span class="mono-num muted" style="font-size:11px;font-weight:700;" data-amb-lbl="${sn.id}">${v}%</span>
                  </div>
                  <input class="range-slider" type="range" min="0" max="100" value="${v}" data-amb="${sn.id}" aria-label="${sn.name} volume" />
                </div>`;
            }).join('') || `<div class="muted" style="grid-column:1/-1;text-align:center;padding:24px;font-size:12.5px;">No sounds playing yet — move any slider or tap a preset above!</div>`}
          </div>
        </section>

        <!-- Focus Statistics & Session History -->
        ${!distractionFree ? `
          <section class="glass-card reveal reveal-3">
            <div class="section-header" style="margin-bottom:8px;">
              <div><h2 class="section-title">Focus History & Stats</h2><div class="section-sub">${sessions.length} total sessions logged</div></div>
            </div>
            <div class="week-chart" style="height:112px;margin-bottom:12px;">
              ${weekDays.map((w) => `
                <div class="week-bar-col" title="${w.k}: ${w.mins}m">
                  <div class="week-bar-pair"><div class="week-bar sleep" style="width:18px;height:${Math.max(4, Math.round((w.mins / maxW) * 100))}%;"></div></div>
                  <span class="week-bar-day">${w.label.slice(0, 2)}</span>
                </div>
              `).join('')}
            </div>
            <div class="workout-history-list">
              ${sessions.slice(0, 12).map((x) => `
                <span class="workout-log-pill">
                  <span>${x.date.slice(5)} · ${escapeHTML(x.tag)} ${x.minutes}m${x.linkedTitle ? ` (${escapeHTML(x.linkedTitle.slice(0, 18))})` : ''}</span>
                  <button style="opacity:0.55;" data-fdel="${x.id}">×</button>
                </span>
              `).join('') || `<span class="muted" style="font-size:12px;">Finish your first focus session to build history.</span>`}
            </div>
          </section>` : ''}
      </div>
    `;

    // Mode, Distraction-Free & Full-screen controls
    container.querySelectorAll('[data-fmode]').forEach((b) => b.addEventListener('click', () => {
      clearInterval(interval); running = false;
      mode = b.dataset.fmode; phase = 'focus';
      const fm = getModeMins().focus;
      totalSec = fm * 60; remainingSec = totalSec;
      render(container);
    }));
    const custApply = container.querySelector('#cust-apply-btn');
    if (custApply) custApply.addEventListener('click', () => {
      s.pomodoroFocusMins = Math.max(1, Number(container.querySelector('#cust-fm').value) || 35);
      s.pomodoroBreakMins = Math.max(1, Number(container.querySelector('#cust-bm').value) || 7);
      phase = 'focus'; totalSec = s.pomodoroFocusMins * 60; remainingSec = totalSec;
      App.save(); render(container);
    });
    container.querySelector('#df-toggle-btn').addEventListener('click', () => { distractionFree = !distractionFree; render(container); });
    container.querySelector('#fs-open-btn').addEventListener('click', openFullscreenFocus);
    container.querySelectorAll('[data-ftag]').forEach((b) => b.addEventListener('click', () => { sessionTag = b.dataset.ftag; render(container); }));
    container.querySelector('#fc-auto').addEventListener('change', (e) => { autoCycle = e.target.checked; });
    container.querySelector('#fc-brem').addEventListener('change', async (e) => {
      breakReminder = e.target.checked;
      if (breakReminder && 'Notification' in window && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (err) {}
      }
    });
    container.querySelector('#focus-toggle-btn').addEventListener('click', () => {
      if (running) { clearInterval(interval); running = false; }
      else {
        running = true; AudioFX.sfx.click();
        if (window.Pet3D) Pet3D.react('focus');
        interval = setInterval(() => { remainingSec--; updateClockDOM(); if (remainingSec <= 0) finishPhase(); }, 1000);
      }
      render(container);
    });
    container.querySelector('#focus-plus5-btn').addEventListener('click', () => { remainingSec += 300; totalSec += 300; updateClockDOM(); });
    container.querySelector('#focus-reset-btn').addEventListener('click', () => { clearInterval(interval); running = false; remainingSec = totalSec; render(container); });
    container.querySelector('#focus-finish-btn').addEventListener('click', finishPhase);

    // Goal & Focus Tasks
    const fgBtn = container.querySelector('#fg-save-btn');
    if (fgBtn) fgBtn.addEventListener('click', () => {
      s.focusGoalMins = Math.max(15, Number(container.querySelector('#fg-inp').value) || 120);
      App.save(); render(container); App.toast(`Daily focus goal: ${s.focusGoalMins}m`);
    });
    const ftForm = container.querySelector('#ftodo-form');
    if (ftForm) ftForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = container.querySelector('#ftodo-inp').value.trim();
      if (!text) return;
      if (!state.todos[dKey]) state.todos[dKey] = [];
      state.todos[dKey].push({ id: uid('t'), text, priority: container.querySelector('#ftodo-prio').value, done: false });
      AudioFX.sfx.click(); App.save(); render(container);
    });
    container.querySelectorAll('[data-ftlink]').forEach((b) => b.addEventListener('click', () => {
      const k = `todo:${b.dataset.ftlink}`;
      linkedVal = linkedVal === k ? '' : k;
      render(container);
    }));
    container.querySelectorAll('[data-fttog]').forEach((b) => b.addEventListener('click', () => {
      const list = state.todos[dKey] || [];
      const t = list.find((x) => x.id === b.dataset.fttog);
      if (!t) return;
      t.done = !t.done;
      if (t.done) {
        AudioFX.sfx.tick(2); App.addXP(10, b); App.save(); render(container);
        if (window.Rewards) Rewards.showTaskCheckup({
          title: t.text, kind: 'TASK COMPLETE', xp: 10, coins: 5,
          doneCount: list.filter((x) => x.done).length, totalCount: list.length,
          isAllDone: list.every((x) => x.done)
        });
        return;
      }
      App.save(); render(container);
    }));

    // 17-Sound Mixer + Categories + Custom Saved Combos
    container.querySelectorAll('[data-scat]').forEach((b) => b.addEventListener('click', () => { soundCat = b.dataset.scat; render(container); }));
    container.querySelectorAll('[data-amb]').forEach((sl) => sl.addEventListener('input', () => {
      const id = sl.dataset.amb; const pctVal = Number(sl.value);
      AudioFX.setAmbient(id, pctVal / 100);
      const lbl = container.querySelector(`[data-amb-lbl="${id}"]`);
      if (lbl) lbl.textContent = `${pctVal}%`;
      const row = container.querySelector(`[data-srow="${id}"]`);
      if (row) row.classList.toggle('active', pctVal > 0);
    }));
    container.querySelector('#mute-ambient-btn').addEventListener('click', () => { AudioFX.stopAllAmbient(); render(container); });
    container.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
      const p = BUILTIN_PRESETS[Number(b.dataset.preset)];
      applyMix(p.mix); render(container); App.toast(`Mix: ${p.name}`);
    }));
    container.querySelector('#save-mix-btn').addEventListener('click', () => {
      const curVols = AudioFX.getAmbientVolumes();
      const mix = {};
      SOUNDS.forEach((sn) => { if ((curVols[sn.id] || 0) > 0.01) mix[sn.id] = Number(curVols[sn.id].toFixed(2)); });
      if (!Object.keys(mix).length) return App.toast('Turn on at least one sound slider first!');
      App.openModal({
        title: 'Save sound combination',
        bodyHTML: `<div class="field"><label>Mix name</label><input class="input" id="sm-name" placeholder="e.g. Late Night Rain + Piano" /></div>`,
        footerHTML: `<button class="btn btn-primary btn-sm" id="sm-save">Save mix</button>`,
        onMount: (b, f) => f.querySelector('#sm-save').addEventListener('click', () => {
          const name = b.querySelector('#sm-name').value.trim();
          if (!name) return;
          state.soundMixes.push({ id: uid('mx'), name, mix });
          App.save(); App.closeModal(); render(container); App.toast(`Saved "${name}"`);
        })
      });
    });
    container.querySelectorAll('[data-savedmix]').forEach((b) => b.addEventListener('click', (e) => {
      if (e.target.closest('[data-delmix]')) return;
      const m = state.soundMixes.find((x) => x.id === b.dataset.savedmix);
      if (m) { applyMix(m.mix); render(container); App.toast(`Loaded "${m.name}"`); }
    }));
    container.querySelectorAll('[data-delmix]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); state.soundMixes = state.soundMixes.filter((x) => x.id !== b.dataset.delmix); App.save(); render(container);
    }));
    container.querySelectorAll('[data-fdel]').forEach((b) => b.addEventListener('click', () => {
      state.focusSessions = state.focusSessions.filter((x) => x.id !== b.dataset.fdel); App.save(); render(container);
    }));
  }

  App.registerPage('focus', { render });
})();
