/* ==========================================================================
   Bloom 2027 — Page 2: Focus & Ambient Soundscape Studio
   Breathing Pomodoro / Deep Flow Timer + Live Procedural Audio Mixer
   ========================================================================== */
(function () {
  const { dateKey, addDays, uid, escapeHTML } = window.BloomData;

  let mode = 'pomodoro'; // pomodoro | deep | break | custom
  const MODES = {
    pomodoro: { label: 'Pomodoro', mins: 25 },
    deep: { label: 'Deep flow', mins: 50 },
    break: { label: 'Soft break', mins: 10 },
    custom: { label: 'Sprint', mins: 15 }
  };
  let remainingSec = MODES[mode].mins * 60;
  let totalSec = remainingSec;
  let running = false;
  let interval = null;
  let sessionTag = 'Deep Work';
  let linkedVal = ''; // '' | 'todo:<id>' | 'goal:<id>'
  let autoCompleteLink = true;

  const CHANNELS = [
    { id: 'rain', emoji: '🌧️', name: 'Mountain rain', desc: 'Filtered pink rain' },
    { id: 'fire', emoji: '🔥', name: 'Cabin hearth', desc: 'Cozy crackle' },
    { id: 'wind', emoji: '🍃', name: 'Alpine wind', desc: 'Breathing breeze' },
    { id: 'brown', emoji: '🌊', name: 'Brown noise', desc: 'Deep focus mask' },
    { id: 'pad', emoji: '✨', name: 'Warm chord pad', desc: 'Serene harmonic hum' }
  ];

  function fmt(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateRingDOM() {
    const clock = document.getElementById('focus-clock');
    const arc = document.getElementById('focus-arc');
    if (clock) clock.textContent = fmt(remainingSec);
    if (arc) {
      const c = 2 * Math.PI * 108;
      const pct = totalSec > 0 ? remainingSec / totalSec : 0;
      arc.setAttribute('stroke-dashoffset', String(c * (1 - pct)));
    }
  }

  function finishSession() {
    clearInterval(interval);
    running = false;
    const mins = Math.round(totalSec / 60);
    const dKey = App.selectedDate || dateKey();
    let linkedLabel = '';
    AudioFX.sfx.timerDone();
    Effects.burstConfetti(window.innerWidth * 0.5, window.innerHeight * 0.35, 95);

    if (mode !== 'break') {
      if (linkedVal && linkedVal.startsWith('todo:')) {
        const tid = linkedVal.slice(5);
        const list = App.state.todos[dKey] || [];
        const t = list.find((x) => x.id === tid);
        if (t) {
          linkedLabel = t.text;
          if (autoCompleteLink && !t.done) {
            t.done = true;
            App.addXP(10, null, 'Task done');
          }
        }
      } else if (linkedVal && linkedVal.startsWith('goal:')) {
        const gid = linkedVal.slice(5);
        const g = (App.state.goals || []).find((x) => x.id === gid);
        if (g) {
          linkedLabel = g.title;
          if (autoCompleteLink) {
            g.current = Math.min(g.target, (g.current || 0) + (g.step || 1));
            if (g.current >= g.target) App.toast(`GOAL HIT: ${g.title} 🏆`);
          }
        }
      }
      App.state.focusSessions.unshift({
        id: uid('f'),
        date: dKey,
        minutes: mins,
        tag: sessionTag,
        linkedTitle: linkedLabel || ''
      });
      App.addXP(mins, null, `${mins}m Focus`);
      App.save();
      App.toast(`Session complete! +${mins}m logged${linkedLabel ? ` · ${linkedLabel}` : ''} 🧘`);
    } else {
      App.toast('Break complete — ready for another gentle climb!');
    }
    remainingSec = totalSec;
    if (App.activePage === 'focus') App.renderPage();
  }

  function render(container) {
    const sceneKey = Scene.getActiveSceneKey(App.state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;
    const sessions = App.state.focusSessions || [];
    const todayMins = sessions.filter((s) => s.date === dateKey()).reduce((a, b) => a + b.minutes, 0);
    const totalMins = sessions.reduce((a, b) => a + b.minutes, 0);
    const vols = AudioFX.getAmbientVolumes();
    const c = 2 * Math.PI * 108;
    const pct = totalSec > 0 ? remainingSec / totalSec : 1;

    const weekDays = [];
    for (let i = 6; i >= 0; i--) {
      const k = addDays(dateKey(), -i);
      const mins = sessions.filter((s) => s.date === k).reduce((a, b) => a + b.minutes, 0);
      weekDays.push({ k, label: new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' }), mins });
    }
    const maxW = Math.max(50, ...weekDays.map((w) => w.mins));

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'focus' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}</div>
            <h1 class="page-title">Focus Studio</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${todayMins}m</div>
            <div class="kpi-sub">today · ${totalMins}m total</div>
          </div>
        </section>

        <div class="focus-grid">
          <section class="glass-card focus-timer-card reveal reveal-1">
            <div class="pill-tabs">
              ${Object.entries(MODES).map(([k, v]) => `
                <button class="pill-tab ${mode === k ? 'active' : ''}" data-fmode="${k}">${v.label} · ${v.mins}m</button>
              `).join('')}
            </div>

            <div class="timer-ring-shell ${running ? 'running' : ''}" id="timer-ring-shell">
              <div class="timer-breathe"></div>
              <svg viewBox="0 0 248 248">
                <circle cx="124" cy="124" r="108" fill="none" stroke="var(--ring-track)" stroke-width="10"/>
                <circle id="focus-arc" cx="124" cy="124" r="108" fill="none" stroke="url(#focusGrad)" stroke-width="10" stroke-linecap="round"
                  stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(2)}" style="transition:stroke-dashoffset 0.8s linear;"/>
                <defs>
                  <linearGradient id="focusGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="var(--accent)"/>
                    <stop offset="100%" stop-color="var(--accent-2)"/>
                  </linearGradient>
                </defs>
              </svg>
              <div class="timer-readout">
                <div class="timer-clock" id="focus-clock">${fmt(remainingSec)}</div>
                <div class="timer-phase">${running ? 'Breathing focus' : MODES[mode].label}</div>
              </div>
            </div>

            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-bottom:12px;">
              ${['Deep Work', 'Creative', 'Reading', 'Admin', 'Study'].map((t) =>
                `<button class="chip chip-btn ${sessionTag === t ? 'active' : ''}" data-ftag="${t}">${t}</button>`
              ).join('')}
            </div>

            <!-- Focus <-> Task / Goal Linker -->
            <div class="glass-sub" style="width:100%;max-width:380px;padding:10px 12px;margin-bottom:14px;text-align:left;display:flex;flex-direction:column;gap:7px;">
              <label style="font-size:11px;font-weight:800;color:var(--text-secondary);">🎯 Link session to a Today task or 2027 goal</label>
              <select class="select" id="focus-link-select" style="padding:7px 10px;font-size:12.5px;">
                <option value="">No link (free focus)</option>
                ${((App.state.todos[App.selectedDate || dateKey()] || []).filter((t) => !t.done)).map((t) =>
                  `<option value="todo:${t.id}" ${linkedVal === `todo:${t.id}` ? 'selected' : ''}>Task: ${escapeHTML(t.text)}</option>`
                ).join('')}
                ${(App.state.goals || []).map((g) =>
                  `<option value="goal:${g.id}" ${linkedVal === `goal:${g.id}` ? 'selected' : ''}>Goal: ${escapeHTML(g.title)}</option>`
                ).join('')}
              </select>
              <label style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--text-muted);cursor:pointer;">
                <input type="checkbox" id="focus-auto-cb" ${autoCompleteLink ? 'checked' : ''} />
                Auto-complete task / +1 step on goal when timer finishes
              </label>
            </div>

            <div class="timer-controls">
              <button class="btn btn-primary" id="focus-toggle-btn">${running ? `${icon('pause')} Pause` : `${icon('play')} Start`}</button>
              <button class="btn btn-glass" id="focus-plus5-btn" title="Add 5 minutes">+5 min</button>
              <button class="btn btn-glass" id="focus-reset-btn">${icon('refresh')} Reset</button>
              <button class="btn btn-soft" id="focus-complete-btn" title="Log session early">${icon('check')} Log now</button>
            </div>
          </section>

          <div style="display:flex;flex-direction:column;gap:18px;">
            <!-- Live Ambient Sound Mixer -->
            <section class="glass-card reveal reveal-2">
              <div class="section-header">
                <div>
                  <h2 class="section-title">Ambient soundscape</h2>
                  <div class="section-sub">Generated live in your browser · mix & match</div>
                </div>
                <button class="btn btn-glass btn-xs" id="mute-ambient-btn">Mute all</button>
              </div>
              <div class="mixer-grid">
                ${CHANNELS.map((ch) => {
                  const v = Math.round((vols[ch.id] || 0) * 100);
                  return `
                    <div class="sound-row ${v > 0 ? 'active' : ''}" data-srow="${ch.id}">
                      <span class="sound-emoji">${ch.emoji}</span>
                      <div class="sound-info">
                        <div class="sound-name">${ch.name}</div>
                        <div class="sound-desc">${ch.desc}</div>
                      </div>
                      <input class="range-slider" type="range" min="0" max="100" value="${v}" data-amb="${ch.id}" aria-label="${ch.name} volume" />
                      <span class="mono-num" style="font-size:11.5px;width:34px;text-align:right;" data-amb-lbl="${ch.id}">${v}%</span>
                    </div>`;
                }).join('')}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                <button class="chip chip-btn" data-preset="cabin">🔥 Cozy cabin</button>
                <button class="chip chip-btn" data-preset="rainy">🌧️ Rainy study</button>
                <button class="chip chip-btn" data-preset="summit">🏔️ Summit calm</button>
              </div>
            </section>

            <!-- Focus History Chart -->
            <section class="glass-card reveal reveal-3">
              <div class="section-header">
                <h2 class="section-title">Last 7 days</h2>
                <span class="section-sub">Minutes focused</span>
              </div>
              <div class="week-chart" style="height:122px;">
                ${weekDays.map((w) => `
                  <div class="week-bar-col" title="${w.k}: ${w.mins} min">
                    <div class="week-bar-pair">
                      <div class="week-bar sleep" style="width:16px;height:${Math.max(4, Math.round((w.mins / maxW) * 100))}%;"></div>
                    </div>
                    <span class="week-bar-day">${w.label}</span>
                  </div>
                `).join('')}
              </div>
              <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:6px;">
                ${sessions.slice(0, 6).map((s) => `
                  <span class="workout-log-pill">
                    <span>${escapeHTML(s.tag)} · ${s.minutes}m${s.linkedTitle ? ` · ${escapeHTML(s.linkedTitle.slice(0, 18))}` : ''}</span>
                    <button style="opacity:0.55;" data-fdel="${s.id}" aria-label="Delete session">×</button>
                  </span>
                `).join('') || `<span class="muted" style="font-size:12px;">Complete a sprint to log your first session.</span>`}
              </div>
            </section>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-fmode]').forEach((b) => {
      b.addEventListener('click', () => {
        clearInterval(interval); running = false;
        mode = b.dataset.fmode;
        totalSec = MODES[mode].mins * 60;
        remainingSec = totalSec;
        render(container);
      });
    });
    container.querySelectorAll('[data-ftag]').forEach((b) => {
      b.addEventListener('click', () => {
        sessionTag = b.dataset.ftag;
        container.querySelectorAll('[data-ftag]').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
      });
    });
    container.querySelector('#focus-link-select').addEventListener('change', (e) => { linkedVal = e.target.value; });
    container.querySelector('#focus-auto-cb').addEventListener('change', (e) => { autoCompleteLink = e.target.checked; });
    container.querySelector('#focus-toggle-btn').addEventListener('click', () => {
      if (running) {
        clearInterval(interval); running = false;
      } else {
        running = true;
        AudioFX.sfx.click();
        if (window.Pet3D) Pet3D.react('focus');
        interval = setInterval(() => {
          remainingSec--;
          updateRingDOM();
          if (remainingSec <= 0) finishSession();
        }, 1000);
      }
      render(container);
    });
    container.querySelector('#focus-plus5-btn').addEventListener('click', () => {
      remainingSec += 300;
      totalSec += 300;
      updateRingDOM();
      AudioFX.sfx.click();
    });
    container.querySelector('#focus-reset-btn').addEventListener('click', () => {
      clearInterval(interval); running = false;
      remainingSec = totalSec;
      render(container);
    });
    container.querySelector('#focus-complete-btn').addEventListener('click', () => {
      finishSession();
    });

    // Mixer sliders
    container.querySelectorAll('[data-amb]').forEach((sl) => {
      sl.addEventListener('input', () => {
        const id = sl.dataset.amb;
        const pct = Number(sl.value);
        AudioFX.setAmbient(id, pct / 100);
        const lbl = container.querySelector(`[data-amb-lbl="${id}"]`);
        if (lbl) lbl.textContent = `${pct}%`;
        const row = container.querySelector(`[data-srow="${id}"]`);
        if (row) row.classList.toggle('active', pct > 0);
      });
    });
    container.querySelector('#mute-ambient-btn').addEventListener('click', () => {
      AudioFX.stopAllAmbient();
      render(container);
    });
    container.querySelectorAll('[data-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        AudioFX.stopAllAmbient();
        const p = b.dataset.preset;
        if (p === 'cabin') { AudioFX.setAmbient('fire', 0.55); AudioFX.setAmbient('wind', 0.25); }
        if (p === 'rainy') { AudioFX.setAmbient('rain', 0.55); AudioFX.setAmbient('brown', 0.35); }
        if (p === 'summit') { AudioFX.setAmbient('wind', 0.42); AudioFX.setAmbient('pad', 0.45); }
        render(container);
        App.toast(`Soundscape preset: ${p}`);
      });
    });
    container.querySelectorAll('[data-fdel]').forEach((b) => {
      b.addEventListener('click', () => {
        App.state.focusSessions = App.state.focusSessions.filter((x) => x.id !== b.dataset.fdel);
        App.save();
        render(container);
      });
    });
  }

  App.registerPage('focus', { render });
})();
