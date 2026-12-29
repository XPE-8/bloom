/* ==========================================================================
   Bloom 2027 — Notes & Brain-Dump Workspace
   Clean Apple-Notes-style grid with folders, pinning, tints & instant search
   ========================================================================== */
(function () {
  const { dateKey, uid, escapeHTML } = window.BloomData;

  let folder = 'All';
  let searchQ = '';
  const FOLDERS = ['All', 'Pinned', 'Ideas', 'Personal', 'Work', 'Lists'];
  const TINTS = [
    { id: 'white', bg: 'rgba(255,255,255,0.88)', sw: '#ffffff' },
    { id: 'sage', bg: '#eef5f1', sw: '#d4e6dc' },
    { id: 'cream', bg: '#fcf6ea', sw: '#f3e3c2' },
    { id: 'blush', bg: '#fcf1f4', sw: '#f2d4dd' },
    { id: 'sky', bg: '#eff5fb', sw: '#cfe0f2' },
    { id: 'lavender', bg: '#f4f0fa', sw: '#dfd4f2' }
  ];

  function openNoteModal(existing = null) {
    let tint = existing ? (existing.tint || 'white') : 'white';
    App.openModal({
      title: existing ? 'Edit note' : 'New note',
      bodyHTML: `
        <div class="field"><label>Title</label><input class="input privacy-blur" id="nt-title" value="${existing ? escapeHTML(existing.title) : ''}" placeholder="Short, clear title" /></div>
        <div class="form-row">
          <div class="field"><label>Folder</label><select class="select" id="nt-folder">${['Ideas', 'Personal', 'Work', 'Lists'].map((f) => `<option ${(existing ? existing.folder : 'Ideas') === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
          <div class="field" style="justify-content:flex-end;">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding-bottom:8px;">
              <input type="checkbox" id="nt-pin" ${existing && existing.pinned ? 'checked' : ''} /> Pin to top
            </label>
          </div>
        </div>
        <div class="field"><label>Note</label><textarea class="textarea privacy-blur" id="nt-body" style="min-height:150px;" placeholder="Write freely...">${existing ? escapeHTML(existing.body) : ''}</textarea></div>
        <div class="field"><label>Card tint</label><div class="swatch-row">${TINTS.map((t) => `<button type="button" class="swatch-dot ${tint === t.id ? 'active' : ''}" data-ntint="${t.id}" style="background:${t.sw};"></button>`).join('')}</div></div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-soft" id="nt-copy" style="margin-right:auto;">Copy text</button><button class="btn btn-danger" id="nt-del">Delete</button>` : ''}
        <button class="btn btn-glass" id="nt-cancel">Cancel</button>
        <button class="btn btn-primary" id="nt-save">${existing ? 'Save' : 'Create note'}</button>
      `,
      onMount: (b, f) => {
        b.querySelectorAll('[data-ntint]').forEach((sw) => sw.addEventListener('click', () => {
          b.querySelectorAll('[data-ntint]').forEach((x) => x.classList.remove('active'));
          sw.classList.add('active');
          tint = sw.dataset.ntint;
        }));
        f.querySelector('#nt-cancel').addEventListener('click', () => App.closeModal());
        const cp = f.querySelector('#nt-copy');
        if (cp) cp.addEventListener('click', () => {
          navigator.clipboard.writeText(`${b.querySelector('#nt-title').value}\n\n${b.querySelector('#nt-body').value}`)
            .then(() => App.toast('Copied to clipboard'));
        });
        const del = f.querySelector('#nt-del');
        if (del) del.addEventListener('click', () => {
          App.state.notes = (App.state.notes || []).filter((x) => x.id !== existing.id);
          App.save(); App.closeModal(); App.renderPage();
        });
        f.querySelector('#nt-save').addEventListener('click', () => {
          const title = b.querySelector('#nt-title').value.trim();
          const body = b.querySelector('#nt-body').value.trim();
          if (!title && !body) return App.toast('Write a title or note first');
          const data = {
            title: title || 'Untitled',
            body,
            folder: b.querySelector('#nt-folder').value,
            pinned: b.querySelector('#nt-pin').checked,
            tint,
            updatedDate: dateKey()
          };
          if (existing) Object.assign(existing, data);
          else {
            if (!App.state.notes) App.state.notes = [];
            App.state.notes.unshift({ id: uid('nt'), ...data });
          }
          AudioFX.sfx.tick(0);
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function render(container) {
    const state = App.state;
    if (!state.notes) state.notes = [];
    const list = state.notes.filter((n) => {
      if (folder === 'Pinned' && !n.pinned) return false;
      if (folder !== 'All' && folder !== 'Pinned' && n.folder !== folder) return false;
      if (searchQ) {
        const q = searchQ.toLowerCase();
        return (n.title || '').toLowerCase().includes(q) || (n.body || '').toLowerCase().includes(q);
      }
      return true;
    }).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'notes' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">THOUGHTS & LISTS</div>
            <h1 class="page-title">Notes</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${state.notes.length}</div>
            <div class="kpi-sub">saved notes</div>
          </div>
        </section>

        <section class="glass-card reveal reveal-1" style="padding:14px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="chip-wrap">
              ${FOLDERS.map((f) => `<button class="chip chip-btn ${folder === f ? 'active' : ''}" data-nfold="${f}">${f}</button>`).join('')}
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <input class="input" id="notes-search" value="${escapeHTML(searchQ)}" placeholder="Search notes..." style="width:180px;padding:7px 11px;font-size:12.5px;" />
              <button class="btn btn-primary btn-sm" id="add-note-btn">${icon('plus')} New</button>
            </div>
          </div>
        </section>

        ${list.length ? `
          <div class="notes-grid reveal reveal-2">
            ${list.map((n) => {
              const bg = (TINTS.find((t) => t.id === n.tint) || TINTS[0]).bg;
              return `
                <article class="note-card" data-nedit="${n.id}" style="background:${document.documentElement.getAttribute('data-theme') === 'aurora' ? 'var(--glass-bg)' : bg};">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                    <div class="note-card-title privacy-blur">${escapeHTML(n.title)}</div>
                    ${n.pinned ? `<span title="Pinned" style="font-size:12px;">📌</span>` : ''}
                  </div>
                  <div class="note-card-body privacy-blur">${escapeHTML(n.body || '')}</div>
                  <div class="note-card-foot">
                    <span>${escapeHTML(n.folder || 'Ideas')}</span>
                    <span>${n.updatedDate || ''}</span>
                  </div>
                </article>`;
            }).join('')}
          </div>
        ` : `
          <section class="glass-card empty-state reveal reveal-2">
            <div class="empty-state-icon">📝</div>
            <h3 class="empty-state-title">A quiet space for notes</h3>
            <p class="empty-state-desc">Capture ideas, checklists, work drafts, or reminders in one clean, searchable place.</p>
            <button class="btn btn-primary btn-sm" id="empty-note-btn">${icon('plus')} Write first note</button>
          </section>
        `}
      </div>
    `;

    container.querySelector('#add-note-btn').addEventListener('click', () => openNoteModal(null));
    const eb = container.querySelector('#empty-note-btn');
    if (eb) eb.addEventListener('click', () => openNoteModal(null));
    container.querySelectorAll('[data-nfold]').forEach((b) => b.addEventListener('click', () => { folder = b.dataset.nfold; render(container); }));
    container.querySelector('#notes-search').addEventListener('input', (e) => {
      searchQ = e.target.value; render(container);
      const el = container.querySelector('#notes-search');
      if (el) { el.focus(); el.setSelectionRange(searchQ.length, searchQ.length); }
    });
    container.querySelectorAll('[data-nedit]').forEach((el) => el.addEventListener('click', () => {
      const n = state.notes.find((x) => x.id === el.dataset.nedit);
      if (n) openNoteModal(n);
    }));
  }

  App.registerPage('notes', { render });
})();
