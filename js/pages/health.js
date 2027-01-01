/* ==========================================================================
   Bloom 2027 — Clean 5-Tab Health & Wellness Hub
   Tabs: Dashboard · Water · Sleep & Activity · Food · Wellness
   Features: Crisp Illustrated SVG Water Glass, Bed/Wake Sleep Calc & Dial,
             Weekly Workout Plan (Mon–Sun), Weekly Meal Plan (Mon–Sun),
             Optional Med Reminders, Breathing Studio, Health/Doctor Journal,
             Health Calendar, Progress Graphs & Wellness Tips
   ========================================================================== */
(function () {
  const { dateKey, addDays, escapeHTML, uid, MOODS } = window.BloomData;

  let activeTab = 'dashboard'; // dashboard | water | sleep | food | wellness
  let graphRange = 7; // 7 | 30
  let selectedWorkout = 'Walk';
  let selectedDur = 30;
  let planDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
  let mealDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
  let breathInt = null;
  let breathActive = false;

  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const WORKOUT_TYPES = ['Walk', 'Run', 'Gym', 'Yoga', 'Pilates', 'Dance', 'Cycle', 'Swim', 'Stretch'];
  const DURATIONS = [15, 30, 45, 60, 90];
  const BALANCE_TAGS = ['Balanced', 'High Protein', 'Fresh Greens', 'Light', 'Treat'];
  const WELLNESS_TIPS = [
    { cat: 'Hydration', tip: 'Drink a full glass of water right after waking up before checking your phone.' },
    { cat: 'Sleep', tip: 'Dim bright screens 30 minutes before bed to support natural melatonin rhythm.' },
    { cat: 'Movement', tip: 'Stand, roll your shoulders, and walk for 2 minutes every hour of sitting.' },
    { cat: 'Nutrition', tip: 'Aim to include color (fruit/veg), protein, and slow carbs on most main plates.' },
    { cat: 'Mind', tip: 'Four slow cycles of box breathing (4-4-4-4) gently lowers acute stress tension.' }
  ];

  function ensureExtras() {
    const st = App.state;
    if (!st.workoutPlan) st.workoutPlan = { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] };
    DAYS.forEach((d) => { if (!Array.isArray(st.workoutPlan[d])) st.workoutPlan[d] = []; });
    if (!st.mealPlan) st.mealPlan = { Mon: {}, Tue: {}, Wed: {}, Thu: {}, Fri: {}, Sat: {}, Sun: {} };
    DAYS.forEach((d) => { if (!st.mealPlan[d]) st.mealPlan[d] = { breakfast: '', lunch: '', dinner: '', snack: '' }; });
    if (!Array.isArray(st.meds)) st.meds = [];
    if (!Array.isArray(st.healthJournal)) st.healthJournal = [];
    if (!Array.isArray(st.workouts)) st.workouts = [];
    if (!Array.isArray(st.groceries)) st.groceries = [];
    return st;
  }

  function ensureDayHealth(dKey) {
    const h = App.getHealth(dKey);
    if (h.water === undefined) h.water = 0;
    if (h.sleep === undefined) h.sleep = 0;
    if (h.bedTime === undefined) h.bedTime = '';
    if (h.wakeTime === undefined) h.wakeTime = '';
    if (h.sleepQuality === undefined) h.sleepQuality = 0;
    if (h.steps === undefined) h.steps = 0;
    if (h.activeMins === undefined) h.activeMins = 0;
    if (!h.meals) h.meals = { breakfast: '', lunch: '', dinner: '', snack: '' };
    if (!h.mealNotes) h.mealNotes = '';
    if (!Array.isArray(h.mealTags)) h.mealTags = [];
    if (!h.medsDone) h.medsDone = {};
    if (h.stressNote === undefined) h.stressNote = '';
    return h;
  }

  /* Crisp Illustrated SVG Water Glass — Unmistakable at 0% AND 100%! */
  function renderWaterGlassSVG(current, goal, size = 'md', idSuffix = 'main') {
    const pct = Math.max(0, Math.min(1, goal > 0 ? current / goal : 0));
    const glassTopY = 18;
    const glassBotY = 166;
    const usableH = glassBotY - glassTopY - 6;
    const fillH = Math.round(usableH * pct);
    const fillY = glassBotY - fillH;
    const wCls = size === 'lg' ? 'water-svg-lg' : 'water-svg-md';
    const isDark = ['aurora', 'olivia-velvet'].includes(App.state.settings.theme);
    const strokeCol = isDark ? 'rgba(220, 232, 255, 0.78)' : '#3d5870';
    const bgTint = isDark ? 'rgba(130, 178, 224, 0.10)' : 'rgba(215, 236, 252, 0.34)';

    return `
      <svg class="water-tumbler-svg ${wCls}" viewBox="0 0 128 184" role="img" aria-label="Water glass ${current} of ${goal}">
        <defs>
          <clipPath id="wClip-${idSuffix}">
            <path d="M 18 22 L 110 22 L 99 162 Q 98 168 91 168 L 37 168 Q 30 168 29 162 Z"/>
          </clipPath>
          <linearGradient id="wFill-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#7fd3f8"/>
            <stop offset="100%" stop-color="#2e88cf"/>
          </linearGradient>
          <linearGradient id="wSheen-${idSuffix}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="rgba(255,255,255,0.52)"/>
            <stop offset="35%" stop-color="rgba(255,255,255,0.08)"/>
            <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
          </linearGradient>
        </defs>

        <!-- Base drop shadow -->
        <ellipse cx="64" cy="173" rx="34" ry="4.5" fill="rgba(28, 42, 62, 0.14)"/>

        <!-- Glass interior tint (visible even when completely empty!) -->
        <path d="M 18 22 L 110 22 L 99 162 Q 98 168 91 168 L 37 168 Q 30 168 29 162 Z" fill="${bgTint}"/>

        <!-- Animated Water Level inside clip -->
        <g clip-path="url(#wClip-${idSuffix})">
          <rect x="8" y="${fillY}" width="112" height="${fillH + 14}" fill="url(#wFill-${idSuffix})" style="transition:all 0.45s cubic-bezier(0.34,1.45,0.64,1);"/>
          ${pct > 0.02 ? `
            <path d="M 0 ${fillY} Q 32 ${fillY - 6} 64 ${fillY} T 128 ${fillY} T 192 ${fillY} L 192 ${fillY + 12} L 0 ${fillY + 12} Z"
              fill="#a8e4ff" opacity="0.75" class="water-svg-wave"/>
            <circle cx="46" cy="${Math.min(158, fillY + 26)}" r="3" fill="rgba(255,255,255,0.45)"/>
            <circle cx="76" cy="${Math.min(152, fillY + 42)}" r="2" fill="rgba(255,255,255,0.4)"/>
          ` : ''}
          <!-- Diagonal glass highlight sheen -->
          <path d="M 22 22 L 42 22 L 46 168 L 32 168 Z" fill="url(#wSheen-${idSuffix})"/>
        </g>

        <!-- Subtle level measurement ticks -->
        ${[0.25, 0.5, 0.75].map((fr) => {
          const ty = glassBotY - Math.round(usableH * fr);
          return `<line x1="88" y1="${ty}" x2="96" y2="${ty}" stroke="${strokeCol}" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>`;
        }).join('')}

        <!-- Crisp Tumbler Glass Outline + Top Rim -->
        <path d="M 18 22 L 29 162 Q 30 168 37 168 L 91 168 Q 98 168 99 162 L 110 22"
          fill="none" stroke="${strokeCol}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="64" cy="22" rx="46" ry="6.5" fill="rgba(255,255,255,0.22)" stroke="${strokeCol}" stroke-width="2.6"/>
        <!-- Heavy glass bottom thickness -->
        <path d="M 33 159 Q 64 164 95 159" fill="none" stroke="${strokeCol}" stroke-width="1.8" opacity="0.35" stroke-linecap="round"/>
      </svg>`;
  }

  function calcSleepHours(bed, wake) {
    if (!bed || !wake) return null;
    const [bh, bm] = bed.split(':').map(Number);
    const [wh, wm] = wake.split(':').map(Number);
    if (isNaN(bh) || isNaN(wh)) return null;
    let diff = (wh * 60 + wm) - (bh * 60 + bm);
    if (diff <= 0) diff += 1440;
    return Math.round((diff / 60) * 10) / 10;
  }

  function sleepArcPath(hours) {
    const cx = 96, cy = 118, r = 70;
    const ratio = Math.max(0, Math.min(12, hours)) / 12;
    const angle = Math.PI - ratio * Math.PI;
    return {
      d: `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${(cx + r * Math.cos(angle)).toFixed(1)} ${(cy - r * Math.sin(angle)).toFixed(1)}`,
      kx: cx + r * Math.cos(angle),
      ky: cy - r * Math.sin(angle)
    };
  }

  function getRangeData(anchorKey, daysCount) {
    const rows = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const k = addDays(anchorKey, -i);
      const l = App.state.healthLogs[k] || {};
      rows.push({
        k,
        lbl: daysCount <= 7
          ? new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })
          : k.slice(8),
        water: l.water || 0,
        sleep: l.sleep || 0,
        steps: l.steps || 0,
        activeMins: l.activeMins || 0
      });
    }
    return rows;
  }

  function openGoalsModal() {
    const s = App.state.settings;
    App.openModal({
      title: 'Personal wellness goals',
      bodyHTML: `
        <p class="muted" style="margin:0;font-size:12.5px;">Set realistic, gentle targets that fit your real life.</p>
        <div class="form-row">
          <div class="field"><label>Daily water (glasses)</label><input class="input" type="number" min="1" max="20" id="hg-water" value="${s.waterGoal || 8}" /></div>
          <div class="field"><label>Daily sleep (hours)</label><input class="input" type="number" step="0.5" min="4" max="12" id="hg-sleep" value="${s.sleepGoal || 8}" /></div>
          <div class="field"><label>Daily steps</label><input class="input" type="number" step="500" min="1000" id="hg-steps" value="${s.stepsGoal || 8000}" /></div>
          <div class="field"><label>Active minutes / day</label><input class="input" type="number" step="5" min="10" id="hg-act" value="${s.activeMinsGoal || 30}" /></div>
        </div>
        <div class="field"><label>Workouts per week</label><input class="input" type="number" min="1" max="14" id="hg-wk" value="${s.workoutGoal || 3}" /></div>
      `,
      footerHTML: `<button class="btn btn-glass btn-sm" id="hg-cancel">Cancel</button><button class="btn btn-primary btn-sm" id="hg-save">Save goals</button>`,
      onMount: (b, f) => {
        f.querySelector('#hg-cancel').addEventListener('click', () => App.closeModal());
        f.querySelector('#hg-save').addEventListener('click', () => {
          s.waterGoal = Math.max(1, Number(b.querySelector('#hg-water').value) || 8);
          s.sleepGoal = Math.max(4, Number(b.querySelector('#hg-sleep').value) || 8);
          s.stepsGoal = Math.max(1000, Number(b.querySelector('#hg-steps').value) || 8000);
          s.activeMinsGoal = Math.max(10, Number(b.querySelector('#hg-act').value) || 30);
          s.workoutGoal = Math.max(1, Number(b.querySelector('#hg-wk').value) || 3);
          App.save(); App.closeModal(); App.renderPage();
          App.toast('Wellness goals updated');
        });
      }
    });
  }

  function render(container) {
    const state = ensureExtras();
    const dKey = App.selectedDate;
    const h = ensureDayHealth(dKey);
    const s = state.settings;
    const waterGoal = s.waterGoal || 8;
    const sleepGoal = s.sleepGoal || 8;
    const stepsGoal = s.stepsGoal || 8000;
    const activeGoal = s.activeMinsGoal || 30;
    const workoutGoal = s.workoutGoal || 3;

    const weekStart = addDays(dKey, -6);
    const weekWorkouts = (state.workouts || []).filter((w) => w.date >= weekStart && w.date <= dKey);
    const weekRows = getRangeData(dKey, 7);
    const avgWater = (weekRows.reduce((a, b) => a + b.water, 0) / 7).toFixed(1);
    const avgSleep = (weekRows.reduce((a, b) => a + b.sleep, 0) / 7).toFixed(1);
    const sumSteps = weekRows.reduce((a, b) => a + b.steps, 0);
    const sumActive = weekRows.reduce((a, b) => a + b.activeMins, 0);
    const graphRows = getRangeData(dKey, graphRange);

    const wPct = Math.min(1, weekWorkouts.length / workoutGoal);
    const wCirc = 2 * Math.PI * 44;
    const sPct = Math.min(1, (h.steps || 0) / stepsGoal);
    const sCirc = 2 * Math.PI * 56;
    const dial = sleepArcPath(h.sleep || 0);
    const sceneKey = Scene.getActiveSceneKey(s.scene);
    const dark = Scene.SCENES[sceneKey].darkText;
    const waterPct = Math.min(100, Math.round(((h.water || 0) / waterGoal) * 100));
    const todayWeekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(dKey + 'T12:00:00').getDay()];
    const moodEntry = state.moods[dKey] || { mood: null, energy: 3, highlight: '' };

    const TABS = [
      ['dashboard', 'Dashboard'],
      ['water', 'Water'],
      ['sleep', 'Sleep & Activity'],
      ['food', 'Food'],
      ['wellness', 'Wellness']
    ];

    let tabHTML = '';

    if (activeTab === 'dashboard') {
      tabHTML = `
        <div class="health-top-grid">
          <!-- Crisp Visible Water Tumbler Card -->
          <section class="glass-card reveal reveal-1">
            <div class="section-header" style="margin-bottom:8px;">
              <div><h2 class="section-title">Water</h2><div class="section-sub">${waterPct}% of daily goal</div></div>
              <button class="btn btn-glass btn-xs" data-htab="water">Details</button>
            </div>
            <div class="water-widget">
              <button class="water-glass-tap-area" id="water-glass-tap" aria-label="Add one glass of water">
                ${renderWaterGlassSVG(h.water || 0, waterGoal, 'md', 'dash')}
              </button>
              <div class="water-stats">
                <div class="dot-num">${h.water || 0}</div>
                <div class="muted" style="font-size:12px;font-weight:600;margin:4px 0 12px;">of ${waterGoal} glasses</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  <button class="btn btn-primary btn-xs" id="water-add-btn">+1 Glass</button>
                  <button class="btn btn-glass btn-xs" id="water-undo-btn">−1 Remove</button>
                </div>
              </div>
            </div>
          </section>

          <!-- Sleep Overview -->
          <section class="glass-card reveal reveal-2" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div class="section-header" style="margin-bottom:8px;">
              <div><h2 class="section-title">Sleep</h2><div class="section-sub">goal ${sleepGoal}h / night</div></div>
              <button class="btn btn-glass btn-xs" data-htab="sleep">Track</button>
            </div>
            <div style="display:flex;align-items:baseline;gap:8px;margin:8px 0;">
              <span class="dot-num" style="font-size:48px;line-height:1;">${h.sleep || 0}</span>
              <span class="muted" style="font-size:13px;font-weight:600;">hours</span>
            </div>
            <div class="mini-progress-track" style="height:6px;margin-bottom:10px;">
              <div class="mini-progress-fill" style="width:${Math.min(100, Math.round(((h.sleep || 0) / sleepGoal) * 100))}%;"></div>
            </div>
            <div class="muted" style="font-size:12px;">
              ${h.bedTime && h.wakeTime ? `Bed ${h.bedTime} → Wake ${h.wakeTime}` : 'Add bedtime & wake-up time inside Sleep & Activity.'}
            </div>
          </section>

          <!-- Activity & Mood Snapshot -->
          <section class="glass-card reveal reveal-3" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div class="section-header" style="margin-bottom:8px;">
              <div><h2 class="section-title">Activity</h2><div class="section-sub">${h.activeMins || 0}/${activeGoal} active min</div></div>
              <button class="btn btn-glass btn-xs" data-htab="sleep">Plan</button>
            </div>
            <div style="display:flex;align-items:baseline;gap:8px;margin:8px 0;">
              <span class="dot-num" style="font-size:42px;line-height:1;">${(h.steps || 0).toLocaleString()}</span>
              <span class="muted" style="font-size:12.5px;font-weight:600;">/ ${(stepsGoal / 1000).toFixed(0)}k steps</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-xs" data-stepadd="500">+500</button>
              <button class="btn btn-soft btn-xs" data-stepadd="1000">+1,000</button>
              <button class="btn btn-glass btn-xs" data-htab="food">Food</button>
              <button class="btn btn-glass btn-xs" data-htab="wellness">Wellness</button>
            </div>
          </section>
        </div>

        <!-- Clean Weekly Report & Smart Reminders -->
        <section class="glass-card reveal reveal-2">
          <div class="section-header">
            <div>
              <h2 class="section-title">Weekly Report</h2>
              <div class="section-sub">Calm 7-day snapshot ending ${dKey}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-glass btn-xs" id="h-goals-btn">Edit goals</button>
              <button class="btn btn-soft btn-xs" data-htab="wellness">Health Calendar</button>
            </div>
          </div>
          <div class="health-kpi-strip">
            <div class="hkpi"><span class="mono-tag">AVG WATER</span><strong>${avgWater} <small>/ ${waterGoal}</small></strong></div>
            <div class="hkpi"><span class="mono-tag">AVG SLEEP</span><strong>${avgSleep}h <small>/ ${sleepGoal}h</small></strong></div>
            <div class="hkpi"><span class="mono-tag">7D STEPS</span><strong>${sumSteps.toLocaleString()}</strong></div>
            <div class="hkpi"><span class="mono-tag">WORKOUTS</span><strong>${weekWorkouts.length} <small>/ ${workoutGoal}</small></strong></div>
            <div class="hkpi"><span class="mono-tag">ACTIVE MIN</span><strong>${sumActive}m</strong></div>
            <div class="hkpi"><span class="mono-tag">MOOD</span><strong>${moodEntry.mood ? (MOODS.find((m) => m.id === moodEntry.mood) || {}).label : '—'}</strong></div>
          </div>
        </section>

        <!-- Weekly Dual Chart & Smart Reminders -->
        <div class="health-mid-grid">
          <section class="glass-card reveal reveal-3">
            <div class="section-header" style="margin-bottom:4px;">
              <h2 class="section-title">This week</h2>
              <span class="section-sub">Sleep & water rhythm</span>
            </div>
            <div class="week-chart">
              ${weekRows.map((b) => `
                <div class="week-bar-col" title="${b.k}: ${b.sleep}h sleep, ${b.water} glasses">
                  <div class="week-bar-pair">
                    <div class="week-bar sleep" style="height:${Math.max(4, Math.min(100, Math.round((b.sleep / 10) * 100)))}%;"></div>
                    <div class="week-bar water" style="height:${Math.max(4, Math.min(100, Math.round((b.water / waterGoal) * 100)))}%;"></div>
                  </div>
                  <span class="week-bar-day">${b.lbl.slice(0, 2)}</span>
                </div>
              `).join('')}
            </div>
            <div class="legend-row" style="justify-content:center;margin-top:8px;">
              <span class="legend-chip"><span class="legend-swatch" style="background:var(--accent);"></span>Sleep</span>
              <span class="legend-chip"><span class="legend-swatch" style="background:#3e94e2;"></span>Water</span>
            </div>
          </section>

          <section class="glass-card reveal reveal-4">
            <div class="section-header" style="margin-bottom:8px;">
              <h2 class="section-title">Smart reminders</h2>
              <span class="section-sub">Gentle browser nudges</span>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Water check-ins</div><div class="muted" style="font-size:11px;">Every ${s.reminderHours || 2}h reminder</div></div>
              <label class="switch"><input type="checkbox" id="hr-water" ${s.healthReminderWater ? 'checked' : ''} /><span class="switch-track"></span></label>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Movement breaks</div><div class="muted" style="font-size:11px;">Stretch & walk gently every hour</div></div>
              <label class="switch"><input type="checkbox" id="hr-move" ${s.healthReminderMove ? 'checked' : ''} /><span class="switch-track"></span></label>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Sleep wind-down routine</div><div class="muted" style="font-size:11px;">Dim lights & unplug 30m before bed</div></div>
              <label class="switch"><input type="checkbox" id="hr-sleep" ${s.healthReminderSleep ? 'checked' : ''} /><span class="switch-track"></span></label>
            </div>
          </section>
        </div>
      `;
    } else if (activeTab === 'water') {
      tabHTML = `
        <div class="health-mid-grid">
          <section class="glass-card reveal reveal-1" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;">
            <div class="section-header" style="width:100%;margin-bottom:0;text-align:left;">
              <div><h2 class="section-title">Water Tracker</h2><div class="section-sub">Tap the glass to add +1 · ${waterPct}% complete</div></div>
              <button class="btn btn-glass btn-xs" id="h-goals-btn">Goal: ${waterGoal}</button>
            </div>
            <button class="water-glass-tap-area" id="water-glass-tap" aria-label="Add one glass of water">
              ${renderWaterGlassSVG(h.water || 0, waterGoal, 'lg', 'tab')}
            </button>
            <div>
              <div class="dot-num" style="font-size:52px;line-height:1;">${h.water || 0}<span class="muted" style="font-size:22px;"> / ${waterGoal}</span></div>
              <div class="muted" style="font-size:12.5px;margin-top:4px;">≈ ${((h.water || 0) * 250).toLocaleString()} ml today</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button class="btn btn-primary btn-sm" id="water-add-btn">+1 Glass</button>
              <button class="btn btn-soft btn-sm" id="water-add2-btn">+2 Glasses</button>
              <button class="btn btn-glass btn-sm" id="water-undo-btn">−1 Remove</button>
            </div>
            <div class="droplet-strip" style="justify-content:center;margin-top:4px;">
              ${Array.from({ length: waterGoal }).map((_, i) =>
                `<button class="droplet-btn ${i < (h.water || 0) ? 'filled' : ''}" data-hwdroplet="${i + 1}" title="Set to ${i + 1}"></button>`
              ).join('')}
            </div>
          </section>

          <section class="glass-card reveal reveal-2" style="display:flex;flex-direction:column;gap:14px;">
            <div class="section-header" style="margin-bottom:0;">
              <div><h2 class="section-title">Hydration trend</h2><div class="section-sub">Glasses per day</div></div>
              <div class="pill-tabs">
                <button class="pill-tab ${graphRange === 7 ? 'active' : ''}" data-hrange="7">7d</button>
                <button class="pill-tab ${graphRange === 30 ? 'active' : ''}" data-hrange="30">30d</button>
              </div>
            </div>
            <div class="trend-scroll-bars">
              ${graphRows.map((r) => `
                <div class="tbar-col" title="${r.k}: ${r.water} glasses">
                  <div class="tbar-fill water" style="height:${Math.max(4, Math.min(100, Math.round((r.water / Math.max(1, waterGoal)) * 100)))}%;"></div>
                  ${graphRange <= 7 || Number(r.lbl) % 5 === 0 ? `<span>${r.lbl}</span>` : `<span></span>`}
                </div>
              `).join('')}
            </div>
            <div class="glass-sub" style="padding:14px 16px;">
              <div class="mono-tag" style="color:var(--accent);margin-bottom:4px;">HYDRATION TIP</div>
              <div style="font-size:13px;line-height:1.55;">${WELLNESS_TIPS[0].tip}</div>
            </div>
          </section>
        </div>
      `;
    } else if (activeTab === 'sleep') {
      const dayPlans = state.workoutPlan[planDay] || [];
      tabHTML = `
        <div class="health-mid-grid">
          <!-- Sleep Tracker (Bedtime + Wake-up + Arc Dial) -->
          <section class="glass-card reveal reveal-1">
            <div class="section-header" style="margin-bottom:8px;">
              <div><h2 class="section-title">Sleep Tracker</h2><div class="section-sub">Bedtime & wake-up auto-calculates duration</div></div>
            </div>
            <div class="form-row" style="margin-bottom:10px;">
              <div class="field"><label>Bedtime</label><input class="input" type="time" id="sl-bed" value="${h.bedTime || ''}" /></div>
              <div class="field"><label>Wake-up</label><input class="input" type="time" id="sl-wake" value="${h.wakeTime || ''}" /></div>
            </div>
            <div class="sleep-dial-wrap">
              <svg class="sleep-dial-svg" id="sleep-dial-svg" viewBox="0 0 192 140">
                <path d="M 26 118 A 70 70 0 0 1 166 118" fill="none" stroke="var(--ring-track)" stroke-width="14" stroke-linecap="round"/>
                <path id="sleep-arc-fill" d="${dial.d}" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round"/>
                <text x="20" y="136" font-size="10" fill="var(--text-muted)" font-weight="700">0h</text>
                <text x="90" y="34" font-size="10" fill="var(--text-muted)" font-weight="700">6h</text>
                <text x="158" y="136" font-size="10" fill="var(--text-muted)" font-weight="700">12h</text>
                <circle id="sleep-knob" cx="${dial.kx.toFixed(1)}" cy="${dial.ky.toFixed(1)}" r="10" fill="#ffffff" stroke="var(--accent)" stroke-width="3.5"/>
              </svg>
              <div class="sleep-readout">
                <span class="dot-num" id="sleep-hours-txt">${h.sleep || 0}</span>
                <span class="muted" style="font-size:12.5px;font-weight:700;">hours · goal ${sleepGoal}h</span>
              </div>
              <div style="display:flex;gap:6px;margin-top:6px;">
                ${[1, 2, 3, 4, 5].map((q) => `<button class="chip chip-btn ${h.sleepQuality === q ? 'active' : ''}" data-slq="${q}">${q}★</button>`).join('')}
              </div>
            </div>
          </section>

          <!-- Steps & Active Minutes -->
          <section class="glass-card reveal reveal-2" style="display:flex;flex-direction:column;gap:14px;">
            <div class="section-header" style="margin-bottom:0;">
              <div><h2 class="section-title">Activity & Steps</h2><div class="section-sub">Daily goal: ${stepsGoal.toLocaleString()} steps · ${activeGoal} active min</div></div>
            </div>
            <div class="steps-wrap">
              <div class="steps-gauge">
                <svg viewBox="0 0 136 136">
                  <circle cx="68" cy="68" r="56" fill="none" stroke="var(--ring-track)" stroke-width="11"/>
                  <circle cx="68" cy="68" r="56" fill="none" stroke="var(--accent)" stroke-width="11" stroke-linecap="round"
                    stroke-dasharray="${sCirc.toFixed(2)}" stroke-dashoffset="${(sCirc * (1 - sPct)).toFixed(2)}"/>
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
                  <input class="input" type="number" id="steps-custom-inp" placeholder="Exact steps" style="padding:7px 10px;font-size:12px;" />
                  <button class="btn btn-glass btn-xs" id="steps-set-btn">Set</button>
                </div>
                <div style="display:flex;gap:6px;align-items:center;margin-top:4px;">
                  <span style="font-size:12px;font-weight:700;">Active mins: <strong>${h.activeMins || 0}m</strong></span>
                  <button class="btn btn-soft btn-xs" data-actadd="10">+10m</button>
                  <button class="btn btn-soft btn-xs" data-actadd="20">+20m</button>
                </div>
              </div>
            </div>

            <!-- Quick Workout Session Logger -->
            <div style="border-top:1px solid var(--glass-border-subtle);padding-top:14px;">
              <div class="mono-tag" style="margin-bottom:8px;">LOG A WORKOUT (${weekWorkouts.length}/${workoutGoal} THIS WEEK)</div>
              <div class="chip-wrap" style="margin-bottom:8px;">
                ${WORKOUT_TYPES.map((t) => `<button class="chip chip-btn ${selectedWorkout === t ? 'active' : ''}" data-wtype="${t}">${t}</button>`).join('')}
              </div>
              <div class="chip-wrap" style="align-items:center;">
                ${DURATIONS.map((d) => `<button class="chip chip-btn ${selectedDur === d ? 'active' : ''}" data-wdur="${d}">${d}m</button>`).join('')}
                <button class="btn btn-primary btn-xs" id="log-workout-btn">${icon('plus')} Log</button>
              </div>
            </div>
          </section>
        </div>

        <!-- Weekly Workout Plan Builder (Mon–Sun!) -->
        <section class="glass-card reveal reveal-3">
          <div class="section-header">
            <div>
              <h2 class="section-title">Weekly Workout Plan</h2>
              <div class="section-sub">Build your own routine for each day of the week · today is ${todayWeekday}</div>
            </div>
            <div class="pill-tabs" style="overflow-x:auto;">
              ${DAYS.map((d) => `<button class="pill-tab ${planDay === d ? 'active' : ''}" data-pday="${d}">${d}</button>`).join('')}
            </div>
          </div>

          <form id="wplan-form" style="display:grid;grid-template-columns:1.5fr 1fr 0.7fr auto;gap:8px;margin-bottom:14px;">
            <input class="input" id="wp-title" placeholder="e.g. Upper body / 20m Walk / Stretch flow" />
            <input class="input" id="wp-detail" placeholder="Sets/reps (e.g. 3×12)" />
            <input class="input" type="number" id="wp-mins" min="5" value="30" placeholder="Min" />
            <button class="btn btn-primary btn-sm" type="submit">Add to ${planDay}</button>
          </form>

          <div class="todo-list">
            ${dayPlans.map((wp) => `
              <div class="todo-item ${wp.done ? 'done' : ''}">
                <button class="todo-checkbox" data-wptog="${wp.id}">${icon('check')}</button>
                <div class="todo-text-col">
                  <div class="todo-text">${escapeHTML(wp.title)}</div>
                  <div class="todo-tags">${wp.detail ? `<span class="tiny-tag">${escapeHTML(wp.detail)}</span>` : ''}<span class="muted" style="font-size:11px;">${wp.mins || 30} min</span></div>
                </div>
                <button class="icon-btn" style="width:26px;height:26px;" data-wpdel="${wp.id}">${icon('trash')}</button>
              </div>
            `).join('') || `<div class="muted" style="text-align:center;padding:20px;font-size:13px;">Rest day or empty — add exercises to build your ${planDay} plan!</div>`}
          </div>
        </section>

        <!-- Recent Workout History -->
        ${(state.workouts || []).length ? `
          <section class="glass-card reveal reveal-4">
            <h2 class="section-title" style="margin-bottom:10px;">Recent sessions</h2>
            <div class="workout-history-list">
              ${state.workouts.slice(0, 12).map((w) => `
                <span class="workout-log-pill">
                  <span>${w.date.slice(5)} · ${escapeHTML(w.type)} ${w.duration}m</span>
                  <button style="opacity:0.55;" data-wdel="${w.id}">×</button>
                </span>
              `).join('')}
            </div>
          </section>` : ''}
      `;
    } else if (activeTab === 'food') {
      const mp = state.mealPlan[mealDay] || { breakfast: '', lunch: '', dinner: '', snack: '' };
      tabHTML = `
        <!-- Daily Food Journal -->
        <section class="glass-card reveal reveal-1">
          <div class="section-header">
            <div><h2 class="section-title">Food Journal</h2><div class="section-sub">Balanced meals & energy notes for ${dKey}</div></div>
            <button class="btn btn-soft btn-xs" id="copy-mealplan-btn">Copy ${todayWeekday} plan → Today</button>
          </div>
          <div class="meals-grid">
            ${[['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks']].map(([k, lbl]) => `
              <div class="meal-card">
                <label class="mono-tag">${lbl}</label>
                <textarea class="textarea" data-meal="${k}" placeholder="What did you eat?" style="min-height:68px;padding:8px 10px;font-size:12.5px;">${escapeHTML((h.meals && h.meals[k]) || '')}</textarea>
              </div>
            `).join('')}
          </div>
          <div class="field" style="margin-bottom:10px;">
            <label>Balance tags</label>
            <div class="chip-wrap">
              ${BALANCE_TAGS.map((tg) => `<button class="chip chip-btn ${(h.mealTags || []).includes(tg) ? 'active' : ''}" data-mtag="${tg}">${tg}</button>`).join('')}
            </div>
          </div>
          <div class="field">
            <label>Balanced meal notes / how food felt</label>
            <input class="input" id="meal-notes-inp" value="${escapeHTML(h.mealNotes || '')}" placeholder="e.g. Felt energized after adding protein & veggies at lunch..." />
          </div>
        </section>

        <!-- Weekly Meal Plan Builder (Mon–Sun!) -->
        <section class="glass-card reveal reveal-2">
          <div class="section-header">
            <div><h2 class="section-title">Weekly Meal Plan</h2><div class="section-sub">Plan your meals calmly ahead of the week</div></div>
            <div class="pill-tabs" style="overflow-x:auto;">
              ${DAYS.map((d) => `<button class="pill-tab ${mealDay === d ? 'active' : ''}" data-mday="${d}">${d}</button>`).join('')}
            </div>
          </div>
          <div class="meals-grid">
            ${[['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snack']].map(([k, lbl]) => `
              <div class="meal-card">
                <label class="mono-tag">${mealDay} · ${lbl}</label>
                <input class="input" data-mplan="${k}" value="${escapeHTML(mp[k] || '')}" placeholder="Plan ${lbl.toLowerCase()}..." style="padding:8px 10px;font-size:12.5px;" />
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Groceries List -->
        <section class="glass-card reveal reveal-3">
          <div class="section-header">
            <h2 class="section-title">Groceries list</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <form id="grocery-form" style="display:flex;gap:6px;">
                <input class="input" id="grocery-inp" placeholder="Add grocery item..." style="padding:7px 11px;font-size:12.5px;width:200px;" />
                <button class="btn btn-primary btn-xs" type="submit">Add</button>
              </form>
              <button class="btn btn-glass btn-xs" id="grocery-clear-btn">Clear checked</button>
            </div>
          </div>
          <div class="grocery-wrap">
            ${(state.groceries || []).map((g) => `
              <div class="grocery-chip ${g.checked ? 'checked' : ''}" data-grtoggle="${g.id}">
                <span>${g.checked ? '✓' : '○'}</span>
                <span>${escapeHTML(g.name)}</span>
                <button data-grdel="${g.id}" style="opacity:0.5;margin-left:2px;">×</button>
              </div>
            `).join('') || `<span class="muted" style="font-size:12.5px;">Empty list — add ingredients for your meal plan!</span>`}
          </div>
        </section>
      `;
    } else {
      // WELLNESS: Mood + Breathing + Habits + Optional Meds + Doctor/Health Journal + Calendar + Tips
      const calMonth = dKey.slice(0, 7);
      const [cy, cm] = calMonth.split('-').map(Number);
      const daysInM = new Date(cy, cm, 0).getDate();

      tabHTML = `
        <div class="health-mid-grid">
          <!-- Mood & Stress Journal -->
          <section class="glass-card reveal reveal-1">
            <h2 class="section-title" style="margin-bottom:10px;">Mood & Stress Journal</h2>
            <div class="mood-row" style="margin-bottom:12px;">
              ${MOODS.map((m) => `
                <button class="mood-btn ${moodEntry.mood === m.id ? 'active' : ''}" data-hmood="${m.id}" style="--mood-color:${m.color}">
                  <span class="mood-orb">${m.emoji}</span>
                  <span>${m.label}</span>
                </button>
              `).join('')}
            </div>
            <div class="field">
              <label>Mindfulness / stress journal</label>
              <textarea class="textarea" id="h-stress-inp" placeholder="What’s weighing on you, or helping you feel grounded today?" style="min-height:86px;">${escapeHTML(h.stressNote || '')}</textarea>
            </div>
          </section>

          <!-- Guided Breathing Studio -->
          <section class="glass-card reveal reveal-2" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;">
            <div class="mono-tag" style="color:var(--accent);">MENTAL WELLNESS</div>
            <h2 class="section-title" style="margin:0;">Guided Breathing</h2>
            <div class="h-breath-circle" id="hb-circle"><span id="hb-lbl">Ready</span></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button class="btn btn-primary btn-xs" id="hb-box-btn">Box 4-4-4-4</button>
              <button class="btn btn-soft btn-xs" id="hb-478-btn">Calm 4-7-8</button>
              <button class="btn btn-glass btn-xs" id="hb-stop-btn">Stop</button>
            </div>
          </section>
        </div>

        <div class="health-mid-grid">
          <!-- Optional Medicine & Supplement Reminders -->
          <section class="glass-card reveal reveal-2">
            <div class="section-header" style="margin-bottom:10px;">
              <div><h2 class="section-title">Medicines & Supplements</h2><div class="section-sub">100% optional daily checklist</div></div>
            </div>
            <form id="med-form" style="display:grid;grid-template-columns:1.3fr 0.7fr 0.8fr auto;gap:6px;margin-bottom:12px;">
              <input class="input" id="med-name" placeholder="Name (e.g. Vitamin D)" style="padding:8px 10px;font-size:12.5px;" />
              <input class="input" id="med-dose" placeholder="Dose" style="padding:8px 10px;font-size:12.5px;" />
              <input class="input" type="time" id="med-time" style="padding:8px 8px;font-size:12px;" />
              <button class="btn btn-primary btn-xs" type="submit">Add</button>
            </form>
            <div class="todo-list">
              ${state.meds.map((m) => {
                const taken = Boolean(h.medsDone && h.medsDone[m.id]);
                return `
                  <div class="todo-item ${taken ? 'done' : ''}" style="padding:9px 12px;">
                    <button class="todo-checkbox" data-medtog="${m.id}">${icon('check')}</button>
                    <div class="todo-text-col">
                      <div class="todo-text">${escapeHTML(m.name)} ${m.dose ? `<span class="tiny-tag">${escapeHTML(m.dose)}</span>` : ''}</div>
                      <div class="muted" style="font-size:11px;">${m.time || 'Anytime'}</div>
                    </div>
                    <button class="icon-btn" style="width:24px;height:24px;" data-meddel="${m.id}">${icon('trash')}</button>
                  </div>`;
              }).join('') || `<div class="muted" style="font-size:12px;padding:8px 0;">No reminders added yet — add only if helpful.</div>`}
            </div>
          </section>

          <!-- Health Journal & Doctor Visit Notes -->
          <section class="glass-card reveal reveal-3">
            <div class="section-header" style="margin-bottom:10px;">
              <div><h2 class="section-title">Health & Doctor Notes</h2><div class="section-sub">Symptoms, appointments & questions to ask</div></div>
            </div>
            <form id="hj-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
              <div style="display:grid;grid-template-columns:130px 1fr;gap:6px;">
                <select class="select" id="hj-type" style="padding:8px 10px;font-size:12px;">
                  <option value="Question">Doctor Q</option>
                  <option value="Symptom">Symptom</option>
                  <option value="Appointment">Appointment</option>
                </select>
                <input class="input" id="hj-text" placeholder="e.g. Headache after screen time / Ask about iron levels..." style="padding:8px 10px;font-size:12.5px;" />
              </div>
              <button class="btn btn-soft btn-xs" type="submit" style="align-self:flex-start;">+ Save entry</button>
            </form>
            <div class="todo-list" style="max-height:190px;overflow-y:auto;">
              ${state.healthJournal.map((j) => `
                <div class="tx-row" style="padding:8px 12px;">
                  <div class="tx-info">
                    <div class="tx-title" style="font-size:12.5px;">${escapeHTML(j.text)}</div>
                    <div class="tx-meta">${escapeHTML(j.type)} · ${escapeHTML(j.date)}</div>
                  </div>
                  <button class="icon-btn" style="width:24px;height:24px;" data-hjdel="${j.id}">${icon('trash')}</button>
                </div>
              `).join('') || `<div class="muted" style="font-size:12px;">Keep track of questions before your next clinic visit.</div>`}
            </div>
          </section>
        </div>

        <!-- Habit Streaks + Health Calendar -->
        <div class="health-mid-grid">
          <section class="glass-card reveal reveal-3">
            <h2 class="section-title" style="margin-bottom:10px;">Daily Habits & Streaks</h2>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${(state.habits || []).map((hb) => {
                const done = Boolean(state.habitLogs[dKey] && state.habitLogs[dKey][hb.id]);
                const str = App.getHabitStreak(hb.id, dKey);
                return `
                  <div class="tx-row" style="padding:9px 12px;">
                    <span class="tx-icon">${escapeHTML(hb.icon || '✨')}</span>
                    <div class="tx-info"><div class="tx-title">${escapeHTML(hb.name)}</div><div class="tx-meta">${str} day streak</div></div>
                    <span class="tiny-tag">${done ? 'Done ✓' : 'To do'}</span>
                  </div>`;
              }).join('') || `<div class="muted" style="font-size:12.5px;">Add habits on Today to see streaks here.</div>`}
            </div>
          </section>

          <section class="glass-card reveal reveal-4">
            <div class="section-header" style="margin-bottom:10px;">
              <div><h2 class="section-title">Health Calendar</h2><div class="section-sub">${new Date(cy, cm - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} · click a day</div></div>
            </div>
            <div class="h-cal-grid">
              ${Array.from({ length: daysInM }).map((_, idx) => {
                const dk = `${cy}-${String(cm).padStart(2, '0')}-${String(idx + 1).padStart(2, '0')}`;
                const log = state.healthLogs[dk];
                const hasData = log && ((log.water || 0) > 0 || (log.sleep || 0) > 0 || (log.steps || 0) > 0);
                return `<button class="h-cal-cell ${dk === dKey ? 'active' : ''} ${hasData ? 'logged' : ''}" data-hjump="${dk}" title="${dk}">${idx + 1}</button>`;
              }).join('')}
            </div>
          </section>
        </div>

        <!-- Reliable Wellness Tips -->
        <section class="glass-card reveal reveal-4">
          <h2 class="section-title" style="margin-bottom:10px;">Evidence-Based Wellness Tips</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;">
            ${WELLNESS_TIPS.map((t) => `
              <div class="glass-sub" style="padding:12px 14px;">
                <div class="mono-tag" style="color:var(--accent);margin-bottom:4px;">${t.cat}</div>
                <div style="font-size:12.5px;line-height:1.5;color:var(--text-secondary);">${t.tip}</div>
              </div>
            `).join('')}
          </div>
        </section>
      `;
    }

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'health' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">${dKey === dateKey() ? 'TODAY · RESETS 12 AM' : `HISTORY · ${dKey}`}</div>
            <h1 class="page-title">Health</h1>
            <div class="date-nav-pill hero-date-pill" style="margin-top:8px;">
              <button class="icon-btn" id="h-prev-day" style="width:22px;height:22px;">${icon('chevronLeft')}</button>
              <input type="date" id="h-date-picker" value="${dKey}" style="border:none;background:transparent;font-weight:700;font-size:11.5px;color:#1c1029;outline:none;cursor:pointer;font-family:var(--font-mono);" />
              <button class="icon-btn" id="h-next-day" style="width:22px;height:22px;">${icon('chevronRight')}</button>
              ${dKey !== dateKey() ? `<button id="h-today-btn" style="font-size:11px;font-weight:800;color:var(--accent);padding:0 4px;">Today</button>` : ''}
            </div>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${h.water || 0}/${waterGoal}</div>
            <div class="kpi-sub">water · ${h.sleep || 0}h sleep</div>
          </div>
        </section>

        <!-- Clean Sub-Navigation Bar (Zero Clutter!) -->
        <div class="pill-tabs reveal reveal-1" style="align-self:flex-start;overflow-x:auto;max-width:100%;">
          ${TABS.map(([id, lbl]) => `<button class="pill-tab ${activeTab === id ? 'active' : ''}" data-htab="${id}">${lbl}</button>`).join('')}
        </div>

        ${tabHTML}
      </div>
    `;

    // Global Health date & tab wiring
    container.querySelector('#h-prev-day').addEventListener('click', () => { App.selectedDate = addDays(dKey, -1); render(container); });
    container.querySelector('#h-next-day').addEventListener('click', () => { App.selectedDate = addDays(dKey, 1); render(container); });
    container.querySelector('#h-date-picker').addEventListener('change', (e) => { if (e.target.value) { App.selectedDate = e.target.value; render(container); } });
    const htb = container.querySelector('#h-today-btn');
    if (htb) htb.addEventListener('click', () => { App.selectedDate = dateKey(); render(container); });
    container.querySelectorAll('[data-htab]').forEach((b) => b.addEventListener('click', () => {
      clearInterval(breathInt); breathActive = false;
      activeTab = b.dataset.htab;
      render(container);
    }));
    const goalsBtn = container.querySelector('#h-goals-btn');
    if (goalsBtn) goalsBtn.addEventListener('click', openGoalsModal);

    // Water handlers
    const bumpWater = (delta, el) => {
      h.water = Math.max(0, (h.water || 0) + delta);
      if (delta > 0) {
        AudioFX.sfx.water();
        if (h.water === waterGoal) {
          App.addXP(20, el, 'Hydrated');
          Effects.burstConfetti();
          if (window.Rewards) Rewards.addCoins(12);
          App.toast('Daily water goal hit!');
        }
      }
      App.checkBadges(); App.save(); render(container);
    };
    const wgt = container.querySelector('#water-glass-tap'); if (wgt) wgt.addEventListener('click', (e) => bumpWater(1, e.currentTarget));
    const wa1 = container.querySelector('#water-add-btn'); if (wa1) wa1.addEventListener('click', (e) => bumpWater(1, e.currentTarget));
    const wa2 = container.querySelector('#water-add2-btn'); if (wa2) wa2.addEventListener('click', (e) => bumpWater(2, e.currentTarget));
    const wu1 = container.querySelector('#water-undo-btn'); if (wu1) wu1.addEventListener('click', () => bumpWater(-1));
    container.querySelectorAll('[data-hwdroplet]').forEach((b) => b.addEventListener('click', () => {
      const target = Number(b.dataset.hwdroplet);
      h.water = h.water === target ? target - 1 : target;
      AudioFX.sfx.water();
      App.checkBadges(); App.save(); render(container);
    }));
    container.querySelectorAll('[data-hrange]').forEach((b) => b.addEventListener('click', () => { graphRange = Number(b.dataset.hrange); render(container); }));

    // Smart Reminders toggles
    [['#hr-water', 'healthReminderWater'], ['#hr-move', 'healthReminderMove'], ['#hr-sleep', 'healthReminderSleep']].forEach(([sel, key]) => {
      const el = container.querySelector(sel);
      if (el) el.addEventListener('change', async (e) => {
        s[key] = e.target.checked;
        if (e.target.checked && key === 'healthReminderWater' && 'Notification' in window && Notification.permission === 'default') {
          try { await Notification.requestPermission(); } catch (err) {}
        }
        App.save();
        App.toast(s[key] ? 'Reminder enabled' : 'Reminder paused');
      });
    });

    // Sleep Bedtime / Wake-up + Arc Dial
    const bedInp = container.querySelector('#sl-bed');
    const wakeInp = container.querySelector('#sl-wake');
    const syncBedWake = () => {
      h.bedTime = bedInp.value; h.wakeTime = wakeInp.value;
      const calc = calcSleepHours(h.bedTime, h.wakeTime);
      if (calc !== null) { h.sleep = calc; }
      App.save(); render(container);
    };
    if (bedInp) bedInp.addEventListener('change', syncBedWake);
    if (wakeInp) wakeInp.addEventListener('change', syncBedWake);
    container.querySelectorAll('[data-slq]').forEach((b) => b.addEventListener('click', () => { h.sleepQuality = Number(b.dataset.slq); App.save(); render(container); }));

    const dialSvg = container.querySelector('#sleep-dial-svg');
    if (dialSvg) {
      let drag = false;
      const upd = (ev) => {
        const rect = dialSvg.getBoundingClientRect();
        const x = ((ev.clientX - rect.left) / rect.width) * 192;
        const y = ((ev.clientY - rect.top) / rect.height) * 140;
        let ang = Math.atan2(118 - y, x - 96);
        if (ang < 0) ang = x < 96 ? Math.PI : 0;
        const ratio = 1 - Math.max(0, Math.min(Math.PI, ang)) / Math.PI;
        h.sleep = Math.round(ratio * 24) / 2;
        const p = sleepArcPath(h.sleep);
        dialSvg.querySelector('#sleep-arc-fill').setAttribute('d', p.d);
        dialSvg.querySelector('#sleep-knob').setAttribute('cx', p.kx.toFixed(1));
        dialSvg.querySelector('#sleep-knob').setAttribute('cy', p.ky.toFixed(1));
        container.querySelector('#sleep-hours-txt').textContent = h.sleep;
        App.save();
      };
      dialSvg.addEventListener('pointerdown', (e) => { drag = true; dialSvg.setPointerCapture(e.pointerId); upd(e); });
      dialSvg.addEventListener('pointermove', (e) => { if (drag) upd(e); });
      dialSvg.addEventListener('pointerup', () => { drag = false; AudioFX.sfx.click(); render(container); });
    }

    // Steps & Active Mins
    container.querySelectorAll('[data-stepadd]').forEach((b) => b.addEventListener('click', () => {
      h.steps = (h.steps || 0) + Number(b.dataset.stepadd);
      AudioFX.sfx.tick(3);
      if (h.steps >= stepsGoal) App.toast('Steps goal reached!');
      App.save(); render(container);
    }));
    const ssb = container.querySelector('#steps-set-btn');
    if (ssb) ssb.addEventListener('click', () => {
      const v = parseInt(container.querySelector('#steps-custom-inp').value, 10);
      if (!isNaN(v) && v >= 0) { h.steps = v; App.save(); render(container); }
    });
    container.querySelectorAll('[data-actadd]').forEach((b) => b.addEventListener('click', () => {
      h.activeMins = (h.activeMins || 0) + Number(b.dataset.actadd);
      AudioFX.sfx.tick(1);
      App.save(); render(container);
    }));

    // Workouts & Weekly Workout Plan
    container.querySelectorAll('[data-wtype]').forEach((b) => b.addEventListener('click', () => { selectedWorkout = b.dataset.wtype; render(container); }));
    container.querySelectorAll('[data-wdur]').forEach((b) => b.addEventListener('click', () => { selectedDur = Number(b.dataset.wdur); render(container); }));
    const lwb = container.querySelector('#log-workout-btn');
    if (lwb) lwb.addEventListener('click', (e) => {
      state.workouts.unshift({ id: uid('w'), date: dKey, type: selectedWorkout, duration: selectedDur });
      h.activeMins = (h.activeMins || 0) + selectedDur;
      AudioFX.sfx.celebrate();
      App.addXP(30, e.currentTarget, 'Workout');
      App.save(); render(container);
      if (window.Rewards) Rewards.showTaskCheckup({ title: `${selectedWorkout} · ${selectedDur}m`, kind: 'WORKOUT LOGGED', xp: 30, coins: 12 });
    });
    container.querySelectorAll('[data-wdel]').forEach((b) => b.addEventListener('click', () => {
      state.workouts = state.workouts.filter((x) => x.id !== b.dataset.wdel);
      App.save(); render(container);
    }));
    container.querySelectorAll('[data-pday]').forEach((b) => b.addEventListener('click', () => { planDay = b.dataset.pday; render(container); }));
    const wpf = container.querySelector('#wplan-form');
    if (wpf) wpf.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = container.querySelector('#wp-title').value.trim();
      if (!title) return;
      state.workoutPlan[planDay].push({
        id: uid('wp'), title,
        detail: container.querySelector('#wp-detail').value.trim(),
        mins: Math.max(5, Number(container.querySelector('#wp-mins').value) || 30),
        done: false
      });
      AudioFX.sfx.click(); App.save(); render(container);
    });
    container.querySelectorAll('[data-wptog]').forEach((b) => b.addEventListener('click', () => {
      const wp = (state.workoutPlan[planDay] || []).find((x) => x.id === b.dataset.wptog);
      if (!wp) return;
      wp.done = !wp.done;
      if (wp.done) {
        h.activeMins = (h.activeMins || 0) + (wp.mins || 30);
        AudioFX.sfx.tick(2); App.addXP(20, b, 'Workout'); App.save(); render(container);
        if (window.Rewards) Rewards.showTaskCheckup({ title: wp.title, kind: 'WORKOUT PLAN DONE', xp: 20, coins: 10 });
        return;
      }
      App.save(); render(container);
    }));
    container.querySelectorAll('[data-wpdel]').forEach((b) => b.addEventListener('click', () => {
      state.workoutPlan[planDay] = (state.workoutPlan[planDay] || []).filter((x) => x.id !== b.dataset.wpdel);
      App.save(); render(container);
    }));

    // Food Journal, Meal Plan & Groceries
    container.querySelectorAll('[data-meal]').forEach((el) => el.addEventListener('input', () => { h.meals[el.dataset.meal] = el.value; App.save(); }));
    container.querySelectorAll('[data-mtag]').forEach((b) => b.addEventListener('click', () => {
      const tg = b.dataset.mtag;
      h.mealTags = h.mealTags.includes(tg) ? h.mealTags.filter((x) => x !== tg) : [...h.mealTags, tg];
      App.save(); render(container);
    }));
    const mni = container.querySelector('#meal-notes-inp'); if (mni) mni.addEventListener('input', () => { h.mealNotes = mni.value; App.save(); });
    container.querySelectorAll('[data-mday]').forEach((b) => b.addEventListener('click', () => { mealDay = b.dataset.mday; render(container); }));
    container.querySelectorAll('[data-mplan]').forEach((el) => el.addEventListener('input', () => { state.mealPlan[mealDay][el.dataset.mplan] = el.value; App.save(); }));
    const cmp = container.querySelector('#copy-mealplan-btn');
    if (cmp) cmp.addEventListener('click', () => {
      const src = state.mealPlan[todayWeekday] || {};
      ['breakfast', 'lunch', 'dinner', 'snack'].forEach((k) => { if (src[k]) h.meals[k] = src[k]; });
      App.save(); render(container); App.toast(`Copied ${todayWeekday} meal plan!`);
    });
    const gf = container.querySelector('#grocery-form');
    if (gf) gf.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = container.querySelector('#grocery-inp').value.trim();
      if (!v) return;
      state.groceries.push({ id: uid('gr'), name: v, checked: false });
      AudioFX.sfx.click(); App.save(); render(container);
    });
    container.querySelectorAll('[data-grtoggle]').forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-grdel]')) return;
      const g = state.groceries.find((x) => x.id === el.dataset.grtoggle);
      if (g) { g.checked = !g.checked; App.save(); render(container); }
    }));
    container.querySelectorAll('[data-grdel]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); state.groceries = state.groceries.filter((x) => x.id !== b.dataset.grdel); App.save(); render(container);
    }));
    const gcb = container.querySelector('#grocery-clear-btn'); if (gcb) gcb.addEventListener('click', () => { state.groceries = state.groceries.filter((x) => !x.checked); App.save(); render(container); });

    // Wellness: Mood, Stress, Breathing, Meds, Doctor Notes, Health Calendar
    container.querySelectorAll('[data-hmood]').forEach((b) => b.addEventListener('click', () => {
      if (!state.moods[dKey]) state.moods[dKey] = { mood: null, energy: 3, highlight: '' };
      state.moods[dKey].mood = b.dataset.hmood;
      AudioFX.sfx.tick(2); App.save(); render(container);
    }));
    const sti = container.querySelector('#h-stress-inp'); if (sti) sti.addEventListener('input', () => { h.stressNote = sti.value; App.save(); });
    const runBreath = (steps) => {
      clearInterval(breathInt); breathActive = true;
      const c = container.querySelector('#hb-circle'); const l = container.querySelector('#hb-lbl');
      let idx = 0;
      const step = () => {
        if (!breathActive || !document.body.contains(c)) { clearInterval(breathInt); return; }
        const [txt, cls] = steps[idx % steps.length];
        l.textContent = txt; c.className = `h-breath-circle ${cls}`;
        idx++;
      };
      step(); breathInt = setInterval(step, 4000);
    };
    const hbb = container.querySelector('#hb-box-btn'); if (hbb) hbb.addEventListener('click', () => runBreath([['Inhale', 'expand'], ['Hold', 'expand'], ['Exhale', ''], ['Rest', '']]));
    const hb4 = container.querySelector('#hb-478-btn'); if (hb4) hb4.addEventListener('click', () => runBreath([['Inhale', 'expand'], ['Hold', 'expand'], ['Exhale', '']]));
    const hbs = container.querySelector('#hb-stop-btn'); if (hbs) hbs.addEventListener('click', () => {
      clearInterval(breathInt); breathActive = false;
      const c = container.querySelector('#hb-circle'); const l = container.querySelector('#hb-lbl');
      if (c) c.className = 'h-breath-circle'; if (l) l.textContent = 'Ready';
    });

    const mf = container.querySelector('#med-form');
    if (mf) mf.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = container.querySelector('#med-name').value.trim();
      if (!name) return;
      state.meds.push({ id: uid('md'), name, dose: container.querySelector('#med-dose').value.trim(), time: container.querySelector('#med-time').value });
      App.save(); render(container);
    });
    container.querySelectorAll('[data-medtog]').forEach((b) => b.addEventListener('click', () => {
      h.medsDone[b.dataset.medtog] = !h.medsDone[b.dataset.medtog];
      AudioFX.sfx.tick(1); App.save(); render(container);
    }));
    container.querySelectorAll('[data-meddel]').forEach((b) => b.addEventListener('click', () => {
      state.meds = state.meds.filter((x) => x.id !== b.dataset.meddel); App.save(); render(container);
    }));

    const hjf = container.querySelector('#hj-form');
    if (hjf) hjf.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = container.querySelector('#hj-text').value.trim();
      if (!text) return;
      state.healthJournal.unshift({ id: uid('hj'), date: dKey, type: container.querySelector('#hj-type').value, text });
      AudioFX.sfx.click(); App.save(); render(container);
    });
    container.querySelectorAll('[data-hjdel]').forEach((b) => b.addEventListener('click', () => {
      state.healthJournal = state.healthJournal.filter((x) => x.id !== b.dataset.hjdel); App.save(); render(container);
    }));
    container.querySelectorAll('[data-hjump]').forEach((b) => b.addEventListener('click', () => {
      App.selectedDate = b.dataset.hjump; activeTab = 'dashboard'; render(container);
    }));
  }

  App.registerPage('health', { render });
})();
