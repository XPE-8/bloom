/* ==========================================================================
   Bloom 2027 — Travel & Trip Planner (100% User-Defined!)
   Create your own trips with countdown, budget, itinerary, packing & places
   ========================================================================== */
(function () {
  const { dateKey, parseKey, uid, escapeHTML } = window.BloomData;

  let activeTripId = null;
  const BANNERS = [
    'linear-gradient(135deg,#dce9e3,#f2e6d8)',
    'linear-gradient(135deg,#d8e7f4,#ece8f8)',
    'linear-gradient(135deg,#fae4d6,#f5d6e2)',
    'linear-gradient(135deg,#f8ecc6,#dcead4)'
  ];
  const ESSENTIALS = ['Passport / ID', 'Chargers & power bank', 'Toiletries', 'Comfortable shoes', 'Daily outfits', 'Medications', 'Headphones', 'Water bottle'];

  function daysUntil(k) {
    if (!k) return null;
    const t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.ceil((parseKey(k) - t) / 86400000);
  }

  function openTripModal(existing = null) {
    let banner = existing ? existing.banner : BANNERS[0];
    App.openModal({
      title: existing ? 'Edit trip' : 'Plan a 2027 trip',
      bodyHTML: `
        <div class="field"><label>Destination</label><input class="input" id="tr-dest" value="${existing ? escapeHTML(existing.destination) : ''}" placeholder="Where are you heading?" /></div>
        <div class="form-row">
          <div class="field"><label>Start date</label><input class="input" type="date" id="tr-start" value="${existing ? (existing.startDate || '') : ''}" /></div>
          <div class="field"><label>End date</label><input class="input" type="date" id="tr-end" value="${existing ? (existing.endDate || '') : ''}" /></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Budget</label><input class="input" type="number" id="tr-budget" value="${existing ? (existing.budget || 0) : ''}" placeholder="0" /></div>
          <div class="field"><label>Spent so far</label><input class="input" type="number" id="tr-spent" value="${existing ? (existing.spent || 0) : 0}" /></div>
        </div>
        <div class="field"><label>Cover colour</label><div class="swatch-row">${BANNERS.map((g, i) => `<button type="button" class="swatch-dot ${banner === g ? 'active' : ''}" data-tban="${i}" style="background:${g};"></button>`).join('')}</div></div>
        <div class="field"><label>Notes / stay details</label><textarea class="textarea" id="tr-notes" style="min-height:64px;" placeholder="Hotel, flight reminder, travel vibe...">${existing ? escapeHTML(existing.notes || '') : ''}</textarea></div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-danger" id="tr-del" style="margin-right:auto;">Delete</button>` : ''}
        <button class="btn btn-glass" id="tr-cancel">Cancel</button>
        <button class="btn btn-primary" id="tr-save">${existing ? 'Save' : 'Create trip'}</button>
      `,
      onMount: (b, f) => {
        b.querySelectorAll('[data-tban]').forEach((sw) => sw.addEventListener('click', () => {
          b.querySelectorAll('[data-tban]').forEach((x) => x.classList.remove('active'));
          sw.classList.add('active');
          banner = BANNERS[Number(sw.dataset.tban)];
        }));
        f.querySelector('#tr-cancel').addEventListener('click', () => App.closeModal());
        const del = f.querySelector('#tr-del');
        if (del) del.addEventListener('click', () => {
          App.state.trips = (App.state.trips || []).filter((x) => x.id !== existing.id);
          activeTripId = null;
          App.save(); App.closeModal(); App.renderPage();
        });
        f.querySelector('#tr-save').addEventListener('click', () => {
          const destination = b.querySelector('#tr-dest').value.trim();
          if (!destination) return App.toast('Enter a destination');
          const data = {
            destination,
            startDate: b.querySelector('#tr-start').value,
            endDate: b.querySelector('#tr-end').value,
            budget: Number(b.querySelector('#tr-budget').value) || 0,
            spent: Number(b.querySelector('#tr-spent').value) || 0,
            notes: b.querySelector('#tr-notes').value.trim(),
            banner
          };
          if (existing) Object.assign(existing, data);
          else {
            if (!App.state.trips) App.state.trips = [];
            const nt = { id: uid('tr'), ...data, itinerary: [], packing: [], places: [] };
            App.state.trips.unshift(nt);
            activeTripId = nt.id;
          }
          AudioFX.sfx.tick(1);
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function render(container) {
    const state = App.state;
    if (!state.trips) state.trips = [];
    const active = state.trips.find((t) => t.id === activeTripId);
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'travel' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">2027 JOURNEYS</div>
            <h1 class="page-title">${active ? escapeHTML(active.destination) : 'Travel'}</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${active ? (daysUntil(active.startDate) !== null ? `${Math.max(0, daysUntil(active.startDate))}d` : '—') : state.trips.length}</div>
            <div class="kpi-sub">${active ? 'days until trip' : 'planned trips'}</div>
          </div>
        </section>

        ${active ? `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <button class="btn btn-glass btn-sm" id="tr-back">${icon('chevronLeft')} All trips</button>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-glass btn-sm" id="tr-edit">${icon('edit')} Edit trip</button>
              <button class="btn btn-soft btn-sm" id="tr-print">Print itinerary</button>
            </div>
          </div>

          <div class="settings-grid reveal reveal-1">
            <!-- Day-by-day Itinerary -->
            <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
              <div class="section-header" style="margin-bottom:0;">
                <div><h2 class="section-title">Itinerary</h2><div class="section-sub">${active.startDate || 'Dates TBD'}${active.endDate ? ' → ' + active.endDate : ''}</div></div>
              </div>
              <form id="tr-itin-form" style="display:flex;gap:8px;">
                <input class="input" id="tr-itin-day" placeholder="Day 1" style="width:82px;padding:8px 10px;font-size:12.5px;" />
                <input class="input" id="tr-itin-inp" placeholder="Plan or activity..." style="flex:1;padding:8px 10px;font-size:12.5px;" />
                <button class="btn btn-primary btn-xs" type="submit">Add</button>
              </form>
              <div style="display:flex;flex-direction:column;gap:7px;">
                ${(active.itinerary || []).map((it) => `
                  <div class="tx-row" style="padding:9px 12px;">
                    <span class="tiny-tag">${escapeHTML(it.day || 'Day')}</span>
                    <div class="tx-info"><div class="tx-title">${escapeHTML(it.text)}</div></div>
                    <button class="icon-btn" style="width:26px;height:26px;" data-itdel="${it.id}">${icon('x')}</button>
                  </div>
                `).join('') || `<div class="muted" style="font-size:12.5px;">Add your first stop above.</div>`}
              </div>
            </section>

            <!-- Packing List -->
            <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
              <div class="section-header" style="margin-bottom:0;">
                <div><h2 class="section-title">Packing list</h2><div class="section-sub">${(active.packing || []).filter((p) => p.done).length}/${(active.packing || []).length} packed</div></div>
                <button class="btn btn-soft btn-xs" id="tr-load-ess">Load essentials</button>
              </div>
              <form id="tr-pack-form" style="display:flex;gap:8px;">
                <input class="input" id="tr-pack-inp" placeholder="Add item..." style="flex:1;padding:8px 10px;font-size:12.5px;" />
                <button class="btn btn-primary btn-xs" type="submit">Add</button>
              </form>
              <div class="grocery-wrap" style="margin-top:2px;">
                ${(active.packing || []).map((p) => `
                  <div class="grocery-chip ${p.done ? 'checked' : ''}" data-ptog="${p.id}">
                    <span>${p.done ? '✓' : '○'}</span><span>${escapeHTML(p.name)}</span>
                    <button data-pdel="${p.id}" style="opacity:0.5;">×</button>
                  </div>
                `).join('') || `<div class="muted" style="font-size:12.5px;">Empty bag — add items or click Load essentials.</div>`}
              </div>
            </section>
          </div>

          <section class="glass-card reveal reveal-2">
            <div class="section-header">
              <div><h2 class="section-title">Budget & notes</h2></div>
              <span class="mono-num privacy-blur" style="font-weight:800;">${App.money(active.spent || 0)} / ${App.money(active.budget || 0)}</span>
            </div>
            <div class="goal-bar-track" style="height:9px;margin-bottom:10px;">
              <div class="goal-bar-fill" style="width:${active.budget ? Math.min(100, Math.round(((active.spent || 0) / active.budget) * 100)) : 0}%;background:var(--accent-grad);"></div>
            </div>
            ${active.notes ? `<p class="subtle" style="margin:0;font-size:13px;line-height:1.6;">${escapeHTML(active.notes)}</p>` : ''}
          </section>
        ` : `
          <div style="display:flex;justify-content:flex-end;">
            <button class="btn btn-primary btn-sm" id="add-trip-btn">${icon('plus')} New trip</button>
          </div>
          ${state.trips.length ? `
            <div class="trips-grid reveal reveal-1">
              ${state.trips.map((t) => {
                const du = daysUntil(t.startDate);
                return `
                  <article class="glass-card trip-card" data-tropen="${t.id}">
                    <div class="trip-banner" style="background:${t.banner || BANNERS[0]};">
                      <div>
                        <div style="font-family:var(--font-serif);font-size:24px;font-weight:500;">${escapeHTML(t.destination)}</div>
                        <div style="font-size:11.5px;opacity:0.78;">${t.startDate || 'Dates TBD'}</div>
                      </div>
                      <div class="dot-num" style="font-size:24px;">${du !== null ? (du <= 0 ? 'NOW' : `${du}d`) : '—'}</div>
                    </div>
                    <div class="trip-body">
                      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
                        <span>${(t.itinerary || []).length} plans · ${(t.packing || []).filter((p) => p.done).length}/${(t.packing || []).length} packed</span>
                        <span class="privacy-blur">${App.money(t.budget || 0)}</span>
                      </div>
                    </div>
                  </article>`;
              }).join('')}
            </div>
          ` : `
            <section class="glass-card empty-state reveal reveal-1">
              <div class="empty-state-icon">🧭</div>
              <h3 class="empty-state-title">Plan your own 2027 trips</h3>
              <p class="empty-state-desc">Add destinations, budgets, day-by-day itineraries, and packing checklists whenever you’re ready.</p>
              <button class="btn btn-primary btn-sm" id="empty-trip-btn">${icon('plus')} Plan first trip</button>
            </section>
          `}
        `}
      </div>
    `;

    if (active) {
      container.querySelector('#tr-back').addEventListener('click', () => { activeTripId = null; render(container); });
      container.querySelector('#tr-edit').addEventListener('click', () => openTripModal(active));
      container.querySelector('#tr-print').addEventListener('click', () => window.print());
      container.querySelector('#tr-itin-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const text = container.querySelector('#tr-itin-inp').value.trim();
        if (!text) return;
        const day = container.querySelector('#tr-itin-day').value.trim() || `Day ${(active.itinerary || []).length + 1}`;
        if (!active.itinerary) active.itinerary = [];
        active.itinerary.push({ id: uid('it'), day, text });
        App.save(); render(container);
      });
      container.querySelectorAll('[data-itdel]').forEach((b) => b.addEventListener('click', () => {
        active.itinerary = active.itinerary.filter((x) => x.id !== b.dataset.itdel);
        App.save(); render(container);
      }));
      container.querySelector('#tr-pack-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = container.querySelector('#tr-pack-inp').value.trim();
        if (!name) return;
        if (!active.packing) active.packing = [];
        active.packing.push({ id: uid('pk'), name, done: false });
        App.save(); render(container);
      });
      container.querySelector('#tr-load-ess').addEventListener('click', () => {
        if (!active.packing) active.packing = [];
        const has = new Set(active.packing.map((p) => p.name.toLowerCase()));
        ESSENTIALS.forEach((n) => { if (!has.has(n.toLowerCase())) active.packing.push({ id: uid('pk'), name: n, done: false }); });
        App.save(); render(container);
      });
      container.querySelectorAll('[data-ptog]').forEach((el) => el.addEventListener('click', (e) => {
        if (e.target.closest('[data-pdel]')) return;
        const p = active.packing.find((x) => x.id === el.dataset.ptog);
        if (p) { p.done = !p.done; AudioFX.sfx.click(); App.save(); render(container); }
      }));
      container.querySelectorAll('[data-pdel]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        active.packing = active.packing.filter((x) => x.id !== b.dataset.pdel);
        App.save(); render(container);
      }));
    } else {
      container.querySelector('#add-trip-btn').addEventListener('click', () => openTripModal(null));
      const eb = container.querySelector('#empty-trip-btn');
      if (eb) eb.addEventListener('click', () => openTripModal(null));
      container.querySelectorAll('[data-tropen]').forEach((el) => el.addEventListener('click', () => {
        activeTripId = el.dataset.tropen; render(container);
      }));
    }
  }

  App.registerPage('travel', { render });
})();
