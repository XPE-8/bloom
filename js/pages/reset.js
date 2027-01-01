/* ==========================================================================
   Bloom 2027 — Page 10: Monthly Reset Ritual & Auto Monthly Wrapped
   ========================================================================== */
(function () {
  const { monthName, dateKey, addDays, escapeHTML, RESET_CHECKLIST_TEMPLATE } = window.BloomData;

  let activeMonth = new Date().getFullYear() === 2027 ? new Date().getMonth() : 0;
  let tab = 'monthly'; // monthly | weekly
  let weekOffset = 0;

  function mondayOfOffset(offset = 0) {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff + offset * 7);
    return dateKey(mon);
  }

  function ensureWeekly(wKey) {
    if (!App.state.weeklyReviews) App.state.weeklyReviews = {};
    if (!App.state.weeklyReviews[wKey]) App.state.weeklyReviews[wKey] = { wins: '', improve: '', nextFocus: '' };
    return App.state.weeklyReviews[wKey];
  }

  function ensureReset(key) {
    if (!App.state.monthlyResets[key]) {
      App.state.monthlyResets[key] = { wins: '', leaveBehind: '', intentions: '', checklist: {} };
    }
    return App.state.monthlyResets[key];
  }

  function render(container) {
    const state = App.state;
    const mKey = `2027-${String(activeMonth + 1).padStart(2, '0')}`;
    const entry = ensureReset(mKey);

    // Auto-calculate Monthly Wrapped stats from real logs!
    let habitsDone = 0;
    Object.keys(state.habitLogs).forEach((k) => {
      if (k.startsWith(mKey)) habitsDone += Object.values(state.habitLogs[k] || {}).filter(Boolean).length;
    });
    const workoutsCount = (state.workouts || []).filter((w) => w.date.startsWith(mKey)).length;
    const focusMins = (state.focusSessions || []).filter((f) => f.date.startsWith(mKey)).reduce((a, b) => a + b.minutes, 0);
    const moodCount = Object.keys(state.moods).filter((k) => k.startsWith(mKey) && state.moods[k].mood).length;
    const pubCount = (state.contentItems || []).filter((c) => c.status === 'published' && (c.date || '').startsWith(mKey)).length;

    const checkedCount = RESET_CHECKLIST_TEMPLATE.filter((_, i) => entry.checklist[i]).length;
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    // Weekly Review calculations
    const wStart = mondayOfOffset(weekOffset);
    const wDays = Array.from({ length: 7 }).map((_, i) => addDays(wStart, i));
    const wEntry = ensureWeekly(wStart);
    const wHabitPcts = wDays.map((dk) => App.getDayHabitStats(dk).pct);
    const wAvgHabits = Math.round(wHabitPcts.reduce((a, b) => a + b, 0) / 7);
    const wSleeps = wDays.map((dk) => (state.healthLogs[dk] && state.healthLogs[dk].sleep) || 0).filter((x) => x > 0);
    const wAvgSleep = wSleeps.length ? (wSleeps.reduce((a, b) => a + b, 0) / wSleeps.length).toFixed(1) : '0';
    const wWater = wDays.reduce((a, dk) => a + ((state.healthLogs[dk] && state.healthLogs[dk].water) || 0), 0);
    const wFocus = (state.focusSessions || []).filter((f) => wDays.includes(f.date)).reduce((a, b) => a + b.minutes, 0);
    const wWorkouts = (state.workouts || []).filter((w) => wDays.includes(w.date)).length;
    const wMoods = wDays.filter((dk) => state.moods[dk] && state.moods[dk].mood).length;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'reset' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">REFLECT & REALIGN</div>
            <h1 class="page-title">${tab === 'monthly' ? 'Monthly reset' : 'Weekly review'}</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${tab === 'monthly' ? `${checkedCount}/${RESET_CHECKLIST_TEMPLATE.length}` : `${wAvgHabits}%`}</div>
            <div class="kpi-sub">${tab === 'monthly' ? `${monthName(activeMonth)} ritual` : 'avg weekly habits'}</div>
          </div>
        </section>

        <section class="glass-card reveal reveal-1" style="padding:12px 16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="pill-tabs">
              <button class="pill-tab ${tab === 'monthly' ? 'active' : ''}" data-rtab="monthly">Monthly reset</button>
              <button class="pill-tab ${tab === 'weekly' ? 'active' : ''}" data-rtab="weekly">Weekly review</button>
            </div>
            ${tab === 'monthly' ? `
              <div class="month-selector-strip" style="padding:0;">
                ${Array.from({ length: 12 }).map((_, m) => `
                  <button class="chip chip-btn ${activeMonth === m ? 'active' : ''}" data-rmonth="${m}">${monthName(m).slice(0, 3)}</button>
                `).join('')}
              </div>
            ` : `
              <div style="display:flex;align-items:center;gap:8px;">
                <button class="icon-btn" id="wk-prev" style="width:28px;height:28px;">${icon('chevronLeft')}</button>
                <span style="font-size:12.5px;font-weight:800;">${wStart} → ${wDays[6]}</span>
                <button class="icon-btn" id="wk-next" style="width:28px;height:28px;">${icon('chevronRight')}</button>
                ${weekOffset !== 0 ? `<button class="btn btn-glass btn-xs" id="wk-now">This week</button>` : ''}
              </div>
            `}
          </div>
        </section>

        ${tab === 'weekly' ? `
          <section class="glass-card reveal reveal-2">
            <div class="section-header">
              <div>
                <h2 class="section-title">Weekly scorecard</h2>
                <div class="section-sub">Auto-calculated from ${wStart} to ${wDays[6]}</div>
              </div>
            </div>
            <div class="wrapped-grid">
              <div class="wrapped-tile"><div class="eyebrow">Avg habits</div><div class="dot-num" style="color:var(--accent);">${wAvgHabits}%</div></div>
              <div class="wrapped-tile"><div class="eyebrow">Avg sleep</div><div class="dot-num">${wAvgSleep}h</div></div>
              <div class="wrapped-tile"><div class="eyebrow">Water total</div><div class="dot-num" style="color:var(--info);">${wWater}</div></div>
              <div class="wrapped-tile"><div class="eyebrow">Focus mins</div><div class="dot-num">${wFocus}m</div></div>
              <div class="wrapped-tile"><div class="eyebrow">Workouts</div><div class="dot-num" style="color:var(--good);">${wWorkouts}</div></div>
            </div>
            <div class="week-chart" style="height:124px;margin-top:16px;">
              ${wDays.map((dk, i) => `
                <div class="week-bar-col" title="${dk}: ${wHabitPcts[i]}% habits">
                  <div class="week-bar-pair">
                    <div class="week-bar sleep" style="width:22px;height:${Math.max(4, wHabitPcts[i])}%;"></div>
                  </div>
                  <span class="week-bar-day">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</span>
                </div>
              `).join('')}
            </div>
          </section>

          <section class="glass-card reveal reveal-3" style="display:flex;flex-direction:column;gap:14px;">
            <h2 class="section-title">Sunday reflection (${wMoods}/7 moods logged)</h2>
            <div class="field"><label>🌟 Biggest win this week</label><textarea class="textarea" data-wfield="wins" placeholder="What went great this week?">${escapeHTML(wEntry.wins || '')}</textarea></div>
            <div class="field"><label>🪞 What slowed me down?</label><textarea class="textarea" data-wfield="improve" placeholder="One gentle adjustment for next week...">${escapeHTML(wEntry.improve || '')}</textarea></div>
            <div class="field"><label>🎯 Top 3 priorities for next week</label><textarea class="textarea" data-wfield="nextFocus" placeholder="1. ...\n2. ...\n3. ...">${escapeHTML(wEntry.nextFocus || '')}</textarea></div>
          </section>
        ` : `

        <!-- Auto Monthly Wrapped Snapshot -->
        <section class="glass-card reveal reveal-2">
          <div class="section-header">
            <div>
              <h2 class="section-title">${monthName(activeMonth)} 2027 wrapped</h2>
              <div class="section-sub">Auto-generated from your daily logs</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="tiny-tag">Live snapshot</span>
              <button class="btn btn-primary btn-xs" id="export-wrapped-png">${icon('download')} Share PNG</button>
            </div>
          </div>
          <div class="wrapped-grid">
            <div class="wrapped-tile"><div class="eyebrow">Habits ticked</div><div class="dot-num" style="color:var(--accent);">${habitsDone}</div></div>
            <div class="wrapped-tile"><div class="eyebrow">Workouts</div><div class="dot-num" style="color:var(--good);">${workoutsCount}</div></div>
            <div class="wrapped-tile"><div class="eyebrow">Focus mins</div><div class="dot-num">${focusMins}</div></div>
            <div class="wrapped-tile"><div class="eyebrow">Moods logged</div><div class="dot-num">${moodCount}</div></div>
            <div class="wrapped-tile"><div class="eyebrow">Published</div><div class="dot-num">${pubCount}</div></div>
          </div>
        </section>

        <div class="reset-grid">
          <section class="glass-card reveal reveal-3" style="display:flex;flex-direction:column;gap:14px;">
            <h2 class="section-title">Reflection prompts</h2>
            <div class="field">
              <label>✨ Wins & proudest moments</label>
              <textarea class="textarea" data-rfield="wins" placeholder="What went really well in ${monthName(activeMonth)}?">${escapeHTML(entry.wins || '')}</textarea>
            </div>
            <div class="field">
              <label>🍂 What to leave behind</label>
              <textarea class="textarea" data-rfield="leaveBehind" placeholder="Habits, stress, or clutter you're releasing...">${escapeHTML(entry.leaveBehind || '')}</textarea>
            </div>
            <div class="field">
              <label>🎯 Top 3 intentions for next month</label>
              <textarea class="textarea" data-rfield="intentions" placeholder="1. ...\n2. ...\n3. ...">${escapeHTML(entry.intentions || '')}</textarea>
            </div>
          </section>

          <section class="glass-card reveal reveal-4">
            <div class="section-header">
              <h2 class="section-title">Reset checklist</h2>
              <span class="section-sub">${checkedCount}/${RESET_CHECKLIST_TEMPLATE.length} done</span>
            </div>
            ${RESET_CHECKLIST_TEMPLATE.map((item, i) => `
              <div class="checklist-item ${entry.checklist[i] ? 'done' : ''}" data-rchk="${i}">
                <span class="todo-checkbox" style="${entry.checklist[i] ? 'background:var(--accent-grad);border-color:transparent;color:#fff;' : ''}">${icon('check')}</span>
                <span style="font-size:13px;font-weight:600;">${escapeHTML(item)}</span>
              </div>
            `).join('')}
          </section>
        </div>
        `}
      </div>
    `;

    container.querySelectorAll('[data-rtab]').forEach((b) => {
      b.addEventListener('click', () => { tab = b.dataset.rtab; render(container); });
    });
    const wkPrev = container.querySelector('#wk-prev');
    const wkNext = container.querySelector('#wk-next');
    const wkNow = container.querySelector('#wk-now');
    if (wkPrev) wkPrev.addEventListener('click', () => { weekOffset--; render(container); });
    if (wkNext) wkNext.addEventListener('click', () => { weekOffset++; render(container); });
    if (wkNow) wkNow.addEventListener('click', () => { weekOffset = 0; render(container); });
    container.querySelectorAll('[data-wfield]').forEach((ta) => {
      ta.addEventListener('input', () => { wEntry[ta.dataset.wfield] = ta.value; App.save(); });
    });

    const expPng = container.querySelector('#export-wrapped-png');
    if (expPng) {
      expPng.addEventListener('click', () => {
        if (window.Share) {
          Share.exportMonthlyWrappedPNG(
            activeMonth,
            { habitsDone, workoutsCount, focusMins, moodCount, pubCount },
            entry.wins || ''
          );
        }
      });
    }

    container.querySelectorAll('[data-rmonth]').forEach((b) => {
      b.addEventListener('click', () => { activeMonth = Number(b.dataset.rmonth); render(container); });
    });
    container.querySelectorAll('[data-rfield]').forEach((ta) => {
      ta.addEventListener('input', () => {
        entry[ta.dataset.rfield] = ta.value;
        App.save();
      });
    });
    container.querySelectorAll('[data-rchk]').forEach((el) => {
      el.addEventListener('click', () => {
        const i = Number(el.dataset.rchk);
        entry.checklist[i] = !entry.checklist[i];
        if (entry.checklist[i]) {
          AudioFX.sfx.tick(i);
          const allDone = RESET_CHECKLIST_TEMPLATE.every((_, idx) => entry.checklist[idx]);
          if (allDone) {
            AudioFX.sfx.celebrate();
            Effects.burstConfetti();
            App.addXP(60, el, 'Monthly Reset!');
            App.toast(`${monthName(activeMonth)} Reset complete! Fresh slate ✨`);
          }
        } else {
          AudioFX.sfx.untick();
        }
        App.save(); render(container);
      });
    });
  }

  App.registerPage('reset', { render });
})();
