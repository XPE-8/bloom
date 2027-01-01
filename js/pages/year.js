/* ==========================================================================
   Bloom 2027 — Page 9: Year in Dots (All 365 days of 2027 with 6 lenses!)
   Mood | Habits | Energy | Water | Sleep | Focus
   ========================================================================== */
(function () {
  const { dateKey, monthName, escapeHTML, MOODS } = window.BloomData;

  let lens = 'mood'; // mood | habits | energy | water | sleep | focus
  let layout = 'months'; // months | continuous

  function dotColor(k) {
    const s = App.state;
    if (lens === 'mood') {
      const m = s.moods[k] && s.moods[k].mood;
      const def = m && MOODS.find((x) => x.id === m);
      return def ? def.color : null;
    }
    if (lens === 'habits') {
      const hs = App.getDayHabitStats(k);
      if (!hs.done) return null;
      if (hs.pct >= 100) return '#46b98b';
      if (hs.pct >= 70) return '#7fd9b2';
      if (hs.pct >= 40) return '#a8e6c8';
      return '#cef2de';
    }
    if (lens === 'energy') {
      const e = s.moods[k] && s.moods[k].energy;
      if (!e) return null;
      return ['#f2a885', '#f7c58a', '#fae09e', '#b6e6a8', '#68cc9b'][Math.max(0, Math.min(4, e - 1))];
    }
    if (lens === 'water') {
      const w = (s.healthLogs[k] && s.healthLogs[k].water) || 0;
      if (!w) return null;
      const r = Math.min(1, w / (s.settings.waterGoal || 8));
      return r >= 1 ? '#2f8ae6' : r >= 0.7 ? '#63b4f6' : r >= 0.4 ? '#9ad0fb' : '#cde8fd';
    }
    if (lens === 'sleep') {
      const sl = (s.healthLogs[k] && s.healthLogs[k].sleep) || 0;
      if (!sl) return null;
      return sl >= 8 ? '#6e65d6' : sl >= 7 ? '#968ee8' : sl >= 6 ? '#c2baf2' : '#f2b29b';
    }
    if (lens === 'focus') {
      const mins = (s.focusSessions || []).filter((f) => f.date === k).reduce((a, b) => a + b.minutes, 0);
      if (!mins) return null;
      return mins >= 60 ? '#c24c83' : mins >= 30 ? '#e483ad' : '#f5b8d4';
    }
    return null;
  }

  function openDayModal(k) {
    const s = App.state;
    const moodObj = s.moods[k] && MOODS.find((x) => x.id === s.moods[k].mood);
    const hs = App.getDayHabitStats(k);
    const h = s.healthLogs[k] || {};
    const j = s.journals[k] || {};
    const fm = (s.focusSessions || []).filter((f) => f.date === k).reduce((a, b) => a + b.minutes, 0);

    App.openModal({
      title: k,
      bodyHTML: `
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
          <div class="glass-sub" style="padding:12px;">
            <div class="eyebrow">Mood</div>
            <div style="font-size:15px;font-weight:800;margin-top:4px;">${moodObj ? `${moodObj.emoji} ${moodObj.label}` : 'Not logged'}</div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <div class="eyebrow">Habits</div>
            <div style="font-size:15px;font-weight:800;margin-top:4px;">${hs.done} / ${hs.total} (${hs.pct}%)</div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <div class="eyebrow">Water / Sleep</div>
            <div style="font-size:15px;font-weight:800;margin-top:4px;">${h.water || 0} gl · ${h.sleep || 0}h</div>
          </div>
          <div class="glass-sub" style="padding:12px;">
            <div class="eyebrow">Focus</div>
            <div style="font-size:15px;font-weight:800;margin-top:4px;">${fm} min</div>
          </div>
        </div>
        ${(s.moods[k] && s.moods[k].highlight) ? `<div class="glass-sub" style="padding:12px;"><strong>Highlight:</strong> ${escapeHTML(s.moods[k].highlight)}</div>` : ''}
        ${j.morning ? `<div class="glass-sub" style="padding:12px;"><strong>Morning note:</strong> ${escapeHTML(j.morning)}</div>` : ''}
      `,
      footerHTML: `
        <button class="btn btn-glass" id="yd-close">Close</button>
        <button class="btn btn-primary" id="yd-jump">Open day in Today</button>
      `,
      onMount: (b, f) => {
        f.querySelector('#yd-close').addEventListener('click', () => App.closeModal());
        f.querySelector('#yd-jump').addEventListener('click', () => {
          App.selectedDate = k;
          App.closeModal();
          App.navigate('today');
        });
      }
    });
  }

  function render(container) {
    const state = App.state;
    const todayKey = dateKey();
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    // Collect all 365 days of 2027
    const allDays = [];
    const moodCounts = {};
    MOODS.forEach((m) => moodCounts[m.id] = 0);
    let loggedDays = 0;

    for (let m = 0; m < 12; m++) {
      const dim = new Date(2027, m + 1, 0).getDate();
      for (let d = 1; d <= dim; d++) {
        const k = `2027-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        allDays.push({ k, m, d });
        const md = state.moods[k] && state.moods[k].mood;
        if (md && moodCounts[md] !== undefined) { moodCounts[md]++; loggedDays++; }
      }
    }

    const totalMoods = Object.values(moodCounts).reduce((a, b) => a + b, 0);
    const activeHabitsDays = Object.keys(state.habitLogs).filter((k) => Object.values(state.habitLogs[k] || {}).some(Boolean)).length;
    const avgHabitPct = (() => {
      const ks = Object.keys(state.habitLogs);
      if (!ks.length) return 0;
      return Math.round(ks.reduce((acc, k) => acc + App.getDayHabitStats(k).pct, 0) / ks.length);
    })();

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'year' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">365 DAYS OF 2027</div>
            <h1 class="page-title">Year in dots</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${loggedDays}/365</div>
            <div class="kpi-sub">moods colored</div>
          </div>
        </section>

        <div class="year-kpis reveal reveal-1">
          <div class="kpi-mini"><div class="eyebrow">Current streak</div><div class="dot-num" style="color:var(--accent);">${App.getGlobalStreak()}d</div></div>
          <div class="kpi-mini"><div class="eyebrow">Active days</div><div class="dot-num">${activeHabitsDays}</div></div>
          <div class="kpi-mini"><div class="eyebrow">Avg habits</div><div class="dot-num" style="color:var(--good);">${avgHabitPct}%</div></div>
          <div class="kpi-mini"><div class="eyebrow">Moods logged</div><div class="dot-num">${totalMoods}</div></div>
        </div>

        <section class="glass-card reveal reveal-2">
          <div class="section-header">
            <div class="chip-wrap">
              ${[
                ['mood', '😊 Mood'], ['habits', '🌿 Habits'], ['energy', '⚡ Energy'],
                ['water', '💧 Water'], ['sleep', '😴 Sleep'], ['focus', '🧘 Focus']
              ].map(([id, lbl]) => `<button class="chip chip-btn ${lens === id ? 'active' : ''}" data-lens="${id}">${lbl}</button>`).join('')}
            </div>
            <div class="pill-tabs">
              <button class="pill-tab ${layout === 'months' ? 'active' : ''}" data-ylay="months">By month</button>
              <button class="pill-tab ${layout === 'continuous' ? 'active' : ''}" data-ylay="continuous">365 grid</button>
            </div>
            <button class="btn btn-primary btn-xs" id="export-year-png">${icon('download')} Export PNG poster</button>
          </div>

          ${new Date().getFullYear() < 2027 ? `
            <div class="glass-sub" style="padding:11px 14px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px;font-weight:600;">
              <span>✨ <strong>2027 begins in ${Math.max(1, Math.ceil((new Date(2027, 0, 1) - new Date()) / 86400000))} days!</strong> Everything is fresh and clean — click any dot below to inspect or open that day (like <strong>Jan 1</strong>).</span>
              <span class="tiny-tag">Ready for 2027</span>
            </div>
          ` : ''}

          <!-- Mood Distribution Bar -->
          ${lens === 'mood' ? `
            <div class="mood-dist-bar">
              ${MOODS.map((m) => {
                const w = totalMoods ? (moodCounts[m.id] / totalMoods) * 100 : 0;
                return w > 0 ? `<div style="width:${w}%;background:${m.color};" title="${m.label}: ${moodCounts[m.id]} days"></div>` : '';
              }).join('')}
            </div>
            <div class="legend-row" style="margin-bottom:16px;">
              ${MOODS.map((m) => `<span class="legend-chip"><span class="legend-swatch" style="background:${m.color}"></span>${m.emoji} ${m.label} (${moodCounts[m.id]})</span>`).join('')}
            </div>
          ` : ''}

          ${layout === 'months' ? `
            <div class="year-months-grid">
              ${Array.from({ length: 12 }).map((_, m) => {
                const mDays = allDays.filter((x) => x.m === m);
                const colored = mDays.filter((x) => dotColor(x.k)).length;
                return `
                  <div class="year-month-card">
                    <div class="year-month-title">
                      <span>${monthName(m)}</span>
                      <span class="muted">${colored}/${mDays.length}</span>
                    </div>
                    <div class="year-dots-grid">
                      ${mDays.map((x) => {
                        const col = dotColor(x.k);
                        return `<button class="year-dot ${x.k === todayKey ? 'is-today' : ''}" data-ydot="${x.k}" style="${col ? `background:${col};border-color:rgba(255,255,255,0.85);` : ''}" title="${x.k}"></button>`;
                      }).join('')}
                    </div>
                  </div>`;
              }).join('')}
            </div>
          ` : `
            <div class="year-matrix-continuous">
              ${allDays.map((x) => {
                const col = dotColor(x.k);
                return `<button class="year-dot ${x.k === todayKey ? 'is-today' : ''}" data-ydot="${x.k}" style="${col ? `background:${col};border-color:rgba(255,255,255,0.85);` : ''}" title="${x.k}"></button>`;
              }).join('')}
            </div>
          `}
        </section>

        <!-- Summit Trophy Shelf -->
        <section class="glass-card reveal reveal-3">
          <div class="section-header">
            <div>
              <h2 class="section-title">🏆 Summit Trophy Shelf</h2>
              <div class="section-sub">Every day you completed 100% of your habits</div>
            </div>
            <span class="dot-num" style="font-size:24px;color:var(--accent);">${App.getSummitDays().length}</span>
          </div>
          <div class="chip-wrap">
            ${App.getSummitDays().slice(0, 36).map((dk) =>
              `<button class="chip chip-btn" data-ydot="${dk}" style="background:rgba(255,232,168,0.55);color:#3b2d12;border-color:rgba(235,190,85,0.65);">🚩 ${dk}</button>`
            ).join('') || `<span class="muted" style="font-size:12.5px;">Complete every habit on a single day to plant your first golden summit flag here!</span>`}
          </div>
        </section>

        <!-- Per-Habit Smart Insights -->
        <section class="glass-card reveal reveal-4">
          <div class="section-header">
            <div>
              <h2 class="section-title">Habit insights</h2>
              <div class="section-sub">Best streaks & strongest vs most-skipped weekdays</div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;">
            ${(state.habits || []).map((h) => {
              const ins = App.getHabitInsights(h.id);
              return `
                <div class="glass-sub" style="padding:14px;display:flex;flex-direction:column;gap:9px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:13.5px;font-weight:800;">${escapeHTML(h.icon)} ${escapeHTML(h.name)}</span>
                    <span class="dot-num" style="font-size:18px;color:var(--accent);">${ins.pct}%</span>
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;">
                    ${ins.rates.map((r) => `
                      <div style="text-align:center;" title="${r.day}: ${r.hits}/${r.total}">
                        <div style="height:26px;border-radius:6px;background:var(--ring-track);overflow:hidden;display:flex;align-items:flex-end;">
                          <div style="width:100%;height:${r.rate < 0 ? 0 : Math.round(r.rate * 100)}%;background:var(--accent-grad);"></div>
                        </div>
                        <span class="muted" style="font-size:9px;font-weight:700;">${r.day[0]}</span>
                      </div>
                    `).join('')}
                  </div>
                  <div class="muted" style="font-size:11px;display:flex;justify-content:space-between;">
                    <span>🔥 ${ins.streak}d now · Best ${ins.bestStreak}d</span>
                    <span>${ins.bestDay ? `Top: ${ins.bestDay.day}` : 'No logs yet'}${ins.weakDay && ins.weakDay.day !== (ins.bestDay && ins.bestDay.day) ? ` · Skip: ${ins.weakDay.day}` : ''}</span>
                  </div>
                </div>`;
            }).join('') || `<span class="muted" style="font-size:12.5px;">Add daily habits on Today to unlock your weekday & streak analytics.</span>`}
          </div>
        </section>
      </div>
    `;

    container.querySelector('#export-year-png').addEventListener('click', () => {
      if (window.Share) {
        Share.exportYearInDotsPNG(lens, dotColor, {
          streak: App.getGlobalStreak(),
          activeDays: activeHabitsDays,
          avgHabitPct,
          totalMoods
        });
      }
    });

    container.querySelectorAll('[data-lens]').forEach((b) => {
      b.addEventListener('click', () => { lens = b.dataset.lens; render(container); });
    });
    container.querySelectorAll('[data-ylay]').forEach((b) => {
      b.addEventListener('click', () => { layout = b.dataset.ylay; render(container); });
    });
    container.querySelectorAll('[data-ydot]').forEach((b) => {
      b.addEventListener('click', () => openDayModal(b.dataset.ydot));
    });
  }

  App.registerPage('year', { render });
})();
