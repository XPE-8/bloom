/* ==========================================================================
   Bloom 2027 — Library Page (Reading List & Watchlist Shelf)
   Books · Movies · Anime · Shows with pastel cover cards, progress & stars!
   ========================================================================== */
(function () {
  const { uid, escapeHTML } = window.BloomData;

  let typeFilter = 'all';
  let statusFilter = 'all';
  const COVER_GRADS = [
    'linear-gradient(145deg,#d7efe2,#9fd0b9)',
    'linear-gradient(145deg,#fce2d2,#f0b394)',
    'linear-gradient(145deg,#e6def7,#bfb1e8)',
    'linear-gradient(145deg,#d8eaf9,#a2c8ec)',
    'linear-gradient(145deg,#f6dbe5,#e2a7be)',
    'linear-gradient(145deg,#faeac1,#e8c67e)'
  ];
  const TYPE_EMOJI = { book: '📚', movie: '🎬', anime: '🌸', show: '📺' };

  function openItemModal(existing = null) {
    let cover = existing ? existing.cover : COVER_GRADS[0];
    let rating = existing ? (existing.rating || 0) : 0;
    App.openModal({
      title: existing ? 'Edit library item' : 'Add to 2027 library',
      bodyHTML: `
        <div class="form-row">
          <div class="field"><label>Title</label><input class="input" id="lb-title" value="${existing ? escapeHTML(existing.title) : ''}" placeholder="e.g. Atomic Habits" /></div>
          <div class="field"><label>Author / Director</label><input class="input" id="lb-author" value="${existing ? escapeHTML(existing.author || '') : ''}" placeholder="Optional" /></div>
        </div>
        <div class="form-row-3">
          <div class="field"><label>Type</label><select class="select" id="lb-type">
            ${[['book', 'Book'], ['movie', 'Movie'], ['anime', 'Anime'], ['show', 'Series']].map(([k, l]) => `<option value="${k}" ${(existing ? existing.type : 'book') === k ? 'selected' : ''}>${l}</option>`).join('')}
          </select></div>
          <div class="field"><label>Status</label><select class="select" id="lb-status">
            ${[['want', 'Want'], ['active', 'In progress'], ['done', 'Finished']].map(([k, l]) => `<option value="${k}" ${(existing ? existing.status : 'want') === k ? 'selected' : ''}>${l}</option>`).join('')}
          </select></div>
          <div class="field"><label>Progress %</label><input class="input" type="number" min="0" max="100" id="lb-prog" value="${existing ? (existing.progress || 0) : 0}" /></div>
        </div>
        <div class="field">
          <label>Star rating</label>
          <div id="lb-stars" style="display:flex;gap:6px;font-size:22px;">
            ${[1, 2, 3, 4, 5].map((s) => `<button type="button" data-lstar="${s}" style="opacity:${s <= rating ? 1 : 0.3};cursor:pointer;">★</button>`).join('')}
          </div>
        </div>
        <div class="field"><label>Pastel cover tint</label><div class="swatch-row">${COVER_GRADS.map((g, i) => `<button type="button" class="swatch-dot ${cover === g ? 'active' : ''}" data-lcov="${i}" style="background:${g};"></button>`).join('')}</div></div>
        <div class="field"><label>Notes / favourite quote</label><textarea class="textarea" id="lb-notes" placeholder="Thoughts, takeaways, favourite scene..." style="min-height:68px;">${existing ? escapeHTML(existing.notes || '') : ''}</textarea></div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-danger" id="lb-del" style="margin-right:auto;">Delete</button>` : ''}
        <button class="btn btn-glass" id="lb-cancel">Cancel</button>
        <button class="btn btn-primary" id="lb-save">${existing ? 'Save' : 'Add to shelf'}</button>
      `,
      onMount: (b, f) => {
        b.querySelectorAll('[data-lcov]').forEach((sw) => sw.addEventListener('click', () => {
          b.querySelectorAll('[data-lcov]').forEach((x) => x.classList.remove('active'));
          sw.classList.add('active');
          cover = COVER_GRADS[Number(sw.dataset.lcov)];
        }));
        b.querySelectorAll('[data-lstar]').forEach((sb) => sb.addEventListener('click', () => {
          rating = Number(sb.dataset.lstar);
          b.querySelectorAll('[data-lstar]').forEach((x) => x.style.opacity = Number(x.dataset.lstar) <= rating ? '1' : '0.3');
        }));
        f.querySelector('#lb-cancel').addEventListener('click', () => App.closeModal());
        const del = f.querySelector('#lb-del');
        if (del) del.addEventListener('click', () => {
          App.state.libraryItems = App.state.libraryItems.filter((x) => x.id !== existing.id);
          App.save(); App.closeModal(); App.renderPage();
        });
        f.querySelector('#lb-save').addEventListener('click', () => {
          const title = b.querySelector('#lb-title').value.trim();
          if (!title) return App.toast('Please enter a title');
          const status = b.querySelector('#lb-status').value;
          const wasDone = existing && existing.status === 'done';
          const progress = status === 'done' ? 100 : Math.max(0, Math.min(100, Number(b.querySelector('#lb-prog').value) || 0));
          const data = {
            title,
            author: b.querySelector('#lb-author').value.trim(),
            type: b.querySelector('#lb-type').value,
            status,
            progress,
            rating,
            cover,
            notes: b.querySelector('#lb-notes').value.trim()
          };
          if (existing) Object.assign(existing, data);
          else App.state.libraryItems.unshift({ id: uid('lb'), ...data });
          if (!wasDone && status === 'done') {
            AudioFX.sfx.celebrate();
            Effects.burstConfetti();
            App.addXP(25, null, 'Finished!');
          }
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function render(container) {
    const state = App.state;
    if (!state.libraryItems) state.libraryItems = [];
    const items = state.libraryItems.filter((i) => {
      if (typeFilter !== 'all' && i.type !== typeFilter) return false;
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      return true;
    });
    const doneCount = state.libraryItems.filter((i) => i.status === 'done').length;
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'library' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">BOOKS · MOVIES · ANIME</div>
            <h1 class="page-title">Library</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${doneCount}</div>
            <div class="kpi-sub">finished in 2027</div>
          </div>
        </section>

        <section class="glass-card reveal reveal-1" style="padding:14px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="chip-wrap">
              ${[['all', 'All'], ['book', '📚 Books'], ['movie', '🎬 Movies'], ['anime', '🌸 Anime'], ['show', '📺 Series']].map(([k, l]) =>
                `<button class="chip chip-btn ${typeFilter === k ? 'active' : ''}" data-lbt="${k}">${l}</button>`
              ).join('')}
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <div class="pill-tabs">
                ${[['all', 'All'], ['want', 'Want'], ['active', 'Now'], ['done', 'Done']].map(([k, l]) =>
                  `<button class="pill-tab ${statusFilter === k ? 'active' : ''}" data-lbs="${k}">${l}</button>`
                ).join('')}
              </div>
              <button class="btn btn-primary btn-sm" id="add-lib-btn">${icon('plus')} Add</button>
            </div>
          </div>
        </section>

        <div class="library-grid reveal reveal-2">
          ${items.map((item) => `
            <article class="library-card glass-card" data-lbedit="${item.id}">
              <div class="library-cover" style="background:${item.cover || COVER_GRADS[0]};">
                <span class="library-type-pill">${TYPE_EMOJI[item.type] || '📖'} ${item.type}</span>
                <div class="library-cover-title">${escapeHTML(item.title)}</div>
                ${item.author ? `<div class="library-cover-author">${escapeHTML(item.author)}</div>` : ''}
              </div>
              <div style="padding:12px 2px 0;display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
                  <span style="color:#d4942e;letter-spacing:1px;">${'★'.repeat(item.rating || 0)}${'☆'.repeat(Math.max(0, 5 - (item.rating || 0)))}</span>
                  <span class="tiny-tag">${item.status === 'done' ? 'Finished' : item.status === 'active' ? `${item.progress || 0}%` : 'Saved'}</span>
                </div>
                <div class="goal-bar-track" style="height:6px;"><div class="goal-bar-fill" style="width:${item.progress || 0}%;background:var(--accent-grad);"></div></div>
                ${item.notes ? `<p class="muted" style="margin:2px 0 0;font-size:11.5px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHTML(item.notes)}</p>` : ''}
              </div>
            </article>
          `).join('') || `
            <div class="glass-card" style="grid-column:1/-1;text-align:center;padding:42px 20px;">
              <div style="font-size:40px;margin-bottom:8px;">📚</div>
              <div style="font-size:15px;font-weight:700;">Your 2027 shelf is empty</div>
              <div class="muted" style="font-size:12.5px;margin:6px 0 14px;">Save books to read, movies to watch, anime & series with ratings and notes.</div>
              <button class="btn btn-primary btn-sm" id="lib-empty-add">${icon('plus')} Add first item</button>
            </div>
          `}
        </div>
      </div>
    `;

    container.querySelector('#add-lib-btn').addEventListener('click', () => openItemModal(null));
    const ea = container.querySelector('#lib-empty-add');
    if (ea) ea.addEventListener('click', () => openItemModal(null));
    container.querySelectorAll('[data-lbt]').forEach((b) => b.addEventListener('click', () => { typeFilter = b.dataset.lbt; render(container); }));
    container.querySelectorAll('[data-lbs]').forEach((b) => b.addEventListener('click', () => { statusFilter = b.dataset.lbs; render(container); }));
    container.querySelectorAll('[data-lbedit]').forEach((el) => el.addEventListener('click', () => {
      const item = state.libraryItems.find((x) => x.id === el.dataset.lbedit);
      if (item) openItemModal(item);
    }));
  }

  App.registerPage('library', { render });
})();
