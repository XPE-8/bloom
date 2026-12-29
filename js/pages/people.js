/* ==========================================================================
   Bloom 2027 — People & Relationships Care
   Birthdays countdown, last check-in tracker, gift ideas & favorite things
   ========================================================================== */
(function () {
  const { dateKey, uid, escapeHTML } = window.BloomData;
  const AV_COLS = ['#dceae2', '#fae2d2', '#e6def7', '#d8eaf9', '#f6dbe5', '#faeac1'];

  function daysToBirthday(mmdd) {
    if (!mmdd || !/^\d{4}-\d{2}-\d{2}$/.test(mmdd)) return null;
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const [, m, d] = mmdd.split('-').map(Number);
    let next = new Date(now.getFullYear(), m - 1, d);
    if (next < now) next = new Date(now.getFullYear() + 1, m - 1, d);
    return Math.ceil((next - now) / 86400000);
  }

  function openPersonModal(existing = null) {
    let color = existing ? existing.color : AV_COLS[0];
    App.openModal({
      title: existing ? 'Edit person' : 'Add someone close',
      bodyHTML: `
        <div class="form-row">
          <div class="field"><label>Name</label><input class="input" id="pp-name" value="${existing ? escapeHTML(existing.name) : ''}" placeholder="Friend or family member" /></div>
          <div class="field"><label>Relationship</label><select class="select" id="pp-rel">${['Family', 'Best friend', 'Friend', 'Partner', 'Mentor', 'Colleague'].map((r) => `<option ${(existing ? existing.rel : 'Friend') === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Birthday</label><input class="input" type="date" id="pp-bday" value="${existing ? (existing.birthday || '') : ''}" /></div>
          <div class="field"><label>Last check-in</label><input class="input" type="date" id="pp-last" value="${existing ? (existing.lastCheckIn || '') : ''}" /></div>
        </div>
        <div class="field"><label>Gift ideas & favorite things</label><textarea class="textarea" id="pp-gifts" style="min-height:68px;" placeholder="Favorite coffee, flowers, wishlist, notes...">${existing ? escapeHTML(existing.gifts || '') : ''}</textarea></div>
        <div class="field"><label>Avatar colour</label><div class="swatch-row">${AV_COLS.map((c) => `<button type="button" class="swatch-dot ${color === c ? 'active' : ''}" data-ppcol="${c}" style="background:${c};"></button>`).join('')}</div></div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-danger" id="pp-del" style="margin-right:auto;">Delete</button>` : ''}
        <button class="btn btn-glass" id="pp-cancel">Cancel</button>
        <button class="btn btn-primary" id="pp-save">${existing ? 'Save' : 'Add person'}</button>
      `,
      onMount: (b, f) => {
        b.querySelectorAll('[data-ppcol]').forEach((sw) => sw.addEventListener('click', () => {
          b.querySelectorAll('[data-ppcol]').forEach((x) => x.classList.remove('active'));
          sw.classList.add('active');
          color = sw.dataset.ppcol;
        }));
        f.querySelector('#pp-cancel').addEventListener('click', () => App.closeModal());
        const del = f.querySelector('#pp-del');
        if (del) del.addEventListener('click', () => {
          App.state.people = (App.state.people || []).filter((x) => x.id !== existing.id);
          App.save(); App.closeModal(); App.renderPage();
        });
        f.querySelector('#pp-save').addEventListener('click', () => {
          const name = b.querySelector('#pp-name').value.trim();
          if (!name) return App.toast('Enter a name');
          const data = {
            name,
            rel: b.querySelector('#pp-rel').value,
            birthday: b.querySelector('#pp-bday').value,
            lastCheckIn: b.querySelector('#pp-last').value,
            gifts: b.querySelector('#pp-gifts').value.trim(),
            color
          };
          if (existing) Object.assign(existing, data);
          else {
            if (!App.state.people) App.state.people = [];
            App.state.people.push({ id: uid('pp'), ...data });
          }
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function render(container) {
    const state = App.state;
    if (!state.people) state.people = [];
    const sorted = [...state.people].sort((a, b) => {
      const da = daysToBirthday(a.birthday);
      const db = daysToBirthday(b.birthday);
      if (da === null && db === null) return 0;
      if (da === null) return 1;
      if (db === null) return -1;
      return da - db;
    });
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'people' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">CARE & BIRTHDAYS</div>
            <h1 class="page-title">People</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${state.people.length}</div>
            <div class="kpi-sub">in your circle</div>
          </div>
        </section>

        <div style="display:flex;justify-content:flex-end;">
          <button class="btn btn-primary btn-sm" id="add-person-btn">${icon('plus')} Add person</button>
        </div>

        ${sorted.length ? `
          <div class="people-grid reveal reveal-1">
            ${sorted.map((p) => {
              const bd = daysToBirthday(p.birthday);
              return `
                <article class="glass-card person-card">
                  <div style="display:flex;align-items:center;gap:12px;">
                    <span class="person-avatar" style="background:${p.color || AV_COLS[0]};">${escapeHTML((p.name || '?')[0].toUpperCase())}</span>
                    <div style="flex:1;min-width:0;">
                      <div style="font-size:15px;font-weight:700;">${escapeHTML(p.name)}</div>
                      <div class="muted" style="font-size:11.5px;">${escapeHTML(p.rel || 'Friend')}</div>
                    </div>
                    <button class="icon-btn" style="width:28px;height:28px;" data-ppedit="${p.id}">${icon('edit')}</button>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${bd !== null ? `<span class="tiny-tag">${bd === 0 ? 'Birthday today!' : `Birthday in ${bd}d`}</span>` : ''}
                    <span class="chip" style="font-size:10.5px;">Last hi: ${p.lastCheckIn || 'Not yet'}</span>
                  </div>
                  ${p.gifts ? `<div class="muted" style="font-size:12px;line-height:1.45;">${escapeHTML(p.gifts)}</div>` : ''}
                  <button class="btn btn-soft btn-xs" data-pphi="${p.id}" style="align-self:flex-start;margin-top:auto;">Said hi today</button>
                </article>`;
            }).join('')}
          </div>
        ` : `
          <section class="glass-card empty-state reveal reveal-1">
            <div class="empty-state-icon">🤍</div>
            <h3 class="empty-state-title">Keep close ones close</h3>
            <p class="empty-state-desc">Remember birthdays, gift ideas, and gentle check-ins with the people who matter most.</p>
            <button class="btn btn-primary btn-sm" id="empty-person-btn">${icon('plus')} Add first person</button>
          </section>
        `}
      </div>
    `;

    container.querySelector('#add-person-btn').addEventListener('click', () => openPersonModal(null));
    const eb = container.querySelector('#empty-person-btn');
    if (eb) eb.addEventListener('click', () => openPersonModal(null));
    container.querySelectorAll('[data-ppedit]').forEach((b) => b.addEventListener('click', () => {
      const p = state.people.find((x) => x.id === b.dataset.ppedit);
      if (p) openPersonModal(p);
    }));
    container.querySelectorAll('[data-pphi]').forEach((b) => b.addEventListener('click', () => {
      const p = state.people.find((x) => x.id === b.dataset.pphi);
      if (!p) return;
      p.lastCheckIn = dateKey();
      AudioFX.sfx.tick(2);
      App.addXP(10, b, 'Check-in');
      if (App.rewardPet) App.rewardPet(`Checked in with ${p.name}`, { bond: 5 });
      App.save(); render(container);
      App.toast(`Checked in with ${p.name} today`);
    }));
  }

  App.registerPage('people', { render });
})();
