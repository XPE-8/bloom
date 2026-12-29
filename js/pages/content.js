/* ==========================================================================
   Bloom 2027 — Page 7: Content Studio (6-Column Drag & Drop Kanban Board)
   ========================================================================== */
(function () {
  const { dateKey, escapeHTML, uid } = window.BloomData;

  const COLUMNS = [
    { id: 'idea', label: 'Ideas', emoji: '💡' },
    { id: 'scripting', label: 'Scripting', emoji: '✍️' },
    { id: 'filming', label: 'Filming', emoji: '🎥' },
    { id: 'editing', label: 'Editing', emoji: '✂️' },
    { id: 'scheduled', label: 'Scheduled', emoji: '🗓️' },
    { id: 'published', label: 'Published', emoji: '🚀' }
  ];
  const PLAT_COLORS = {
    YouTube: '#ffcfd2', TikTok: '#d0e8ff', Instagram: '#f6d1f0', Newsletter: '#d4f5e4', Podcast: '#efe0ff', Blog: '#ffecc2'
  };
  let dragCardId = null;

  function openCardModal(existing = null, defaultStatus = 'idea') {
    App.openModal({
      title: existing ? 'Edit content piece' : 'New content idea',
      bodyHTML: `
        <div class="field"><label>Title</label><input class="input" id="cm-title" value="${existing ? escapeHTML(existing.title) : ''}" placeholder="e.g. Cozy Sunday Reset Vlog" /></div>
        <div class="form-row-3">
          <div class="field"><label>Platform</label><select class="select" id="cm-plat">${Object.keys(PLAT_COLORS).map((p) => `<option ${existing && existing.platform === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
          <div class="field"><label>Stage</label><select class="select" id="cm-st">${COLUMNS.map((c) => `<option value="${c.id}" ${(existing ? existing.status : defaultStatus) === c.id ? 'selected' : ''}>${c.label}</option>`).join('')}</select></div>
          <div class="field"><label>Publish date</label><input class="input" type="date" id="cm-date" value="${existing ? (existing.date || dateKey()) : dateKey()}" /></div>
        </div>
        <div class="field"><label>Hook / notes</label><textarea class="textarea" id="cm-hook" placeholder="Opening frame, key takeaway, call to action...">${existing ? escapeHTML(existing.hook || '') : ''}</textarea></div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-danger" id="cm-del" style="margin-right:auto;">Delete</button>` : ''}
        <button class="btn btn-glass" id="cm-cancel">Cancel</button>
        <button class="btn btn-primary" id="cm-save">${existing ? 'Save' : 'Add to board'}</button>
      `,
      onMount: (b, f) => {
        f.querySelector('#cm-cancel').addEventListener('click', () => App.closeModal());
        const del = f.querySelector('#cm-del');
        if (del) {
          del.addEventListener('click', () => {
            App.state.contentItems = App.state.contentItems.filter((x) => x.id !== existing.id);
            App.save(); App.closeModal(); App.renderPage();
          });
        }
        f.querySelector('#cm-save').addEventListener('click', () => {
          const title = b.querySelector('#cm-title').value.trim();
          if (!title) return App.toast('Give your content a title');
          const status = b.querySelector('#cm-st').value;
          const wasPub = existing && existing.status === 'published';
          const data = {
            title,
            platform: b.querySelector('#cm-plat').value,
            status,
            date: b.querySelector('#cm-date').value,
            hook: b.querySelector('#cm-hook').value.trim()
          };
          if (existing) Object.assign(existing, data);
          else App.state.contentItems.push({ id: uid('c'), ...data });
          if (!wasPub && status === 'published') {
            AudioFX.sfx.celebrate();
            Effects.burstConfetti();
            App.addXP(35, null, 'Published!');
          }
          App.checkBadges();
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function render(container) {
    const items = App.state.contentItems || [];
    const pubCount = items.filter((i) => i.status === 'published').length;
    const goal = App.state.settings.monthlyContentGoal || 8;
    const sceneKey = Scene.getActiveSceneKey(App.state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'content' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">CREATOR STUDIO</div>
            <h1 class="page-title">Content</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${pubCount}/${goal}</div>
            <div class="kpi-sub">published · ${items.length} total</div>
          </div>
        </section>

        <section class="glass-card reveal reveal-1">
          <div class="section-header" style="margin-bottom:10px;">
            <div>
              <h2 class="section-title">Pipeline board</h2>
              <div class="section-sub">Drag cards between stages or tap ← / → on mobile</div>
            </div>
            <button class="btn btn-primary btn-sm" id="add-content-btn">${icon('plus')} New idea</button>
          </div>

          <div class="kanban-scroll">
            <div class="kanban-board">
              ${COLUMNS.map((col, colIdx) => {
                const colItems = items.filter((i) => i.status === col.id);
                return `
                  <div class="kanban-col" data-kcol="${col.id}">
                    <div class="kanban-col-head">
                      <span class="kanban-col-title">${col.emoji} ${col.label}</span>
                      <span class="chip" style="padding:2px 8px;">${colItems.length}</span>
                    </div>
                    ${colItems.map((c) => `
                      <div class="kanban-card" draggable="true" data-kcard="${c.id}">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:99px;background:${PLAT_COLORS[c.platform] || '#e8e8ff'};color:#272448;">${escapeHTML(c.platform)}</span>
                          <span class="muted" style="font-size:10px;">${c.date ? c.date.slice(5) : ''}</span>
                        </div>
                        <div class="kanban-title">${escapeHTML(c.title)}</div>
                        ${c.hook ? `<div class="kanban-hook">${escapeHTML(c.hook)}</div>` : ''}
                        <div class="kanban-foot">
                          <div class="kanban-move-row">
                            ${colIdx > 0 ? `<button class="icon-btn" style="width:24px;height:24px;" data-kmove="${c.id}:${COLUMNS[colIdx - 1].id}" title="Move left">${icon('chevronLeft')}</button>` : ''}
                            ${colIdx < COLUMNS.length - 1 ? `<button class="icon-btn" style="width:24px;height:24px;" data-kmove="${c.id}:${COLUMNS[colIdx + 1].id}" title="Move right">${icon('chevronRight')}</button>` : ''}
                          </div>
                          <button class="icon-btn" style="width:24px;height:24px;" data-kedit="${c.id}" title="Edit">${icon('edit')}</button>
                        </div>
                      </div>
                    `).join('')}
                    <button class="btn btn-glass btn-xs" style="margin-top:auto;" data-kadd="${col.id}">+ Add</button>
                  </div>`;
              }).join('')}
            </div>
          </div>
        </section>
      </div>
    `;

    container.querySelector('#add-content-btn').addEventListener('click', () => openCardModal(null, 'idea'));
    container.querySelectorAll('[data-kadd]').forEach((b) => b.addEventListener('click', () => openCardModal(null, b.dataset.kadd)));
    container.querySelectorAll('[data-kedit]').forEach((b) => b.addEventListener('click', () => {
      const c = items.find((x) => x.id === b.dataset.kedit);
      if (c) openCardModal(c);
    }));

    const moveCard = (cid, newStatus) => {
      const c = items.find((x) => x.id === cid);
      if (!c || c.status === newStatus) return;
      c.status = newStatus;
      if (newStatus === 'published') {
        AudioFX.sfx.celebrate();
        Effects.burstConfetti();
        App.addXP(35, null, 'Published!');
      } else {
        AudioFX.sfx.tick(1);
      }
      App.checkBadges();
      App.save();
      render(container);
    };

    container.querySelectorAll('[data-kmove]').forEach((b) => {
      b.addEventListener('click', () => {
        const [cid, st] = b.dataset.kmove.split(':');
        moveCard(cid, st);
      });
    });

    container.querySelectorAll('[data-kcard]').forEach((card) => {
      card.addEventListener('dragstart', () => { dragCardId = card.dataset.kcard; card.classList.add('dragging'); });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });
    container.querySelectorAll('[data-kcol]').forEach((col) => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (dragCardId) moveCard(dragCardId, col.dataset.kcol);
        dragCardId = null;
      });
    });
  }

  App.registerPage('content', { render });
})();
