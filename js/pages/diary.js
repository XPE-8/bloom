/* ==========================================================================
   Bloom 2027 — Dedicated Wholesome Diary Page
   - Warm, calm, distraction-free writing paper ("Dear Diary...")
   - Multiple dated entries, title, mood, weather, gratitude & photo memory!
   - Search, mood filter, privacy blur compatible & Export as .txt!
   ========================================================================== */
(function () {
  const { dateKey, formatLongDate, uid, escapeHTML, MOODS } = window.BloomData;

  let activeId = null;
  let searchQ = '';
  let moodFilter = 'all';
  let pageTab = 'diary'; // diary | capsule
  const photoCache = {};
  const SEAL_COLORS = ['#4c6f60', '#cf7d5c', '#b2527c', '#6358a8', '#c8963e'];

  function daysLeft(unlockDate) {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const u = new Date(unlockDate + 'T00:00:00');
    return Math.ceil((u - t) / 86400000);
  }

  async function hydratePhoto(container, entry) {
    if (!entry || !entry.mediaId) return;
    if (!photoCache[entry.mediaId]) {
      photoCache[entry.mediaId] = await Storage.getMedia(entry.mediaId);
    }
    const img = container.querySelector('#diary-photo-preview');
    if (img && photoCache[entry.mediaId]) {
      img.src = photoCache[entry.mediaId];
      img.style.display = 'block';
    }
  }

  function render(container) {
    const state = App.state;
    if (!state.diaryEntries) state.diaryEntries = [];
    const list = state.diaryEntries.filter((e) => {
      if (moodFilter !== 'all' && e.mood !== moodFilter) return false;
      if (searchQ) {
        const q = searchQ.toLowerCase();
        return (e.title || '').toLowerCase().includes(q) || (e.body || '').toLowerCase().includes(q) || (e.date || '').includes(q);
      }
      return true;
    }).sort((a, b) => (b.date + (b.updatedAt || '')).localeCompare(a.date + (a.updatedAt || '')));

    let entry = state.diaryEntries.find((e) => e.id === activeId);
    if (!entry && list.length) {
      entry = list[0];
      activeId = entry.id;
    }

    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'diary' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">PRIVATE REFLECTIONS</div>
            <h1 class="page-title">${pageTab === 'diary' ? 'Diary' : 'Time Capsule'}</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${pageTab === 'diary' ? state.diaryEntries.length : (state.timeCapsules || []).length}</div>
            <div class="kpi-sub">${pageTab === 'diary' ? 'entries written' : 'sealed letters'}</div>
          </div>
        </section>

        <section class="glass-card reveal reveal-1" style="padding:10px 16px;">
          <div class="pill-tabs">
            <button class="pill-tab ${pageTab === 'diary' ? 'active' : ''}" data-dptab="diary">📖 Diary</button>
            <button class="pill-tab ${pageTab === 'capsule' ? 'active' : ''}" data-dptab="capsule">💌 Time Capsule (2027)</button>
          </div>
        </section>

        ${pageTab === 'capsule' ? `
          <div class="settings-grid reveal reveal-2">
            <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
              <h2 class="section-title">Write to Future You 💌</h2>
              <p class="muted" style="margin:0;font-size:12.5px;line-height:1.5;">Seal a letter in a frosted wax envelope. It stays locked until your chosen date (default: New Year’s Eve 2027!).</p>
              <div class="form-row">
                <div class="field"><label>Title</label><input class="input" id="cap-title" placeholder="e.g. Dear Future Me..." /></div>
                <div class="field"><label>Unlock date</label><input class="input" type="date" id="cap-date" value="2027-12-31" /></div>
              </div>
              <div class="field"><label>Your letter</label><textarea class="textarea privacy-blur" id="cap-body" style="min-height:150px;" placeholder="What do you hope 2027 brings? What are you proud of right now?"></textarea></div>
              <div class="field">
                <label>Wax seal colour</label>
                <div class="swatch-row">${SEAL_COLORS.map((c, i) => `<button type="button" class="swatch-dot ${i === 0 ? 'active' : ''}" data-sealcol="${c}" style="background:${c};"></button>`).join('')}</div>
              </div>
              <button class="btn btn-primary" id="cap-seal-btn" style="align-self:flex-start;">🔒 Seal Envelope</button>
            </section>

            <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
              <h2 class="section-title">Your sealed envelopes</h2>
              <div style="display:flex;flex-direction:column;gap:12px;">
                ${(state.timeCapsules || []).map((cap) => {
                  const dl = daysLeft(cap.unlockDate);
                  const unlocked = cap.opened || dl <= 0;
                  return `
                    <div class="capsule-envelope ${unlocked ? 'opened' : 'sealed'}">
                      <div class="capsule-flap"></div>
                      <div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                        <div>
                          <div style="font-family:var(--font-serif);font-size:19px;font-weight:500;">${escapeHTML(cap.title || 'Sealed letter')}</div>
                          <div class="muted" style="font-size:11.5px;margin-top:2px;">Sealed ${cap.createdDate} · Unlocks ${cap.unlockDate}</div>
                        </div>
                        <button class="wax-seal-btn" style="background:${cap.sealColor || '#4c6f60'};" data-capopen="${cap.id}" title="${unlocked ? 'Open letter' : `${dl} days left`}">
                          ${unlocked ? '✉️' : `${dl}d`}
                        </button>
                      </div>
                      ${cap.opened ? `
                        <p class="privacy-blur" style="position:relative;z-index:2;margin:12px 0 6px;font-size:13.5px;line-height:1.65;white-space:pre-wrap;">${escapeHTML(cap.body)}</p>
                      ` : `<div class="muted" style="position:relative;z-index:2;font-size:12px;margin-top:10px;">${dl > 0 ? `Locked for ${dl} more day${dl === 1 ? '' : 's'} — tap wax seal to peek early.` : 'Ready to open! Tap the wax seal ✨'}</div>`}
                      <button class="btn btn-danger btn-xs" data-capdel="${cap.id}" style="position:relative;z-index:2;margin-top:8px;align-self:flex-start;">Delete</button>
                    </div>`;
                }).join('') || `<div class="muted" style="text-align:center;padding:30px;font-size:13px;">No sealed letters yet — write one to Future You!</div>`}
              </div>
            </section>
          </div>
        ` : `
        <div class="today-grid" style="grid-template-columns:300px minmax(0,1fr);">
          <!-- Left Bookshelf / Entries List -->
          <section class="glass-card reveal reveal-1" style="display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;gap:8px;">
              <button class="btn btn-primary btn-sm" id="diary-new-btn" style="flex:1;">${icon('plus')} New entry</button>
              <button class="btn btn-glass btn-sm" id="diary-export-btn" title="Export all diary entries as .txt">${icon('download')}</button>
            </div>
            <input class="input" id="diary-search" value="${escapeHTML(searchQ)}" placeholder="Search memories..." style="padding:8px 11px;font-size:12.5px;" />
            <div class="chip-wrap">
              <button class="chip chip-btn ${moodFilter === 'all' ? 'active' : ''}" data-dmf="all">All</button>
              ${MOODS.map((m) => `<button class="chip chip-btn ${moodFilter === m.id ? 'active' : ''}" data-dmf="${m.id}">${m.emoji}</button>`).join('')}
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;max-height:480px;overflow-y:auto;">
              ${list.map((e) => {
                const mo = MOODS.find((x) => x.id === e.mood);
                return `
                  <button class="glass-sub" data-dopen="${e.id}" style="padding:11px 13px;text-align:left;cursor:pointer;border-color:${entry && entry.id === e.id ? 'var(--accent)' : ''};background:${entry && entry.id === e.id ? 'var(--accent-soft)' : ''};">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--text-muted);font-weight:700;">
                      <span>${e.date}</span><span>${mo ? mo.emoji : ''}</span>
                    </div>
                    <div style="font-size:13.5px;font-weight:700;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" class="privacy-blur">${escapeHTML(e.title || 'Untitled entry')}</div>
                    <div class="muted privacy-blur" style="font-size:11.5px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHTML((e.body || '').slice(0, 52) || 'Tap to start writing...')}</div>
                  </button>`;
              }).join('') || `<div class="muted" style="font-size:12.5px;text-align:center;padding:24px;">Your diary is waiting for its first chapter ✨</div>`}
            </div>
          </section>

          <!-- Right Warm Writing Sheet -->
          <section class="glass-card reveal reveal-2" style="min-height:540px;display:flex;flex-direction:column;gap:14px;">
            ${entry ? `
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;border-bottom:1px solid var(--glass-border-subtle);padding-bottom:12px;">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  <input type="date" class="input" id="diary-date" value="${entry.date}" style="width:150px;padding:7px 10px;font-size:12.5px;" />
                  <select class="select" id="diary-weather" style="width:130px;padding:7px 10px;font-size:12.5px;">
                    ${['☀️ Sunny', '🌤️ Calm', '🌧️ Rainy', '❄️ Cozy', '🌙 Late night'].map((w) => `<option value="${w}" ${entry.weather === w ? 'selected' : ''}>${w}</option>`).join('')}
                  </select>
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <label class="btn btn-glass btn-xs" style="cursor:pointer;">
                    ${icon('image')} Photo
                    <input type="file" accept="image/*" id="diary-photo-inp" style="display:none;" />
                  </label>
                  <button class="btn btn-danger btn-xs" id="diary-del-btn">${icon('trash')}</button>
                </div>
              </div>

              <div class="chip-wrap">
                ${MOODS.map((m) => `<button class="chip chip-btn ${entry.mood === m.id ? 'active' : ''}" data-dmood="${m.id}">${m.emoji} ${m.label}</button>`).join('')}
              </div>

              <input class="input privacy-blur" id="diary-title" value="${escapeHTML(entry.title || '')}" placeholder="Give today's page a title..." style="font-family:var(--font-serif);font-size:26px;font-weight:500;background:transparent;border:none;padding:4px 0;box-shadow:none;" />

              <img id="diary-photo-preview" src="" alt="Diary memory" style="display:none;max-height:240px;width:100%;object-fit:cover;border-radius:16px;border:1px solid var(--glass-border);" />

              <textarea class="textarea journal-textarea privacy-blur" id="diary-body" placeholder="Dear Diary,&#10;&#10;Write freely about your day, thoughts, feelings, or memories..." style="flex:1;min-height:240px;font-size:14.5px;line-height:1.75;background:var(--glass-bg-soft);border-radius:16px;padding:16px;">${escapeHTML(entry.body || '')}</textarea>

              <div class="field">
                <label>Grateful for today (3 tiny things)</label>
                <input class="input privacy-blur" id="diary-gratitude" value="${escapeHTML(entry.gratitude || '')}" placeholder="e.g. warm chai, quiet morning, call with friend..." />
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--text-muted);">
                <span id="diary-wc">${(entry.body || '').trim() ? (entry.body || '').trim().split(/\s+/).length : 0} words · Auto-saved</span>
                <span>Protected by Privacy Blur (P)</span>
              </div>
            ` : `
              <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:40px;">
                <div style="font-size:42px;">📖</div>
                <h2 class="serif-title" style="font-size:26px;">Your quiet 2027 diary</h2>
                <p class="muted" style="max-width:360px;font-size:13.5px;line-height:1.6;">Write private daily thoughts, attach photo memories, and capture what made each day feel special.</p>
                <button class="btn btn-primary" id="diary-empty-new">${icon('plus')} Write my first entry</button>
              </div>
            `}
          </section>
        </div>
        `}
      </div>
    `;

    container.querySelectorAll('[data-dptab]').forEach((b) => b.addEventListener('click', () => { pageTab = b.dataset.dptab; render(container); }));

    if (pageTab === 'capsule') {
      let chosenSeal = SEAL_COLORS[0];
      container.querySelectorAll('[data-sealcol]').forEach((sw) => sw.addEventListener('click', () => {
        container.querySelectorAll('[data-sealcol]').forEach((x) => x.classList.remove('active'));
        sw.classList.add('active');
        chosenSeal = sw.dataset.sealcol;
      }));
      container.querySelector('#cap-seal-btn').addEventListener('click', () => {
        const title = container.querySelector('#cap-title').value.trim() || 'Dear Future Me';
        const unlockDate = container.querySelector('#cap-date').value || '2027-12-31';
        const body = container.querySelector('#cap-body').value.trim();
        if (!body) return App.toast('Write your letter first!');
        if (!state.timeCapsules) state.timeCapsules = [];
        state.timeCapsules.unshift({ id: uid('cap'), title, body, createdDate: dateKey(), unlockDate, sealColor: chosenSeal, opened: false });
        AudioFX.sfx.celebrate();
        Effects.burstConfetti();
        App.addXP(25, null, 'Time Capsule');
        if (App.rewardPet) App.rewardPet('Sealed a 2027 Time Capsule 💌', { growth: 8, bond: 10 });
        App.save(); render(container);
        App.toast(`Envelope sealed until ${unlockDate} 💌`);
      });
      container.querySelectorAll('[data-capopen]').forEach((b) => b.addEventListener('click', () => {
        const cap = (state.timeCapsules || []).find((x) => x.id === b.dataset.capopen);
        if (!cap) return;
        const dl = daysLeft(cap.unlockDate);
        if (!cap.opened && dl > 0 && !confirm(`This letter unlocks in ${dl} days (${cap.unlockDate}). Peek early?`)) return;
        cap.opened = !cap.opened;
        if (cap.opened) { AudioFX.sfx.celebrate(); Effects.burstConfetti(); }
        App.save(); render(container);
      }));
      container.querySelectorAll('[data-capdel]').forEach((b) => b.addEventListener('click', () => {
        state.timeCapsules = (state.timeCapsules || []).filter((x) => x.id !== b.dataset.capdel);
        App.save(); render(container);
      }));
      return;
    }

    hydratePhoto(container, entry);

    const createEntry = () => {
      const ne = {
        id: uid('dr'),
        date: App.selectedDate || dateKey(),
        title: '',
        mood: 'good',
        weather: '🌤️ Calm',
        body: '',
        gratitude: '',
        mediaId: null,
        updatedAt: new Date().toISOString()
      };
      state.diaryEntries.unshift(ne);
      activeId = ne.id;
      if (App.rewardPet) App.rewardPet('Shared a Diary chapter 📖', { growth: 6, bond: 10 });
      App.save(); render(container);
    };

    container.querySelector('#diary-new-btn').addEventListener('click', createEntry);
    const enb = container.querySelector('#diary-empty-new');
    if (enb) enb.addEventListener('click', createEntry);

    container.querySelector('#diary-search').addEventListener('input', (e) => {
      searchQ = e.target.value; render(container);
      const el = container.querySelector('#diary-search');
      if (el) { el.focus(); el.setSelectionRange(searchQ.length, searchQ.length); }
    });
    container.querySelectorAll('[data-dmf]').forEach((b) => b.addEventListener('click', () => { moodFilter = b.dataset.dmf; render(container); }));
    container.querySelectorAll('[data-dopen]').forEach((b) => b.addEventListener('click', () => { activeId = b.dataset.dopen; render(container); }));

    container.querySelector('#diary-export-btn').addEventListener('click', () => {
      const txt = state.diaryEntries.map((e) =>
        `=== ${e.date} | ${e.title || 'Untitled'} (${e.weather || ''}) ===\n${e.body || ''}\nGrateful for: ${e.gratitude || '—'}\n`
      ).join('\n\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([txt || 'Empty diary'], { type: 'text/plain;charset=utf-8' }));
      a.download = `bloom-2027-diary.txt`;
      a.click();
      App.toast('Diary exported as .txt 📖');
    });

    if (!entry) return;
    const touch = () => { entry.updatedAt = new Date().toISOString(); App.save(); };
    container.querySelector('#diary-date').addEventListener('change', (e) => { entry.date = e.target.value || dateKey(); touch(); render(container); });
    container.querySelector('#diary-weather').addEventListener('change', (e) => { entry.weather = e.target.value; touch(); });
    container.querySelectorAll('[data-dmood]').forEach((b) => b.addEventListener('click', () => { entry.mood = b.dataset.dmood; touch(); render(container); }));
    container.querySelector('#diary-title').addEventListener('input', (e) => { entry.title = e.target.value; touch(); });
    container.querySelector('#diary-gratitude').addEventListener('input', (e) => { entry.gratitude = e.target.value; touch(); });
    container.querySelector('#diary-body').addEventListener('input', (e) => {
      entry.body = e.target.value;
      const wc = entry.body.trim() ? entry.body.trim().split(/\s+/).length : 0;
      const wEl = container.querySelector('#diary-wc');
      if (wEl) wEl.textContent = `${wc} words · Auto-saved`;
      touch();
    });
    container.querySelector('#diary-photo-inp').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const comp = await Storage.compressImage(f, 920, 0.82);
        const mid = uid('dm');
        await Storage.saveMedia(mid, comp);
        entry.mediaId = mid;
        photoCache[mid] = comp;
        touch(); render(container);
        App.toast('Photo attached to memory ✨');
      } catch (err) {
        App.toast('Could not load photo');
      }
    });
    container.querySelector('#diary-del-btn').addEventListener('click', () => {
      if (!confirm('Delete this diary entry?')) return;
      state.diaryEntries = state.diaryEntries.filter((x) => x.id !== entry.id);
      activeId = null;
      App.save(); render(container);
    });
  }

  App.registerPage('diary', { render });
})();
