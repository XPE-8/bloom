/* ==========================================================================
   Bloom 2027 — Page 11: Settings, 12 Themes, Custom Gradient, Avatar Upload,
   Scenes & Weather, Badges Gallery & Data Backup/Restore
   ========================================================================== */
(function () {
  const { THEMES, FONT_PAIRS, CURRENCIES, BADGES, escapeHTML, createDefaultState, createFreshState } = window.BloomData;

  function render(container) {
    const state = App.state;
    const s = state.settings;
    const p = state.profile;
    const unlocked = new Set(state.unlockedBadges || []);
    const sceneKey = Scene.getActiveSceneKey(s.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'settings' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">MAKE IT YOURS</div>
            <h1 class="page-title">Settings</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${unlocked.size}/${BADGES.length}</div>
            <div class="kpi-sub">badges unlocked</div>
          </div>
        </section>

        <div class="settings-grid">
          <!-- Profile & Mountain Climber Avatar -->
          <section class="glass-card reveal reveal-1" style="display:flex;flex-direction:column;gap:14px;">
            <h2 class="section-title">Profile & climber</h2>
            <div class="form-row">
              <div class="field"><label>Your name</label><input class="input" id="set-name" value="${escapeHTML(p.name)}" /></div>
              <div class="field"><label>Word for 2027</label><input class="input" id="set-word" value="${escapeHTML(p.word)}" /></div>
            </div>
            <div class="field">
              <label>Mountain climber avatar (or upload your own face!)</label>
              <div class="avatar-picker-row">
                ${Object.entries(Scene.AVATAR_PRESETS).map(([k, info]) => `
                  <button class="avatar-option ${!p.hasCustomAvatar && p.avatarKey === k ? 'active' : ''}" data-av="${k}" title="${info.label}">
                    ${Scene.avatarSVG(k, null, 52)}
                  </button>
                `).join('')}
                <label class="btn btn-soft btn-xs" style="cursor:pointer;">
                  ${icon('upload')} Upload face
                  <input type="file" accept="image/*" id="avatar-upload-inp" style="display:none;" />
                </label>
                ${p.hasCustomAvatar ? `<button class="btn btn-danger btn-xs" id="avatar-clear-btn">Clear photo</button>` : ''}
              </div>
            </div>
            <button class="btn btn-glass btn-sm" id="rerun-wizard-btn" style="align-self:flex-start;">${icon('wand')} Launch Setup Wizard</button>
          </section>

          <!-- Typography & 17 Colour Themes + Custom Color Studio -->
          <section class="glass-card reveal reveal-2" style="display:flex;flex-direction:column;gap:16px;">
            <div>
              <h2 class="section-title" style="margin-bottom:8px;">Fonts & Typography</h2>
              <div class="font-pick-grid">
                ${FONT_PAIRS.map((fp) => `
                  <button type="button" class="font-pick-tile ${(s.fontPair || 'olivia') === fp.id ? 'active' : ''}" data-font-pick="${fp.id}">
                    <span class="fp-sample" data-fp-preview="${fp.id}">${escapeHTML(fp.sample)}</span>
                    <span class="fp-name">${escapeHTML(fp.name)}</span>
                    <span class="muted" style="font-size:10px;">${escapeHTML(fp.desc)}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <div style="border-top:1px solid var(--glass-border-subtle);padding-top:14px;">
              <h2 class="section-title" style="margin-bottom:10px;">${THEMES.length} Colour themes</h2>
              <div class="theme-grid">
                ${THEMES.map((t) => `
                  <button class="theme-tile ${!s.useCustomBg && s.theme === t.id ? 'active' : ''}" data-theme-pick="${t.id}">
                    <div class="theme-preview" style="background:${t.grad};"></div>
                    <div>
                      <div style="font-size:12px;font-weight:700;">${t.name}</div>
                      <div class="muted" style="font-size:10px;">${t.desc}</div>
                    </div>
                  </button>
                `).join('')}
              </div>
            </div>

            <div style="border-top:1px solid var(--glass-border-subtle);padding-top:14px;display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-size:13px;font-weight:700;">Custom Color Studio</div>
                  <div class="muted" style="font-size:11px;">Pick your exact accent, canvas, card & ink colours</div>
                </div>
                <label class="switch"><input type="checkbox" id="set-custom-colors" ${s.useCustomColors ? 'checked' : ''} /><span class="switch-track"></span></label>
              </div>
              <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;">
                <label class="field" style="gap:4px;"><span style="font-size:10px;font-weight:700;color:var(--text-muted);">Accent</span><input class="input" type="color" id="set-col-accent" value="${s.customAccent || '#5e318d'}" style="height:36px;padding:3px;" /></label>
                <label class="field" style="gap:4px;"><span style="font-size:10px;font-weight:700;color:var(--text-muted);">Canvas</span><input class="input" type="color" id="set-col-bg" value="${s.customBgCanvas || '#fbf8f3'}" style="height:36px;padding:3px;" /></label>
                <label class="field" style="gap:4px;"><span style="font-size:10px;font-weight:700;color:var(--text-muted);">Cards</span><input class="input" type="color" id="set-col-card" value="${s.customCardBg || '#ffffff'}" style="height:36px;padding:3px;" /></label>
                <label class="field" style="gap:4px;"><span style="font-size:10px;font-weight:700;color:var(--text-muted);">Ink</span><input class="input" type="color" id="set-col-text" value="${s.customTextColor || '#1c1029'}" style="height:36px;padding:3px;" /></label>
              </div>
              ${s.useCustomColors ? `<button class="btn btn-glass btn-xs" id="reset-custom-colors" style="align-self:flex-start;">Reset to theme colours</button>` : ''}
            </div>
            <div style="border-top:1px solid var(--glass-border-subtle);padding-top:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span style="font-size:12.5px;font-weight:800;">Custom 2-colour gradient</span>
                <label class="switch"><input type="checkbox" id="set-custom-bg" ${s.useCustomBg ? 'checked' : ''} /><span class="switch-track"></span></label>
              </div>
              <div class="form-row">
                <input class="input" type="color" id="set-c1" value="${s.customBg1 || '#dfe6ff'}" style="height:40px;padding:4px;" />
                <input class="input" type="color" id="set-c2" value="${s.customBg2 || '#f6d8f2'}" style="height:40px;padding:4px;" />
              </div>
            </div>

            <div style="border-top:1px solid var(--glass-border-subtle);padding-top:12px;display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-size:12.5px;font-weight:800;">Custom background image</span>
                <div style="display:flex;gap:6px;align-items:center;">
                  <label class="btn btn-primary btn-xs" style="cursor:pointer;">
                    ${icon('image')} ${s.hasCustomBgImage ? 'Change image' : 'Upload image'}
                    <input type="file" accept="image/*" id="bg-image-upload-inp" style="display:none;" />
                  </label>
                  ${s.hasCustomBgImage ? `<button class="btn btn-danger btn-xs" id="bg-image-remove-btn">Remove</button>` : ''}
                </div>
              </div>
              ${s.hasCustomBgImage && App.customBgImageUrl ? `
                <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
                  <img src="${App.customBgImageUrl}" alt="Wallpaper preview" style="width:78px;height:48px;object-fit:cover;border-radius:10px;border:1px solid var(--glass-border);flex-shrink:0;" />
                  <div style="flex:1;min-width:160px;display:flex;flex-direction:column;gap:6px;">
                    <label style="font-size:11px;font-weight:700;display:flex;justify-content:space-between;color:var(--text-secondary);">
                      <span>Blur</span><span class="mono-num" id="bg-blur-val">${s.customBgBlur ?? 6}px</span>
                    </label>
                    <input class="range-slider" type="range" min="0" max="24" value="${s.customBgBlur ?? 6}" id="set-bg-blur" />
                    <label style="font-size:11px;font-weight:700;display:flex;justify-content:space-between;color:var(--text-secondary);">
                      <span>Soft veil (readability)</span><span class="mono-num" id="bg-dim-val">${s.customBgDim ?? 18}%</span>
                    </label>
                    <input class="range-slider" type="range" min="0" max="65" value="${s.customBgDim ?? 18}" id="set-bg-dim" />
                  </div>
                </div>
              ` : `<div class="muted" style="font-size:11.5px;">Upload any photo from your phone or PC to use as your frosted planner wallpaper (saved in IndexedDB).</div>`}
            </div>
          </section>

          <!-- Scene, Weather, Sound & Layout -->
          <section class="glass-card reveal reveal-3">
            <h2 class="section-title" style="margin-bottom:8px;">Scene, sound & feel</h2>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Mountain time-of-day</div><div class="muted" style="font-size:11px;">Auto follows your live clock</div></div>
              <select class="select" id="set-scene" style="width:140px;">
                ${['auto', 'dawn', 'morning', 'afternoon', 'sunset', 'night'].map((sc) => `<option value="${sc}" ${s.scene === sc ? 'selected' : ''}>${sc.charAt(0).toUpperCase() + sc.slice(1)}</option>`).join('')}
              </select>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">4 Seasons mountain</div><div class="muted" style="font-size:11px;">Winter snow, Spring sakura, Autumn leaves</div></div>
              <select class="select" id="set-season" style="width:140px;">
                ${[['auto', 'Auto (month)'], ['winter', '❄️ Winter'], ['spring', '🌸 Spring'], ['summer', '☀️ Summer'], ['autumn', '🍁 Autumn']].map(([k, l]) => `<option value="${k}" ${(s.season || 'auto') === k ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Climbing pet companion</div><div class="muted" style="font-size:11px;">Unlock more pets by leveling up!</div></div>
              <select class="select" id="set-pet" style="width:140px;">
                <option value="auto" ${(s.pet || 'auto') === 'auto' ? 'selected' : ''}>Auto-best</option>
                ${Object.entries(Scene.PETS).map(([k, info]) => `<option value="${k}" ${s.pet === k ? 'selected' : ''}>${info.emoji} ${info.label} (Lv${info.unlockLevel})</option>`).join('')}
              </select>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Gentle reminders</div><div class="muted" style="font-size:11px;">Habit & water browser check-in</div></div>
              <div style="display:flex;gap:6px;align-items:center;">
                <select class="select" id="set-rem-hrs" style="width:74px;">
                  ${[1, 2, 3, 4].map((h) => `<option value="${h}" ${(s.reminderHours || 2) === h ? 'selected' : ''}>${h}h</option>`).join('')}
                </select>
                <label class="switch"><input type="checkbox" id="set-rem" ${s.remindersEnabled ? 'checked' : ''} /><span class="switch-track"></span></label>
              </div>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Ambient weather overlay</div><div class="muted" style="font-size:11px;">Subtle particles across glass</div></div>
              <select class="select" id="set-weather" style="width:140px;">
                ${[['none', 'Clear sky'], ['snow', 'Soft snow'], ['sakura', 'Sakura petals'], ['rain', 'Gentle rain'], ['fireflies', 'Fireflies']].map(([k, l]) => `<option value="${k}" ${s.weather === k ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Task check-up pop-up</div><div class="muted" style="font-size:11px;">Celebratory check-in when you complete a task or habit</div></div>
              <label class="switch"><input type="checkbox" id="set-checkup" ${s.taskCheckupPopup !== false ? 'checked' : ''} /><span class="switch-track"></span></label>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Sound effects</div><div class="muted" style="font-size:11px;">Chimes, water plop & coin clinks</div></div>
              <label class="switch"><input type="checkbox" id="set-sound" ${s.soundEnabled ? 'checked' : ''} /><span class="switch-track"></span></label>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Effects volume</div></div>
              <input class="range-slider" type="range" min="0" max="100" value="${Math.round((s.soundVolume || 0.65) * 100)}" id="set-vol" style="max-width:140px;" />
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Compact sidebar</div></div>
              <label class="switch"><input type="checkbox" id="set-compact" ${s.sidebarCompact ? 'checked' : ''} /><span class="switch-track"></span></label>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Reduced motion</div></div>
              <label class="switch"><input type="checkbox" id="set-motion" ${s.reducedMotion ? 'checked' : ''} /><span class="switch-track"></span></label>
            </div>
            <div class="setting-row">
              <div><div style="font-size:13px;font-weight:700;">Currency & week start</div></div>
              <div style="display:flex;gap:6px;">
                <select class="select" id="set-curr" style="width:82px;">${Object.keys(CURRENCIES).map((c) => `<option ${s.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
                <select class="select" id="set-week" style="width:82px;"><option value="mon" ${s.weekStart === 'mon' ? 'selected' : ''}>Mon</option><option value="sun" ${s.weekStart === 'sun' ? 'selected' : ''}>Sun</option></select>
              </div>
            </div>
          </section>

          <!-- Daily Targets & Data Backup -->
          <section class="glass-card reveal reveal-4" style="display:flex;flex-direction:column;gap:14px;">
            <h2 class="section-title">Targets & data backup</h2>
            <div class="form-row">
              <div class="field"><label>Water goal (glasses)</label><input class="input" type="number" id="set-wg" value="${s.waterGoal || 8}" min="1" max="20" /></div>
              <div class="field"><label>Sleep goal (hours)</label><input class="input" type="number" step="0.5" id="set-slg" value="${s.sleepGoal || 8}" min="4" max="12" /></div>
              <div class="field"><label>Steps goal</label><input class="input" type="number" step="500" id="set-stg" value="${s.stepsGoal || 8000}" min="1000" /></div>
              <div class="field"><label>Workouts / week</label><input class="input" type="number" id="set-wkg" value="${s.workoutGoal || 3}" min="1" max="14" /></div>
            </div>

            <div style="border-top:1px solid var(--glass-border-subtle);padding-top:14px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:12.5px;font-weight:800;">Save & portability</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button class="btn btn-primary btn-xs" id="export-json-btn">${icon('download')} Export JSON backup</button>
                <label class="btn btn-glass btn-xs" style="cursor:pointer;">
                  ${icon('upload')} Import backup
                  <input type="file" accept=".json,application/json" id="import-json-inp" style="display:none;" />
                </label>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
                <button class="btn btn-glass btn-xs" id="print-pdf-btn">Print / Save PDF</button>
                ${window.BloomPWA && window.BloomPWA.canInstall() ? `<button class="btn btn-primary btn-xs" id="install-pwa-btn">${icon('download')} Install App (PWA)</button>` : ''}
                <button class="btn btn-danger btn-xs" id="fresh-start-btn">Clear all data & start fresh</button>
              </div>
              <div class="muted" style="font-size:11px;line-height:1.5;">
                Shortcuts: <strong>Ctrl+K</strong> Search everything · <strong>Q</strong> Quick capture · <strong>Z</strong> Zen mode · <strong>P</strong> Privacy blur · <strong>Alt+1–6</strong> Switch pages
              </div>
            </div>
          </section>
        </div>

        <!-- Interactive 3D Companion Studio! -->
        <section class="glass-card reveal reveal-3">
          <div class="section-header">
            <div>
              <h2 class="section-title">🐾 3D Companion Studio</h2>
              <div class="section-sub">Drag to spin 360° · tap to pet! Reacts live to habits, water, focus & night</div>
            </div>
            <label style="display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;">
              <span>Show floating buddy</span>
              <label class="switch"><input type="checkbox" id="set-3d-show" ${s.show3DPet !== false ? 'checked' : ''} /><span class="switch-track"></span></label>
            </label>
          </div>
          <div class="settings-grid" style="align-items:center;">
            <div class="pet3d-studio-box">
              <canvas id="settings-pet3d-canvas"></canvas>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div class="field">
                <label>3D Character</label>
                <div class="chip-wrap">
                  ${Object.entries(Pet3D.SPECIES).map(([k, info]) =>
                    `<button class="chip chip-btn ${(s.pet3dSpecies || 'cat') === k ? 'active' : ''}" data-p3sp="${k}">${info.emoji} ${info.label}</button>`
                  ).join('')}
                </div>
              </div>
              <div class="field">
                <label>Coat colour</label>
                <div class="swatch-row">
                  ${Object.entries(Pet3D.COATS).map(([k, info]) =>
                    `<button type="button" class="swatch-dot ${(s.pet3dCoat || 'cream') === k ? 'active' : ''}" data-p3coat="${k}" style="background:${info.main};" title="${info.name}"></button>`
                  ).join('')}
                </div>
              </div>
              <div class="field">
                <label>Accessory</label>
                <div class="chip-wrap">
                  ${Object.entries(Pet3D.ACCESSORIES).map(([k, info]) =>
                    `<button class="chip chip-btn ${(s.pet3dAcc || 'crown') === k ? 'active' : ''}" data-p3acc="${k}">${info.label}</button>`
                  ).join('')}
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Sidebar Page Visibility Customizer -->
        <section class="glass-card reveal reveal-4">
          <div class="section-header">
            <div>
              <h2 class="section-title">Customize sidebar</h2>
              <div class="section-sub">Hide pages you don’t use so your planner stays minimal & calm (data stays safe)</div>
            </div>
          </div>
          <div class="chip-wrap">
            ${App.NAV_ITEMS.filter((i) => i.id !== 'today' && i.id !== 'settings').map((i) => {
              const hidden = (s.hiddenPages || []).includes(i.id);
              return `<button class="chip chip-btn ${!hidden ? 'active' : ''}" data-sb-toggle="${i.id}">${!hidden ? '✓ ' : '+ '}${escapeHTML(i.label)}</button>`;
            }).join('')}
          </div>
        </section>

        <!-- Privacy Blur & Optional 4-Digit PIN Lock -->
        <section class="glass-card reveal reveal-4">
          <div class="section-header">
            <div>
              <h2 class="section-title">🔒 Privacy & PIN Lock</h2>
              <div class="section-sub">Blur sensitive ₹ amounts & journal notes, or protect opening with a 4-digit PIN</div>
            </div>
          </div>
          <div class="setting-row">
            <div><div style="font-size:13px;font-weight:700;">Privacy blur mode (shortcut: P)</div><div class="muted" style="font-size:11px;">Blurs money & journal text until you hover or tap</div></div>
            <label class="switch"><input type="checkbox" id="set-privacy" ${s.privacyMode ? 'checked' : ''} /><span class="switch-track"></span></label>
          </div>
          <div class="setting-row" style="flex-wrap:wrap;">
            <div>
              <div style="font-size:13px;font-weight:700;">4-digit App Lock PIN</div>
              <div class="muted" style="font-size:11px;">${s.lockPin ? 'PIN lock is ACTIVE ✓' : 'No PIN set'}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <input class="input" type="password" inputmode="numeric" maxlength="4" id="set-pin-inp" placeholder="4 digits" style="width:104px;padding:7px 10px;font-size:13px;" />
              <button class="btn btn-primary btn-xs" id="set-pin-save">Set PIN</button>
              ${s.lockPin ? `<button class="btn btn-danger btn-xs" id="set-pin-clear">Remove</button>` : ''}
            </div>
          </div>
        </section>

        <!-- Optional Cloud Sync (Supabase: Phone <-> Laptop live sync!) -->
        <section class="glass-card reveal reveal-4">
          <div class="section-header">
            <div>
              <h2 class="section-title">☁️ Cloud Sync (Phone ↔ Laptop via Supabase)</h2>
              <div class="section-sub">Optional free cloud backup & multi-device sync for your Vercel deployment</div>
            </div>
            <span class="tiny-tag">${window.CloudSync && CloudSync.isSignedIn() ? 'Connected ✓' : 'Local only'}</span>
          </div>
          ${(() => {
            const cfg = window.CloudSync ? CloudSync.getConfig() : { url: '', anonKey: '', autoSync: true };
            const sess = window.CloudSync ? CloudSync.getSession() : null;
            return `
              <div class="form-row">
                <div class="field"><label>Supabase Project URL</label><input class="input" id="cs-url" value="${escapeHTML(cfg.url || '')}" placeholder="https://xyz.supabase.co" /></div>
                <div class="field"><label>Supabase Anon Public Key</label><input class="input" id="cs-key" type="password" value="${escapeHTML(cfg.anonKey || '')}" placeholder="eyJhbGciOi..." /></div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px;">
                <button class="btn btn-glass btn-xs" id="cs-save-cfg">Save connection</button>
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;cursor:pointer;">
                  <input type="checkbox" id="cs-auto" ${cfg.autoSync !== false ? 'checked' : ''} /> Auto-sync on save
                </label>
                <button class="btn btn-soft btn-xs" id="cs-copy-sql" style="margin-left:auto;">Copy 1-time SQL setup</button>
              </div>
              ${sess && sess.user ? `
                <div class="glass-sub" style="padding:12px 14px;margin-top:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                  <span style="font-size:12.5px;font-weight:700;">Signed in as ${escapeHTML(sess.user.email || 'user')}</span>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button class="btn btn-primary btn-xs" id="cs-push">Push to Cloud</button>
                    <button class="btn btn-glass btn-xs" id="cs-pull">Pull from Cloud</button>
                    <button class="btn btn-danger btn-xs" id="cs-logout">Sign out</button>
                  </div>
                </div>
              ` : `
                <div class="form-row" style="margin-top:12px;">
                  <input class="input" id="cs-email" type="email" placeholder="Email address" />
                  <input class="input" id="cs-pass" type="password" placeholder="Password (min 6 chars)" />
                </div>
                <div style="display:flex;gap:8px;margin-top:10px;">
                  <button class="btn btn-primary btn-xs" id="cs-signin">Sign in</button>
                  <button class="btn btn-glass btn-xs" id="cs-signup">Create account</button>
                </div>
              `}
            `;
          })()}
        </section>

        <!-- Badges Gallery -->
        <section class="glass-card reveal reveal-4">
          <div class="section-header">
            <div>
              <h2 class="section-title">Trophies & Rewards Vault</h2>
              <div class="section-sub">Keep climbing to unlock all ${BADGES.length} keepsake trophies & claim Bloom Coin treats</div>
            </div>
            <button class="btn btn-primary btn-xs" id="settings-open-rewards">${icon('gift')} Open Rewards Vault</button>
          </div>
          <div class="badges-grid">
            ${BADGES.map((b) => {
              const has = unlocked.has(b.id);
              return `
                <div class="badge-tile ${has ? 'unlocked' : 'locked'}">
                  <div class="badge-emoji">${b.emoji}</div>
                  <div class="badge-name">${b.name}</div>
                  <div class="badge-desc">${b.desc}</div>
                  <span class="tiny-tag" style="margin-top:4px;">${has ? 'Unlocked ✓' : 'Locked'}</span>
                </div>`;
            }).join('')}
          </div>
        </section>
      </div>
    `;

    // Profile
    container.querySelector('#set-name').addEventListener('input', (e) => { p.name = e.target.value || 'Friend'; App.save(); });
    container.querySelector('#set-word').addEventListener('input', (e) => { p.word = e.target.value || 'Bloom'; App.applyAppearance(); App.save(); });
    container.querySelectorAll('[data-av]').forEach((b) => {
      b.addEventListener('click', () => {
        p.avatarKey = b.dataset.av;
        p.hasCustomAvatar = false;
        App.avatarPhotoUrl = null;
        AudioFX.sfx.tick(1);
        App.save(); render(container);
      });
    });
    container.querySelector('#avatar-upload-inp').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const compressed = await Storage.compressImage(f, 360, 0.85);
        await Storage.saveMedia('avatar_photo', compressed);
        App.avatarPhotoUrl = compressed;
        p.hasCustomAvatar = true;
        AudioFX.sfx.celebrate();
        App.save(); render(container);
        App.toast('Your face is now on the mountain! 🏔️');
      } catch (err) {
        App.toast('Could not process that image.');
      }
    });
    const clrAv = container.querySelector('#avatar-clear-btn');
    if (clrAv) clrAv.addEventListener('click', async () => {
      await Storage.deleteMedia('avatar_photo');
      App.avatarPhotoUrl = null;
      p.hasCustomAvatar = false;
      App.save(); render(container);
    });
    container.querySelector('#rerun-wizard-btn').addEventListener('click', () => App.openSetupWizard());

    // Fonts & Custom Color Studio
    container.querySelectorAll('[data-font-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        s.fontPair = b.dataset.fontPick;
        AudioFX.sfx.click();
        App.applyAppearance(); App.save(); render(container);
      });
    });
    const setCC = container.querySelector('#set-custom-colors');
    if (setCC) setCC.addEventListener('change', (e) => {
      s.useCustomColors = e.target.checked;
      App.applyAppearance(); App.save(); render(container);
    });
    [['#set-col-accent', 'customAccent'], ['#set-col-bg', 'customBgCanvas'], ['#set-col-card', 'customCardBg'], ['#set-col-text', 'customTextColor']].forEach(([sel, key]) => {
      const inp = container.querySelector(sel);
      if (inp) inp.addEventListener('input', (e) => {
        s[key] = e.target.value;
        s.useCustomColors = true;
        App.applyAppearance(); App.save();
      });
    });
    const resetCC = container.querySelector('#reset-custom-colors');
    if (resetCC) resetCC.addEventListener('click', () => {
      s.useCustomColors = false;
      App.applyAppearance(); App.save(); render(container);
    });
    const openRwBtn = container.querySelector('#settings-open-rewards');
    if (openRwBtn) openRwBtn.addEventListener('click', () => window.Rewards && Rewards.openRewardsModal('shop'));

    // Themes & custom gradient
    container.querySelectorAll('[data-theme-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        s.theme = b.dataset.themePick;
        s.useCustomBg = false;
        s.useCustomColors = false;
        AudioFX.sfx.click();
        App.applyAppearance(); App.save(); render(container);
      });
    });
    container.querySelector('#set-custom-bg').addEventListener('change', (e) => {
      s.useCustomBg = e.target.checked;
      App.applyAppearance(); App.save(); render(container);
    });
    container.querySelector('#set-c1').addEventListener('input', (e) => {
      s.customBg1 = e.target.value; s.useCustomBg = true; App.applyAppearance(); App.save();
    });
    container.querySelector('#set-c2').addEventListener('input', (e) => {
      s.customBg2 = e.target.value; s.useCustomBg = true; App.applyAppearance(); App.save();
    });

    // Custom Background Wallpaper Upload (stored safely in IndexedDB!)
    const bgUp = container.querySelector('#bg-image-upload-inp');
    if (bgUp) {
      bgUp.addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const compressed = await Storage.compressImage(f, 1600, 0.84);
          await Storage.saveMedia('custom_bg_image', compressed);
          App.customBgImageUrl = compressed;
          s.hasCustomBgImage = true;
          AudioFX.sfx.celebrate();
          App.applyAppearance();
          App.save(true);
          render(container);
          App.toast('Custom wallpaper applied! ✨');
        } catch (err) {
          App.toast('Could not process that image.');
        }
      });
    }
    const bgRm = container.querySelector('#bg-image-remove-btn');
    if (bgRm) {
      bgRm.addEventListener('click', async () => {
        await Storage.deleteMedia('custom_bg_image');
        App.customBgImageUrl = null;
        s.hasCustomBgImage = false;
        App.applyAppearance();
        App.save(true);
        render(container);
        App.toast('Wallpaper removed');
      });
    }
    const bgBlur = container.querySelector('#set-bg-blur');
    if (bgBlur) {
      bgBlur.addEventListener('input', (e) => {
        s.customBgBlur = Number(e.target.value);
        const lbl = container.querySelector('#bg-blur-val');
        if (lbl) lbl.textContent = `${s.customBgBlur}px`;
        App.applyAppearance();
        App.save();
      });
    }
    const bgDim = container.querySelector('#set-bg-dim');
    if (bgDim) {
      bgDim.addEventListener('input', (e) => {
        s.customBgDim = Number(e.target.value);
        const lbl = container.querySelector('#bg-dim-val');
        if (lbl) lbl.textContent = `${s.customBgDim}%`;
        App.applyAppearance();
        App.save();
      });
    }

    // Scene, season, pet, reminders, weather, sound, toggles
    container.querySelector('#set-scene').addEventListener('change', (e) => { s.scene = e.target.value; App.save(); render(container); });
    container.querySelector('#set-season').addEventListener('change', (e) => { s.season = e.target.value; App.save(); render(container); });
    container.querySelector('#set-pet').addEventListener('change', (e) => { s.pet = e.target.value; App.save(); render(container); });
    container.querySelector('#set-rem-hrs').addEventListener('change', (e) => {
      s.reminderHours = Number(e.target.value) || 2;
      if (window.BloomReminders) window.BloomReminders.restart();
      App.save();
    });
    container.querySelector('#set-rem').addEventListener('change', async (e) => {
      if (e.target.checked && 'Notification' in window && Notification.permission !== 'granted') {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          e.target.checked = false;
          App.toast('Enable notifications in browser settings first');
          return;
        }
      }
      s.remindersEnabled = e.target.checked;
      if (window.BloomReminders) window.BloomReminders.restart();
      App.save();
      App.toast(s.remindersEnabled ? `Gentle reminders on (every ${s.reminderHours || 2}h)` : 'Reminders paused');
    });
    container.querySelector('#set-weather').addEventListener('change', (e) => { s.weather = e.target.value; Effects.setWeather(s.weather); App.save(); });
    const setCu = container.querySelector('#set-checkup');
    if (setCu) setCu.addEventListener('change', (e) => { s.taskCheckupPopup = e.target.checked; App.save(); });
    container.querySelector('#set-sound').addEventListener('change', (e) => { s.soundEnabled = e.target.checked; if (s.soundEnabled) AudioFX.sfx.tick(2); App.save(); });
    container.querySelector('#set-vol').addEventListener('input', (e) => { s.soundVolume = Number(e.target.value) / 100; App.save(); });
    container.querySelector('#set-compact').addEventListener('change', (e) => { s.sidebarCompact = e.target.checked; App.applyAppearance(); App.save(); });
    container.querySelector('#set-motion').addEventListener('change', (e) => { s.reducedMotion = e.target.checked; App.applyAppearance(); App.save(); });
    container.querySelector('#set-curr').addEventListener('change', (e) => { s.currency = e.target.value; App.save(); });
    container.querySelector('#set-week').addEventListener('change', (e) => { s.weekStart = e.target.value; App.save(); });

    // Targets
    container.querySelector('#set-wg').addEventListener('change', (e) => { s.waterGoal = Math.max(1, Number(e.target.value) || 8); App.save(); });
    container.querySelector('#set-slg').addEventListener('change', (e) => { s.sleepGoal = Math.max(4, Number(e.target.value) || 8); App.save(); });
    container.querySelector('#set-stg').addEventListener('change', (e) => { s.stepsGoal = Math.max(500, Number(e.target.value) || 8000); App.save(); });
    container.querySelector('#set-wkg').addEventListener('change', (e) => { s.workoutGoal = Math.max(1, Number(e.target.value) || 3); App.save(); });

    // Backup Export / Import
    container.querySelector('#export-json-btn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(App.state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `bloom-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      App.toast('Backup downloaded! 💾');
    });
    container.querySelector('#import-json-inp').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const parsed = JSON.parse(r.result);
          if (!parsed || !parsed.habits) throw new Error('Invalid backup');
          App.state = Object.assign(createDefaultState(), parsed);
          App.applyAppearance(); App.save(true); render(container);
          App.toast('Backup restored successfully ✨');
        } catch (err) {
          App.toast('Invalid JSON backup file.');
        }
      };
      r.readAsText(f);
    });
    const printBtn = container.querySelector('#print-pdf-btn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    const installBtn = container.querySelector('#install-pwa-btn');
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        const ok = await window.BloomPWA.install();
        if (ok) App.toast('Bloom 2027 installed! 🎉');
        render(container);
      });
    }

    // 3D Companion Studio live canvas + selectors
    const p3Canvas = container.querySelector('#settings-pet3d-canvas');
    if (p3Canvas && window.Pet3D) {
      Pet3D.mountCanvas(p3Canvas);
    }
    const p3Show = container.querySelector('#set-3d-show');
    if (p3Show) p3Show.addEventListener('change', (e) => {
      s.show3DPet = e.target.checked;
      if (window.Pet3D) Pet3D.syncDockVisibility();
      App.save();
    });
    container.querySelectorAll('[data-p3sp]').forEach((b) => {
      b.addEventListener('click', () => {
        s.pet3dSpecies = b.dataset.p3sp;
        if (window.Pet3D) { Pet3D.syncDockVisibility(); Pet3D.react('pet'); }
        App.save(); render(container);
      });
    });
    container.querySelectorAll('[data-p3coat]').forEach((b) => {
      b.addEventListener('click', () => {
        s.pet3dCoat = b.dataset.p3coat;
        App.save(); render(container);
      });
    });
    container.querySelectorAll('[data-p3acc]').forEach((b) => {
      b.addEventListener('click', () => {
        s.pet3dAcc = b.dataset.p3acc;
        App.save(); render(container);
      });
    });

    // Sidebar Page Visibility Customizer
    container.querySelectorAll('[data-sb-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.sbToggle;
        if (!Array.isArray(s.hiddenPages)) s.hiddenPages = [];
        if (s.hiddenPages.includes(id)) s.hiddenPages = s.hiddenPages.filter((x) => x !== id);
        else s.hiddenPages.push(id);
        AudioFX.sfx.click();
        App.save();
        if (App.rebuildNav) App.rebuildNav();
        render(container);
      });
    });

    // Privacy Blur & 4-Digit PIN Lock
    const setPriv = container.querySelector('#set-privacy');
    if (setPriv) setPriv.addEventListener('change', (e) => {
      s.privacyMode = e.target.checked;
      if (window.Features) Features.applyPrivacy();
      App.save();
    });
    const setPinSave = container.querySelector('#set-pin-save');
    if (setPinSave) setPinSave.addEventListener('click', () => {
      const val = container.querySelector('#set-pin-inp').value.trim();
      if (!/^\d{4}$/.test(val)) return App.toast('Please enter exactly 4 digits');
      s.lockPin = val;
      sessionStorage.setItem('bloom2027_unlocked', '1');
      App.save(); render(container);
      App.toast('4-digit PIN lock enabled 🔒');
    });
    const setPinClr = container.querySelector('#set-pin-clear');
    if (setPinClr) setPinClr.addEventListener('click', () => {
      s.lockPin = '';
      App.save(); render(container);
      App.toast('PIN lock removed');
    });

    // Supabase Cloud Sync bindings
    const csSave = container.querySelector('#cs-save-cfg');
    if (csSave && window.CloudSync) {
      csSave.addEventListener('click', () => {
        CloudSync.saveConfig({
          url: container.querySelector('#cs-url').value,
          anonKey: container.querySelector('#cs-key').value,
          autoSync: container.querySelector('#cs-auto').checked
        });
        App.toast('Cloud settings saved');
      });
      container.querySelector('#cs-auto').addEventListener('change', (e) => {
        const c = CloudSync.getConfig(); c.autoSync = e.target.checked; CloudSync.saveConfig(c);
      });
      container.querySelector('#cs-copy-sql').addEventListener('click', () => {
        navigator.clipboard.writeText(CloudSync.SQL_SCHEMA).then(
          () => App.toast('SQL schema copied! Paste in Supabase SQL Editor'),
          () => App.openModal({ title: 'Supabase SQL Schema', bodyHTML: `<pre style="font-size:11px;white-space:pre-wrap;">${escapeHTML(CloudSync.SQL_SCHEMA)}</pre>`, footerHTML: `<button class="btn btn-primary" onclick="App.closeModal()">Close</button>` })
        );
      });
      const signInBtn = container.querySelector('#cs-signin');
      const signUpBtn = container.querySelector('#cs-signup');
      if (signInBtn) signInBtn.addEventListener('click', async () => {
        CloudSync.saveConfig({ url: container.querySelector('#cs-url').value, anonKey: container.querySelector('#cs-key').value, autoSync: container.querySelector('#cs-auto').checked });
        try {
          await CloudSync.signIn(container.querySelector('#cs-email').value.trim(), container.querySelector('#cs-pass').value);
          App.toast('Signed in to Cloud Sync ☁️');
          render(container);
        } catch (err) { App.toast(err.message); }
      });
      if (signUpBtn) signUpBtn.addEventListener('click', async () => {
        CloudSync.saveConfig({ url: container.querySelector('#cs-url').value, anonKey: container.querySelector('#cs-key').value, autoSync: container.querySelector('#cs-auto').checked });
        try {
          await CloudSync.signUp(container.querySelector('#cs-email').value.trim(), container.querySelector('#cs-pass').value);
          App.toast('Account created! Check email if confirmation is enabled.');
          render(container);
        } catch (err) { App.toast(err.message); }
      });
      const pushBtn = container.querySelector('#cs-push');
      const pullBtn = container.querySelector('#cs-pull');
      const logoutBtn = container.querySelector('#cs-logout');
      if (pushBtn) pushBtn.addEventListener('click', async () => {
        try { await CloudSync.pushNow(); App.toast('Pushed to cloud ✓'); } catch (err) { App.toast(err.message); }
      });
      if (pullBtn) pullBtn.addEventListener('click', async () => {
        try {
          const r = await CloudSync.pullNow();
          App.toast(r.empty ? 'No cloud backup yet — click Push first!' : 'Pulled latest from cloud ✓');
        } catch (err) { App.toast(err.message); }
      });
      if (logoutBtn) logoutBtn.addEventListener('click', () => {
        CloudSync.signOut(); App.toast('Signed out of Cloud Sync'); render(container);
      });
    }

    container.querySelector('#fresh-start-btn').addEventListener('click', () => {
      if (!confirm('Clear all saved data and start completely fresh?')) return;
      App.state = createFreshState({ name: p.name, word: p.word, currency: s.currency, theme: s.theme });
      App.avatarPhotoUrl = null;
      App.applyAppearance(); App.save(true); render(container);
      App.toast('Fresh blank 2027 planner ready!');
    });
  }

  App.registerPage('settings', { render });
})();
