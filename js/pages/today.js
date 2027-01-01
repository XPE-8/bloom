/* ==========================================================================
   Bloom 2027 — Page 1: Today (Living Mountain Hero, Habits, To-dos,
   Mood & Energy, Quick Water/Focus, Daily Journal)
   ========================================================================== */
(function () {
  const { dateKey, addDays, formatLongDate, escapeHTML, uid, levelFromXP, MOODS, HABIT_PALETTES, JOURNAL_PROMPTS, CLIMBER_QUOTES } = window.BloomData;

  let habitFilter = 'all';
  let editHabits = false;
  let journalTab = 'morning';
  let taskView = 'todos'; // todos | schedule
  let dragHabitId = null;
  let dragTodoId = null;
  let dragBlockId = null;
  let affirmationIdx = 0;

  const AFFIRMATIONS = [
    'Small, calm steps build extraordinary years.',
    'Progress is quiet — consistency is the magic.',
    'Protect your peace and do one meaningful thing well.',
    'Rest is part of climbing, never a step backward.',
    'Today only needs your honest, gentle effort.'
  ];

  const TIME_SLOTS = [
    { id: 'morning', label: 'Morning', time: '6:00 – 12:00', emoji: '🌅' },
    { id: 'afternoon', label: 'Afternoon', time: '12:00 – 17:00', emoji: '☀️' },
    { id: 'evening', label: 'Evening', time: '17:00 – 22:00', emoji: '🌙' }
  ];

  function greetingForHour(h) {
    if (h < 5) return 'Quiet night';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    if (h < 21) return 'Good evening';
    return 'Sweet evening';
  }

  function formatTimeNow() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function last7Keys(anchor) {
    const arr = [];
    for (let i = 6; i >= 0; i--) arr.push(addDays(anchor, -i));
    return arr;
  }

  function openHabitModal(existing = null) {
    const paletteOpts = Object.entries(HABIT_PALETTES).map(([k, v]) =>
      `<button type="button" class="swatch-dot ${(!existing && k === 'mint') || (existing && existing.color === k) ? 'active' : ''}" data-pal="${k}" style="background:${v.swatch}" title="${v.label}"></button>`
    ).join('');
    let chosenColor = existing ? existing.color : 'mint';

    App.openModal({
      title: existing ? 'Edit habit' : 'New daily habit',
      bodyHTML: `
        <div class="form-row">
          <div class="field">
            <label>Habit name</label>
            <input class="input" id="hm-name" value="${existing ? escapeHTML(existing.name) : ''}" placeholder="e.g. Evening stretch" />
          </div>
          <div class="field">
            <label>Emoji icon</label>
            <input class="input" id="hm-icon" value="${existing ? escapeHTML(existing.icon) : '✨'}" maxlength="4" />
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label>Category</label>
            <select class="select" id="hm-cat">
              ${['Health', 'Mind', 'Calm', 'Focus', 'Creative', 'Money'].map((c) => `<option ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Frequency</label>
            <select class="select" id="hm-freq">
              ${[
                ['daily', 'Every day'],
                ['weekdays', 'Weekdays (Mon–Fri)'],
                ['weekends', 'Weekends (Sat–Sun)'],
                ['3x', '3× per week (flexible)'],
                ['5x', '5× per week (flexible)']
              ].map(([k, lbl]) => `<option value="${k}" ${(existing ? (existing.freq || 'daily') : 'daily') === k ? 'selected' : ''}>${lbl}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label>Pastel card colour</label>
          <div class="swatch-row" id="hm-swatches">${paletteOpts}</div>
        </div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-danger" id="hm-del" style="margin-right:auto;">Delete</button>` : ''}
        <button class="btn btn-glass" id="hm-cancel">Cancel</button>
        <button class="btn btn-primary" id="hm-save">${existing ? 'Save changes' : 'Add habit'}</button>
      `,
      onMount: (body, footer) => {
        body.querySelectorAll('[data-pal]').forEach((b) => {
          b.addEventListener('click', () => {
            body.querySelectorAll('[data-pal]').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
            chosenColor = b.dataset.pal;
          });
        });
        footer.querySelector('#hm-cancel').addEventListener('click', () => App.closeModal());
        const delBtn = footer.querySelector('#hm-del');
        if (delBtn) {
          delBtn.addEventListener('click', () => {
            App.state.habits = App.state.habits.filter((h) => h.id !== existing.id);
            App.save();
            App.closeModal();
            App.renderPage();
            App.toast('Habit removed');
          });
        }
        footer.querySelector('#hm-save').addEventListener('click', () => {
          const name = body.querySelector('#hm-name').value.trim();
          if (!name) return App.toast('Please enter a habit name');
          const icon = body.querySelector('#hm-icon').value.trim() || '✨';
          const category = body.querySelector('#hm-cat').value;
          const freq = body.querySelector('#hm-freq').value;
          if (existing) {
            existing.name = name;
            existing.icon = icon;
            existing.category = category;
            existing.freq = freq;
            existing.color = chosenColor;
          } else {
            App.state.habits.push({ id: uid('h'), name, icon, category, freq, color: chosenColor });
          }
          App.save();
          App.closeModal();
          App.renderPage();
          App.toast(existing ? 'Habit updated' : 'Habit added to your mountain ✨');
        });
      }
    });
  }

  function openScenePopover() {
    const cur = App.state.settings.scene;
    const w = App.state.settings.weather;
    const sea = App.state.settings.season || 'auto';
    const pet = App.state.settings.pet || 'auto';
    const lvl = levelFromXP(App.state.xp || 0).level;
    App.openModal({
      title: 'Mountain World & Companion',
      bodyHTML: `
        <div class="field">
          <label>Time of day scene</label>
          <div class="chip-wrap" id="sc-picks">
            ${['auto', 'dawn', 'morning', 'afternoon', 'sunset', 'night'].map((s) =>
              `<button class="chip chip-btn ${cur === s ? 'active' : ''}" data-sc="${s}">${s === 'auto' ? 'Scroll (Raat → Subah)' : s.charAt(0).toUpperCase() + s.slice(1)}</button>`
            ).join('')}
          </div>
        </div>
        <div class="field">
          <label>4 Seasons mountain</label>
          <div class="chip-wrap" id="sea-picks">
            ${[['auto', 'Auto (month)'], ['winter', '❄️ Winter'], ['spring', '🌸 Spring'], ['summer', '☀️ Summer'], ['autumn', '🍁 Autumn']].map(([k, lbl]) =>
              `<button class="chip chip-btn ${sea === k ? 'active' : ''}" data-sea="${k}">${lbl}</button>`
            ).join('')}
          </div>
        </div>
        <div class="field">
          <label>Climbing pet companion (Current: Level ${lvl})</label>
          <div class="chip-wrap" id="pet-picks">
            <button class="chip chip-btn ${pet === 'auto' ? 'active' : ''}" data-pet="auto">Auto-best</button>
            ${Object.entries(Scene.PETS).map(([k, info]) => {
              const unlocked = lvl >= info.unlockLevel;
              return `<button class="chip chip-btn ${pet === k ? 'active' : ''}" data-pet="${k}" ${unlocked ? '' : 'title="Unlock at Level ' + info.unlockLevel + '" style="opacity:0.55;"'}>${info.emoji} ${info.label}${unlocked ? '' : ` (Lv${info.unlockLevel})`}</button>`;
            }).join('')}
          </div>
        </div>
        <div class="field">
          <label>Ambient sky weather</label>
          <div class="chip-wrap" id="wx-picks">
            ${[
              ['none', 'Clear sky'],
              ['snow', '❄️ Soft snow'],
              ['sakura', '🌸 Sakura petals'],
              ['rain', '🌧️ Gentle rain'],
              ['fireflies', '✨ Fireflies']
            ].map(([k, lbl]) =>
              `<button class="chip chip-btn ${w === k ? 'active' : ''}" data-wx="${k}">${lbl}</button>`
            ).join('')}
          </div>
        </div>
      `,
      footerHTML: `<button class="btn btn-primary" id="sc-done">Done</button>`,
      onMount: (body, footer) => {
        body.querySelectorAll('[data-sc]').forEach((b) => {
          b.addEventListener('click', () => {
            App.state.settings.scene = b.dataset.sc;
            body.querySelectorAll('[data-sc]').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
            App.save(); App.renderPage();
          });
        });
        body.querySelectorAll('[data-sea]').forEach((b) => {
          b.addEventListener('click', () => {
            App.state.settings.season = b.dataset.sea;
            body.querySelectorAll('[data-sea]').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
            App.save(); App.renderPage();
          });
        });
        body.querySelectorAll('[data-pet]').forEach((b) => {
          b.addEventListener('click', () => {
            const pk = b.dataset.pet;
            if (pk !== 'auto' && Scene.PETS[pk] && lvl < Scene.PETS[pk].unlockLevel) {
              return App.toast(`Reach Level ${Scene.PETS[pk].unlockLevel} to unlock ${Scene.PETS[pk].label}!`);
            }
            App.state.settings.pet = pk;
            body.querySelectorAll('[data-pet]').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
            App.save(); App.renderPage();
          });
        });
        body.querySelectorAll('[data-wx]').forEach((b) => {
          b.addEventListener('click', () => {
            App.state.settings.weather = b.dataset.wx;
            Effects.setWeather(b.dataset.wx);
            body.querySelectorAll('[data-wx]').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
            App.save();
          });
        });
        footer.querySelector('#sc-done').addEventListener('click', () => App.closeModal());
      }
    });
  }

  function render(container) {
    const state = App.state;
    const dKey = App.selectedDate;
    const isToday = dKey === dateKey();
    const hour = new Date().getHours();
    const isAutoScene = !state.settings.scene || state.settings.scene === 'auto';
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const seasonKey = Scene.getActiveSeasonKey(state.settings.season, dKey);
    const sceneDef = Scene.SCENES[sceneKey];
    const hStats = App.getDayHabitStats(dKey);
    const dayLogs = App.getDayHabits(dKey);
    const lv = levelFromXP(state.xp || 0);
    const petKey = Scene.resolvePetKey(state.settings.pet, lv.level);
    const summitDays = App.getSummitDays();
    const globalStreak = App.getGlobalStreak();
    const dayBlocks = (state.schedules && state.schedules[dKey]) || [];
    const progress = hStats.total ? hStats.done / hStats.total : 0;
    const focusMins = (state.focusSessions || []).filter((f) => f.date === dKey).reduce((a, b) => a + b.minutes, 0);

    const todos = state.todos[dKey] || [];
    const todosDone = todos.filter((t) => t.done).length;
    const todoPct = todos.length ? Math.round((todosDone / todos.length) * 100) : 0;
    const prevKey = addDays(dKey, -1);
    const prevUnfinished = (state.todos[prevKey] || []).filter((t) => !t.done);
    const displayName = (state.profile.name || '').trim();

    const moodEntry = state.moods[dKey] || { mood: null, energy: 3, highlight: '' };
    const health = App.getHealth(dKey);
    const waterGoal = state.settings.waterGoal || 8;
    const jEntry = state.journals[dKey] || { morning: '', evening: '', wins: '' };
    const weekKeys = last7Keys(dKey);

    const filteredHabits = state.habits.filter((h) => {
      const done = Boolean(dayLogs[h.id]);
      if (habitFilter === 'todo') return !done;
      if (habitFilter === 'done') return done;
      return true;
    });

    const sceneLabelShort = isAutoScene ? 'Auto: Raat → Subah' : sceneDef.label;
    const rankTitle = window.BloomData.rankFromLevel ? window.BloomData.rankFromLevel(lv.level) : `Level ${lv.level}`;
    const ringCirc = 2 * Math.PI * 16;
    const ringOff = ringCirc * (1 - progress);
    const coins = state.coins || 0;
    const chestReady = window.Rewards && Rewards.canClaimDailyChest();

    container.innerHTML = `
      <div class="page-stack">
        <!-- Ultra-Clean Editorial Hero + GSAP ScrollTrigger (Raat → Bhor → Subah) -->
        <section class="mountain-hero hero-editorial reveal ${isAutoScene || sceneDef.darkText ? 'dark-sky' : ''}" id="today-hero">
          <div class="scene-canvas-wrap">
            ${isAutoScene
              ? `${Scene.renderMountainSVG({
                  sceneKey: 'morning',
                  seasonKey,
                  petKey,
                  progress,
                  avatarKey: state.profile.avatarKey,
                  avatarPhoto: App.avatarPhotoUrl,
                  showClimber: true,
                  uid: 'today-subah'
                })}
                <div id="hero-raat-scene" style="position:absolute;inset:0;will-change:opacity;opacity:1;">
                  ${Scene.renderMountainSVG({
                    sceneKey: 'night',
                    seasonKey,
                    petKey,
                    progress,
                    avatarKey: state.profile.avatarKey,
                    avatarPhoto: App.avatarPhotoUrl,
                    showClimber: true,
                    uid: 'today-raat'
                  })}
                </div>`
              : Scene.renderMountainSVG({
                  sceneKey,
                  seasonKey,
                  petKey,
                  progress,
                  avatarKey: state.profile.avatarKey,
                  avatarPhoto: App.avatarPhotoUrl,
                  showClimber: true,
                  uid: 'today-static'
                })
            }
          </div>
          <div class="hero-scroll-wash" id="hero-scroll-wash"></div>

          <div class="hero-top-bar">
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
              <div class="hero-meta-line">
                ${formatLongDate(dKey)} &nbsp;|&nbsp; <span id="live-clock">${formatTimeNow()}</span>
                ${!isToday ? ' &nbsp;·&nbsp; <button id="jump-today-btn" style="text-decoration:underline;font-weight:800;">Today</button>' : ''}
              </div>
              <span class="sky-phase-pill ${!isAutoScene && !sceneDef.darkText ? 'is-day' : ''}" id="sky-phase-pill">
                ${isAutoScene ? '🌙 Raat · Night' : `${sceneKey === 'night' ? '🌙' : sceneKey === 'sunset' ? '🌆' : '☀️'} ${sceneDef.label}`}
              </span>
            </div>
            <button class="hero-pill" id="hero-rewards-btn" title="Open Rewards Vault & Daily Chest">
              <span class="mono-num">${globalStreak}d</span>
              <span style="opacity:0.3;">·</span>
              <span class="mono-num">${coins} coins</span>
              <span class="level-tag">Lv ${lv.level}${chestReady ? ' · Gift' : ''}</span>
            </button>
          </div>

          <div class="hero-editorial-body">
            <div class="hero-copy-col">
              <h1 class="hero-greeting">${greetingForHour(hour)}${displayName ? `, <em>${escapeHTML(displayName)}</em>` : ''}</h1>
              <button class="hero-word-line" id="edit-word-btn" title="Click to update your word for 2027">
                My word for 2027 is <em>${escapeHTML(state.profile.word)}</em>
              </button>
              <div class="date-nav-pill hero-date-pill">
                <button class="icon-btn" id="prev-day-btn" style="width:24px;height:24px;" title="Previous day">${icon('chevronLeft')}</button>
                <input type="date" id="today-date-picker" value="${dKey}" title="Jump to any date (e.g. 2027-01-01)"
                  style="border:none;background:transparent;font-weight:700;font-size:12px;color:#1c1029;outline:none;cursor:pointer;font-family:var(--font-mono);" />
                <button class="icon-btn" id="next-day-btn" style="width:24px;height:24px;" title="Next day">${icon('chevronRight')}</button>
              </div>
            </div>

            <button class="hero-stamp-card" id="hero-stamp-rewards" title="Open Rewards & Daily Progress">
              <div class="hero-stamp-ring">
                <svg viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(30,16,47,0.12)" stroke-width="3"/>
                  <circle cx="20" cy="20" r="16" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${ringCirc.toFixed(2)}" stroke-dashoffset="${ringOff.toFixed(2)}"/>
                </svg>
                <span>${Math.round(progress * 100)}%</span>
              </div>
              <div class="hero-stamp-meta">
                <span class="mono-tag">${escapeHTML(rankTitle.toUpperCase())}</span>
                <strong>${hStats.done} of ${hStats.total} habits</strong>
                <span class="hero-stamp-sub">${(state.xp || 0).toLocaleString()} XP · Open Rewards →</span>
              </div>
            </button>
          </div>

          <div class="hero-bottom-strip">
            <button class="scene-label-btn" id="open-scene-modal" title="Sky, Season & Weather options">
              ${icon('sparkles')} ${sceneLabelShort}
            </button>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              ${summitDays.length ? `<button class="hero-summit-chip" data-nav="year" title="View Summit Trophy Shelf">${summitDays.length} Summit${summitDays.length === 1 ? '' : 's'}</button>` : ''}
              <span class="hero-3d-hint">
                ${hStats.total === 0 ? 'Scroll to shift sky' : progress >= 1 ? 'Summit reached' : `${Math.round(progress * 100)}% up the mountain`}
              </span>
            </div>
          </div>
        </section>

        <!-- Unified Calm Rhythm Bar (Affirmation + Metrics + Wrap Up) -->
        <section class="focus-ribbon reveal reveal-1">
          <button type="button" class="affirmation-whisper" id="next-affirm-btn" title="Click for another reflection">
            “${AFFIRMATIONS[affirmationIdx % AFFIRMATIONS.length]}”
          </button>
          <div class="focus-ribbon-stats">
            <div class="ribbon-metric">
              <span class="ribbon-metric-label">Water</span>
              <span class="ribbon-metric-val">${health.water}/${waterGoal}</span>
            </div>
            <div class="ribbon-metric">
              <span class="ribbon-metric-label">Focus</span>
              <span class="ribbon-metric-val">${focusMins}m</span>
            </div>
            <div class="ribbon-metric">
              <span class="ribbon-metric-label">Tasks</span>
              <span class="ribbon-metric-val">${todosDone}/${todos.length}</span>
            </div>
            <button class="btn btn-soft btn-sm" id="wrap-up-day-btn">${icon('moon')} Wrap up day</button>
          </div>
        </section>

        <!-- Daily Habits (60-30-10 Calm Surface Cards) -->
        <section class="glass-card reveal reveal-1" id="habits-section">
          <div class="section-header">
            <div>
              <h2 class="section-title">${isToday ? "Daily habits" : `Habits · ${dKey}`}</h2>
              <div class="section-sub">
                ${hStats.done} of ${hStats.total} complete
                ${isToday ? ` · <span id="midnight-countdown">Resets in ${App.timeUntilMidnight()}</span>` : ' · saved history'}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="pill-tabs">
                <button class="pill-tab ${habitFilter === 'all' ? 'active' : ''}" data-hfilter="all">All</button>
                <button class="pill-tab ${habitFilter === 'todo' ? 'active' : ''}" data-hfilter="todo">To do</button>
                <button class="pill-tab ${habitFilter === 'done' ? 'active' : ''}" data-hfilter="done">Done</button>
              </div>
              <button class="btn ${App.isRestDay(dKey) ? 'btn-primary' : 'btn-glass'} btn-sm" id="toggle-rest-btn" title="Freeze streaks on rest/travel days">🧊 ${App.isRestDay(dKey) ? 'Rest ON' : 'Rest'}</button>
              <button class="btn btn-glass btn-sm" id="add-habit-btn">${icon('plus')} Add</button>
              <button class="btn ${editHabits ? 'btn-primary' : 'btn-glass'} btn-sm" id="toggle-edit-habits">${editHabits ? 'Done' : 'Edit'}</button>
            </div>
          </div>

          ${App.isRestDay(dKey) ? `
            <div class="glass-sub" style="padding:10px 14px;margin-bottom:12px;font-size:12.5px;font-weight:700;display:flex;align-items:center;gap:8px;">
              <span>🧊 <strong>Rest Day / Streak Freeze active</strong> — take it easy today! Your streaks are safely protected.</span>
            </div>
          ` : ''}

          <div class="habits-grid" id="habits-grid">
            ${filteredHabits.map((h) => {
              const done = Boolean(dayLogs[h.id]);
              const pal = (HABIT_PALETTES[h.color] || HABIT_PALETTES.lavender).css;
              const streak = App.getHabitStreak(h.id, dKey);
              const dots = weekKeys.map((wk) => {
                const f = App.state.habitLogs[wk] && App.state.habitLogs[wk][h.id];
                return `<span class="habit-dot ${f ? 'filled' : ''}" title="${wk}"></span>`;
              }).join('');
              return `
                <div class="habit-card ${done ? 'done' : ''}" data-hid="${h.id}" draggable="true" style="--habit-bg:${pal};">
                  <div>
                    <div class="habit-card-top">
                      <span class="habit-icon-box">${escapeHTML(h.icon)}</span>
                      <span class="habit-check">${icon('check')}</span>
                    </div>
                    <div class="habit-title">${escapeHTML(h.name)}</div>
                  </div>
                  <div>
                    <div class="habit-meta">
                      <span>🔥 ${streak} ${streak === 1 ? 'day' : 'days'}</span>
                      <div class="habit-dots">${dots}</div>
                    </div>
                    ${editHabits ? `
                      <div class="habit-edit-actions">
                        <button class="btn btn-glass btn-xs" data-hedit="${h.id}">${icon('edit')} Edit</button>
                        <button class="btn btn-danger btn-xs" data-hdel="${h.id}">${icon('trash')}</button>
                      </div>` : ''}
                  </div>
                </div>`;
            }).join('') || `<div class="muted" style="grid-column:1/-1;text-align:center;padding:24px;">No habits in this view yet — tap <b>+ Add</b> to create one!</div>`}
          </div>
        </section>

        <!-- Asymmetric Lower Grid: To-dos + Mood/Quick Widgets + Journal -->
        <div class="today-grid">
          <div class="today-col">
            <!-- To-do List & Time-Blocking Schedule Tabs -->
            <section class="glass-card reveal reveal-2">
              <div class="section-header">
                <div>
                  <h2 class="section-title">${taskView === 'todos' ? "Today's to-dos" : 'Day schedule'}</h2>
                  <div class="section-sub">${taskView === 'todos' ? 'Finish them all for a celebration burst ✨' : 'Plan Morning · Afternoon · Evening blocks'}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <div class="pill-tabs">
                    <button class="pill-tab ${taskView === 'todos' ? 'active' : ''}" data-tview="todos">To-dos</button>
                    <button class="pill-tab ${taskView === 'schedule' ? 'active' : ''}" data-tview="schedule">Time blocks</button>
                  </div>
                  ${taskView === 'todos' ? `<span class="dot-num" style="font-size:22px;color:var(--accent);">${todosDone}/${todos.length}</span>` : ''}
                </div>
              </div>

              ${taskView === 'todos' ? `
              <div class="todo-progress-row">
                <div class="mini-progress-track"><div class="mini-progress-fill" style="width:${todoPct}%"></div></div>
                <span>${todoPct}%</span>
              </div>

              ${prevUnfinished.length > 0 ? `
                <div class="glass-sub" style="padding:9px 12px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;">
                  <span><strong>${prevUnfinished.length}</strong> unfinished task${prevUnfinished.length === 1 ? '' : 's'} from ${prevKey}</span>
                  <button class="btn btn-soft btn-xs" id="carry-todos-btn">Copy to this day</button>
                </div>
              ` : ''}

              ${todos.some((t) => t.top3) ? `
                <div class="top3-box">
                  <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:var(--text-secondary);">⭐ Top 3 Non-Negotiables</div>
                  ${todos.filter((t) => t.top3).slice(0, 3).map((t) => `
                    <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;${t.done ? 'opacity:0.55;text-decoration:line-through;' : ''}">
                      <button class="todo-checkbox" style="width:18px;height:18px;${t.done ? 'background:var(--accent-grad);border-color:transparent;color:#fff;' : ''}" data-ttoggle="${t.id}">${icon('check')}</button>
                      <span>${escapeHTML(t.text)}</span>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${App.getRecurringForDate(dKey).length > 0 ? `
                <div class="glass-sub" style="padding:9px 12px;margin-bottom:10px;display:flex;flex-direction:column;gap:6px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:11px;font-weight:800;color:var(--text-secondary);">🔁 RECURRING FOR THIS DAY</span>
                    <button class="btn btn-glass btn-xs" id="manage-rec-btn">+ Rule</button>
                  </div>
                  ${App.getRecurringForDate(dKey).map((r) => {
                    const rDone = Boolean(state.recurringLogs && state.recurringLogs[dKey] && state.recurringLogs[dKey][r.id]);
                    return `
                      <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;${rDone ? 'opacity:0.55;text-decoration:line-through;' : ''}">
                        <button class="todo-checkbox" style="width:18px;height:18px;${rDone ? 'background:var(--accent-grad);border-color:transparent;color:#fff;' : ''}" data-rtoggle="${r.id}">${icon('check')}</button>
                        <span style="flex:1;">${escapeHTML(r.text)}</span>
                        <span class="tiny-tag">${r.rule}</span>
                        <button style="opacity:0.5;" data-rdel="${r.id}" title="Delete rule">×</button>
                      </div>`;
                  }).join('')}
                </div>
              ` : `<div style="display:flex;justify-content:flex-end;margin-bottom:8px;"><button class="btn btn-glass btn-xs" id="manage-rec-btn">🔁 + Recurring task</button></div>`}

              <form class="todo-add-row" id="todo-add-form">
                <input class="input" id="quick-todo-input" placeholder="Add a focus task for ${isToday ? 'today' : dKey}..." />
                <select class="select" id="quick-todo-prio" style="width:94px;">
                  <option value="med">Med</option>
                  <option value="high">High</option>
                  <option value="low">Low</option>
                </select>
                <button class="btn btn-primary" type="submit">${icon('plus')}</button>
              </form>

              <div class="todo-list" id="todo-list">
                ${todos.map((t) => `
                  <div class="todo-item ${t.done ? 'done' : ''}" data-tid="${t.id}" draggable="true">
                    <button class="todo-checkbox" data-ttoggle="${t.id}" aria-label="Toggle task">${icon('check')}</button>
                    <div class="todo-text-col">
                      <div class="todo-text">${escapeHTML(t.text)}</div>
                      <div class="todo-tags">
                        <span class="priority-dot prio-${t.priority || 'med'}" title="${t.priority || 'med'} priority"></span>
                        ${t.tag ? `<span class="tiny-tag">${escapeHTML(t.tag)}</span>` : ''}
                        ${t.estimate ? `<span class="muted" style="font-size:10.5px;">${escapeHTML(t.estimate)}</span>` : ''}
                      </div>
                      ${(t.subtasks && t.subtasks.length) ? `
                        <div class="subtask-list">
                          ${t.subtasks.map((st, si) => `
                            <div class="subtask-row ${st.done ? 'done' : ''}" data-subtog="${t.id}:${si}">
                              <span>${st.done ? '☑' : '☐'}</span>
                              <span>${escapeHTML(st.text)}</span>
                            </div>
                          `).join('')}
                        </div>` : ''}
                    </div>
                    <div class="todo-actions">
                      <button class="icon-btn" style="width:28px;height:28px;color:${t.top3 ? '#e6a825' : ''};" data-tstar="${t.id}" title="Pin to Top 3">${t.top3 ? '★' : '☆'}</button>
                      <button class="icon-btn" style="width:28px;height:28px;" data-tedit="${t.id}" title="Edit task & sub-tasks">${icon('edit')}</button>
                      <button class="icon-btn" style="width:28px;height:28px;" data-tdel="${t.id}" title="Delete task">${icon('trash')}</button>
                    </div>
                  </div>
                `).join('') || `<div class="muted" style="text-align:center;padding:18px;font-size:13px;">Clear sky! Add your top 3 priorities above.</div>`}
              </div>
              ` : `
              <form class="todo-add-row" id="sched-add-form">
                <input class="input" id="sched-input" placeholder="Plan a time block..." />
                <select class="select" id="sched-slot" style="width:128px;">
                  ${TIME_SLOTS.map((sl) => `<option value="${sl.id}">${sl.emoji} ${sl.label}</option>`).join('')}
                </select>
                <button class="btn btn-primary" type="submit">${icon('plus')}</button>
              </form>
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${TIME_SLOTS.map((sl) => {
                  const slotItems = dayBlocks.filter((b) => b.slot === sl.id);
                  return `
                    <div class="glass-sub" data-drop-slot="${sl.id}" style="padding:11px 12px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;">
                        <span style="font-size:12px;font-weight:800;">${sl.emoji} ${sl.label}</span>
                        <span class="muted" style="font-size:10.5px;">${sl.time}</span>
                      </div>
                      <div style="display:flex;flex-direction:column;gap:6px;">
                        ${slotItems.map((b) => `
                          <div class="todo-item ${b.done ? 'done' : ''}" data-bid="${b.id}" draggable="true" style="padding:8px 10px;">
                            <button class="todo-checkbox" data-btoggle="${b.id}" style="width:19px;height:19px;">${icon('check')}</button>
                            <span class="todo-text" style="flex:1;font-size:12.5px;">${escapeHTML(b.text)}</span>
                            <button class="icon-btn" style="width:24px;height:24px;" data-bdel="${b.id}">${icon('x')}</button>
                          </div>
                        `).join('') || `<div class="muted" style="font-size:11.5px;padding:4px 2px;">Drag a block here or add above</div>`}
                      </div>
                    </div>`;
                }).join('')}
              </div>
              `}
            </section>

            <!-- Daily Journal / Reflection -->
            <section class="glass-card reveal reveal-3">
              <div class="section-header">
                <div>
                  <h2 class="section-title">Daily journal</h2>
                  <div class="section-sub">Auto-saved for ${isToday ? 'today' : dKey}</div>
                </div>
                <button class="btn btn-soft btn-xs" id="journal-prompt-btn">${icon('sparkles')} Prompt</button>
              </div>
              <div class="journal-tabs pill-tabs">
                <button class="pill-tab ${journalTab === 'morning' ? 'active' : ''}" data-jtab="morning">Morning</button>
                <button class="pill-tab ${journalTab === 'evening' ? 'active' : ''}" data-jtab="evening">Evening</button>
                <button class="pill-tab ${journalTab === 'wins' ? 'active' : ''}" data-jtab="wins">3 Wins</button>
              </div>
              <textarea class="textarea journal-textarea" id="journal-input" placeholder="${
                journalTab === 'morning' ? 'Set one gentle intention for today...'
                : journalTab === 'evening' ? 'How did today feel? What are you leaving behind?'
                : 'Write 3 small wins or moments of gratitude...'
              }">${escapeHTML(jEntry[journalTab] || '')}</textarea>
              <div class="journal-footer">
                <span id="journal-wc">${(jEntry[journalTab] || '').trim() ? (jEntry[journalTab] || '').trim().split(/\s+/).length : 0} words</span>
                <span>Synced to Monthly Reset</span>
              </div>
            </section>
          </div>

          <div class="today-col">
            <!-- Merged Check-in, Hydration & Quick Focus Card -->
            <section class="glass-card reveal reveal-2">
              <div class="section-header">
                <div>
                  <h2 class="section-title">Check-in & Hydration</h2>
                  <div class="section-sub">Colors today's dot in Year in Dots</div>
                </div>
                <button class="btn btn-glass btn-xs" data-nav="year">Year ${icon('chevronRight')}</button>
              </div>
              <div class="mood-row">
                ${MOODS.map((m) => `
                  <button class="mood-btn ${moodEntry.mood === m.id ? 'active' : ''}" data-mood="${m.id}" style="--mood-color:${m.color}">
                    <span class="mood-orb">${m.emoji}</span>
                    <span>${m.label}</span>
                  </button>
                `).join('')}
              </div>
              <div class="field">
                <label style="display:flex;justify-content:space-between;">
                  <span>Energy level</span>
                  <span class="mono-num">${moodEntry.energy || 3} / 5</span>
                </label>
                <div class="energy-row">
                  <span>🪫</span>
                  <input class="range-slider" type="range" min="1" max="5" value="${moodEntry.energy || 3}" id="energy-slider" />
                  <span>⚡</span>
                </div>
              </div>
              <div class="field" style="margin-top:16px;">
                <label>One-line highlight</label>
                <input class="input" id="mood-highlight" value="${escapeHTML(moodEntry.highlight || '')}" placeholder="Best tiny moment today..." />
              </div>

              <div class="checkin-divider"></div>

              <div class="hydration-inline">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <span class="eyebrow" style="margin:0;">Hydration · ${health.water}/${waterGoal}</span>
                  <div style="display:flex;gap:8px;">
                    <button class="btn btn-soft btn-xs" data-nav="health">Health</button>
                    <button class="btn btn-primary btn-xs" data-nav="focus">${icon('play')} Focus 25m</button>
                  </div>
                </div>
                <div class="droplet-strip">
                  ${Array.from({ length: waterGoal }).map((_, i) =>
                    `<button class="droplet-btn ${i < health.water ? 'filled' : ''}" data-wdroplet="${i + 1}" title="Set to ${i + 1} glasses" aria-label="Water glass ${i + 1}"></button>`
                  ).join('')}
                </div>
              </div>
            </section>

            <!-- Upcoming Events Sneak Peek -->
            <section class="glass-card reveal reveal-4">
              <div class="section-header">
                <h2 class="section-title">Coming up</h2>
                <button class="btn btn-glass btn-xs" data-nav="calendar">Calendar ${icon('chevronRight')}</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${state.events
                  .filter((e) => e.date >= dKey)
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .slice(0, 3)
                  .map((e) => `
                    <div style="display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:13px;background:var(--glass-bg-soft);border:1px solid var(--glass-border-subtle);">
                      <span style="width:10px;height:10px;border-radius:50%;background:${e.color || '#c5b0fa'};flex-shrink:0;"></span>
                      <div style="flex:1;min-width:0;">
                        <div style="font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHTML(e.title)}</div>
                        <div class="muted" style="font-size:11px;">${e.date}${e.time ? ' · ' + e.time : ''}</div>
                      </div>
                      <span class="tiny-tag">${escapeHTML(e.category || 'Plan')}</span>
                    </div>
                  `).join('') || `<div class="muted" style="font-size:12.5px;">No upcoming plans yet. Add one in Calendar!</div>`}
              </div>
            </section>
          </div>
        </div>
      </div>
    `;

    /* Wire Interactions */
    const backBtn = container.querySelector('#jump-today-btn');
    if (backBtn) backBtn.addEventListener('click', () => { App.selectedDate = dateKey(); render(container); });
    const affBtn = container.querySelector('#next-affirm-btn');
    if (affBtn) affBtn.addEventListener('click', () => { affirmationIdx = (affirmationIdx + 1) % AFFIRMATIONS.length; render(container); });
    const wuBtn = container.querySelector('#wrap-up-day-btn');
    if (wuBtn) wuBtn.addEventListener('click', () => App.openWrapUpModal());
    container.querySelector('#prev-day-btn').addEventListener('click', () => { App.selectedDate = addDays(dKey, -1); render(container); });
    container.querySelector('#next-day-btn').addEventListener('click', () => { App.selectedDate = addDays(dKey, 1); render(container); });
    container.querySelector('#today-date-picker').addEventListener('change', (e) => {
      if (e.target.value) { App.selectedDate = e.target.value; render(container); }
    });
    const carryBtn = container.querySelector('#carry-todos-btn');
    if (carryBtn) {
      carryBtn.addEventListener('click', () => {
        const added = App.copyUnfinishedTodos(prevKey, dKey);
        if (added > 0) {
          AudioFX.sfx.tick(1);
          App.toast(`Copied ${added} task${added === 1 ? '' : 's'} from ${prevKey} (history kept safe!)`);
          render(container);
        } else {
          App.toast('All of those tasks are already on this day.');
        }
      });
    }

    // Edit word of 2027 inline via quick prompt modal
    container.querySelector('#edit-word-btn').addEventListener('click', () => {
      App.openModal({
        title: 'Your word for 2027',
        bodyHTML: `<div class="field"><label>Choose a guiding word</label><input class="input" id="word-inp" value="${escapeHTML(state.profile.word)}" /></div>`,
        footerHTML: `<button class="btn btn-primary" id="word-save">Save word</button>`,
        onMount: (b, f) => {
          f.querySelector('#word-save').addEventListener('click', () => {
            const w = b.querySelector('#word-inp').value.trim() || 'Bloom';
            state.profile.word = w;
            App.applyAppearance();
            App.save();
            App.closeModal();
            render(container);
            App.toast(`Your word for 2027 is now ${w} ✨`);
          });
        }
      });
    });

    // Climber tap hop + cheerful quote bubble (works cleanly on both Raat & Subah layers!)
    container.querySelectorAll('.climber-actor').forEach((climber) => {
      climber.addEventListener('click', () => {
        climber.classList.remove('hopping');
        void climber.offsetWidth;
        climber.classList.add('hopping');
        AudioFX.sfx.hop();
        const hero = container.querySelector('#today-hero');
        const old = hero.querySelector('.climber-bubble');
        if (old) old.remove();
        const b = document.createElement('div');
        b.className = 'climber-bubble';
        b.textContent = CLIMBER_QUOTES[Math.floor(Math.random() * CLIMBER_QUOTES.length)];
        const rect = climber.getBoundingClientRect();
        const hRect = hero.getBoundingClientRect();
        b.style.left = `${Math.max(16, Math.min(hRect.width - 230, rect.left - hRect.left - 70))}px`;
        b.style.top = `${Math.max(14, rect.top - hRect.top - 42)}px`;
        hero.appendChild(b);
        setTimeout(() => b.remove(), 2200);
      });
    });

    // Scene modal & Rewards Vault openers
    container.querySelector('#open-scene-modal').addEventListener('click', openScenePopover);
    const rwBtn = container.querySelector('#hero-rewards-btn');
    if (rwBtn) rwBtn.addEventListener('click', () => window.Rewards && Rewards.openRewardsModal('shop'));
    const rwStamp = container.querySelector('#hero-stamp-rewards');
    if (rwStamp) rwStamp.addEventListener('click', () => window.Rewards && Rewards.openRewardsModal('shop'));

    // Habit Filters & Edit Mode
    container.querySelectorAll('[data-hfilter]').forEach((b) => {
      b.addEventListener('click', () => { habitFilter = b.dataset.hfilter; render(container); });
    });
    container.querySelector('#toggle-rest-btn').addEventListener('click', () => {
      if (!state.restDays) state.restDays = {};
      state.restDays[dKey] = !state.restDays[dKey];
      AudioFX.sfx.click();
      App.save();
      render(container);
      App.toast(state.restDays[dKey] ? 'Rest Day ON 🧊 Your streaks are frozen safely!' : 'Rest Day turned off');
    });
    container.querySelector('#add-habit-btn').addEventListener('click', () => openHabitModal(null));
    container.querySelector('#toggle-edit-habits').addEventListener('click', () => { editHabits = !editHabits; render(container); });

    // Habit Cards: Tick + Drag-to-reorder
    container.querySelectorAll('.habit-card').forEach((card) => {
      const hid = card.dataset.hid;
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-hedit]') || e.target.closest('[data-hdel]')) return;
        if (!state.habitLogs[dKey]) state.habitLogs[dKey] = {};
        const wasDone = Boolean(state.habitLogs[dKey][hid]);
        state.habitLogs[dKey][hid] = !wasDone;
        if (!wasDone) {
          const habitObj = state.habits.find((x) => x.id === hid);
          const doneNow = Object.values(state.habitLogs[dKey]).filter(Boolean).length;
          const allDone = doneNow === state.habits.length && state.habits.length > 0;
          AudioFX.sfx.tick(doneNow - 1);
          App.addXP(15, card);
          if (window.Pet3D) Pet3D.react('happy');
          if (allDone) {
            setTimeout(() => {
              AudioFX.sfx.celebrate();
              Effects.burstConfetti();
              if (App.rewardPet) App.rewardPet('All daily habits complete — earned Golden Fish! 🐟', { goldenTreat: true, growth: 12 });
            }, 150);
          }
          App.save();
          render(container);
          if (window.Rewards) {
            Rewards.showTaskCheckup({
              title: habitObj ? habitObj.name : 'Daily habit',
              kind: 'HABIT SEALED',
              xp: 15,
              coins: 8,
              doneCount: doneNow,
              totalCount: state.habits.length,
              isAllDone: allDone
            });
          }
          return;
        } else {
          AudioFX.sfx.untick();
          App.addXP(-15);
        }
        App.save();
        render(container);
      });

      card.addEventListener('dragstart', () => { dragHabitId = hid; card.classList.add('dragging'); });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
      card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('drag-over'); });
      card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.classList.remove('drag-over');
        if (!dragHabitId || dragHabitId === hid) return;
        const from = state.habits.findIndex((x) => x.id === dragHabitId);
        const to = state.habits.findIndex((x) => x.id === hid);
        if (from < 0 || to < 0) return;
        const [moved] = state.habits.splice(from, 1);
        state.habits.splice(to, 0, moved);
        dragHabitId = null;
        App.save();
        render(container);
      });
    });

    container.querySelectorAll('[data-hedit]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const h = state.habits.find((x) => x.id === b.dataset.hedit);
        if (h) openHabitModal(h);
      });
    });
    container.querySelectorAll('[data-hdel]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        state.habits = state.habits.filter((x) => x.id !== b.dataset.hdel);
        App.save();
        render(container);
      });
    });

    // To-dos / Time-blocks tab toggle
    container.querySelectorAll('[data-tview]').forEach((b) => {
      b.addEventListener('click', () => { taskView = b.dataset.tview; render(container); });
    });

    // To-do CRUD + Confetti + Reorder
    const todoForm = container.querySelector('#todo-add-form');
    if (todoForm) {
      todoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = container.querySelector('#quick-todo-input');
        const text = inp.value.trim();
        if (!text) return;
        const priority = container.querySelector('#quick-todo-prio').value;
        if (!state.todos[dKey]) state.todos[dKey] = [];
        state.todos[dKey].push({ id: uid('t'), text, done: false, priority, tag: '', estimate: '' });
        AudioFX.sfx.click();
        App.save();
        render(container);
      });
    }

    // Time-block Schedule CRUD + Drag between Morning/Afternoon/Evening slots
    const schedForm = container.querySelector('#sched-add-form');
    if (schedForm) {
      schedForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = container.querySelector('#sched-input').value.trim();
        const slot = container.querySelector('#sched-slot').value;
        if (!text) return;
        if (!state.schedules) state.schedules = {};
        if (!state.schedules[dKey]) state.schedules[dKey] = [];
        state.schedules[dKey].push({ id: uid('b'), slot, text, done: false });
        AudioFX.sfx.click();
        App.save();
        render(container);
      });
      container.querySelectorAll('[data-btoggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const b = (state.schedules[dKey] || []).find((x) => x.id === btn.dataset.btoggle);
          if (!b) return;
          b.done = !b.done;
          if (b.done) {
            AudioFX.sfx.tick(1);
            App.addXP(10, btn, 'Block');
            const list = state.schedules[dKey] || [];
            App.save(); render(container);
            if (window.Rewards) {
              Rewards.showTaskCheckup({
                title: b.text,
                kind: 'TIME BLOCK DONE',
                xp: 10,
                coins: 5,
                doneCount: list.filter((x) => x.done).length,
                totalCount: list.length,
                isAllDone: list.length > 0 && list.every((x) => x.done)
              });
            }
            return;
          } else AudioFX.sfx.untick();
          App.save(); render(container);
        });
      });
      container.querySelectorAll('[data-bdel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.schedules[dKey] = (state.schedules[dKey] || []).filter((x) => x.id !== btn.dataset.bdel);
          App.save(); render(container);
        });
      });
      container.querySelectorAll('[data-bid]').forEach((el) => {
        el.addEventListener('dragstart', () => { dragBlockId = el.dataset.bid; el.classList.add('dragging'); });
        el.addEventListener('dragend', () => el.classList.remove('dragging'));
      });
      container.querySelectorAll('[data-drop-slot]').forEach((zone) => {
        zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.style.outline = '2px dashed var(--accent)'; });
        zone.addEventListener('dragleave', () => { zone.style.outline = ''; });
        zone.addEventListener('drop', (e) => {
          e.preventDefault(); zone.style.outline = '';
          const b = (state.schedules[dKey] || []).find((x) => x.id === dragBlockId);
          if (b) { b.slot = zone.dataset.dropSlot; App.save(); render(container); }
          dragBlockId = null;
        });
      });
    }

    container.querySelectorAll('[data-ttoggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = state.todos[dKey] || [];
        const t = list.find((x) => x.id === btn.dataset.ttoggle);
        if (!t) return;
        t.done = !t.done;
        if (t.done) {
          const doneNow = list.filter((x) => x.done).length;
          const allDone = list.length > 0 && list.every((x) => x.done);
          AudioFX.sfx.tick(doneNow);
          App.addXP(10, btn);
          if (window.Pet3D) Pet3D.react('happy');
          if (allDone) {
            setTimeout(() => {
              AudioFX.sfx.celebrate();
              Effects.burstConfetti();
            }, 120);
          }
          App.save();
          render(container);
          if (window.Rewards) {
            Rewards.showTaskCheckup({
              title: t.text,
              kind: 'TASK COMPLETE',
              xp: 10,
              coins: 5,
              doneCount: doneNow,
              totalCount: list.length,
              isAllDone: allDone
            });
          }
          return;
        } else {
          AudioFX.sfx.untick();
          App.addXP(-10);
        }
        App.save();
        render(container);
      });
    });

    // Recurring Tasks Rule Manager & Top-3 Star & Subtasks
    const recBtn = container.querySelector('#manage-rec-btn');
    if (recBtn) {
      recBtn.addEventListener('click', () => {
        App.openModal({
          title: 'New recurring task 🔁',
          bodyHTML: `
            <div class="field"><label>Task name</label><input class="input" id="rc-text" placeholder="e.g. Clean desk / Pay rent" /></div>
            <div class="form-row">
              <div class="field"><label>Repeats</label><select class="select" id="rc-rule">
                <option value="daily">Every day</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekly">Weekly (same weekday)</option>
                <option value="monthly">Monthly (same date)</option>
              </select></div>
              <div class="field"><label>Day # (for Weekly 0=Sun / Monthly 1–28)</label><input class="input" type="number" id="rc-day" value="${new Date().getDay()}" /></div>
            </div>`,
          footerHTML: `<button class="btn btn-primary" id="rc-save">Add recurring</button>`,
          onMount: (b, f) => {
            f.querySelector('#rc-save').addEventListener('click', () => {
              const text = b.querySelector('#rc-text').value.trim();
              if (!text) return;
              const rule = b.querySelector('#rc-rule').value;
              const dn = Number(b.querySelector('#rc-day').value) || 0;
              if (!state.recurringTodos) state.recurringTodos = [];
              state.recurringTodos.push({ id: uid('rc'), text, rule, dayOfWeek: dn % 7, dayOfMonth: Math.max(1, Math.min(31, dn || 1)) });
              App.save(); App.closeModal(); render(container);
              App.toast('Recurring rule added 🔁');
            });
          }
        });
      });
    }
    container.querySelectorAll('[data-rtoggle]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!state.recurringLogs) state.recurringLogs = {};
        if (!state.recurringLogs[dKey]) state.recurringLogs[dKey] = {};
        const rid = b.dataset.rtoggle;
        state.recurringLogs[dKey][rid] = !state.recurringLogs[dKey][rid];
        if (state.recurringLogs[dKey][rid]) {
          const rObj = (state.recurringTodos || []).find((x) => x.id === rid);
          AudioFX.sfx.tick(2);
          App.addXP(10, b);
          App.save(); render(container);
          if (window.Rewards) {
            Rewards.showTaskCheckup({
              title: rObj ? rObj.text : 'Recurring task',
              kind: 'ROUTINE COMPLETE',
              xp: 10,
              coins: 5
            });
          }
          return;
        } else AudioFX.sfx.untick();
        App.save(); render(container);
      });
    });
    container.querySelectorAll('[data-rdel]').forEach((b) => {
      b.addEventListener('click', () => {
        state.recurringTodos = (state.recurringTodos || []).filter((x) => x.id !== b.dataset.rdel);
        App.save(); render(container);
      });
    });
    container.querySelectorAll('[data-tstar]').forEach((b) => {
      b.addEventListener('click', () => {
        const list = state.todos[dKey] || [];
        const t = list.find((x) => x.id === b.dataset.tstar);
        if (!t) return;
        if (!t.top3 && list.filter((x) => x.top3).length >= 3) {
          return App.toast('Top 3 is full! Unstar one first.');
        }
        t.top3 = !t.top3;
        AudioFX.sfx.click();
        App.save(); render(container);
      });
    });
    container.querySelectorAll('[data-subtog]').forEach((el) => {
      el.addEventListener('click', () => {
        const [tid, idxStr] = el.dataset.subtog.split(':');
        const t = (state.todos[dKey] || []).find((x) => x.id === tid);
        const st = t && t.subtasks && t.subtasks[Number(idxStr)];
        if (!st) return;
        st.done = !st.done;
        AudioFX.sfx.click();
        App.save(); render(container);
      });
    });

    container.querySelectorAll('[data-tedit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = state.todos[dKey] || [];
        const t = list.find((x) => x.id === btn.dataset.tedit);
        if (!t) return;
        App.openModal({
          title: 'Edit to-do',
          bodyHTML: `
            <div class="field"><label>Task</label><input class="input" id="te-text" value="${escapeHTML(t.text)}" /></div>
            <div class="form-row-3">
              <div class="field"><label>Priority</label><select class="select" id="te-prio">${['high', 'med', 'low'].map((p) => `<option value="${p}" ${t.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
              <div class="field"><label>Tag</label><input class="input" id="te-tag" value="${escapeHTML(t.tag || '')}" placeholder="Focus" /></div>
              <div class="field"><label>Estimate</label><input class="input" id="te-est" value="${escapeHTML(t.estimate || '')}" placeholder="15m" /></div>
            </div>
            <div class="field"><label>Sub-tasks (one per line)</label><textarea class="textarea" id="te-subs" placeholder="Step 1&#10;Step 2">${escapeHTML((t.subtasks || []).map((s) => s.text).join('\n'))}</textarea></div>`,
          footerHTML: `<button class="btn btn-primary" id="te-save">Save</button>`,
          onMount: (b, f) => {
            f.querySelector('#te-save').addEventListener('click', () => {
              t.text = b.querySelector('#te-text').value.trim() || t.text;
              t.priority = b.querySelector('#te-prio').value;
              t.tag = b.querySelector('#te-tag').value.trim();
              t.estimate = b.querySelector('#te-est').value.trim();
              const prevDoneMap = new Map((t.subtasks || []).map((s) => [s.text, s.done]));
              t.subtasks = b.querySelector('#te-subs').value.split('\n').map((s) => s.trim()).filter(Boolean)
                .map((txt) => ({ text: txt, done: Boolean(prevDoneMap.get(txt)) }));
              App.save();
              App.closeModal();
              render(container);
            });
          }
        });
      });
    });

    container.querySelectorAll('[data-tdel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.todos[dKey] = (state.todos[dKey] || []).filter((x) => x.id !== btn.dataset.tdel);
        App.save();
        render(container);
      });
    });

    container.querySelectorAll('.todo-item').forEach((row) => {
      const tid = row.dataset.tid;
      row.addEventListener('dragstart', () => { dragTodoId = tid; row.classList.add('dragging'); });
      row.addEventListener('dragend', () => row.classList.remove('dragging'));
      row.addEventListener('dragover', (e) => { e.preventDefault(); row.classList.add('drag-over'); });
      row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        row.classList.remove('drag-over');
        const list = state.todos[dKey] || [];
        const from = list.findIndex((x) => x.id === dragTodoId);
        const to = list.findIndex((x) => x.id === tid);
        if (from < 0 || to < 0 || from === to) return;
        const [m] = list.splice(from, 1);
        list.splice(to, 0, m);
        dragTodoId = null;
        App.save();
        render(container);
      });
    });

    // Mood & Energy
    container.querySelectorAll('[data-mood]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!state.moods[dKey]) state.moods[dKey] = { mood: null, energy: 3, highlight: '' };
        const firstPick = !state.moods[dKey].mood;
        state.moods[dKey].mood = b.dataset.mood;
        AudioFX.sfx.tick(2);
        if (firstPick) App.addXP(10, b, 'Mood');
        App.save();
        render(container);
      });
    });
    container.querySelector('#energy-slider').addEventListener('input', (e) => {
      if (!state.moods[dKey]) state.moods[dKey] = { mood: null, energy: 3, highlight: '' };
      state.moods[dKey].energy = Number(e.target.value);
      e.target.closest('.field').querySelector('.mono-num').textContent = `${e.target.value} / 5`;
      App.save();
    });
    container.querySelector('#mood-highlight').addEventListener('input', (e) => {
      if (!state.moods[dKey]) state.moods[dKey] = { mood: null, energy: 3, highlight: '' };
      state.moods[dKey].highlight = e.target.value;
      App.save();
    });

    // Quick Water droplets
    container.querySelectorAll('[data-wdroplet]').forEach((b) => {
      b.addEventListener('click', () => {
        const target = Number(b.dataset.wdroplet);
        const h = App.getHealth(dKey);
        h.water = h.water === target ? target - 1 : target;
        AudioFX.sfx.water();
        if (h.water === waterGoal) {
          App.addXP(20, b, 'Hydrated!');
          App.toast('Water goal reached! 💧');
        }
        App.checkBadges();
        App.save();
        render(container);
      });
    });

    // Daily Journal
    container.querySelectorAll('[data-jtab]').forEach((b) => {
      b.addEventListener('click', () => { journalTab = b.dataset.jtab; render(container); });
    });
    container.querySelector('#journal-input').addEventListener('input', (e) => {
      if (!state.journals[dKey]) state.journals[dKey] = { morning: '', evening: '', wins: '' };
      state.journals[dKey][journalTab] = e.target.value;
      const wc = e.target.value.trim() ? e.target.value.trim().split(/\s+/).length : 0;
      container.querySelector('#journal-wc').textContent = `${wc} words`;
      App.checkBadges();
      App.save();
    });
    container.querySelector('#journal-prompt-btn').addEventListener('click', () => {
      const p = JOURNAL_PROMPTS[Math.floor(Math.random() * JOURNAL_PROMPTS.length)];
      const ta = container.querySelector('#journal-input');
      ta.value = (ta.value ? ta.value + '\n\n' : '') + `${p}\n→ `;
      ta.dispatchEvent(new Event('input'));
      ta.focus();
    });

    // Delegate data-nav inside freshly rendered page
    container.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => App.navigate(el.dataset.nav));
    });

    if (window.MotionFX) {
      MotionFX.applySkyProgress(MotionFX.getProgress());
    }
  }

  App.registerPage('today', { render });
})();
