/* ==========================================================================
   Bloom 2027 — Rewards Vault & Best-Ever Task Completion Check-Up Pop-Up
   1) Bloom Coins, Daily Treasure Chest, Real-Life Treat Shop (customizable!)
   2) 20 Unlockable Trophies + Milestone Rank Titles + Redemption History
   3) Editorial Task Completion Check-Up Pop-Up ("How did that feel?")
   ========================================================================== */
(function () {
  const { dateKey, uid, escapeHTML, levelFromXP, BADGES, DEFAULT_REWARD_SHOP, RANK_TITLES, rankFromLevel } = window.BloomData;

  function ensureRewards() {
    if (!App.state.rewards) {
      App.state.rewards = {
        shop: DEFAULT_REWARD_SHOP.map((r) => ({ ...r })),
        redeemed: [],
        lastChestDate: '',
        chestsClaimed: 0
      };
    }
    if (!Array.isArray(App.state.rewards.shop)) App.state.rewards.shop = DEFAULT_REWARD_SHOP.map((r) => ({ ...r }));
    if (!Array.isArray(App.state.rewards.redeemed)) App.state.rewards.redeemed = [];
    if (App.state.coins === undefined || App.state.coins === null) App.state.coins = 0;
    if (!Array.isArray(App.state.checkups)) App.state.checkups = [];
    return App.state.rewards;
  }

  function addCoins(n) {
    ensureRewards();
    App.state.coins = Math.max(0, (App.state.coins || 0) + n);
    App.updateSidebarStats();
  }

  function canClaimDailyChest() {
    const rw = ensureRewards();
    return rw.lastChestDate !== dateKey();
  }

  function claimDailyChest() {
    const rw = ensureRewards();
    const today = dateKey();
    if (rw.lastChestDate === today) {
      App.toast('Daily chest already opened today — come back tomorrow!');
      return false;
    }
    const streak = App.getGlobalStreak ? App.getGlobalStreak() : 0;
    const bonusCoins = 15 + Math.min(25, streak * 3);
    const bonusXP = 20 + Math.min(30, streak * 4);
    rw.lastChestDate = today;
    rw.chestsClaimed = (rw.chestsClaimed || 0) + 1;
    addCoins(bonusCoins);
    App.addXP(bonusXP, null, 'Daily Chest');
    if (rw.chestsClaimed >= 3) App.unlockBadge('chest_3');
    if (App.rewardPet) App.rewardPet('Opened Daily Reward Chest!', { goldenTreat: streak >= 3, growth: 8, bond: 10 });
    AudioFX.sfx.celebrate();
    Effects.burstConfetti(window.innerWidth / 2, window.innerHeight * 0.35, 95);
    App.save(true);
    App.toast(`Daily Chest: +${bonusCoins} Coins & +${bonusXP} XP!`);
    return { bonusCoins, bonusXP };
  }

  /* ---- Rewards Vault Modal (Trophies + Real-Life Shop + Daily Chest) ---- */
  let vaultTab = 'shop'; // shop | badges | history

  function openRewardsModal(defaultTab = 'shop') {
    vaultTab = defaultTab;
    const renderBody = () => {
      const rw = ensureRewards();
      const lv = levelFromXP(App.state.xp || 0);
      const rank = rankFromLevel(lv.level);
      const unlocked = new Set(App.state.unlockedBadges || []);
      const chestReady = canClaimDailyChest();

      const header = `
        <div class="rw-hero-banner">
          <div>
            <div class="mono-tag">RANK · ${escapeHTML(rank.toUpperCase())} · LV ${lv.level}</div>
            <div class="rw-coins-big">${App.state.coins.toLocaleString()} <span>Bloom Coins</span></div>
          </div>
          <button class="btn ${chestReady ? 'btn-primary' : 'btn-glass'} btn-sm" id="rw-chest-btn" ${chestReady ? '' : 'disabled style="opacity:0.6;cursor:default;"'}>
            ${chestReady ? 'Open Daily Chest' : 'Chest Claimed'}
          </button>
        </div>
        <div class="pill-tabs" style="align-self:flex-start;">
          <button class="pill-tab ${vaultTab === 'shop' ? 'active' : ''}" data-rwtab="shop">Treat Shop</button>
          <button class="pill-tab ${vaultTab === 'badges' ? 'active' : ''}" data-rwtab="badges">Trophies (${unlocked.size}/${BADGES.length})</button>
          <button class="pill-tab ${vaultTab === 'history' ? 'active' : ''}" data-rwtab="history">Claimed (${rw.redeemed.length})</button>
        </div>
      `;

      let content = '';
      if (vaultTab === 'shop') {
        content = `
          <div class="rw-shop-grid">
            ${rw.shop.map((item) => {
              const afford = (App.state.coins || 0) >= item.cost;
              return `
                <div class="rw-shop-card">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                    <span class="rw-item-emoji">${escapeHTML(item.emoji || '🎁')}</span>
                    <button class="rw-del-x" data-rwdel="${item.id}" title="Remove reward">×</button>
                  </div>
                  <div class="rw-item-title">${escapeHTML(item.title)}</div>
                  <div class="rw-item-desc">${escapeHTML(item.desc || 'Personal reward')}</div>
                  <button class="btn ${afford ? 'btn-primary' : 'btn-glass'} btn-xs" style="width:100%;margin-top:auto;" data-rwbuy="${item.id}" ${afford ? '' : 'disabled style="opacity:0.55;cursor:not-allowed;"'}>
                    Claim · ${item.cost} coins
                  </button>
                </div>`;
            }).join('')}
          </div>
          <form id="rw-add-form" class="glass-sub" style="padding:12px;display:grid;grid-template-columns:56px 1fr 84px auto;gap:8px;align-items:center;">
            <input class="input" id="rw-new-emoji" value="🎁" maxlength="4" style="text-align:center;padding:8px;" />
            <input class="input" id="rw-new-title" placeholder="Add your own treat (e.g. Order ramen)" style="padding:8px 12px;" />
            <input class="input" id="rw-new-cost" type="number" min="5" value="40" title="Coin cost" style="padding:8px;" />
            <button class="btn btn-soft btn-xs" type="submit">Add</button>
          </form>
        `;
      } else if (vaultTab === 'badges') {
        content = `
          <div class="rw-rank-strip">
            ${RANK_TITLES.map((r) => `<span class="chip ${lv.level >= r.minLevel ? 'active' : ''}">Lv ${r.minLevel} · ${r.title}</span>`).join('')}
          </div>
          <div class="badges-grid" style="grid-template-columns:repeat(auto-fill,minmax(132px,1fr));">
            ${BADGES.map((b) => {
              const has = unlocked.has(b.id);
              return `
                <div class="badge-tile ${has ? 'unlocked' : 'locked'}">
                  <div class="badge-emoji">${b.emoji}</div>
                  <div class="badge-name">${escapeHTML(b.name)}</div>
                  <div class="badge-desc">${escapeHTML(b.desc)}</div>
                  <span class="tiny-tag" style="margin-top:4px;">${has ? 'Unlocked ✓' : `+${b.coins || 15} coins`}</span>
                </div>`;
            }).join('')}
          </div>
        `;
      } else {
        content = rw.redeemed.length ? `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${rw.redeemed.map((r) => `
              <div class="tx-row" style="padding:10px 12px;">
                <span class="tx-icon">${escapeHTML(r.emoji || '🎁')}</span>
                <div class="tx-info">
                  <div class="tx-title">${escapeHTML(r.title)}</div>
                  <div class="tx-meta">${escapeHTML(r.date)} · Redeemed</div>
                </div>
                <span class="tiny-tag">−${r.cost} coins</span>
              </div>
            `).join('')}
          </div>
        ` : `<div class="muted" style="text-align:center;padding:28px;font-size:13px;">Complete tasks & habits to earn Bloom Coins and claim your first reward!</div>`;
      }
      return header + content;
    };

    const mountEvents = (body) => {
      const cb = body.querySelector('#rw-chest-btn');
      if (cb) cb.addEventListener('click', () => {
        if (claimDailyChest()) {
          body.innerHTML = renderBody();
          mountEvents(body);
        }
      });
      body.querySelectorAll('[data-rwtab]').forEach((b) => {
        b.addEventListener('click', () => {
          vaultTab = b.dataset.rwtab;
          body.innerHTML = renderBody();
          mountEvents(body);
        });
      });
      body.querySelectorAll('[data-rwbuy]').forEach((b) => {
        b.addEventListener('click', () => {
          const rw = ensureRewards();
          const item = rw.shop.find((x) => x.id === b.dataset.rwbuy);
          if (!item || (App.state.coins || 0) < item.cost) return;
          App.state.coins -= item.cost;
          rw.redeemed.unshift({ id: uid('rd'), title: item.title, emoji: item.emoji, cost: item.cost, date: dateKey() });
          App.unlockBadge('treat_first');
          AudioFX.sfx.celebrate();
          Effects.burstConfetti();
          App.save(true);
          App.updateSidebarStats();
          App.toast(`Redeemed: ${item.title}! Enjoy it!`);
          body.innerHTML = renderBody();
          mountEvents(body);
        });
      });
      body.querySelectorAll('[data-rwdel]').forEach((b) => {
        b.addEventListener('click', () => {
          const rw = ensureRewards();
          rw.shop = rw.shop.filter((x) => x.id !== b.dataset.rwdel);
          App.save();
          body.innerHTML = renderBody();
          mountEvents(body);
        });
      });
      const addForm = body.querySelector('#rw-add-form');
      if (addForm) {
        addForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const title = body.querySelector('#rw-new-title').value.trim();
          const emoji = body.querySelector('#rw-new-emoji').value.trim() || '🎁';
          const cost = Math.max(5, Number(body.querySelector('#rw-new-cost').value) || 40);
          if (!title) return App.toast('Enter a reward name');
          ensureRewards().shop.push({ id: uid('rw'), emoji, title, cost, desc: 'Custom personal treat' });
          AudioFX.sfx.tick(1);
          App.save();
          body.innerHTML = renderBody();
          mountEvents(body);
        });
      }
    };

    App.openModal({
      title: 'Rewards Vault',
      bodyHTML: renderBody(),
      footerHTML: `<button class="btn btn-primary btn-sm" id="rw-close-btn">Done</button>`,
      onMount: (body, footer) => {
        mountEvents(body);
        footer.querySelector('#rw-close-btn').addEventListener('click', () => App.closeModal());
      }
    });
  }

  /* ---- Best-Ever Editorial Task Completion Check-Up Pop-Up ---- */
  const CHECKUP_FEELS = [
    { id: 'easy', label: 'Easy', reply: 'Effortless momentum — keep that clean rhythm going.' },
    { id: 'focused', label: 'Focused', reply: 'Locked-in energy. Protect your flow state!' },
    { id: 'proud', label: 'Proud', reply: 'That one genuinely mattered. Celebrate this win.' },
    { id: 'tired', label: 'Draining', reply: 'You showed up even when it was tough. Grab water & breathe.' }
  ];

  let activeCheckupEl = null;

  function closeCheckup() {
    if (activeCheckupEl) {
      const el = activeCheckupEl;
      activeCheckupEl = null;
      el.classList.add('closing');
      setTimeout(() => el.remove(), 220);
    }
  }

  function showTaskCheckup(opts = {}) {
    const s = App.state && App.state.settings;
    if (s && s.taskCheckupPopup === false && !opts.force) return;

    ensureRewards();
    const {
      title = 'Task completed',
      kind = 'TASK COMPLETE',
      xp = 10,
      coins = 5,
      doneCount = 0,
      totalCount = 0,
      isAllDone = false,
      streak = App.getGlobalStreak ? App.getGlobalStreak() : 0
    } = opts;

    // Close previous check-up cleanly if rapid clicking
    if (activeCheckupEl) { activeCheckupEl.remove(); activeCheckupEl = null; }

    const bonusCoins = isAllDone ? 25 : 0;
    addCoins(coins + bonusCoins);

    const lv = levelFromXP(App.state.xp || 0);
    const pctDone = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
    const rank = rankFromLevel(lv.level);

    const ov = document.createElement('div');
    ov.className = 'checkup-backdrop';
    ov.id = 'task-checkup-popup';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `
      <div class="checkup-card ${isAllDone ? 'is-summit' : ''}">
        <div class="checkup-stamp">${isAllDone ? 'ALL COMPLETE · SUMMIT' : escapeHTML(kind)}</div>

        <div class="checkup-seal" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path class="checkup-tick-path" d="M20 6 9 17l-5-5"/>
          </svg>
        </div>

        <h3 class="checkup-title">${escapeHTML(title)}</h3>

        <div class="checkup-rewards-row">
          <span class="checkup-pill">+${xp} XP</span>
          <span class="checkup-pill accent">+${coins + bonusCoins} Coins</span>
          ${streak > 0 ? `<span class="checkup-pill">${streak}d Streak</span>` : ''}
        </div>

        ${totalCount > 0 ? `
          <div class="checkup-progress-box">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:700;margin-bottom:6px;">
              <span>${doneCount} of ${totalCount} done</span>
              <span class="mono-num">${pctDone}%</span>
            </div>
            <div class="mini-progress-track" style="height:6px;">
              <div class="mini-progress-fill" style="width:${pctDone}%;"></div>
            </div>
          </div>
        ` : ''}

        <div class="checkup-level-line">
          <span>Level ${lv.level} · ${escapeHTML(rank)}</span>
          <span class="mono-num">${lv.into}/${lv.need} XP</span>
        </div>
        <div class="mini-progress-track" style="height:4px;margin-top:4px;margin-bottom:16px;">
          <div class="mini-progress-fill" style="width:${lv.pct}%;"></div>
        </div>

        <div class="checkup-feel-section">
          <div class="mono-tag" style="margin-bottom:8px;">QUICK CHECK-UP · HOW DID THAT FEEL?</div>
          <div class="checkup-feel-grid">
            ${CHECKUP_FEELS.map((f) => `
              <button type="button" class="checkup-feel-btn" data-cfeel="${f.id}">${f.label}</button>
            `).join('')}
          </div>
          <div class="checkup-reply" id="checkup-reply">Tap a word to log your vibe (+2 bonus coins).</div>
        </div>

        <div class="checkup-actions">
          <button type="button" class="btn btn-glass btn-xs" id="cu-water-btn">+1 Water</button>
          <button type="button" class="btn btn-glass btn-xs" id="cu-rewards-btn">Rewards</button>
          <button type="button" class="btn btn-primary btn-sm" id="cu-done-btn" style="margin-left:auto;">Keep going</button>
        </div>

        <div class="checkup-foot">
          <button type="button" class="checkup-mute-btn" id="cu-mute-btn">Hide future check-ups</button>
          ${isAllDone ? `<span class="mono-tag" style="color:var(--accent);">+25 SUMMIT BONUS</span>` : ''}
        </div>
      </div>
    `;

    document.body.appendChild(ov);
    activeCheckupEl = ov;

    let loggedFeel = false;
    ov.addEventListener('click', (e) => { if (e.target === ov) closeCheckup(); });
    ov.querySelector('#cu-done-btn').addEventListener('click', closeCheckup);
    ov.querySelector('#cu-water-btn').addEventListener('click', () => {
      const h = App.getHealth(App.selectedDate || dateKey());
      h.water++;
      AudioFX.sfx.water();
      App.checkBadges();
      App.save();
      App.toast(`Water logged (${h.water}/${App.state.settings.waterGoal || 8})`);
      closeCheckup();
      if (App.activePage === 'today' || App.activePage === 'health') App.renderPage();
    });
    ov.querySelector('#cu-rewards-btn').addEventListener('click', () => {
      closeCheckup();
      openRewardsModal('shop');
    });
    ov.querySelector('#cu-mute-btn').addEventListener('click', () => {
      App.state.settings.taskCheckupPopup = false;
      App.save();
      App.toast('Task check-up pop-ups turned off (re-enable in Settings)');
      closeCheckup();
    });
    ov.querySelectorAll('[data-cfeel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const feel = CHECKUP_FEELS.find((x) => x.id === btn.dataset.cfeel);
        if (!feel) return;
        ov.querySelectorAll('[data-cfeel]').forEach((x) => x.classList.remove('active'));
        btn.classList.add('active');
        ov.querySelector('#checkup-reply').textContent = feel.reply;
        if (!loggedFeel) {
          loggedFeel = true;
          addCoins(2);
          App.state.checkups.unshift({
            id: uid('cu'),
            date: dateKey(),
            title: title.slice(0, 60),
            kind,
            feel: feel.id
          });
          App.state.checkups = App.state.checkups.slice(0, 120);
          if (App.state.checkups.length >= 10) App.unlockBadge('checkup_10');
          AudioFX.sfx.tick(3);
          App.save();
        }
      });
    });
  }

  function isCheckupOpen() { return Boolean(activeCheckupEl); }

  window.Rewards = {
    ensureRewards,
    addCoins,
    canClaimDailyChest,
    claimDailyChest,
    openRewardsModal,
    showTaskCheckup,
    closeCheckup,
    isCheckupOpen
  };
})();
