/* ==========================================================================
   Bloom 2027 — Page 5: Goals (Doto Hero Progress, Milestones, +/- Steppers,
   & Q1–Q4 Quarterly Roadmap View)
   ========================================================================== */
(function () {
  const { escapeHTML, uid } = window.BloomData;
  let view = 'cards'; // cards | roadmap
  const GOAL_COLORS = ['#8ce0ba', '#f9d47d', '#ffb492', '#92c7fb', '#c5b0fa', '#f8b2d0'];

  function openGoalModal(existing = null) {
    let chosenColor = existing ? existing.color : GOAL_COLORS[0];
    App.openModal({
      title: existing ? 'Edit goal' : 'New 2027 goal',
      bodyHTML: `
        <div class="field"><label>Goal title</label><input class="input" id="gm-title" value="${existing ? escapeHTML(existing.title) : ''}" placeholder="e.g. Launch my side project" /></div>
        <div class="form-row-3">
          <div class="field"><label>Category</label><select class="select" id="gm-cat">${['Mind', 'Health', 'Finance', 'Career', 'Creative', 'Personal'].map((c) => `<option ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label>Quarter</label><select class="select" id="gm-q">${['Q1', 'Q2', 'Q3', 'Q4'].map((q) => `<option ${existing && existing.quarter === q ? 'selected' : ''}>${q}</option>`).join('')}</select></div>
          <div class="field"><label>Deadline</label><input class="input" type="date" id="gm-due" value="${existing ? existing.deadline : '2027-12-31'}" /></div>
        </div>
        <div class="form-row-3">
          <div class="field"><label>Current</label><input class="input" type="number" id="gm-cur" value="${existing ? existing.current : 0}" /></div>
          <div class="field"><label>Target</label><input class="input" type="number" id="gm-tgt" value="${existing ? existing.target : 100}" /></div>
          <div class="field"><label>+/- step</label><input class="input" type="number" id="gm-step" value="${existing ? existing.step : 5}" /></div>
        </div>
        <div class="field"><label>Unit label</label><input class="input" id="gm-unit" value="${existing ? escapeHTML(existing.unit) : '%'}" placeholder="books, km, %, saved..." /></div>
        <div class="field"><label>Notes</label><textarea class="textarea" id="gm-notes" style="min-height:60px;">${existing ? escapeHTML(existing.notes || '') : ''}</textarea></div>
        <div class="field"><label>Accent colour</label><div class="swatch-row">${GOAL_COLORS.map((c) => `<button type="button" class="swatch-dot ${chosenColor === c ? 'active' : ''}" data-gcol="${c}" style="background:${c}"></button>`).join('')}</div></div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-danger" id="gm-del" style="margin-right:auto;">Delete</button>` : ''}
        <button class="btn btn-glass" id="gm-cancel">Cancel</button>
        <button class="btn btn-primary" id="gm-save">${existing ? 'Save' : 'Create goal'}</button>
      `,
      onMount: (b, f) => {
        b.querySelectorAll('[data-gcol]').forEach((sw) => {
          sw.addEventListener('click', () => {
            b.querySelectorAll('[data-gcol]').forEach((x) => x.classList.remove('active'));
            sw.classList.add('active');
            chosenColor = sw.dataset.gcol;
          });
        });
        f.querySelector('#gm-cancel').addEventListener('click', () => App.closeModal());
        const del = f.querySelector('#gm-del');
        if (del) {
          del.addEventListener('click', () => {
            App.state.goals = App.state.goals.filter((x) => x.id !== existing.id);
            App.save(); App.closeModal(); App.renderPage();
          });
        }
        f.querySelector('#gm-save').addEventListener('click', () => {
          const title = b.querySelector('#gm-title').value.trim();
          if (!title) return App.toast('Please enter a goal title');
          const data = {
            title,
            category: b.querySelector('#gm-cat').value,
            quarter: b.querySelector('#gm-q').value,
            deadline: b.querySelector('#gm-due').value || '2027-12-31',
            current: Number(b.querySelector('#gm-cur').value) || 0,
            target: Math.max(1, Number(b.querySelector('#gm-tgt').value) || 100),
            step: Math.max(1, Number(b.querySelector('#gm-step').value) || 1),
            unit: b.querySelector('#gm-unit').value.trim() || 'pts',
            notes: b.querySelector('#gm-notes').value.trim(),
            color: chosenColor
          };
          if (existing) Object.assign(existing, data);
          else App.state.goals.push({ id: uid('g'), ...data, milestones: [] });
          App.save(); App.closeModal(); App.renderPage();
          App.toast(existing ? 'Goal updated' : 'Goal added to 2027 ✨');
        });
      }
    });
  }

  function render(container) {
    const goals = App.state.goals || [];
    const totalPct = goals.length
      ? Math.round(goals.reduce((acc, g) => acc + Math.min(1, (g.current || 0) / Math.max(1, g.target || 1)), 0) / goals.length * 100)
      : 0;
    const sceneKey = Scene.getActiveSceneKey(App.state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'goals' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">2027 NORTH STARS</div>
            <h1 class="page-title">Goals</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${totalPct}%</div>
            <div class="kpi-sub">total 2027 progress</div>
          </div>
        </section>

        <section class="glass-card reveal reveal-1">
          <div class="section-header" style="margin-bottom:0;">
            <div class="pill-tabs">
              <button class="pill-tab ${view === 'cards' ? 'active' : ''}" data-gview="cards">Goal cards</button>
              <button class="pill-tab ${view === 'roadmap' ? 'active' : ''}" data-gview="roadmap">Q1–Q4 roadmap</button>
            </div>
            <button class="btn btn-primary btn-sm" id="add-goal-btn">${icon('plus')} New goal</button>
          </div>
        </section>

        ${view === 'cards' ? `
          <div class="goals-grid">
            ${goals.map((g, idx) => {
              const pct = Math.min(100, Math.round(((g.current || 0) / Math.max(1, g.target || 1)) * 100));
              const ms = g.milestones || [];
              return `
                <article class="glass-card goal-card reveal reveal-${(idx % 4) + 1}">
                  <div class="goal-card-accent" style="background:${g.color || '#8ce0ba'}"></div>
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                    <div>
                      <span class="tiny-tag">${escapeHTML(g.category)} · ${escapeHTML(g.quarter || 'Q1')}</span>
                      <h3 class="serif-title" style="font-size:21px;margin-top:8px;">${escapeHTML(g.title)}</h3>
                    </div>
                    <button class="icon-btn" style="width:30px;height:30px;" data-gedit="${g.id}" title="Edit goal">${icon('edit')}</button>
                  </div>

                  <div class="goal-pct-row">
                    <div>
                      <div class="dot-num" style="color:var(--text-primary);">${pct}%</div>
                      <div class="muted" style="font-size:12px;font-weight:700;">${(g.current || 0).toLocaleString()} / ${(g.target || 1).toLocaleString()} ${escapeHTML(g.unit || '')}</div>
                    </div>
                    <div class="goal-step-btns">
                      <button class="icon-btn" data-gdec="${g.id}" title="Decrease by ${g.step || 1}">${icon('minus')}</button>
                      <button class="btn btn-primary btn-xs" data-ginc="${g.id}">+${g.step || 1}</button>
                    </div>
                  </div>

                  <div class="goal-bar-track">
                    <div class="goal-bar-fill" style="width:${pct}%;background:${g.color || 'var(--accent)'};"></div>
                  </div>

                  ${g.notes ? `<p class="subtle" style="margin:0;font-size:12.5px;line-height:1.45;">${escapeHTML(g.notes)}</p>` : ''}

                  <div style="border-top:1px solid var(--glass-border-subtle);padding-top:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                      <span style="font-size:11.5px;font-weight:800;color:var(--text-secondary);">Milestones (${ms.filter((m) => m.done).length}/${ms.length})</span>
                      <button class="btn btn-glass btn-xs" data-madd="${g.id}">+ Step</button>
                    </div>
                    <div class="milestone-list">
                      ${ms.map((m) => `
                        <div class="milestone-item ${m.done ? 'done' : ''}" data-mtoggle="${g.id}:${m.id}">
                          <span style="width:16px;height:16px;border-radius:5px;border:1.8px solid var(--accent);display:inline-flex;align-items:center;justify-content:center;background:${m.done ? 'var(--accent)' : 'transparent'};color:#fff;font-size:10px;flex-shrink:0;">${m.done ? '✓' : ''}</span>
                          <span style="flex:1;">${escapeHTML(m.text)}</span>
                          <button data-mdel="${g.id}:${m.id}" style="opacity:0.5;" aria-label="Delete milestone">×</button>
                        </div>
                      `).join('') || `<span class="muted" style="font-size:11.5px;">Break this goal into tiny milestones.</span>`}
                    </div>
                  </div>
                </article>`;
            }).join('') || `<div class="glass-card muted" style="grid-column:1/-1;text-align:center;padding:34px;">No 2027 goals yet — tap <b>+ New goal</b> to plant your first summit!</div>`}
          </div>
        ` : `
          <div class="roadmap-grid">
            ${['Q1', 'Q2', 'Q3', 'Q4'].map((q) => {
              const qGoals = goals.filter((g) => (g.quarter || 'Q1') === q);
              const qMonths = { Q1: 'Jan – Mar', Q2: 'Apr – Jun', Q3: 'Jul – Sep', Q4: 'Oct – Dec' }[q];
              return `
                <div class="quarter-col reveal">
                  <div>
                    <div class="dot-num" style="font-size:24px;color:var(--accent);">${q}</div>
                    <div class="muted" style="font-size:11.5px;font-weight:700;">${qMonths} 2027</div>
                  </div>
                  ${qGoals.map((g) => {
                    const pct = Math.min(100, Math.round(((g.current || 0) / Math.max(1, g.target || 1)) * 100));
                    return `
                      <div class="glass-card" style="padding:14px;cursor:pointer;" data-gedit="${g.id}">
                        <div style="font-size:13.5px;font-weight:800;margin-bottom:6px;">${escapeHTML(g.title)}</div>
                        <div class="goal-bar-track" style="height:7px;"><div class="goal-bar-fill" style="width:${pct}%;background:${g.color};"></div></div>
                        <div class="muted" style="font-size:11px;font-weight:700;margin-top:5px;">${pct}% · ${escapeHTML(g.category)}</div>
                      </div>`;
                  }).join('') || `<div class="muted" style="font-size:12px;">Open quarter for rest or new dreams.</div>`}
                </div>`;
            }).join('')}
          </div>
        `}
      </div>
    `;

    container.querySelectorAll('[data-gview]').forEach((b) => {
      b.addEventListener('click', () => { view = b.dataset.gview; render(container); });
    });
    container.querySelector('#add-goal-btn').addEventListener('click', () => openGoalModal(null));
    container.querySelectorAll('[data-gedit]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = goals.find((x) => x.id === b.dataset.gedit);
        if (g) openGoalModal(g);
      });
    });
    container.querySelectorAll('[data-ginc]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = goals.find((x) => x.id === b.dataset.ginc);
        if (!g) return;
        const prev = g.current;
        g.current = Math.min(g.target, (g.current || 0) + (g.step || 1));
        AudioFX.sfx.tick(2);
        App.addXP(10, b);
        if (prev < g.target && g.current >= g.target) {
          AudioFX.sfx.celebrate();
          Effects.burstConfetti();
          App.toast(`GOAL REACHED: ${g.title} 🏆`);
        }
        App.save(); render(container);
      });
    });
    container.querySelectorAll('[data-gdec]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = goals.find((x) => x.id === b.dataset.gdec);
        if (!g) return;
        g.current = Math.max(0, (g.current || 0) - (g.step || 1));
        AudioFX.sfx.untick();
        App.save(); render(container);
      });
    });
    container.querySelectorAll('[data-madd]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = goals.find((x) => x.id === b.dataset.madd);
        if (!g) return;
        App.openModal({
          title: 'Add milestone',
          bodyHTML: `<div class="field"><label>Step</label><input class="input" id="ms-text" placeholder="e.g. Finish draft chapter 1" /></div>`,
          footerHTML: `<button class="btn btn-primary" id="ms-save">Add</button>`,
          onMount: (mb, mf) => {
            mf.querySelector('#ms-save').addEventListener('click', () => {
              const t = mb.querySelector('#ms-text').value.trim();
              if (!t) return;
              if (!g.milestones) g.milestones = [];
              g.milestones.push({ id: uid('m'), text: t, done: false });
              App.save(); App.closeModal(); render(container);
            });
          }
        });
      });
    });
    container.querySelectorAll('[data-mtoggle]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-mdel]')) return;
        const [gid, mid] = el.dataset.mtoggle.split(':');
        const g = goals.find((x) => x.id === gid);
        const m = g && (g.milestones || []).find((x) => x.id === mid);
        if (!m) return;
        m.done = !m.done;
        if (m.done) { AudioFX.sfx.tick(3); App.addXP(15, el, 'Milestone'); }
        else AudioFX.sfx.untick();
        App.save(); render(container);
      });
    });
    container.querySelectorAll('[data-mdel]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const [gid, mid] = b.dataset.mdel.split(':');
        const g = goals.find((x) => x.id === gid);
        if (g) g.milestones = (g.milestones || []).filter((x) => x.id !== mid);
        App.save(); render(container);
      });
    });
  }

  App.registerPage('goals', { render });
})();
