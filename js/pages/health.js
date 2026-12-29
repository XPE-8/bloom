/* ==========================================================================
   Bloom 2027 — Page 4: Health (Water Glass, Draggable Sleep Arc Dial,
   This Week Chart, Steps Gauge, Workouts Logger Ring, Meals & Groceries)
   ========================================================================== */
(function () {
  const { dateKey, addDays, escapeHTML, uid } = window.BloomData;

  let selectedWorkout = 'Walk';
  let selectedDur = 30;
  const WORKOUT_TYPES = ['Walk', 'Run', 'Gym', 'Yoga', 'Pilates', 'Dance', 'Cycle', 'Swim', 'Other'];
  const DURATIONS = [15, 30, 45, 60, 90];

  function sleepArcPath(hours) {
    // Semi-circle arc from left (26,118) to right (166,118), center (96,118), r=70
    const cx = 96, cy = 118, r = 70;
    const clamped = Math.max(0, Math.min(12, hours));
    const ratio = clamped / 12;
    const angle = Math.PI - ratio * Math.PI;
    const ex = cx + r * Math.cos(angle);
    const ey = cy - r * Math.sin(angle);
    return { d: `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`, kx: ex, ky: ey };
  }

  function render(container) {
    const state = App.state;
    const dKey = App.selectedDate;
    const h = App.getHealth(dKey);
    const s = state.settings;
    const waterGoal = s.waterGoal || 8;
    const sleepGoal = s.sleepGoal || 8;
    const stepsGoal = s.stepsGoal || 8000;
    const workoutGoal = s.workoutGoal || 3;

    // Weekly workouts (7-day window ending on selectedDate)
    const weekStart = addDays(dKey, -6);
    const weekWorkouts = (state.workouts || []).filter((w) => w.date >= weekStart && w.date <= dKey);
    const wPct = Math.min(1, weekWorkouts.length / workoutGoal);
    const wCirc = 2 * Math.PI * 44;

    // Steps ring
    const sPct = Math.min(1, (h.steps || 0) / stepsGoal);
    const sCirc = 2 * Math.PI * 56;

    // Sleep dial
    const dial = sleepArcPath(h.sleep || 0);

    // 7-day dual bar chart data
    const weekBars = [];
    for (let i = 6; i >= 0; i--) {
      const k = addDays(dKey, -i);
      const day = App.state.healthLogs[k] || { sleep: 0, water: 0 };
      weekBars.push({
        k,
        day: new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' }),
        sleep: day.sleep || 0,
        water: day.water || 0
      });
    }

    const sceneKey = Scene.getActiveSceneKey(s.scene);
    const dark = Scene.SCENES[sceneKey].darkText;
    const waterFillPct = Math.min(100, Math.round(((h.water || 0) / waterGoal) * 100));

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'health' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">${dKey === dateKey() ? 'TODAY · RESETS 12 AM' : `SAVED HISTORY · ${dKey}`}</div>
            <h1 class="page-title">Health</h1>
            <div class="date-nav-pill" style="margin-top:8px;background:rgba(255,255,255,0.76);color:#262244;gap:6px;">
              <button class="icon-btn" id="h-prev-day" style="width:22px;height:22px;background:rgba(38,34,68,0.10);color:#262244;" title="Previous day">${icon('chevronLeft')}</button>
              <input type="date" id="h-date-picker" value="${dKey}" style="border:none;background:transparent;font-weight:800;font-size:11.5px;color:#262244;outline:none;cursor:pointer;font-family:inherit;" />
              <button class="icon-btn" id="h-next-day" style="width:22px;height:22px;background:rgba(38,34,68,0.10);color:#262244;" title="Next day">${icon('chevronRight')}</button>
              ${dKey !== dateKey() ? `<button id="h-today-btn" style="font-size:11px;font-weight:800;color:var(--accent);padding:0 4px;">Today</button>` : ''}
            </div>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${weekWorkouts.length}/${workoutGoal}</div>
            <div class="kpi-sub">workouts that week</div>
          </div>
        </section>

        <!-- Top 3 Widgets: Water, Sleep Dial, This Week Dual Bar -->
        <div class="health-top-grid">
          <section class="glass-card reveal reveal-1">
            <div class="section-header" style="margin-bottom:8px;">
              <h2 class="section-title">Water</h2>
              <span class="section-sub">tap the glass</span>
            </div>
            <div class="water-widget">
              <button class="water-glass-btn" id="water-glass-tap" aria-label="Add one glass of water">
                <div class="water-glass-outline">
                  <div class="water-liquid" style="height:${waterFillPct}%;">
                    <div class="water-wave"></div>
                  </div>
                </div>
              </button>
              <div class="water-stats">
                <div class="dot-num" id="water-count">${h.water || 0}</div>
                <div class="muted" style="font-size:12.5px;font-weight:700;margin:4px 0 12px;">of ${waterGoal} glasses</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  <button class="btn btn-primary btn-xs" id="water-add-btn">+1 glass</button>
                  <button class="btn btn-glass btn-xs" id="water-undo-btn">Undo</button>
                </div>
              </div>
            </div>
          </section>

          <section class="glass-card reveal reveal-2">
            <div class="section-header" style="margin-bottom:4px;">
              <h2 class="section-title">Sleep</h2>
              <span class="section-sub">drag the dial</span>
            </div>
            <div class="sleep-dial-wrap">
              <svg class="sleep-dial-svg" id="sleep-dial-svg" viewBox="0 0 192 140">
                <path d="M 26 118 A 70 70 0 0 1 166 118" fill="none" stroke="var(--ring-track)" stroke-width="14" stroke-linecap="round"/>
                <path id="sleep-arc-fill" d="${dial.d}" fill="none" stroke="url(#sleepGrad)" stroke-width="14" stroke-linecap="round"/>
                <defs>
                  <linearGradient id="sleepGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#f09c5a"/>
                    <stop offset="55%" stop-color="#6cc29f"/>
                    <stop offset="100%" stop-color="#6f6ee0"/>
                  </linearGradient>
                </defs>
                <text x="20" y="136" font-size="10" fill="var(--text-muted)" font-weight="700">0h</text>
                <text x="90" y="34" font-size="10" fill="var(--text-muted)" font-weight="700">6h</text>
                <text x="158" y="136" font-size="10" fill="var(--text-muted)" font-weight="700">12h</text>
                <circle id="sleep-knob" cx="${dial.kx.toFixed(1)}" cy="${dial.ky.toFixed(1)}" r="10" fill="#ffffff" stroke="var(--accent)" stroke-width="3.5" style="filter:drop-shadow(0 3px 8px rgba(0,0,0,0.2))"/>
              </svg>
              <div class="sleep-readout">
                <span class="dot-num" id="sleep-hours-txt">${h.sleep || 0}</span>
                <span class="muted" style="font-size:12.5px;font-weight:700;">hours · goal ${sleepGoal}h</span>
              </div>
            </div>
          </section>

          <section class="glass-card reveal reveal-3">
            <div class="section-header" style="margin-bottom:4px;">
              <h2 class="section-title">This week</h2>
              <span class="section-sub">sleep & water</span>
            </div>
            <div class="week-chart">
              ${weekBars.map((b) => `
                <div class="week-bar-col" title="${b.k}: ${b.sleep}h sleep, ${b.water} glasses">
                  <div class="week-bar-pair">
                    <div class="week-bar sleep" style="height:${Math.min(100, Math.round((b.sleep / 10) * 100))}%;"></div>
                    <div class="week-bar water" style="height:${Math.min(100, Math.round((b.water / waterGoal) * 100))}%;"></div>
                  </div>
                  <span class="week-bar-day">${b.day}</span>
                </div>
              `).join('')}
            </div>
            <div class="legend-row" style="justify-content:center;margin-top:8px;">
              <span class="legend-chip"><span class="legend-swatch" style="background:#6c63cc;"></span>Sleep</span>
              <span class="legend-chip"><span class="legend-swatch" style="background:#5ab6ec;"></span>Water</span>
            </div>
          </section>
        </div>

        <!-- Steps & Workouts -->
        <div class="health-mid-grid">
          <section class="glass-card reveal reveal-2">
            <div class="section-header">
              <h2 class="section-title">Steps</h2>
              <span class="section-sub">goal ${stepsGoal.toLocaleString()}</span>
            </div>
            <div class="steps-wrap">
              <div class="steps-gauge">
                <svg viewBox="0 0 136 136">
                  <circle cx="68" cy="68" r="56" fill="none" stroke="var(--ring-track)" stroke-width="11"/>
                  <circle cx="68" cy="68" r="56" fill="none" stroke="url(#stepsGrad)" stroke-width="11" stroke-linecap="round"
                    stroke-dasharray="${sCirc.toFixed(2)}" stroke-dashoffset="${(sCirc * (1 - sPct)).toFixed(2)}"/>
                  <defs><linearGradient id="stepsGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f2a460"/><stop offset="100%" stop-color="#7c72e6"/></linearGradient></defs>
                </svg>
                <div class="steps-center">
                  <div class="dot-num">${(h.steps || 0).toLocaleString()}</div>
                  <div class="muted" style="font-size:10.5px;font-weight:700;">of ${(stepsGoal / 1000).toFixed(0)}k</div>
                </div>
              </div>
              <div class="steps-controls">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button class="btn btn-primary btn-xs" data-stepadd="500">+500</button>
                  <button class="btn btn-soft btn-xs" data-stepadd="1000">+1,000</button>
                  <button class="btn btn-glass btn-xs" data-stepadd="2500">+2,500</button>
                </div>
                <div style="display:flex;gap:6px;">
                  <input class="input" type="number" id="steps-custom-inp" placeholder="Set exact steps" style="padding:7px 10px;font-size:12px;" />
                  <button class="btn btn-glass btn-xs" id="steps-set-btn">Set</button>
                </div>
                <button class="btn btn-danger btn-xs" id="steps-reset-btn" style="align-self:flex-start;">Reset</button>
              </div>
            </div>
          </section>

          <section class="glass-card reveal reveal-3">
            <div class="section-header">
              <h2 class="section-title">Workouts</h2>
              <span class="section-sub">goal ${workoutGoal} a week</span>
            </div>
            <div class="workout-layout">
              <div class="workout-ring-box">
                <svg viewBox="0 0 112 112">
                  <circle cx="56" cy="56" r="44" fill="none" stroke="var(--ring-track)" stroke-width="10"/>
                  <circle cx="56" cy="56" r="44" fill="none" stroke="#5b57c8" stroke-width="10" stroke-linecap="round"
                    stroke-dasharray="${wCirc.toFixed(2)}" stroke-dashoffset="${(wCirc * (1 - wPct)).toFixed(2)}"/>
                </svg>
                <div class="workout-ring-center">
                  <div class="dot-num">${weekWorkouts.length}</div>
                  <div class="muted" style="font-size:10px;font-weight:700;">this week</div>
                </div>
              </div>

              <div class="workout-chips-area">
                <div class="chip-wrap">
                  ${WORKOUT_TYPES.map((t) => `<button class="chip chip-btn ${selectedWorkout === t ? 'active' : ''}" data-wtype="${t}">${t}</button>`).join('')}
                </div>
                <div class="chip-wrap" style="align-items:center;">
                  ${DURATIONS.map((d) => `<button class="chip chip-btn ${selectedDur === d ? 'active' : ''}" data-wdur="${d}">${d} min</button>`).join('')}
                  <button class="btn btn-primary btn-xs" id="log-workout-btn">${icon('plus')} Log workout</button>
                </div>
                <div class="workout-history-list">
                  ${(state.workouts || []).slice(0, 6).map((w) => `
                    <span class="workout-log-pill">
                      <span>${new Date(w.date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })}: ${escapeHTML(w.type)} ${w.duration}m</span>
                      <button style="opacity:0.55;" data-wdel="${w.id}" aria-label="Remove workout">×</button>
                    </span>
                  `).join('') || `<span class="muted" style="font-size:12px;">No workouts logged yet.</span>`}
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Meals & Groceries -->
        <section class="glass-card reveal reveal-4">
          <div class="section-header">
            <h2 class="section-title">Meals & groceries</h2>
            <span class="section-sub">Tap to edit today's fuel</span>
          </div>
          <div class="meals-grid">
            ${[['breakfast', '🌅 Breakfast'], ['lunch', '☀️ Lunch'], ['dinner', '🌙 Dinner'], ['snack', '🍵 Snack']].map(([k, lbl]) => `
              <div class="meal-card">
                <label style="font-size:11.5px;font-weight:800;color:var(--text-secondary);">${lbl}</label>
                <input class="input" data-meal="${k}" value="${escapeHTML((h.meals && h.meals[k]) || '')}" placeholder="Log ${k}..." style="padding:8px 10px;font-size:12.5px;" />
              </div>
            `).join('')}
          </div>

          <div style="border-top:1px solid var(--glass-border-subtle);padding-top:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <span style="font-size:13px;font-weight:800;">🛒 Groceries list</span>
              <form id="grocery-form" style="display:flex;gap:6px;flex:1;max-width:340px;">
                <input class="input" id="grocery-inp" placeholder="Add grocery item..." style="padding:7px 11px;font-size:12.5px;" />
                <button class="btn btn-primary btn-xs" type="submit">Add</button>
              </form>
              <button class="btn btn-glass btn-xs" id="grocery-clear-btn">Clear checked</button>
            </div>
            <div class="grocery-wrap">
              ${(state.groceries || []).map((g) => `
                <div class="grocery-chip ${g.checked ? 'checked' : ''}" data-grtoggle="${g.id}">
                  <span>${g.checked ? '✓' : '○'}</span>
                  <span>${escapeHTML(g.name)}</span>
                  <button data-grdel="${g.id}" style="opacity:0.5;margin-left:2px;" aria-label="Delete item">×</button>
                </div>
              `).join('') || `<span class="muted" style="font-size:12px;">Your grocery list is empty.</span>`}
            </div>
          </div>
        </section>
      </div>
    `;

    // Date switcher on Health
    container.querySelector('#h-prev-day').addEventListener('click', () => { App.selectedDate = addDays(dKey, -1); render(container); });
    container.querySelector('#h-next-day').addEventListener('click', () => { App.selectedDate = addDays(dKey, 1); render(container); });
    container.querySelector('#h-date-picker').addEventListener('change', (e) => {
      if (e.target.value) { App.selectedDate = e.target.value; render(container); }
    });
    const ht = container.querySelector('#h-today-btn');
    if (ht) ht.addEventListener('click', () => { App.selectedDate = dateKey(); render(container); });

    // Water handlers
    const bumpWater = (delta, el) => {
      h.water = Math.max(0, (h.water || 0) + delta);
      if (delta > 0) {
        AudioFX.sfx.water();
        if (h.water === waterGoal) {
          App.addXP(20, el, 'Hydrated!');
          Effects.burstConfetti();
          App.toast('Daily water goal hit! 💧');
        }
      }
      App.checkBadges(); App.save(); render(container);
    };
    container.querySelector('#water-glass-tap').addEventListener('click', (e) => bumpWater(1, e.currentTarget));
    container.querySelector('#water-add-btn').addEventListener('click', (e) => bumpWater(1, e.currentTarget));
    container.querySelector('#water-undo-btn').addEventListener('click', () => bumpWater(-1));

    // Draggable Sleep Arc Dial
    const dialSvg = container.querySelector('#sleep-dial-svg');
    let draggingDial = false;
    const updateFromPointer = (ev) => {
      const rect = dialSvg.getBoundingClientRect();
      const x = ((ev.clientX - rect.left) / rect.width) * 192;
      const y = ((ev.clientY - rect.top) / rect.height) * 140;
      let ang = Math.atan2(118 - y, x - 96);
      if (ang < 0) ang = x < 96 ? Math.PI : 0;
      const ratio = 1 - Math.max(0, Math.min(Math.PI, ang)) / Math.PI;
      const hrs = Math.round(ratio * 24) / 2; // 0.5h increments!
      h.sleep = hrs;
      const p = sleepArcPath(hrs);
      dialSvg.querySelector('#sleep-arc-fill').setAttribute('d', p.d);
      dialSvg.querySelector('#sleep-knob').setAttribute('cx', p.kx.toFixed(1));
      dialSvg.querySelector('#sleep-knob').setAttribute('cy', p.ky.toFixed(1));
      container.querySelector('#sleep-hours-txt').textContent = hrs;
      App.save();
    };
    dialSvg.addEventListener('pointerdown', (e) => { draggingDial = true; dialSvg.setPointerCapture(e.pointerId); updateFromPointer(e); });
    dialSvg.addEventListener('pointermove', (e) => { if (draggingDial) updateFromPointer(e); });
    dialSvg.addEventListener('pointerup', () => { draggingDial = false; AudioFX.sfx.click(); render(container); });

    // Steps
    container.querySelectorAll('[data-stepadd]').forEach((b) => {
      b.addEventListener('click', () => {
        h.steps = (h.steps || 0) + Number(b.dataset.stepadd);
        AudioFX.sfx.tick(3);
        if (h.steps >= stepsGoal) App.toast('Steps goal reached! 👟✨');
        App.save(); render(container);
      });
    });
    container.querySelector('#steps-set-btn').addEventListener('click', () => {
      const v = parseInt(container.querySelector('#steps-custom-inp').value, 10);
      if (!isNaN(v) && v >= 0) { h.steps = v; App.save(); render(container); }
    });
    container.querySelector('#steps-reset-btn').addEventListener('click', () => { h.steps = 0; App.save(); render(container); });

    // Workouts
    container.querySelectorAll('[data-wtype]').forEach((b) => {
      b.addEventListener('click', () => { selectedWorkout = b.dataset.wtype; render(container); });
    });
    container.querySelectorAll('[data-wdur]').forEach((b) => {
      b.addEventListener('click', () => { selectedDur = Number(b.dataset.wdur); render(container); });
    });
    container.querySelector('#log-workout-btn').addEventListener('click', (e) => {
      state.workouts.unshift({ id: uid('w'), date: dKey, type: selectedWorkout, duration: selectedDur });
      AudioFX.sfx.celebrate();
      App.addXP(30, e.currentTarget, 'Workout');
      if (App.rewardPet) App.rewardPet(`Human finished a ${selectedWorkout} workout!`, { growth: 5, bond: 5 });
      App.save(); render(container);
      App.toast(`Logged ${selectedWorkout} · ${selectedDur} min 💪`);
    });
    container.querySelectorAll('[data-wdel]').forEach((b) => {
      b.addEventListener('click', () => {
        state.workouts = state.workouts.filter((x) => x.id !== b.dataset.wdel);
        App.save(); render(container);
      });
    });

    // Meals
    container.querySelectorAll('[data-meal]').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (!h.meals) h.meals = { breakfast: '', lunch: '', dinner: '', snack: '' };
        h.meals[inp.dataset.meal] = inp.value;
        App.save();
      });
    });

    // Groceries
    container.querySelector('#grocery-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = container.querySelector('#grocery-inp').value.trim();
      if (!v) return;
      state.groceries.push({ id: uid('gr'), name: v, checked: false });
      AudioFX.sfx.click();
      App.save(); render(container);
    });
    container.querySelectorAll('[data-grtoggle]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-grdel]')) return;
        const g = state.groceries.find((x) => x.id === el.dataset.grtoggle);
        if (g) { g.checked = !g.checked; AudioFX.sfx.click(); App.save(); render(container); }
      });
    });
    container.querySelectorAll('[data-grdel]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        state.groceries = state.groceries.filter((x) => x.id !== b.dataset.grdel);
        App.save(); render(container);
      });
    });
    container.querySelector('#grocery-clear-btn').addEventListener('click', () => {
      state.groceries = state.groceries.filter((x) => !x.checked);
      App.save(); render(container);
    });
  }

  App.registerPage('health', { render });
})();
