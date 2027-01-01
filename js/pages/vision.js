/* ==========================================================================
   Bloom 2027 — Page 8: Vision Board (Freeform Drag & Drop + Grid Mode,
   Real Photo Upload saved in IndexedDB, Quote & Palette Swatch Cards!)
   ========================================================================== */
(function () {
  const { escapeHTML, uid } = window.BloomData;

  let gridMode = false;
  let mediaCache = {};

  async function hydratePhotos(container) {
    const items = App.state.visionItems || [];
    for (const item of items) {
      if (item.type === 'photo' && item.mediaId) {
        if (!mediaCache[item.mediaId]) {
          mediaCache[item.mediaId] = await Storage.getMedia(item.mediaId);
        }
        const img = container.querySelector(`img[data-vid="${item.id}"]`);
        if (img && mediaCache[item.mediaId]) img.src = mediaCache[item.mediaId];
      }
    }
  }

  function nextZ() {
    return (App.state.visionItems || []).reduce((m, x) => Math.max(m, x.z || 1), 1) + 1;
  }

  function openQuoteModal() {
    const bgs = [
      'linear-gradient(145deg,#fff5ec,#ffd9c7)',
      'linear-gradient(145deg,#e5f8ef,#b8ebd3)',
      'linear-gradient(145deg,#eae6ff,#c6dbff)',
      'linear-gradient(145deg,#ffeaf3,#f8c2da)',
      'linear-gradient(145deg,#fff9db,#ffe0a3)'
    ];
    let bg = bgs[0];
    App.openModal({
      title: 'Add affirmation / quote',
      bodyHTML: `
        <div class="field"><label>Your quote or intention</label><textarea class="textarea" id="vq-text" placeholder="“I am building a calm, radiant 2027.”"></textarea></div>
        <div class="field"><label>Card tint</label><div class="swatch-row">${bgs.map((g, i) => `<button type="button" class="swatch-dot ${i === 0 ? 'active' : ''}" data-vqbg="${i}" style="background:${g}"></button>`).join('')}</div></div>
      `,
      footerHTML: `<button class="btn btn-primary" id="vq-save">Pin to board</button>`,
      onMount: (b, f) => {
        b.querySelectorAll('[data-vqbg]').forEach((sw) => {
          sw.addEventListener('click', () => {
            b.querySelectorAll('[data-vqbg]').forEach((x) => x.classList.remove('active'));
            sw.classList.add('active');
            bg = bgs[Number(sw.dataset.vqbg)];
          });
        });
        f.querySelector('#vq-save').addEventListener('click', () => {
          const text = b.querySelector('#vq-text').value.trim();
          if (!text) return;
          App.state.visionItems.push({
            id: uid('v'), type: 'quote',
            x: 40 + Math.round(Math.random() * 240),
            y: 40 + Math.round(Math.random() * 180),
            w: 250, rot: Number((Math.random() * 6 - 3).toFixed(1)),
            z: nextZ(), bg, text
          });
          AudioFX.sfx.tick(2);
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function render(container) {
    const items = App.state.visionItems || [];
    const sceneKey = Scene.getActiveSceneKey(App.state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'vision' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">2027 INSPIRATION</div>
            <h1 class="page-title">Vision board</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${items.length}</div>
            <div class="kpi-sub">pinned memories</div>
          </div>
        </section>

        <section class="glass-card reveal reveal-1" style="padding:14px 18px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <label class="btn btn-primary btn-sm" style="cursor:pointer;">
                ${icon('image')} Upload photo
                <input type="file" accept="image/*" id="vision-upload-inp" multiple style="display:none;" />
              </label>
              <button class="btn btn-glass btn-sm" id="vision-add-quote">${icon('sparkles')} Add quote</button>
              <button class="btn btn-glass btn-sm" id="vision-add-swatch">${icon('plus')} Mood swatch</button>
            </div>
            <div class="pill-tabs">
              <button class="pill-tab ${!gridMode ? 'active' : ''}" id="vision-free-btn">Freeform</button>
              <button class="pill-tab ${gridMode ? 'active' : ''}" id="vision-grid-btn">Grid</button>
            </div>
          </div>
        </section>

        <div class="vision-canvas-wrap ${gridMode ? 'grid-mode' : ''} reveal reveal-2" id="vision-canvas">
          ${items.map((item) => {
            const style = `left:${item.x}px;top:${item.y}px;width:${item.w || 230}px;z-index:${item.z || 1};transform:rotate(${item.rot || 0}deg);`;
            let inner = '';
            if (item.type === 'photo') {
              inner = `
                <div class="vision-washi"></div>
                <div class="vision-card-photo">
                  <img data-vid="${item.id}" src="${mediaCache[item.mediaId] || ''}" alt="${escapeHTML(item.caption || 'Vision photo')}" />
                  <div class="vision-card-caption">${escapeHTML(item.caption || '2027 dream')}</div>
                </div>`;
            } else if (item.type === 'quote') {
              inner = `<div class="vision-washi"></div><div class="vision-card-quote" style="background:${item.bg || '#fff5ec'};">${escapeHTML(item.text)}</div>`;
            } else {
              inner = `
                <div class="vision-card-swatch">
                  <div class="swatch-block" style="background:${item.bg || 'linear-gradient(135deg,#c9d6ff,#e8c6f8)'};"></div>
                  <div style="font-size:12px;font-weight:700;color:#272448;text-align:center;">${escapeHTML(item.label || '2027 vibe')}</div>
                </div>`;
            }
            return `
              <div class="vision-item" data-vitem="${item.id}" style="${style}">
                <div class="vision-item-tools">
                  <button class="vision-tool-btn" data-vtilt="${item.id}" title="Tilt">↻</button>
                  <button class="vision-tool-btn" data-vdel="${item.id}" title="Remove">×</button>
                </div>
                ${inner}
              </div>`;
          }).join('') || `<div class="muted" style="padding:60px;text-align:center;width:100%;">Upload photos or pin affirmations to visualize your 2027 ✨</div>`}
        </div>
      </div>
    `;

    hydratePhotos(container);

    container.querySelector('#vision-free-btn').addEventListener('click', () => { gridMode = false; render(container); });
    container.querySelector('#vision-grid-btn').addEventListener('click', () => { gridMode = true; render(container); });
    container.querySelector('#vision-add-quote').addEventListener('click', openQuoteModal);
    container.querySelector('#vision-add-swatch').addEventListener('click', () => {
      const palettes = [
        'linear-gradient(135deg,#ffc8d8,#e0c8ff)',
        'linear-gradient(135deg,#c2f0dc,#9fd4ff)',
        'linear-gradient(135deg,#ffe2b8,#ffb8b0)',
        'linear-gradient(135deg,#d6e4ff,#b8f2e6)'
      ];
      App.state.visionItems.push({
        id: uid('v'), type: 'swatch',
        x: 60 + Math.round(Math.random() * 280),
        y: 60 + Math.round(Math.random() * 200),
        w: 200, rot: Number((Math.random() * 6 - 3).toFixed(1)),
        z: nextZ(), bg: palettes[Math.floor(Math.random() * palettes.length)],
        label: 'Soft & intentional 2027'
      });
      App.save(); render(container);
    });

    // Multi-photo upload stored cleanly in IndexedDB
    container.querySelector('#vision-upload-inp').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      for (const file of files) {
        try {
          const compressed = await Storage.compressImage(file, 900, 0.8);
          const mediaId = uid('vm');
          await Storage.saveMedia(mediaId, compressed);
          mediaCache[mediaId] = compressed;
          App.state.visionItems.push({
            id: uid('v'),
            type: 'photo',
            mediaId,
            caption: file.name.replace(/\.[^.]+$/, '').slice(0, 28) || '2027 vision',
            x: 40 + Math.round(Math.random() * 260),
            y: 40 + Math.round(Math.random() * 180),
            w: 224,
            rot: Number((Math.random() * 7 - 3.5).toFixed(1)),
            z: nextZ()
          });
        } catch (err) {
          App.toast('Could not read one of the images.');
        }
      }
      if (files.length) {
        AudioFX.sfx.celebrate();
        App.addXP(15, null, 'Vision pinned!');
        App.save();
        render(container);
      }
    });

    // Tools: tilt & delete + double-click to edit text/caption
    container.querySelectorAll('[data-vitem]').forEach((el) => {
      el.addEventListener('dblclick', (e) => {
        if (e.target.closest('.vision-tool-btn')) return;
        const item = App.state.visionItems.find((x) => x.id === el.dataset.vitem);
        if (!item) return;
        const field = item.type === 'quote' ? 'text' : item.type === 'photo' ? 'caption' : 'label';
        App.openModal({
          title: 'Edit card text',
          bodyHTML: `<div class="field"><label>${item.type === 'quote' ? 'Quote' : 'Caption'}</label><textarea class="textarea" id="ve-txt">${escapeHTML(item[field] || '')}</textarea></div>`,
          footerHTML: `<button class="btn btn-primary" id="ve-save">Save</button>`,
          onMount: (b, f) => {
            f.querySelector('#ve-save').addEventListener('click', () => {
              item[field] = b.querySelector('#ve-txt').value.trim();
              App.save(); App.closeModal(); render(container);
            });
          }
        });
      });
    });

    container.querySelectorAll('[data-vtilt]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = App.state.visionItems.find((x) => x.id === b.dataset.vtilt);
        if (item) { item.rot = ((item.rot || 0) + 2) % 8 - 4; App.save(); render(container); }
      });
    });
    container.querySelectorAll('[data-vdel]').forEach((b) => {
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        const item = App.state.visionItems.find((x) => x.id === b.dataset.vdel);
        if (item && item.mediaId) {
          await Storage.deleteMedia(item.mediaId);
          delete mediaCache[item.mediaId];
        }
        App.state.visionItems = App.state.visionItems.filter((x) => x.id !== b.dataset.vdel);
        App.save(); render(container);
      });
    });

    // Pointer-based smooth freeform drag
    const canvas = container.querySelector('#vision-canvas');
    container.querySelectorAll('[data-vitem]').forEach((el) => {
      let dragging = false, startX = 0, startY = 0, origX = 0, origY = 0;
      const item = App.state.visionItems.find((x) => x.id === el.dataset.vitem);
      if (!item) return;

      el.addEventListener('pointerdown', (e) => {
        if (gridMode || window.innerWidth <= 600 || e.target.closest('.vision-tool-btn')) return;
        dragging = true;
        el.setPointerCapture(e.pointerId);
        startX = e.clientX; startY = e.clientY;
        origX = item.x || 0; origY = item.y || 0;
        item.z = nextZ();
        el.style.zIndex = String(item.z);
      });
      el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const maxX = Math.max(0, canvas.clientWidth - (el.offsetWidth || 200));
        const maxY = Math.max(0, canvas.clientHeight - (el.offsetHeight || 160));
        item.x = Math.max(0, Math.min(maxX, origX + (e.clientX - startX)));
        item.y = Math.max(0, Math.min(maxY, origY + (e.clientY - startY)));
        el.style.left = `${item.x}px`;
        el.style.top = `${item.y}px`;
      });
      el.addEventListener('pointerup', () => {
        if (dragging) { dragging = false; App.save(); }
      });
    });
  }

  App.registerPage('vision', { render });
})();
