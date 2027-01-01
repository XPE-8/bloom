/* ==========================================================================
   Bloom 2027 — App Bootstrapper, Navigation Chrome & Keyboard Shortcuts
   ========================================================================== */
(function () {
  function updateYearMeta() {
    const el = document.getElementById('brand-year-meta');
    if (!el) return;
    const now = new Date();
    if (now.getFullYear() === 2027) {
      const start = new Date(2027, 0, 1);
      const dayNum = Math.floor((now - start) / 86400000) + 1;
      el.textContent = `DAY ${dayNum} OF 365`;
    } else if (now.getFullYear() < 2027) {
      const days = Math.max(1, Math.ceil((new Date(2027, 0, 1) - now) / 86400000));
      el.textContent = `${days}D TO 2027`;
    } else {
      el.textContent = 'ARCHIVE';
    }
  }

  const PRIMARY_NAV_IDS = new Set(['today', 'diary', 'calendar', 'focus', 'study', 'goals', 'health', 'finances', 'pet', 'settings']);
  let moreSpacesOpen = false;

  function buildNavChrome() {
    const hidden = new Set((App.state && App.state.settings && App.state.settings.hiddenPages) || []);
    const visibleItems = App.NAV_ITEMS.filter((item) => item.id === 'today' || item.id === 'settings' || !hidden.has(item.id));
    const coreItems = visibleItems.filter((i) => PRIMARY_NAV_IDS.has(i.id) && i.id !== 'settings');
    const secondaryItems = visibleItems.filter((i) => !PRIMARY_NAV_IDS.has(i.id));
    const settingsItem = visibleItems.find((i) => i.id === 'settings');
    if (secondaryItems.some((i) => i.id === App.activePage)) {
      moreSpacesOpen = true;
    }

    const nav = document.getElementById('sidebar-nav');
    const renderItem = (item) => `
      <button class="nav-item ${App.activePage === item.id ? 'active' : ''}" data-nav="${item.id}" title="${item.label}">
        ${icon(item.icon)}
        <span class="nav-label">${item.label}</span>
      </button>`;

    const dailyItems = coreItems.filter((i) => i.group === 'Daily' || i.group === 'Flow');
    const lifeItems = coreItems.filter((i) => i.group === 'Growth' || i.group === 'Life');

    nav.innerHTML = `
      <div class="nav-section-label">Daily</div>
      ${dailyItems.map(renderItem).join('')}
      <div class="nav-section-label">Life</div>
      ${lifeItems.map(renderItem).join('')}
      ${secondaryItems.length ? `
        <div class="sidebar-more-wrap">
          <button class="sidebar-more-btn ${moreSpacesOpen ? 'open' : ''}" id="sidebar-more-toggle" type="button">
            ${icon('chevronDown')}
            <span>More spaces (${secondaryItems.length})</span>
          </button>
          <div class="sidebar-more-list ${moreSpacesOpen ? 'open' : ''}" id="sidebar-more-list">
            ${secondaryItems.map(renderItem).join('')}
          </div>
        </div>
      ` : ''}
      ${settingsItem ? `<div style="margin-top:auto;padding-top:8px;">${renderItem(settingsItem)}</div>` : ''}
    `;
    updateYearMeta();

    // Static chrome icons (Clean monochrome SVG icons — zero cartoon emojis!)
    document.getElementById('sidebar-collapse-btn').innerHTML = icon('panelLeft');
    document.querySelector('.search-icon-slot').innerHTML = icon('search');
    document.getElementById('mobile-palette-btn').innerHTML = icon('search');
    document.getElementById('close-more-btn').innerHTML = icon('x');
    document.getElementById('modal-close-btn').innerHTML = icon('x');
    document.querySelector('.palette-search-icon').innerHTML = icon('search');
    const privBtn = document.getElementById('sidebar-privacy-btn');
    const zenBtn = document.getElementById('sidebar-zen-btn');
    const capBtn = document.getElementById('sidebar-capture-btn');
    const themeBtn = document.getElementById('sidebar-theme-btn');
    if (privBtn) privBtn.innerHTML = icon(App.state && App.state.settings && App.state.settings.privacyMode ? 'eyeOff' : 'eye');
    if (zenBtn) zenBtn.innerHTML = icon('moon');
    if (capBtn) capBtn.innerHTML = icon('zap');
    if (themeBtn) themeBtn.innerHTML = icon('palette');

    // Mobile Bottom Bar (4 primary + More)
    const mobBar = document.getElementById('mobile-bottom-nav');
    const primaryMob = ['today', 'diary', 'pet', 'calendar'];
    mobBar.innerHTML = primaryMob.map((id) => {
      const item = App.NAV_ITEMS.find((x) => x.id === id);
      return `<button class="mobile-nav-btn ${App.activePage === id ? 'active' : ''}" data-nav="${id}">${icon(item.icon)}<span>${item.label}</span></button>`;
    }).join('') + `<button class="mobile-nav-btn" id="mobile-more-btn">${icon('menu')}<span>More</span></button>`;

    // Mobile More Drawer (respects hiddenPages!)
    const moreGrid = document.getElementById('mobile-more-grid');
    moreGrid.innerHTML = visibleItems.map((item) => `
      <button class="more-tile ${App.activePage === item.id ? 'active' : ''}" data-nav="${item.id}">
        ${icon(item.icon)}
        <span>${item.label}</span>
      </button>
    `).join('');

    // Bind nav clicks
    nav.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => App.navigate(el.getAttribute('data-nav'))));
    const moreTog = document.getElementById('sidebar-more-toggle');
    if (moreTog) {
      moreTog.addEventListener('click', () => {
        moreSpacesOpen = !moreSpacesOpen;
        moreTog.classList.toggle('open', moreSpacesOpen);
        const list = document.getElementById('sidebar-more-list');
        if (list) list.classList.toggle('open', moreSpacesOpen);
      });
    }
    mobBar.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => App.navigate(el.getAttribute('data-nav'))));
    moreGrid.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => App.navigate(el.getAttribute('data-nav'))));
    const moreBtn = document.getElementById('mobile-more-btn');
    if (moreBtn) moreBtn.addEventListener('click', () => App.openMoreDrawer());
  }

  function bindChromeOnce() {
    document.querySelectorAll('.sidebar-brand [data-nav], .mobile-topbar [data-nav]').forEach((el) => {
      el.addEventListener('click', () => App.navigate(el.getAttribute('data-nav')));
    });
    const lvlCard = document.querySelector('.sidebar-level-card');
    if (lvlCard) {
      lvlCard.removeAttribute('data-nav');
      lvlCard.title = 'Open Rewards Vault, Daily Chest & Trophies';
      lvlCard.addEventListener('click', () => {
        if (window.Rewards) Rewards.openRewardsModal('shop');
        else App.navigate('settings');
      });
    }
    document.getElementById('close-more-btn').addEventListener('click', () => App.closeMoreDrawer());
    document.getElementById('mobile-more-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'mobile-more-backdrop') App.closeMoreDrawer();
    });
    document.getElementById('sidebar-collapse-btn').addEventListener('click', () => {
      App.state.settings.sidebarCompact = !App.state.settings.sidebarCompact;
      App.applyAppearance();
      App.save();
    });
  }

  function bindGlobalEvents() {
    document.getElementById('open-palette-btn').addEventListener('click', () => App.openPalette());
    document.getElementById('mobile-palette-btn').addEventListener('click', () => App.openPalette());
    const privBtn = document.getElementById('sidebar-privacy-btn');
    if (privBtn) privBtn.addEventListener('click', () => window.Features && Features.togglePrivacy());
    const zenBtn = document.getElementById('sidebar-zen-btn');
    if (zenBtn) zenBtn.addEventListener('click', () => window.Features && Features.openZenMode());
    const capBtn = document.getElementById('sidebar-capture-btn');
    if (capBtn) capBtn.addEventListener('click', () => window.Features && Features.toggleQuickCapture());
    const themeBtn = document.getElementById('sidebar-theme-btn');
    if (themeBtn) themeBtn.addEventListener('click', () => App.cycleTheme());
    document.getElementById('modal-close-btn').addEventListener('click', () => App.closeModal());
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') App.closeModal();
    });
    document.getElementById('palette-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'palette-backdrop') App.closePalette();
    });

    const pInp = document.getElementById('palette-input');
    pInp.addEventListener('input', () => {
      App.paletteIdx = 0;
      App.renderPaletteResults(pInp.value);
    });
    pInp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        App.paletteIdx = Math.min(App.paletteMatches.length - 1, App.paletteIdx + 1);
        App.renderPaletteResults(pInp.value);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        App.paletteIdx = Math.max(0, App.paletteIdx - 1);
        App.renderPaletteResults(pInp.value);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = App.paletteMatches[App.paletteIdx];
        if (chosen) { App.closePalette(); chosen.run(); }
      }
    });

    document.addEventListener('keydown', (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement && document.activeElement.tagName) || '');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        App.openPalette();
      } else if (e.key === 'Escape') {
        App.closeModal();
        App.closePalette();
        App.closeMoreDrawer();
        if (window.Rewards) Rewards.closeCheckup();
        if (window.Features) Features.closeQuickCapture();
        if (window.__closeZenMode) window.__closeZenMode();
      } else if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'p' && window.Features) Features.togglePrivacy();
        if (k === 'z' && window.Features) Features.openZenMode();
        if (k === 'q' && window.Features) { e.preventDefault(); Features.toggleQuickCapture(); }
      } else if (e.altKey && !typing) {
        const map = { '1': 'today', '2': 'diary', '3': 'pet', '4': 'calendar', '5': 'notes', '6': 'goals' };
        if (map[e.key]) { e.preventDefault(); App.navigate(map[e.key]); }
      }
    });

    // Subtle GPU-only top scroll progress hairline
    const bar = document.getElementById('scroll-progress-line');
    if (bar) {
      let ticking = false;
      window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          bar.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / max))})`;
          ticking = false;
        });
      }, { passive: true });
    }
  }

  /* Live Clock + Automatic 12:00 AM Midnight Day Rollover Watcher!
     Preserves ALL past dates in history, resets daily checks automatically
     for the brand-new day (habits unchecked, water=0, steps=0, fresh day!). */
  let lastLiveDate = window.BloomData.dateKey();

  function checkMidnightRollover() {
    const nowKey = window.BloomData.dateKey();
    if (nowKey !== lastLiveDate) {
      const prevKey = lastLiveDate;
      lastLiveDate = nowKey;
      App.state.lastActiveDate = nowKey;
      // If user was on the previous live day, smoothly advance to the brand new day!
      if (App.selectedDate === prevKey) {
        App.selectedDate = nowKey;
      }
      App.save(true);
      if (App.activePage === 'today' || App.activePage === 'health' || App.activePage === 'calendar' || App.activePage === 'year') {
        App.renderPage();
      }
      App.updateSidebarStats();
      App.toast(`New day started (${nowKey})! Yesterday is saved in history ✨`);
    }
  }

  function startClock() {
    const tick = () => {
      const el = document.getElementById('live-clock');
      if (el) {
        const d = new Date();
        el.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      }
      const cd = document.getElementById('midnight-countdown');
      if (cd && App.timeUntilMidnight) {
        cd.textContent = `Resets in ${App.timeUntilMidnight()}`;
      }
      checkMidnightRollover();
    };
    setInterval(tick, 10000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) tick();
    });
    window.addEventListener('focus', tick);
  }

  /* PWA Service Worker, Install Prompt & Gentle Browser Reminders */
  window.BloomPWA = {
    deferredPrompt: null,
    canInstall() { return Boolean(this.deferredPrompt); },
    async install() {
      if (!this.deferredPrompt) return false;
      this.deferredPrompt.prompt();
      const res = await this.deferredPrompt.userChoice;
      this.deferredPrompt = null;
      return res && res.outcome === 'accepted';
    }
  };

  function setupPWA() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      window.BloomPWA.deferredPrompt = e;
      if (App.activePage === 'settings') App.renderPage();
    });
    if ('serviceWorker' in navigator && /^https?:$/i.test(window.location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('SW registration skipped:', err);
      });
    }
  }

  let reminderTimer = null;
  function startReminders() {
    clearInterval(reminderTimer);
    reminderTimer = setInterval(() => {
      const s = App.state && App.state.settings;
      if (!s || !s.remindersEnabled) return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const hs = App.getDayHabitStats(window.BloomData.dateKey());
      const h = App.getHealth(window.BloomData.dateKey());
      const left = hs.total - hs.done;
      const body = left > 0
        ? `${left} habit${left === 1 ? '' : 's'} left today · ${h.water}/${s.waterGoal || 8} glasses of water 💧`
        : `All habits done! Keep hydrating (${h.water}/${s.waterGoal || 8} glasses) 🏔️`;
      try { new Notification('Bloom 2027 · Gentle check-in', { body }); } catch (e) {}
    }, Math.max(15, ((App.state && App.state.settings && App.state.settings.reminderHours) || 2) * 60) * 60000);
  }
  window.BloomReminders = { restart: startReminders };

  async function boot() {
    App.initState();
    await App.loadAvatarMedia();
    buildNavChrome();
    bindChromeOnce();
    bindGlobalEvents();
    App.rebuildNav = buildNavChrome;
    App.updateSidebarStats();
    setupPWA();
    startReminders();

    // Update rollover if app was closed overnight!
    const liveKey = window.BloomData.dateKey();
    if (App.state.lastActiveDate && App.state.lastActiveDate !== liveKey) {
      App.state.lastActiveDate = liveKey;
      App.save(true);
    }

    // Handle Spotify OAuth PKCE redirect callback before rendering!
    if (window.SpotifyAuth && window.SpotifyAuth.handleCallback) {
      await window.SpotifyAuth.handleCallback();
    }

    const hashPage = (window.location.hash || '').replace('#', '');
    App.activePage = App.pages[hashPage] ? hashPage : 'today';
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-nav') === App.activePage);
    });
    App.renderPage();
    startClock();
    if (window.Features) {
      Features.applyPrivacy();
      Features.mountFAB();
      Features.showPinLockIfEnabled();
    }
    if (window.Pet3D) Pet3D.mountDock();
    if (window.MotionFX) {
      MotionFX.initMicroInteractions();
      MotionFX.initScrollSky();
    }

    // Show clean welcome setup once on first fresh launch (skippable!)
    if (!App.state.profile.onboarded) {
      setTimeout(() => App.openSetupWizard(true), 220);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
