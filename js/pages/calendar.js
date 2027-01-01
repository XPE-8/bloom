/* ==========================================================================
   Bloom 2027 — Page 3: Calendar (Month / Agenda + Mood Dots + Countdowns)
   ========================================================================== */
(function () {
  const { dateKey, parseKey, monthName, escapeHTML, uid, MOODS } = window.BloomData;

  let viewYear = 2027;
  let viewMonth = new Date().getFullYear() === 2027 ? new Date().getMonth() : 0;
  let viewMode = 'month'; // month | agenda
  let filterCat = 'All';
  const EVENT_COLORS = ['#ffb492', '#f9d47d', '#8ce0ba', '#92c7fb', '#c5b0fa', '#f8b2d0', '#aad8a2'];

  function openEventModal(dateStr, existing = null) {
    let chosen = existing ? existing.color : EVENT_COLORS[4];
    App.openModal({
      title: existing ? 'Edit plan' : `Add plan · ${dateStr}`,
      bodyHTML: `
        <div class="field"><label>Title</label><input class="input" id="ev-title" value="${existing ? escapeHTML(existing.title) : ''}" placeholder="e.g. Coffee with Maya" /></div>
        <div class="form-row">
          <div class="field"><label>Date</label><input class="input" type="date" id="ev-date" value="${existing ? existing.date : dateStr}" /></div>
          <div class="field"><label>Time (optional)</label><input class="input" type="time" id="ev-time" value="${existing ? (existing.time || '') : ''}" /></div>
        </div>
        <div class="field">
          <label>Category</label>
          <select class="select" id="ev-cat">
            ${['Personal', 'Health', 'Work', 'Content', 'Finance', 'Milestone'].map((c) => `<option ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Colour</label>
          <div class="swatch-row">
            ${EVENT_COLORS.map((c) => `<button type="button" class="swatch-dot ${chosen === c ? 'active' : ''}" data-ecol="${c}" style="background:${c}"></button>`).join('')}
          </div>
        </div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-danger" id="ev-del" style="margin-right:auto;">Remove</button>` : `<button class="btn btn-soft" id="ev-open-day" style="margin-right:auto;">Open day in Today</button>`}
        <button class="btn btn-glass" id="ev-cancel">Cancel</button>
        <button class="btn btn-primary" id="ev-save">${existing ? 'Save' : 'Add plan'}</button>
      `,
      onMount: (b, f) => {
        b.querySelectorAll('[data-ecol]').forEach((sw) => {
          sw.addEventListener('click', () => {
            b.querySelectorAll('[data-ecol]').forEach((x) => x.classList.remove('active'));
            sw.classList.add('active');
            chosen = sw.dataset.ecol;
          });
        });
        f.querySelector('#ev-cancel').addEventListener('click', () => App.closeModal());
        const openDay = f.querySelector('#ev-open-day');
        if (openDay) {
          openDay.addEventListener('click', () => {
            App.selectedDate = dateStr;
            App.closeModal();
            App.navigate('today');
          });
        }
        const del = f.querySelector('#ev-del');
        if (del) {
          del.addEventListener('click', () => {
            App.state.events = App.state.events.filter((e) => e.id !== existing.id);
            App.save(); App.closeModal(); App.renderPage(); App.toast('Plan removed');
          });
        }
        f.querySelector('#ev-save').addEventListener('click', () => {
          const title = b.querySelector('#ev-title').value.trim();
          if (!title) return App.toast('Enter a title for this plan');
          const data = {
            title,
            date: b.querySelector('#ev-date').value || dateStr,
            time: b.querySelector('#ev-time').value,
            category: b.querySelector('#ev-cat').value,
            color: chosen,
            done: existing ? existing.done : false
          };
          if (existing) Object.assign(existing, data);
          else { App.state.events.push({ id: uid('ev'), ...data }); App.addXP(5); }
          AudioFX.sfx.tick(1);
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function daysUntil(k) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = parseKey(k);
    return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
  }

  function render(container) {
    const state = App.state;
    const todayKey = dateKey();
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;
    const weekStartMon = state.settings.weekStart !== 'sun';
    const weekdays = weekStartMon ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    let startOffset = firstOfMonth.getDay();
    if (weekStartMon) startOffset = (startOffset + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const filteredEvents = state.events.filter((e) => filterCat === 'All' || e.category === filterCat);

    // Build 42 grid cells
    const cells = [];
    for (let i = 0; i < 42; i++) {
      let y = viewYear, m = viewMonth, d, other = false;
      if (i < startOffset) {
        d = prevMonthDays - startOffset + i + 1;
        m = viewMonth - 1;
        if (m < 0) { m = 11; y--; }
        other = true;
      } else if (i >= startOffset + daysInMonth) {
        d = i - startOffset - daysInMonth + 1;
        m = viewMonth + 1;
        if (m > 11) { m = 0; y++; }
        other = true;
      } else {
        d = i - startOffset + 1;
      }
      const k = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEvents = filteredEvents.filter((e) => e.date === k);
      const moodObj = state.moods[k] && MOODS.find((x) => x.id === state.moods[k].mood);
      const hs = App.getDayHabitStats(k);
      cells.push({ k, d, other, dayEvents, moodObj, hs });
    }

    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
    const agendaEvents = filteredEvents
      .filter((e) => e.date.startsWith(monthPrefix))
      .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));

    const milestones = state.events
      .filter((e) => e.date >= todayKey)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'cal' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">${viewYear} PLANNER</div>
            <h1 class="page-title">Calendar</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${agendaEvents.length}</div>
            <div class="kpi-sub">plans in ${monthName(viewMonth)}</div>
          </div>
        </section>

        <section class="glass-card reveal reveal-1">
          <div class="cal-toolbar">
            <div class="cal-nav">
              <button class="icon-btn" id="cal-prev">${icon('chevronLeft')}</button>
              <h2 class="cal-month-title">${monthName(viewMonth)} ${viewYear}</h2>
              <button class="icon-btn" id="cal-next">${icon('chevronRight')}</button>
              <button class="btn btn-glass btn-xs" id="cal-today">Today</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <div class="pill-tabs">
                <button class="pill-tab ${viewMode === 'month' ? 'active' : ''}" data-cview="month">Month</button>
                <button class="pill-tab ${viewMode === 'agenda' ? 'active' : ''}" data-cview="agenda">Agenda</button>
              </div>
              <button class="btn btn-primary btn-sm" id="cal-add-btn">${icon('plus')} Add plan</button>
            </div>
          </div>

          <div class="chip-wrap" style="margin-bottom:14px;">
            ${['All', 'Personal', 'Health', 'Work', 'Content', 'Finance', 'Milestone'].map((c) =>
              `<button class="chip chip-btn ${filterCat === c ? 'active' : ''}" data-ccat="${c}">${c}</button>`
            ).join('')}
          </div>

          ${viewMode === 'month' ? `
            <div class="cal-weekdays">${weekdays.map((w) => `<span>${w}</span>`).join('')}</div>
            <div class="cal-grid">
              ${cells.map((c) => `
                <div class="cal-cell ${c.other ? 'other-month' : ''} ${c.k === todayKey ? 'is-today' : ''}" data-cday="${c.k}">
                  <div class="cal-day-head">
                    <span class="cal-day-num">${c.d}</span>
                    ${c.moodObj ? `<span class="cal-mood-dot" style="background:${c.moodObj.color}" title="Mood: ${c.moodObj.label}"></span>` : ''}
                  </div>
                  ${c.dayEvents.slice(0, 2).map((ev) => `
                    <div class="cal-event-pill" data-evid="${ev.id}" style="background:${ev.color || '#c5b0fa'}" title="${escapeHTML(ev.title)}">
                      ${ev.time ? ev.time + ' ' : ''}${escapeHTML(ev.title)}
                    </div>
                  `).join('')}
                  ${c.dayEvents.length > 2 ? `<span class="muted" style="font-size:9.5px;font-weight:700;">+${c.dayEvents.length - 2} more</span>` : ''}
                  ${c.hs.done > 0 ? `<div class="cal-habit-bar" title="${c.hs.done}/${c.hs.total} habits"><div class="cal-habit-bar-fill" style="width:${c.hs.pct}%"></div></div>` : ''}
                </div>
              `).join('')}
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${agendaEvents.map((ev) => `
                <div class="tx-row" data-evid="${ev.id}" style="cursor:pointer;">
                  <span style="width:12px;height:12px;border-radius:50%;background:${ev.color || '#c5b0fa'};flex-shrink:0;"></span>
                  <div class="tx-info">
                    <div class="tx-title">${escapeHTML(ev.title)}</div>
                    <div class="tx-meta">${ev.date}${ev.time ? ' · ' + ev.time : ''} · ${escapeHTML(ev.category)}</div>
                  </div>
                  <button class="btn btn-glass btn-xs">Edit</button>
                </div>
              `).join('') || `<div class="muted" style="text-align:center;padding:30px;">No plans scheduled in ${monthName(viewMonth)} yet. Tap <b>+ Add plan</b>!</div>`}
            </div>
          `}
        </section>

        <!-- Upcoming Countdowns -->
        <section class="glass-card reveal reveal-2">
          <div class="section-header">
            <h2 class="section-title">Countdown to upcoming moments</h2>
            <span class="section-sub">Days away</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;">
            ${milestones.map((m) => {
              const du = daysUntil(m.date);
              return `
                <div class="countdown-card" data-evid="${m.id}" style="cursor:pointer;">
                  <div>
                    <div style="font-size:13px;font-weight:800;">${escapeHTML(m.title)}</div>
                    <div class="muted" style="font-size:11px;margin-top:2px;">${m.date} · ${escapeHTML(m.category)}</div>
                  </div>
                  <div class="dot-num" style="font-size:24px;color:var(--accent);">${du <= 0 ? 'NOW' : `${du}d`}</div>
                </div>`;
            }).join('') || `<div class="muted" style="font-size:12.5px;">Add a future milestone to start a countdown.</div>`}
          </div>
        </section>
      </div>
    `;

    container.querySelector('#cal-prev').addEventListener('click', () => {
      viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } render(container);
    });
    container.querySelector('#cal-next').addEventListener('click', () => {
      viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } render(container);
    });
    container.querySelector('#cal-today').addEventListener('click', () => {
      const now = new Date();
      viewYear = now.getFullYear(); viewMonth = now.getMonth(); render(container);
    });
    container.querySelectorAll('[data-cview]').forEach((b) => {
      b.addEventListener('click', () => { viewMode = b.dataset.cview; render(container); });
    });
    container.querySelectorAll('[data-ccat]').forEach((b) => {
      b.addEventListener('click', () => { filterCat = b.dataset.ccat; render(container); });
    });
    container.querySelector('#cal-add-btn').addEventListener('click', () => {
      openEventModal(`${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`);
    });
    container.querySelectorAll('[data-cday]').forEach((cell) => {
      cell.addEventListener('click', (e) => {
        if (e.target.closest('[data-evid]')) return;
        openEventModal(cell.dataset.cday);
      });
    });
    container.querySelectorAll('[data-evid]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const ev = state.events.find((x) => x.id === el.dataset.evid);
        if (ev) openEventModal(ev.date, ev);
      });
    });
  }

  App.registerPage('calendar', { render });
})();
