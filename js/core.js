/* ==========================================================================
   Bloom 2027 — App Core: State, Save Engine, XP/Streaks/Badges,
   Toasts, Modals, Command Palette (Ctrl+K) & Onboarding Setup Wizard
   ========================================================================== */
(function () {
  const { dateKey, addDays, levelFromXP, escapeHTML, createDefaultState, createFreshState, THEMES, CURRENCIES, BADGES } = window.BloomData;

  const NAV_ITEMS = [
    { id: 'today', label: 'Today', icon: 'sun', group: 'Daily' },
    { id: 'diary', label: 'Diary', icon: 'book', group: 'Daily' },
    { id: 'pet', label: 'My Cat', icon: 'heart', group: 'Daily' },
    { id: 'calendar', label: 'Calendar', icon: 'calendar', group: 'Daily' },
    { id: 'focus', label: 'Focus', icon: 'timer', group: 'Flow' },
    { id: 'study', label: 'Study space', icon: 'book', group: 'Flow' },
    { id: 'spotify', label: 'Spotify', icon: 'volume', group: 'Flow' },
    { id: 'notes', label: 'Notes', icon: 'edit', group: 'Flow' },
    { id: 'health', label: 'Health', icon: 'droplet', group: 'Growth' },
    { id: 'goals', label: 'Goals', icon: 'mountain', group: 'Growth' },
    { id: 'library', label: 'Library', icon: 'award', group: 'Growth' },
    { id: 'finances', label: 'Finances', icon: 'wallet', group: 'Life' },
    { id: 'travel', label: 'Travel', icon: 'compass', group: 'Life' },
    { id: 'people', label: 'People', icon: 'sparkles', group: 'Life' },
    { id: 'content', label: 'Content', icon: 'video', group: 'Life' },
    { id: 'vision', label: 'Vision board', icon: 'layoutGrid', group: 'Space' },
    { id: 'year', label: 'Year in dots', icon: 'dots', group: 'Space' },
    { id: 'reset', label: 'Review', icon: 'refresh', group: 'Space' },
    { id: 'settings', label: 'Settings', icon: 'settings', group: 'Space' }
  ];

  const App = {
    state: null,
    activePage: 'today',
    selectedDate: dateKey(),
    avatarPhotoUrl: null,
    customBgImageUrl: null,
    pages: {},
    saveTimer: null,
    paletteIdx: 0,
    paletteMatches: [],

    registerPage(id, handler) {
      this.pages[id] = handler;
    },

    initState() {
      const def = createDefaultState();
      const saved = Storage.loadState();
      this.state = saved ? Object.assign({}, def, saved) : def;
      this.state.settings = Object.assign({}, def.settings, (saved && saved.settings) || {});
      this.state.profile = Object.assign({}, def.profile, (saved && saved.profile) || {});
      if (!this.state.schedules) this.state.schedules = {};
      if (!this.state.restDays) this.state.restDays = {};
      if (!this.state.recurringTodos) this.state.recurringTodos = [];
      if (!this.state.recurringLogs) this.state.recurringLogs = {};
      if (!this.state.weeklyReviews) this.state.weeklyReviews = {};
      if (!this.state.diaryEntries) this.state.diaryEntries = [];
      if (!this.state.spotify) this.state.spotify = { activeUrl: '', favorites: [], clientId: '', motivationUrl: '', motivationLabel: '' };
      if (this.state.spotify.motivationUrl === undefined) this.state.spotify.motivationUrl = '';
      if (this.state.spotify.motivationLabel === undefined) this.state.spotify.motivationLabel = '';
      if (this.state.coins === undefined) this.state.coins = 0;
      if (!this.state.rewards && window.BloomData.DEFAULT_REWARD_SHOP) {
        this.state.rewards = { shop: window.BloomData.DEFAULT_REWARD_SHOP.map((r) => ({ ...r })), redeemed: [], lastChestDate: '', chestsClaimed: 0 };
      }
      if (!Array.isArray(this.state.checkups)) this.state.checkups = [];
      if (!this.state.petLife) this.state.petLife = def.petLife;
      if (this.state.petLife.goldenTreats === undefined) this.state.petLife.goldenTreats = 0;
      if (!this.state.petLife.ownedProps) this.state.petLife.ownedProps = [];
      if (!this.state.petLife.activeProps) this.state.petLife.activeProps = {};
      if (!this.state.timeCapsules) this.state.timeCapsules = [];
      if (!this.state.libraryItems) this.state.libraryItems = [];
      if (!this.state.notes) this.state.notes = [];
      if (!this.state.trips) this.state.trips = [];
      if (!this.state.people) this.state.people = [];
      if (!this.state.study) this.state.study = { subjects: [], playlists: [], tasks: [], sessions: [], notes: {} };
      if (!Array.isArray(this.state.settings.hiddenPages)) this.state.settings.hiddenPages = [];
      // Gently migrate old 'bloom' default only if user explicitly wants or keep user's choice
      this.applyAppearance();
    },

    async loadAvatarMedia() {
      if (this.state.profile.hasCustomAvatar) {
        this.avatarPhotoUrl = await Storage.getMedia('avatar_photo');
      } else {
        this.avatarPhotoUrl = null;
      }
      if (this.state.settings.hasCustomBgImage) {
        this.customBgImageUrl = await Storage.getMedia('custom_bg_image');
      } else {
        this.customBgImageUrl = null;
      }
      this.applyAppearance();
    },

    applyAppearance() {
      const s = this.state.settings;
      const root = document.documentElement;
      root.setAttribute('data-theme', s.theme || 'olivia-cream');
      root.setAttribute('data-font', s.fontPair || 'olivia');
      root.setAttribute('data-reduced-motion', s.reducedMotion ? 'true' : 'false');

      // Custom Color Studio overrides (live user-picked brand colours!)
      const customVars = ['--accent', '--accent-grad', '--accent-soft', '--bg-1', '--bg-2', '--bg-3', '--glass-bg', '--glass-bg-strong', '--text-primary'];
      if (s.useCustomColors) {
        if (s.customAccent) {
          root.style.setProperty('--accent', s.customAccent);
          root.style.setProperty('--accent-grad', s.customAccent);
          root.style.setProperty('--accent-soft', `${s.customAccent}1a`);
        }
        if (s.customBgCanvas) {
          root.style.setProperty('--bg-1', s.customBgCanvas);
          root.style.setProperty('--bg-2', s.customBgCanvas);
          root.style.setProperty('--bg-3', s.customBgCanvas);
        }
        if (s.customCardBg) {
          root.style.setProperty('--glass-bg', s.customCardBg);
          root.style.setProperty('--glass-bg-strong', s.customCardBg);
        }
        if (s.customTextColor) {
          root.style.setProperty('--text-primary', s.customTextColor);
        }
      } else {
        customVars.forEach((v) => root.style.removeProperty(v));
      }

      // Custom Background Photo (IndexedDB) + Custom 2-color gradient override!
      const bgEl = document.querySelector('.ambient-bg');
      const orbs = bgEl ? bgEl.querySelectorAll('.ambient-orb') : [];
      if (bgEl) {
        let photoLayer = bgEl.querySelector('#custom-bg-photo');
        let veilLayer = bgEl.querySelector('#custom-bg-veil');
        if (s.hasCustomBgImage && this.customBgImageUrl) {
          if (!photoLayer) {
            photoLayer = document.createElement('div');
            photoLayer.id = 'custom-bg-photo';
            bgEl.insertBefore(photoLayer, bgEl.firstChild);
          }
          if (!veilLayer) {
            veilLayer = document.createElement('div');
            veilLayer.id = 'custom-bg-veil';
            photoLayer.insertAdjacentElement('afterend', veilLayer);
          }
          const blurPx = Number(s.customBgBlur ?? 6);
          const dimPct = Math.max(0, Math.min(75, Number(s.customBgDim ?? 18))) / 100;
          const isDark = s.theme === 'aurora';
          photoLayer.style.backgroundImage = `url("${this.customBgImageUrl}")`;
          photoLayer.style.filter = blurPx > 0 ? `blur(${blurPx}px)` : 'none';
          photoLayer.style.display = 'block';
          veilLayer.style.background = isDark
            ? `rgba(12, 15, 28, ${Math.min(0.85, dimPct + 0.16)})`
            : `rgba(255, 252, 248, ${dimPct})`;
          veilLayer.style.display = 'block';
          orbs.forEach((o) => { o.style.opacity = '0'; });
          document.body.style.background = '';
          bgEl.style.background = '';
        } else {
          if (photoLayer) photoLayer.style.display = 'none';
          if (veilLayer) veilLayer.style.display = 'none';
          orbs.forEach((o) => { o.style.opacity = '1'; });
          if (s.useCustomBg && s.customBg1 && s.customBg2) {
            const grad = `linear-gradient(135deg, ${s.customBg1} 0%, ${s.customBg2} 100%)`;
            document.body.style.background = grad;
            bgEl.style.background = grad;
          } else {
            document.body.style.background = '';
            bgEl.style.background = '';
          }
        }
      }

      const shell = document.getElementById('app-shell');
      if (shell) shell.classList.toggle('sidebar-compact', Boolean(s.sidebarCompact));

      const word = (this.state.profile.word || 'BLOOM').toUpperCase();
      const sw = document.getElementById('sidebar-word');
      const mw = document.getElementById('mobile-word');
      if (sw) sw.textContent = word;
      if (mw) mw.textContent = word;

      if (window.Effects) Effects.setWeather(s.weather || 'none');
      if (window.MotionFX) MotionFX.applySkyProgress(MotionFX.getProgress());
    },

    save(immediate = false) {
      const dot = document.querySelector('.save-dot');
      const txt = document.querySelector('.save-text');
      if (dot) dot.classList.add('saving');
      if (txt) txt.textContent = 'Saving...';

      const commit = () => {
        const ok = Storage.saveState(this.state);
        if (dot) dot.classList.remove('saving');
        if (txt) {
          txt.textContent = ok
            ? (window.CloudSync && CloudSync.isSignedIn() ? 'Syncing cloud...' : 'Saved locally')
            : 'Storage full';
        }
        this.updateSidebarStats();
        if (ok && window.CloudSync) CloudSync.schedulePush();
      };

      clearTimeout(this.saveTimer);
      if (immediate) commit();
      else this.saveTimer = setTimeout(commit, 220);
    },

    /* Quick 1-click Theme Cycler */
    cycleTheme() {
      const idx = THEMES.findIndex((t) => t.id === this.state.settings.theme);
      const next = THEMES[(idx + 1) % THEMES.length];
      this.state.settings.theme = next.id;
      this.state.settings.useCustomBg = false;
      this.applyAppearance();
      this.save();
      this.toast(`Theme: ${next.name}`);
      if (this.activePage === 'settings') this.renderPage();
    },

    /* 30-Second Evening "Wrap Up My Day" Ritual */
    openWrapUpModal() {
      const dKey = this.selectedDate || dateKey();
      const tomorrowKey = addDays(dKey, 1);
      const hs = this.getDayHabitStats(dKey);
      const todos = this.state.todos[dKey] || [];
      const undone = todos.filter((t) => !t.done);
      const health = this.getHealth(dKey);
      const moodEntry = this.state.moods[dKey] || { mood: null, highlight: '' };
      let chosenMood = moodEntry.mood || 'good';

      this.openModal({
        title: 'Wrap up your day',
        bodyHTML: `
          <div class="wrap-stat-row">
            <div class="wrap-stat-tile"><div class="val">${hs.done}/${hs.total}</div><div class="lbl">Habits</div></div>
            <div class="wrap-stat-tile"><div class="val">${todos.length - undone.length}/${todos.length}</div><div class="lbl">Tasks</div></div>
            <div class="wrap-stat-tile"><div class="val">${health.water}/${this.state.settings.waterGoal || 8}</div><div class="lbl">Water</div></div>
          </div>
          <div class="field">
            <label>How did today feel overall?</label>
            <div class="mood-row" style="margin-bottom:0;">
              ${window.BloomData.MOODS.map((m) => `
                <button type="button" class="mood-btn ${chosenMood === m.id ? 'active' : ''}" data-wumood="${m.id}" style="--mood-color:${m.color};padding:9px 4px;">
                  <span class="mood-orb">${m.emoji}</span>
                  <span>${m.label}</span>
                </button>
              `).join('')}
            </div>
          </div>
          <div class="field">
            <label>One line you’re proud of today</label>
            <input class="input" id="wu-win" value="${escapeHTML(moodEntry.highlight || '')}" placeholder="A small win, calm moment, or kindness..." />
          </div>
          ${undone.length ? `
            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="wu-carry" checked />
              Copy ${undone.length} unfinished task${undone.length === 1 ? '' : 's'} to ${tomorrowKey}
            </label>
          ` : ''}
        `,
        footerHTML: `
          <button class="btn btn-glass" id="wu-cancel">Not yet</button>
          <button class="btn btn-primary" id="wu-seal">Seal today & rest</button>
        `,
        onMount: (b, f) => {
          b.querySelectorAll('[data-wumood]').forEach((mb) => mb.addEventListener('click', () => {
            chosenMood = mb.dataset.wumood;
            b.querySelectorAll('[data-wumood]').forEach((x) => x.classList.remove('active'));
            mb.classList.add('active');
          }));
          f.querySelector('#wu-cancel').addEventListener('click', () => this.closeModal());
          f.querySelector('#wu-seal').addEventListener('click', () => {
            if (!this.state.moods[dKey]) this.state.moods[dKey] = { mood: chosenMood, energy: 3, highlight: '' };
            this.state.moods[dKey].mood = chosenMood;
            const win = b.querySelector('#wu-win').value.trim();
            if (win) this.state.moods[dKey].highlight = win;
            const carry = b.querySelector('#wu-carry');
            if (carry && carry.checked) this.copyUnfinishedTodos(dKey, tomorrowKey);
            this.addXP(25, null, 'Day sealed');
            if (this.rewardPet) this.rewardPet('Wrapped up the day calmly', { growth: 6, bond: 8 });
            if (window.Pet3D) Pet3D.react('sleep');
            AudioFX.sfx.celebrate();
            Effects.burstConfetti();
            this.save(true);
            this.closeModal();
            this.renderPage();
            this.toast('Today is sealed. Sleep well.');
          });
        }
      });
    },

    /* Quick Actions in Palette */
    money(amount, digits = 0) {
      const sym = CURRENCIES[this.state.settings.currency] || '$';
      const n = Number(amount || 0);
      const abs = Math.abs(n).toLocaleString(undefined, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
      });
      return `${n < 0 ? '-' : ''}${sym}${abs}`;
    },

    /* Habit Frequency & Rest Day Freeze Helpers */
    isHabitScheduled(h, k = this.selectedDate) {
      const freq = h.freq || 'daily';
      if (freq === 'daily' || freq === '3x' || freq === '5x') return true;
      const dow = window.BloomData.parseKey(k).getDay(); // 0=Sun..6=Sat
      if (freq === 'weekdays') return dow >= 1 && dow <= 5;
      if (freq === 'weekends') return dow === 0 || dow === 6;
      return true;
    },
    isRestDay(k = this.selectedDate) {
      return Boolean(this.state.restDays && this.state.restDays[k]);
    },
    getRecurringForDate(k = this.selectedDate) {
      const dt = window.BloomData.parseKey(k);
      const dow = dt.getDay();
      const dom = dt.getDate();
      return (this.state.recurringTodos || []).filter((r) => {
        if (r.rule === 'daily') return true;
        if (r.rule === 'weekdays') return dow >= 1 && dow <= 5;
        if (r.rule === 'weekly') return dow === (r.dayOfWeek !== undefined ? r.dayOfWeek : 0);
        if (r.rule === 'monthly') return dom === (r.dayOfMonth !== undefined ? r.dayOfMonth : 1);
        return false;
      });
    },

    /* Habit & Streak Calculations */
    getDayHabits(k = this.selectedDate) {
      return this.state.habitLogs[k] || {};
    },
    getDayHabitStats(k = this.selectedDate) {
      const scheduled = this.state.habits.filter((h) => this.isHabitScheduled(h, k));
      const total = scheduled.length;
      const logs = this.getDayHabits(k);
      const done = scheduled.filter((h) => logs[h.id]).length;
      return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
    },
    getHabitStreak(habitId, fromKey = dateKey()) {
      const h = this.state.habits.find((x) => x.id === habitId);
      let streak = 0;
      let cursor = fromKey;
      const isDoneOrSkip = (k) => {
        if (this.state.habitLogs[k] && this.state.habitLogs[k][habitId]) return 'done';
        if (this.isRestDay(k)) return 'skip';
        if (h && !this.isHabitScheduled(h, k)) return 'skip';
        return 'miss';
      };
      if (isDoneOrSkip(cursor) === 'miss') cursor = addDays(cursor, -1);
      for (let i = 0; i < 400; i++) {
        const st = isDoneOrSkip(cursor);
        if (st === 'done') { streak++; cursor = addDays(cursor, -1); }
        else if (st === 'skip') { cursor = addDays(cursor, -1); }
        else break;
      }
      return streak;
    },
    getGlobalStreak() {
      let streak = 0;
      let cursor = dateKey();
      const hasAny = (k) => {
        const l = this.state.habitLogs[k];
        return l && Object.values(l).some(Boolean);
      };
      if (!hasAny(cursor) && !this.isRestDay(cursor)) cursor = addDays(cursor, -1);
      for (let i = 0; i < 400; i++) {
        if (hasAny(cursor)) { streak++; cursor = addDays(cursor, -1); }
        else if (this.isRestDay(cursor)) { cursor = addDays(cursor, -1); }
        else break;
      }
      return streak;
    },
    /* Summit Trophy Shelf: every date with 100% habits completed */
    getSummitDays() {
      const habits = this.state.habits || [];
      if (!habits.length) return [];
      return Object.keys(this.state.habitLogs || {})
        .filter((k) => habits.every((h) => Boolean(this.state.habitLogs[k] && this.state.habitLogs[k][h.id])))
        .sort((a, b) => b.localeCompare(a));
    },

    /* Per-Habit Smart Insights (Mon-Sun hit counts, best streak, completion %) */
    getHabitInsights(habitId) {
      const logs = this.state.habitLogs || {};
      const dayKeys = Object.keys(logs).sort();
      const dowTotals = [0, 0, 0, 0, 0, 0, 0]; // 0=Sun..6=Sat
      const dowHits = [0, 0, 0, 0, 0, 0, 0];
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      let totalHits = 0, bestStreak = 0, cur = 0;

      dayKeys.forEach((k) => {
        const dt = window.BloomData.parseKey(k);
        const dow = dt.getDay();
        dowTotals[dow]++;
        if (logs[k] && logs[k][habitId]) {
          dowHits[dow]++;
          totalHits++;
          cur++;
          if (cur > bestStreak) bestStreak = cur;
        } else {
          cur = 0;
        }
      });

      const pct = dayKeys.length ? Math.round((totalHits / dayKeys.length) * 100) : 0;
      const rates = dowHits.map((h, i) => ({ day: names[i], rate: dowTotals[i] ? h / dowTotals[i] : -1, hits: h, total: dowTotals[i] }));
      const valid = rates.filter((r) => r.rate >= 0);
      const bestDay = valid.length ? valid.reduce((a, b) => (b.rate > a.rate ? b : a)) : null;
      const weakDay = valid.length > 1 ? valid.reduce((a, b) => (b.rate < a.rate ? b : a)) : null;
      return { totalHits, totalDays: dayKeys.length, pct, bestStreak, streak: this.getHabitStreak(habitId), rates, bestDay, weakDay };
    },

    getHealth(k = this.selectedDate) {
      if (!this.state.healthLogs[k]) {
        this.state.healthLogs[k] = {
          water: 0,
          sleep: 0,
          steps: 0,
          meals: { breakfast: '', lunch: '', dinner: '', snack: '' }
        };
      }
      return this.state.healthLogs[k];
    },

    /* Time until next 12:00 AM midnight rollover */
    timeUntilMidnight() {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
      const diff = Math.max(0, next - now);
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      return `${h}h ${String(m).padStart(2, '0')}m`;
    },

    /* Copy unfinished to-dos from a previous day into today (never deletes history!) */
    copyUnfinishedTodos(fromKey, toKey = dateKey()) {
      const prev = (this.state.todos[fromKey] || []).filter((t) => !t.done);
      if (!prev.length) return 0;
      if (!this.state.todos[toKey]) this.state.todos[toKey] = [];
      const existingTexts = new Set(this.state.todos[toKey].map((t) => t.text.toLowerCase()));
      let added = 0;
      prev.forEach((t) => {
        if (!existingTexts.has(t.text.toLowerCase())) {
          this.state.todos[toKey].push({
            id: window.BloomData.uid('t'),
            text: t.text,
            done: false,
            priority: t.priority || 'med',
            tag: t.tag || '',
            estimate: t.estimate || ''
          });
          added++;
        }
      });
      if (added > 0) this.save();
      return added;
    },

    /* Give Mochi a small life-sync gift from real planner progress! */
    rewardPet(reason, opts = {}) {
      const pl = this.state.petLife;
      if (!pl) return;
      if (opts.goldenTreat) {
        pl.goldenTreats = (pl.goldenTreats || 0) + 1;
        this.toast(`🐟 ${pl.name} earned a Golden Fish Treat! Visit My Cat to feed her`);
      }
      if (opts.growth) pl.growthXp = (pl.growthXp || 0) + opts.growth;
      if (opts.bond) pl.bond = Math.min(100, (pl.bond || 0) + opts.bond);
      if (reason && pl.log) {
        pl.log.unshift({ id: window.BloomData.uid('pl'), date: dateKey(), text: reason });
        pl.log = pl.log.slice(0, 30);
      }
    },

    /* Gamification: XP, Level Up & Badges */
    addXP(amount, sourceEl = null, label = '') {
      const before = levelFromXP(this.state.xp || 0).level;
      this.state.xp = Math.max(0, (this.state.xp || 0) + amount);
      const after = levelFromXP(this.state.xp).level;
      if (amount > 0 && sourceEl && window.Effects) {
        Effects.floatXP(`+${amount} XP${label ? ' · ' + label : ''}`, sourceEl);
      }
      if (after > before) {
        setTimeout(() => {
          AudioFX.sfx.levelUp();
          Effects.burstConfetti(window.innerWidth / 2, window.innerHeight * 0.25, 130);
          this.toast(`Level ${after} unlocked! Keep climbing 🏔️`);
        }, 180);
      }
      this.checkBadges();
      this.updateSidebarStats();
    },

    unlockBadge(id) {
      if (!this.state.unlockedBadges) this.state.unlockedBadges = [];
      if (this.state.unlockedBadges.includes(id)) return;
      this.state.unlockedBadges.push(id);
      const b = BADGES.find((x) => x.id === id);
      if (b) {
        if (b.coins && window.Rewards) Rewards.addCoins(b.coins);
        this.toast(`Trophy unlocked: ${b.emoji} ${b.name}${b.coins ? ` (+${b.coins} coins)` : ''}`);
      }
    },

    checkBadges() {
      const s = this.state;
      const anyDone = Object.values(s.habitLogs || {}).some((d) => Object.values(d).some(Boolean));
      if (anyDone) this.unlockBadge('first_step');
      const totalDoneTodos = Object.values(s.todos || {}).reduce((acc, list) => acc + (list || []).filter((t) => t.done).length, 0);
      if (totalDoneTodos >= 1) this.unlockBadge('first_todo');
      if (totalDoneTodos >= 10) this.unlockBadge('task_10');
      if (totalDoneTodos >= 50) this.unlockBadge('task_50');
      const todayStats = this.getDayHabitStats(dateKey());
      if (todayStats.total > 0 && todayStats.done === todayStats.total) this.unlockBadge('perfect_day');
      const gs = this.getGlobalStreak();
      if (gs >= 7) this.unlockBadge('streak_7');
      if (gs >= 30) this.unlockBadge('streak_30');
      const hToday = this.getHealth(dateKey());
      if (hToday.water >= (s.settings.waterGoal || 8)) this.unlockBadge('hydrated');
      if ((s.savingsJars || []).some((j) => j.goal > 0 && j.saved / j.goal >= 0.25)) this.unlockBadge('saver');
      if ((s.savingsJars || []).some((j) => j.goal > 0 && j.saved >= j.goal)) this.unlockBadge('jar_full');
      const totalFocus = (s.focusSessions || []).reduce((acc, f) => acc + (f.minutes || 0), 0);
      if (totalFocus >= 60) this.unlockBadge('focus_pro');
      const chaptersDone = (s.study && s.study.tasks ? s.study.tasks.filter((t) => t.done).length : 0);
      if (chaptersDone >= 5) this.unlockBadge('chapter_5');
      if ((s.contentItems || []).some((c) => c.status === 'published')) this.unlockBadge('creator');
      const jCount = Object.values(s.journals || {}).filter((j) => (j.morning || j.evening || j.wins || '').trim().length > 0).length;
      if (jCount >= 3) this.unlockBadge('journaler');
      if ((s.diaryEntries || []).length >= 3) this.unlockBadge('diary_3');
      if ((s.visionItems || []).length >= 3) this.unlockBadge('vision_pin');
      const mCount = Object.values(s.moods || {}).filter((m) => m && m.mood).length;
      if (mCount >= 7) this.unlockBadge('mood_7');
      if ((s.checkups || []).length >= 10) this.unlockBadge('checkup_10');
      if (s.rewards && (s.rewards.chestsClaimed || 0) >= 3) this.unlockBadge('chest_3');
    },

    updateSidebarStats() {
      const lv = levelFromXP(this.state.xp || 0);
      const lvlEl = document.getElementById('sidebar-level-label');
      const xpEl = document.getElementById('sidebar-xp-label');
      const fillEl = document.getElementById('sidebar-xp-fill');
      const msEl = document.getElementById('mobile-streak-text');
      const coins = this.state.coins || 0;
      if (lvlEl) lvlEl.textContent = `Lv ${lv.level} · ${coins}c`;
      if (xpEl) xpEl.textContent = `${(this.state.xp || 0).toLocaleString()} XP`;
      if (fillEl) fillEl.style.width = `${lv.pct}%`;
      if (msEl) msEl.textContent = `${this.getGlobalStreak()}d`;
    },

    /* Navigation */
    navigate(pageId) {
      if (!this.pages[pageId]) pageId = 'today';
      if (this.activePage === 'vision' && pageId !== 'vision' && this.pages.vision && this.pages.vision.lock) {
        this.pages.vision.lock();
      }
      this.activePage = pageId;
      AudioFX.sfx.click();
      document.querySelectorAll('[data-nav]').forEach((el) => {
        el.classList.toggle('active', el.getAttribute('data-nav') === pageId);
      });
      this.closeMoreDrawer();
      this.renderPage();
      // Make the 3D glass cat walk playfully on every tab switch!
      if (window.Pet3D && Pet3D.onTabSwitch) Pet3D.onTabSwitch(pageId);
      const main = document.getElementById('main-content');
      if (main) main.scrollTop = 0;
      window.scrollTo(0, 0);
      if (this.rebuildNav) this.rebuildNav();
      try { window.location.hash = pageId; } catch (e) {}
    },

    renderPage() {
      const vp = document.getElementById('page-viewport');
      if (!vp) return;
      // Clean re-trigger fade animation
      vp.style.animation = 'none';
      void vp.offsetWidth;
      vp.style.animation = '';
      const mod = this.pages[this.activePage];
      if (mod && typeof mod.render === 'function') {
        mod.render(vp);
      }
      if (window.Pet3D) Pet3D.syncDockVisibility();
      if (window.SpotifyMini) SpotifyMini.sync();
      if (window.MotionFX) {
        MotionFX.animateEntrance(vp);
        MotionFX.initScrollSky();
      }
    },

    /* Toast Notifications */
    toast(message) {
      const stack = document.getElementById('toast-stack');
      if (!stack) return;
      const t = document.createElement('div');
      t.className = 'toast';
      t.textContent = message;
      stack.appendChild(t);
      setTimeout(() => {
        t.classList.add('out');
        setTimeout(() => t.remove(), 260);
      }, 2800);
    },

    /* Reusable Glass Modal */
    openModal({ title, bodyHTML, footerHTML = '', onMount }) {
      const bd = document.getElementById('modal-backdrop');
      document.getElementById('modal-title').textContent = title;
      const body = document.getElementById('modal-body');
      const footer = document.getElementById('modal-footer');
      body.innerHTML = bodyHTML;
      footer.innerHTML = footerHTML;
      bd.classList.remove('hidden');
      if (typeof onMount === 'function') onMount(body, footer);
      setTimeout(() => {
        const first = body.querySelector('input, textarea, select');
        if (first) first.focus();
      }, 60);
    },

    closeModal() {
      document.getElementById('modal-backdrop').classList.add('hidden');
    },

    /* Mobile More Drawer */
    openMoreDrawer() {
      document.getElementById('mobile-more-backdrop').classList.remove('hidden');
    },
    closeMoreDrawer() {
      document.getElementById('mobile-more-backdrop').classList.add('hidden');
    },

    /* Command Palette (Ctrl+K) */
    buildPaletteItems(q = '') {
      const ql = q.trim().toLowerCase();
      const items = [];
      NAV_ITEMS.forEach((n) => {
        items.push({ group: 'Pages', label: n.label, hint: 'Jump', icon: n.icon, run: () => this.navigate(n.id) });
      });
      items.push(
        { group: 'Quick Actions', label: 'Add a to-do for today', hint: 'Action', icon: 'plus', run: () => { this.navigate('today'); setTimeout(() => { const el = document.getElementById('quick-todo-input'); if (el) el.focus(); }, 100); } },
        { group: 'Quick Actions', label: 'Log +1 glass of water', hint: '+XP', icon: 'droplet', run: () => { const h = this.getHealth(dateKey()); h.water++; AudioFX.sfx.water(); if (window.Pet3D) Pet3D.react('water'); this.addXP(5, null, 'Water'); this.save(); this.renderPage(); } },
        { group: 'Quick Actions', label: 'Open Rewards Vault & Daily Chest', hint: 'Coins', icon: 'gift', run: () => window.Rewards && Rewards.openRewardsModal('shop') },
        { group: 'Quick Actions', label: 'Wrap up my day (Evening ritual)', hint: 'Calm', icon: 'moon', run: () => this.openWrapUpModal() },
        { group: 'Quick Actions', label: 'Cycle colour theme', hint: 'Style', icon: 'sparkles', run: () => this.cycleTheme() },
        { group: 'Quick Actions', label: 'Toggle Zen Breathing Mode', hint: 'Z', icon: 'sun', run: () => window.Features && Features.openZenMode() },
        { group: 'Quick Actions', label: 'Toggle Privacy Blur (hide ₹ & notes)', hint: 'P', icon: 'settings', run: () => window.Features && Features.togglePrivacy() },
        { group: 'Quick Actions', label: 'Open Quick Capture (+ Voice)', hint: 'Q', icon: 'sparkles', run: () => window.Features && Features.toggleQuickCapture() },
        { group: 'Quick Actions', label: 'Pet your 3D Companion', hint: '3D', icon: 'heart', run: () => window.Pet3D && Pet3D.react('pet') },
        { group: 'Quick Actions', label: 'Run Setup Wizard', hint: 'Personalize', icon: 'wand', run: () => this.openSetupWizard() },
        { group: 'Quick Actions', label: 'Launch confetti burst', hint: 'Fun', icon: 'sparkles', run: () => { AudioFX.sfx.celebrate(); Effects.burstConfetti(); } }
      );
      ['auto', 'dawn', 'morning', 'afternoon', 'sunset', 'night'].forEach((sc) => {
        items.push({
          group: 'Mountain Scenes',
          label: `Scene: ${sc.charAt(0).toUpperCase() + sc.slice(1)}`,
          hint: 'Sky',
          icon: sc === 'night' ? 'moon' : 'sun',
          run: () => { this.state.settings.scene = sc; this.save(); this.renderPage(); this.toast(`Scene set to ${sc}`); }
        });
      });
      THEMES.forEach((th) => {
        items.push({
          group: 'Themes',
          label: `Theme: ${th.name}`,
          hint: th.desc,
          icon: 'sparkles',
          run: () => { this.state.settings.theme = th.id; this.state.settings.useCustomBg = false; this.applyAppearance(); this.save(); this.renderPage(); }
        });
      });
      if (!ql) return items;
      // Deep live search across ALL personal data!
      (this.state.notes || []).forEach((n) => {
        if ((n.title + ' ' + n.body).toLowerCase().includes(ql)) {
          items.push({ group: 'Your Notes', label: n.title || 'Note', hint: n.folder || 'Note', icon: 'edit', run: () => this.navigate('notes') });
        }
      });
      (this.state.diaryEntries || []).forEach((d) => {
        if ((d.title + ' ' + d.body).toLowerCase().includes(ql)) {
          items.push({ group: 'Your Diary', label: d.title || d.date, hint: d.date, icon: 'book', run: () => this.navigate('diary') });
        }
      });
      (this.state.goals || []).forEach((g) => {
        if ((g.title || '').toLowerCase().includes(ql)) {
          items.push({ group: 'Your Goals', label: g.title, hint: `${g.current}/${g.target}`, icon: 'mountain', run: () => this.navigate('goals') });
        }
      });
      (this.state.trips || []).forEach((tr) => {
        if ((tr.destination || '').toLowerCase().includes(ql)) {
          items.push({ group: 'Your Trips', label: tr.destination, hint: tr.startDate || 'Trip', icon: 'compass', run: () => this.navigate('travel') });
        }
      });
      (this.state.people || []).forEach((pp) => {
        if ((pp.name || '').toLowerCase().includes(ql)) {
          items.push({ group: 'People', label: pp.name, hint: pp.rel || '', icon: 'sparkles', run: () => this.navigate('people') });
        }
      });
      (this.state.libraryItems || []).forEach((lb) => {
        if ((lb.title + ' ' + (lb.author || '')).toLowerCase().includes(ql)) {
          items.push({ group: 'Library', label: lb.title, hint: lb.type, icon: 'award', run: () => this.navigate('library') });
        }
      });
      (this.state.events || []).forEach((ev) => {
        if ((ev.title || '').toLowerCase().includes(ql)) {
          items.push({ group: 'Calendar Events', label: ev.title, hint: ev.date, icon: 'calendar', run: () => this.navigate('calendar') });
        }
      });
      if (this.state.study) {
        (this.state.study.subjects || []).forEach((su) => {
          if ((su.name || '').toLowerCase().includes(ql)) {
            items.push({ group: 'Study Subjects', label: su.name, hint: 'Subject', icon: 'book', run: () => this.navigate('study') });
          }
        });
        (this.state.study.tasks || []).forEach((sw) => {
          if ((sw.text || '').toLowerCase().includes(ql)) {
            items.push({ group: 'Study Work', label: sw.text, hint: sw.type || 'Work', icon: 'check', run: () => this.navigate('study') });
          }
        });
      }
      return items.filter((i) => i.group.startsWith('Your ') || i.group === 'People' || i.group === 'Library' || i.group === 'Calendar Events' || i.group.startsWith('Study ') || i.label.toLowerCase().includes(ql) || i.group.toLowerCase().includes(ql) || (i.hint || '').toLowerCase().includes(ql));
    },

    openPalette() {
      const bd = document.getElementById('palette-backdrop');
      const input = document.getElementById('palette-input');
      bd.classList.remove('hidden');
      input.value = '';
      this.paletteIdx = 0;
      this.renderPaletteResults('');
      setTimeout(() => input.focus(), 30);
    },
    closePalette() {
      document.getElementById('palette-backdrop').classList.add('hidden');
    },
    renderPaletteResults(q) {
      const res = document.getElementById('palette-results');
      this.paletteMatches = this.buildPaletteItems(q);
      if (!this.paletteMatches.length) {
        res.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px;">No matching actions for “${escapeHTML(q)}”</div>`;
        return;
      }
      let lastGroup = '';
      res.innerHTML = this.paletteMatches.map((item, idx) => {
        let head = '';
        if (item.group !== lastGroup) {
          lastGroup = item.group;
          head = `<div class="palette-group-label">${escapeHTML(item.group)}</div>`;
        }
        return `${head}<button class="palette-item ${idx === this.paletteIdx ? 'selected' : ''}" data-pidx="${idx}">${icon(item.icon)}<span>${escapeHTML(item.label)}</span><span class="palette-item-hint">${escapeHTML(item.hint)}</span></button>`;
      }).join('');
      res.querySelectorAll('[data-pidx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = this.paletteMatches[Number(btn.dataset.pidx)];
          this.closePalette();
          if (item) item.run();
        });
      });
    },

    /* Interactive 2027 Setup Wizard — clean fresh start, user fills everything themselves! */
    openSetupWizard(isFirstRun = false) {
      const s = this.state.settings;
      const p = this.state.profile;
      this.openModal({
        title: isFirstRun ? 'Welcome to your fresh 2027 ✨' : 'Personalize your 2027 ✨',
        bodyHTML: `
          <p class="subtle" style="margin:0;font-size:13px;">Everything starts completely blank & day-wise. Every day at <strong>12:00 AM</strong> your daily habits, water, and steps reset fresh while keeping every past date saved in history so you can jump back to any day (like Jan 1) anytime.</p>
          <div class="form-row">
            <div class="field">
              <label>Your name</label>
              <input class="input" id="wiz-name" value="${escapeHTML(p.name)}" placeholder="Enter your name" />
            </div>
            <div class="field">
              <label>Your word for 2027</label>
              <input class="input" id="wiz-word" value="${escapeHTML(p.word)}" placeholder="e.g. Bloom, Focus, Calm" />
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label>Currency</label>
              <select class="select" id="wiz-curr">
                ${Object.keys(CURRENCIES).map((c) => `<option value="${c}" ${s.currency === c ? 'selected' : ''}>${c} (${CURRENCIES[c]})</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Starting theme</label>
              <select class="select" id="wiz-theme">
                ${THEMES.map((t) => `<option value="${t.id}" ${s.theme === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label>Optional: Add your first daily habits (comma separated, or leave blank)</label>
            <input class="input" id="wiz-habits" value="" placeholder="e.g. Morning walk, Drink water, Study 1h" />
          </div>
          <div class="field">
            <label>Optional: Add your 2027 goals (comma separated, or leave blank)</label>
            <input class="input" id="wiz-goals" value="" placeholder="Leave empty to add them yourself later" />
          </div>
          <div class="form-row">
            <div class="field">
              <label>Custom gradient 1</label>
              <input class="input" type="color" id="wiz-c1" value="${s.customBg1 || '#dfe6ff'}" style="height:40px;padding:4px;" />
            </div>
            <div class="field">
              <label>Custom gradient 2</label>
              <input class="input" type="color" id="wiz-c2" value="${s.customBg2 || '#f6d8f2'}" style="height:40px;padding:4px;" />
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;cursor:pointer;">
            <input type="checkbox" id="wiz-custom-bg" ${s.useCustomBg ? 'checked' : ''} />
            Use my 2 custom gradient colours
          </label>
        `,
        footerHTML: `
          <button class="btn btn-glass" id="wiz-skip">${isFirstRun ? 'Skip & start blank' : 'Cancel'}</button>
          <button class="btn btn-primary" id="wiz-apply">${isFirstRun ? 'Start my 2027' : 'Save & apply'}</button>
        `,
        onMount: (body, footer) => {
          footer.querySelector('#wiz-skip').addEventListener('click', () => {
            this.state.profile.onboarded = true;
            this.save(true);
            this.closeModal();
            this.renderPage();
          });

          footer.querySelector('#wiz-apply').addEventListener('click', () => {
            const name = body.querySelector('#wiz-name').value.trim();
            const word = body.querySelector('#wiz-word').value.trim() || 'Bloom';
            const curr = body.querySelector('#wiz-curr').value;
            const theme = body.querySelector('#wiz-theme').value;
            const habits = body.querySelector('#wiz-habits').value.split(',').map((x) => x.trim()).filter(Boolean);
            const goals = body.querySelector('#wiz-goals').value.split(',').map((x) => x.trim()).filter(Boolean);
            const useCustom = body.querySelector('#wiz-custom-bg').checked;
            const c1 = body.querySelector('#wiz-c1').value;
            const c2 = body.querySelector('#wiz-c2').value;

            this.state.profile.name = name;
            this.state.profile.word = word;
            this.state.profile.onboarded = true;
            this.state.settings.currency = curr;
            this.state.settings.theme = theme;
            this.state.settings.customBg1 = c1;
            this.state.settings.customBg2 = c2;
            this.state.settings.useCustomBg = useCustom;

            if (habits.length) {
              const pal = ['coral', 'amber', 'mint', 'sky', 'lavender', 'rose', 'sage', 'peach'];
              habits.forEach((h, i) => {
                this.state.habits.push({
                  id: window.BloomData.uid('h'),
                  name: h,
                  icon: ['🌿', '💧', '📖', '✨', '🧘', '🎯'][i % 6],
                  color: pal[(this.state.habits.length + i) % pal.length],
                  category: 'Daily'
                });
              });
            }
            if (goals.length) {
              goals.forEach((g, i) => {
                this.state.goals.push({
                  id: window.BloomData.uid('g'),
                  title: g,
                  category: 'Personal',
                  quarter: `Q${(i % 4) + 1}`,
                  color: ['#8ce0ba', '#f9d47d', '#ffb492'][i % 3],
                  current: 0,
                  target: 100,
                  unit: '%',
                  step: 5,
                  deadline: '2027-12-31',
                  notes: '',
                  milestones: []
                });
              });
            }

            this.applyAppearance();
            this.save(true);
            this.closeModal();
            AudioFX.sfx.celebrate();
            Effects.burstConfetti();
            this.renderPage();
            this.toast(`Your fresh 2027 planner is ready${name ? ', ' + name : ''}! ✨`);
          });
        }
      });
    }
  };

  App.NAV_ITEMS = NAV_ITEMS;
  window.App = App;
})();
