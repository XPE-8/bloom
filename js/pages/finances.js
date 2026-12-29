/* ==========================================================================
   Bloom 2027 — Page 6: Finances (Animated Physics Coin Savings Jar,
   Multiple Jars, KPIs, Budgets, Subscriptions & Transactions)
   ========================================================================== */
(function () {
  const { dateKey, escapeHTML, uid } = window.BloomData;

  let txFilter = 'all';
  let txSearch = '';
  let jarCoins = [];
  let jarRaf = null;
  let lastJarId = null;
  let pendingDropCount = 0;

  /* Physics Coin Jar Canvas Renderer */
  function drawCoinJar(canvas, ratio, coinColor = '#f5be4f', dropNewCount = 0) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 196, H = 248;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // Jar interior geometry
    const jarLeft = 28, jarRight = 168, jarTop = 58, jarBottom = 228;
    const innerW = jarRight - jarLeft - 14;
    const maxCoins = 54;
    const targetCount = Math.min(maxCoins, Math.round(Math.max(0, Math.min(1, ratio)) * maxCoins));

    // Seed static coins or keep existing smoothly
    if (jarCoins.length > targetCount) {
      jarCoins = jarCoins.slice(0, targetCount);
    }
    const cols = 7;
    const coinR = 11;
    while (jarCoins.length < targetCount) {
      const i = jarCoins.length;
      const row = Math.floor(i / cols);
      const col = i % cols;
      const baseX = jarLeft + 17 + col * ((innerW - 12) / (cols - 1)) + (Math.random() - 0.5) * 8;
      const baseY = jarBottom - 10 - row * 11.5 - (Math.random() * 2.5);
      const isDropping = dropNewCount > 0 && jarCoins.length >= targetCount - dropNewCount;
      jarCoins.push({
        x: isDropping ? W / 2 + (Math.random() - 0.5) * 44 : baseX,
        y: isDropping ? 12 - Math.random() * 55 : baseY,
        tx: baseX,
        ty: baseY,
        vy: isDropping ? 1 + Math.random() * 2 : 0,
        rot: (Math.random() - 0.5) * 0.45,
        settled: !isDropping
      });
    }

    function frame() {
      ctx.clearRect(0, 0, W, H);
      let moving = false;

      // Glass jar body path
      const jarPath = () => {
        ctx.beginPath();
        ctx.moveTo(jarLeft + 22, jarTop);
        ctx.lineTo(jarRight - 22, jarTop);
        ctx.quadraticCurveTo(jarRight, jarTop + 14, jarRight, jarTop + 34);
        ctx.lineTo(jarRight, jarBottom - 20);
        ctx.quadraticCurveTo(jarRight, jarBottom, jarRight - 22, jarBottom);
        ctx.lineTo(jarLeft + 22, jarBottom);
        ctx.quadraticCurveTo(jarLeft, jarBottom, jarLeft, jarBottom - 20);
        ctx.lineTo(jarLeft, jarTop + 34);
        ctx.quadraticCurveTo(jarLeft, jarTop + 14, jarLeft + 22, jarTop);
        ctx.closePath();
      };

      // Back soft glass fill
      jarPath();
      const bgGrad = ctx.createLinearGradient(jarLeft, jarTop, jarRight, jarBottom);
      bgGrad.addColorStop(0, 'rgba(255,255,255,0.48)');
      bgGrad.addColorStop(1, 'rgba(220,232,255,0.22)');
      ctx.fillStyle = bgGrad;
      ctx.fill();

      // Clip coins inside jar
      ctx.save();
      jarPath();
      ctx.clip();

      jarCoins.forEach((c) => {
        if (!c.settled) {
          c.vy += 0.62;
          c.y += c.vy;
          c.x += (c.tx - c.x) * 0.14;
          if (c.y >= c.ty) {
            c.y = c.ty;
            if (Math.abs(c.vy) > 2.4) {
              c.vy *= -0.34;
              moving = true;
            } else {
              c.vy = 0;
              c.settled = true;
            }
          } else {
            moving = true;
          }
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        // Coin rim
        ctx.fillStyle = '#b98324';
        ctx.beginPath();
        ctx.ellipse(0, 2.2, coinR, coinR * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        // Shiny coin face
        const cg = ctx.createRadialGradient(-3, -2, 1, 0, 0, coinR);
        cg.addColorStop(0, '#fff7c9');
        cg.addColorStop(0.55, coinColor);
        cg.addColorStop(1, '#c98e27');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(0, 0, coinR, coinR * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();

      // Glass outer highlight & reflections
      jarPath();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Vertical glossy streak
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(jarLeft + 14, jarTop + 42);
      ctx.lineTo(jarLeft + 14, jarBottom - 36);
      ctx.stroke();

      // Wooden/glass lid
      const lidGrad = ctx.createLinearGradient(52, 34, 144, 58);
      lidGrad.addColorStop(0, '#e8d0b3');
      lidGrad.addColorStop(0.5, '#f6e8d5');
      lidGrad.addColorStop(1, '#cfa982');
      ctx.fillStyle = lidGrad;
      ctx.beginPath();
      ctx.roundRect(54, 34, 88, 22, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,86,52,0.28)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Coin slot on lid
      ctx.fillStyle = 'rgba(65,45,25,0.45)';
      ctx.beginPath();
      ctx.roundRect(80, 42, 36, 5, 3);
      ctx.fill();

      // Percentage label pill centered on jar
      const pctTxt = `${Math.min(999, Math.round(ratio * 100))}%`;
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 28, 128, 56, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#272448';
      ctx.font = '800 13px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pctTxt, W / 2, 141);

      if (moving) jarRaf = requestAnimationFrame(frame);
      else jarRaf = null;
    }

    if (jarRaf) cancelAnimationFrame(jarRaf);
    frame();
  }

  function render(container) {
    const state = App.state;
    const jars = state.savingsJars || [];
    const activeJar = jars.find((j) => j.id === state.activeJarId) || jars[0];
    if (activeJar && lastJarId !== activeJar.id) {
      jarCoins = [];
      lastJarId = activeJar.id;
    }

    const txs = state.transactions || [];
    const income = txs.filter((t) => t.type === 'income').reduce((a, b) => a + Number(b.amount || 0), 0);
    const expenses = txs.filter((t) => t.type === 'expense').reduce((a, b) => a + Number(b.amount || 0), 0);
    const net = income - expenses;

    const filteredTxs = txs.filter((t) => {
      if (txFilter !== 'all' && t.type !== txFilter) return false;
      if (txSearch && !t.title.toLowerCase().includes(txSearch.toLowerCase()) && !(t.category || '').toLowerCase().includes(txSearch.toLowerCase())) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));

    const spendingByCat = {};
    txs.filter((t) => t.type === 'expense').forEach((t) => {
      spendingByCat[t.category] = (spendingByCat[t.category] || 0) + Number(t.amount || 0);
    });

    const subs = state.subscriptions || [];
    const monthlySubBurn = subs.reduce((a, s) => a + (s.cycle === 'yearly' ? s.amount / 12 : s.amount), 0);

    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'fin' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">WEALTH & SAVINGS</div>
            <h1 class="page-title">Finances</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${App.money(net)}</div>
            <div class="kpi-sub">net cashflow</div>
          </div>
        </section>

        <div class="fin-top-grid">
          <!-- Animated Physics Coin Savings Jar -->
          <section class="glass-card reveal reveal-1">
            <div class="section-header" style="margin-bottom:8px;">
              <div>
                <h2 class="section-title">Savings jar</h2>
                <div class="section-sub">Deposit coins & watch them bounce in ✨</div>
              </div>
              <button class="btn btn-glass btn-xs" id="add-jar-btn">${icon('plus')} New jar</button>
            </div>

            <div class="jar-tabs">
              ${jars.map((j) => `<button class="chip chip-btn ${activeJar && activeJar.id === j.id ? 'active' : ''}" data-jarsel="${j.id}">${escapeHTML(j.emoji || '🪙')} ${escapeHTML(j.name)}</button>`).join('')}
            </div>

            ${activeJar ? `
              <div class="jar-layout">
                <div class="coin-jar-wrap">
                  <canvas id="coin-jar-canvas"></canvas>
                </div>
                <div class="jar-controls">
                  <div>
                    <div class="dot-num" style="font-size:34px;line-height:1;">${App.money(activeJar.saved)}</div>
                    <div class="muted" style="font-size:12.5px;font-weight:700;margin-top:4px;">of ${App.money(activeJar.goal)} goal</div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button class="btn btn-primary btn-xs" data-jdep="100">+${App.money(100)}</button>
                    <button class="btn btn-primary btn-xs" data-jdep="500">+${App.money(500)}</button>
                    <button class="btn btn-soft btn-xs" data-jdep="1000">+${App.money(1000)}</button>
                    <button class="btn btn-glass btn-xs" data-jdep="-100">-${App.money(100)}</button>
                  </div>
                  <form id="jar-custom-form" style="display:flex;gap:6px;">
                    <input class="input" type="number" step="any" id="jar-custom-amt" placeholder="Enter your amount" style="padding:7px 10px;font-size:12.5px;" />
                    <button class="btn btn-glass btn-xs" type="submit">Deposit</button>
                  </form>
                  <div style="display:flex;gap:8px;margin-top:4px;">
                    <button class="btn btn-glass btn-xs" id="edit-jar-btn">${icon('edit')} Edit goal</button>
                    <button class="btn btn-danger btn-xs" id="del-jar-btn">${icon('trash')}</button>
                  </div>
                </div>
              </div>
            ` : `
              <div style="text-align:center;padding:34px 18px;display:flex;flex-direction:column;align-items:center;gap:12px;">
                <div style="font-size:40px;">🫙</div>
                <div style="font-size:15px;font-weight:800;">No savings jars yet</div>
                <div class="muted" style="font-size:12.5px;max-width:290px;">Create your own jar — pick any name, trip, target amount & starting balance.</div>
                <button class="btn btn-primary btn-sm" id="empty-add-jar-btn">${icon('plus')} Create my first jar</button>
              </div>
            `}
          </section>

          <!-- Cashflow KPIs & Transactions -->
          <section class="glass-card reveal reveal-2">
            <div class="fin-kpi-grid">
              <div class="kpi-mini">
                <div class="eyebrow">Income</div>
                <div class="dot-num" style="color:var(--good);">${App.money(income)}</div>
              </div>
              <div class="kpi-mini">
                <div class="eyebrow">Spent</div>
                <div class="dot-num" style="color:var(--danger);">${App.money(expenses)}</div>
              </div>
              <div class="kpi-mini">
                <div class="eyebrow">Saved</div>
                <div class="dot-num" style="color:var(--accent);">${App.money(jars.reduce((a, j) => a + Number(j.saved || 0), 0))}</div>
              </div>
            </div>

            <div class="section-header" style="margin-bottom:10px;">
              <h2 class="section-title">Transactions</h2>
              <button class="btn btn-primary btn-xs" id="add-tx-btn">${icon('plus')} Add entry</button>
            </div>
            <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
              <input class="input" id="tx-search" value="${escapeHTML(txSearch)}" placeholder="Search..." style="flex:1;min-width:120px;padding:7px 11px;font-size:12.5px;" />
              <div class="pill-tabs">
                <button class="pill-tab ${txFilter === 'all' ? 'active' : ''}" data-txf="all">All</button>
                <button class="pill-tab ${txFilter === 'income' ? 'active' : ''}" data-txf="income">In</button>
                <button class="pill-tab ${txFilter === 'expense' ? 'active' : ''}" data-txf="expense">Out</button>
              </div>
            </div>
            <div class="tx-list">
              ${filteredTxs.map((t) => `
                <div class="tx-row">
                  <span class="tx-icon">${escapeHTML(t.icon || (t.type === 'income' ? '✨' : '🛍️'))}</span>
                  <div class="tx-info">
                    <div class="tx-title">${escapeHTML(t.title)}</div>
                    <div class="tx-meta">${t.date} · ${escapeHTML(t.category || 'General')}</div>
                  </div>
                  <div class="tx-amt ${t.type}">${t.type === 'income' ? '+' : '-'}${App.money(t.amount, 2)}</div>
                  <button class="icon-btn" style="width:26px;height:26px;" data-txdel="${t.id}" aria-label="Delete">${icon('trash')}</button>
                </div>
              `).join('') || `<div class="muted" style="text-align:center;padding:18px;font-size:12.5px;">No transactions match.</div>`}
            </div>
          </section>
        </div>

        <!-- Analytics: Spending Donut & 6-Month Cashflow Trend -->
        <div class="fin-bottom-grid reveal reveal-3">
          <section class="glass-card">
            <div class="section-header">
              <h2 class="section-title">Spending breakdown</h2>
              <span class="section-sub">By category</span>
            </div>
            ${(() => {
              const entries = Object.entries(spendingByCat).sort((a, b) => b[1] - a[1]);
              const total = entries.reduce((a, b) => a + b[1], 0);
              const palette = ['#8b7ee8', '#f2a285', '#78d5ad', '#74bdf7', '#f5b2d2', '#f9d47d', '#c5b0fa'];
              if (!entries.length || !total) {
                return `<div class="muted" style="font-size:12.5px;text-align:center;padding:24px;">Log an expense to see your category donut chart.</div>`;
              }
              let offset = 0;
              const circ = 2 * Math.PI * 52;
              return `
                <div class="donut-wrap">
                  <svg viewBox="0 0 140 140" width="144" height="144">
                    <circle cx="70" cy="70" r="52" fill="none" stroke="var(--ring-track)" stroke-width="20"/>
                    ${entries.map(([cat, amt], idx) => {
                      const len = (amt / total) * circ;
                      const seg = `<circle cx="70" cy="70" r="52" fill="none" stroke="${palette[idx % palette.length]}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
                      offset += len;
                      return seg;
                    }).join('')}
                    <text x="70" y="66" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-muted)">TOTAL</text>
                    <text x="70" y="83" text-anchor="middle" font-size="13" font-weight="800" fill="var(--text-primary)" class="privacy-blur">${App.money(total)}</text>
                  </svg>
                  <div class="donut-legend">
                    ${entries.slice(0, 6).map(([cat, amt], idx) => `
                      <div class="donut-leg-row">
                        <span style="display:inline-flex;align-items:center;gap:6px;"><span class="legend-swatch" style="background:${palette[idx % palette.length]};"></span>${escapeHTML(cat)}</span>
                        <span class="mono-num privacy-blur">${Math.round((amt / total) * 100)}% · ${App.money(amt)}</span>
                      </div>
                    `).join('')}
                  </div>
                </div>`;
            })()}
          </section>

          <section class="glass-card">
            <div class="section-header">
              <h2 class="section-title">6-Month cashflow</h2>
              <span class="section-sub">Income vs Expenses</span>
            </div>
            ${(() => {
              const now = new Date();
              const months = [];
              for (let i = 5; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                const inc = txs.filter((t) => t.type === 'income' && (t.date || '').startsWith(key)).reduce((a, b) => a + Number(b.amount || 0), 0);
                const exp = txs.filter((t) => t.type === 'expense' && (t.date || '').startsWith(key)).reduce((a, b) => a + Number(b.amount || 0), 0);
                months.push({ label: d.toLocaleDateString(undefined, { month: 'short' }), inc, exp });
              }
              const maxV = Math.max(100, ...months.flatMap((m) => [m.inc, m.exp]));
              return `
                <div class="trend-bars">
                  ${months.map((m) => `
                    <div class="week-bar-col" title="${m.label}: +${App.money(m.inc)} / -${App.money(m.exp)}">
                      <div class="week-bar-pair">
                        <div class="week-bar" style="background:linear-gradient(180deg,#7ee0b4,#2ea476);height:${Math.max(4, Math.round((m.inc / maxV) * 100))}%;"></div>
                        <div class="week-bar" style="background:linear-gradient(180deg,#f7a4b4,#d95d74);height:${Math.max(4, Math.round((m.exp / maxV) * 100))}%;"></div>
                      </div>
                      <span class="week-bar-day">${m.label}</span>
                    </div>
                  `).join('')}
                </div>
                <div class="legend-row" style="justify-content:center;margin-top:8px;">
                  <span class="legend-chip"><span class="legend-swatch" style="background:#2ea476;"></span>Income</span>
                  <span class="legend-chip"><span class="legend-swatch" style="background:#d95d74;"></span>Spent</span>
                </div>`;
            })()}
          </section>
        </div>

        <div class="fin-bottom-grid">
          <!-- Monthly Budgets -->
          <section class="glass-card reveal reveal-3">
            <div class="section-header">
              <div>
                <h2 class="section-title">Monthly budgets</h2>
                <div class="section-sub">Spending vs your limit</div>
              </div>
              <button class="btn btn-glass btn-xs" id="add-budget-btn">${icon('plus')} Add budget</button>
            </div>
            ${Object.entries(state.budgets || {}).map(([cat, limit]) => {
              const spent = spendingByCat[cat] || 0;
              const pct = Math.min(100, Math.round((spent / Math.max(1, limit)) * 100));
              const col = pct > 90 ? 'var(--danger)' : pct > 70 ? 'var(--warn)' : 'var(--good)';
              return `
                <div class="budget-row">
                  <div class="budget-row-top">
                    <span>${escapeHTML(cat)}</span>
                    <span class="mono-num" style="display:flex;align-items:center;gap:8px;">
                      ${App.money(spent)} / ${App.money(limit)}
                      <button style="opacity:0.55;font-size:13px;" data-bdel="${escapeHTML(cat)}" title="Remove budget">×</button>
                    </span>
                  </div>
                  <div class="goal-bar-track" style="height:8px;">
                    <div class="goal-bar-fill" style="width:${pct}%;background:${col};"></div>
                  </div>
                </div>`;
            }).join('') || `<div class="muted" style="font-size:12.5px;padding:12px 0;">No budget categories yet — tap <b>+ Add budget</b> to set your own limits.</div>`}
          </section>

          <!-- Subscriptions Tracker -->
          <section class="glass-card reveal reveal-4">
            <div class="section-header">
              <div>
                <h2 class="section-title">Subscriptions</h2>
                <div class="section-sub">Est. ${App.money(monthlySubBurn, 2)}/mo · ${App.money(monthlySubBurn * 12)}/yr</div>
              </div>
              <button class="btn btn-glass btn-xs" id="add-sub-btn">${icon('plus')} Add</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${subs.map((s) => `
                <div class="tx-row">
                  <div class="tx-info">
                    <div class="tx-title">${escapeHTML(s.name)}</div>
                    <div class="tx-meta">${s.cycle} · next ${s.nextDate || '—'}</div>
                  </div>
                  <span class="mono-num" style="font-weight:800;font-size:13px;">${App.money(s.amount, 2)}</span>
                  <button class="icon-btn" style="width:26px;height:26px;" data-subdel="${s.id}">${icon('x')}</button>
                </div>
              `).join('') || `<div class="muted" style="font-size:12.5px;">No recurring subscriptions tracked.</div>`}
            </div>
          </section>
        </div>
      </div>
    `;

    // Render physics coin jar canvas!
    if (activeJar) {
      const ratio = activeJar.goal > 0 ? activeJar.saved / activeJar.goal : 0;
      const dropNow = pendingDropCount;
      pendingDropCount = 0;
      drawCoinJar(container.querySelector('#coin-jar-canvas'), ratio, activeJar.color || '#f5be4f', dropNow);
    }

    // Jar switching
    container.querySelectorAll('[data-jarsel]').forEach((b) => {
      b.addEventListener('click', () => { state.activeJarId = b.dataset.jarsel; render(container); });
    });

    const depositJar = (delta, triggerEl) => {
      if (!activeJar) return;
      const before = activeJar.saved;
      activeJar.saved = Math.max(0, activeJar.saved + delta);
      // Sync optional linked goal from Goals page
      const linkedGoal = activeJar.linkedGoalId ? (state.goals || []).find((g) => g.id === activeJar.linkedGoalId) : null;
      if (linkedGoal) {
        linkedGoal.current = activeJar.saved;
        linkedGoal.target = activeJar.goal;
      }
      if (delta > 0) {
        pendingDropCount = Math.max(2, Math.min(7, Math.round(delta / 30)));
        AudioFX.sfx.coin(Math.max(1, Math.min(5, Math.round(delta / 40))));
        App.addXP(12, triggerEl, 'Saved!');
        if (before < activeJar.goal && activeJar.saved >= activeJar.goal) {
          AudioFX.sfx.celebrate();
          Effects.burstConfetti();
          App.toast(`Jar filled! ${activeJar.name} hit 100% 🏆`);
        }
      }
      App.checkBadges();
      App.save();
      render(container);
    };

    container.querySelectorAll('[data-jdep]').forEach((b) => {
      b.addEventListener('click', () => depositJar(Number(b.dataset.jdep), b));
    });
    const jarForm = container.querySelector('#jar-custom-form');
    if (jarForm) {
      jarForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = Number(container.querySelector('#jar-custom-amt').value);
        if (!v) return;
        depositJar(v, e.currentTarget);
      });
    }

    // Add / Edit / Delete Jar
    const openJarModal = (existing = null) => {
      const goalsList = state.goals || [];
      App.openModal({
        title: existing ? 'Edit savings jar' : 'New savings jar',
        bodyHTML: `
          <div class="form-row">
            <div class="field"><label>Jar name</label><input class="input" id="jm-name" value="${existing ? escapeHTML(existing.name) : ''}" placeholder="e.g. Dream Trip / Emergency" /></div>
            <div class="field"><label>Emoji</label><input class="input" id="jm-emoji" value="${existing ? escapeHTML(existing.emoji) : '🪙'}" /></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Target amount</label><input class="input" type="number" id="jm-goal" value="${existing ? existing.goal : ''}" placeholder="e.g. 50000" /></div>
            <div class="field"><label>Saved so far</label><input class="input" type="number" id="jm-saved" value="${existing ? existing.saved : 0}" /></div>
          </div>
          ${goalsList.length ? `
            <div class="field">
              <label>Optional: Link to a 2027 goal (auto-sync progress)</label>
              <select class="select" id="jm-link">
                <option value="">Don't link</option>
                ${goalsList.map((g) => `<option value="${g.id}" ${existing && existing.linkedGoalId === g.id ? 'selected' : ''}>${escapeHTML(g.title)}</option>`).join('')}
              </select>
            </div>` : ''}`,
        footerHTML: `<button class="btn btn-primary" id="jm-save">Save jar</button>`,
        onMount: (b, f) => {
          f.querySelector('#jm-save').addEventListener('click', () => {
            const name = b.querySelector('#jm-name').value.trim();
            if (!name) return App.toast('Give your jar a name');
            const linkEl = b.querySelector('#jm-link');
            const d = {
              name,
              emoji: b.querySelector('#jm-emoji').value.trim() || '🪙',
              goal: Math.max(1, Number(b.querySelector('#jm-goal').value) || 1000),
              saved: Math.max(0, Number(b.querySelector('#jm-saved').value) || 0),
              linkedGoalId: linkEl ? (linkEl.value || null) : null
            };
            if (existing) Object.assign(existing, d);
            else {
              const nj = { id: uid('j'), color: '#f5be4f', ...d };
              state.savingsJars.push(nj);
              state.activeJarId = nj.id;
            }
            App.save(); App.closeModal(); render(container);
          });
        }
      });
    };
    container.querySelector('#add-jar-btn').addEventListener('click', () => openJarModal(null));
    const eaj = container.querySelector('#empty-add-jar-btn');
    if (eaj) eaj.addEventListener('click', () => openJarModal(null));
    const ejb = container.querySelector('#edit-jar-btn');
    if (ejb) ejb.addEventListener('click', () => openJarModal(activeJar));
    const djb = container.querySelector('#del-jar-btn');
    if (djb) djb.addEventListener('click', () => {
      state.savingsJars = state.savingsJars.filter((j) => j.id !== activeJar.id);
      state.activeJarId = state.savingsJars[0] ? state.savingsJars[0].id : null;
      jarCoins = [];
      App.save(); render(container);
    });

    // Budgets Add / Delete
    container.querySelector('#add-budget-btn').addEventListener('click', () => {
      App.openModal({
        title: 'Add monthly budget',
        bodyHTML: `
          <div class="form-row">
            <div class="field"><label>Category</label><input class="input" id="bg-cat" placeholder="e.g. Food, Travel, Rent" /></div>
            <div class="field"><label>Monthly limit</label><input class="input" type="number" id="bg-lim" placeholder="e.g. 5000" /></div>
          </div>`,
        footerHTML: `<button class="btn btn-primary" id="bg-save">Save budget</button>`,
        onMount: (b, f) => {
          f.querySelector('#bg-save').addEventListener('click', () => {
            const cat = b.querySelector('#bg-cat').value.trim();
            const lim = Number(b.querySelector('#bg-lim').value);
            if (!cat || !lim) return App.toast('Enter category and limit');
            if (!state.budgets) state.budgets = {};
            state.budgets[cat] = lim;
            App.save(); App.closeModal(); render(container);
          });
        }
      });
    });
    container.querySelectorAll('[data-bdel]').forEach((b) => {
      b.addEventListener('click', () => {
        delete state.budgets[b.dataset.bdel];
        App.save(); render(container);
      });
    });

    // Transactions
    container.querySelector('#tx-search').addEventListener('input', (e) => {
      txSearch = e.target.value;
      render(container);
      const el = container.querySelector('#tx-search');
      if (el) { el.focus(); el.setSelectionRange(txSearch.length, txSearch.length); }
    });
    container.querySelectorAll('[data-txf]').forEach((b) => {
      b.addEventListener('click', () => { txFilter = b.dataset.txf; render(container); });
    });
    container.querySelector('#add-tx-btn').addEventListener('click', () => {
      App.openModal({
        title: 'Log transaction',
        bodyHTML: `
          <div class="field"><label>Description</label><input class="input" id="tx-t" placeholder="e.g. Matcha latte" /></div>
          <div class="form-row-3">
            <div class="field"><label>Type</label><select class="select" id="tx-type"><option value="expense">Expense</option><option value="income">Income</option></select></div>
            <div class="field"><label>Amount</label><input class="input" type="number" step="0.01" id="tx-amt" placeholder="0.00" /></div>
            <div class="field"><label>Date</label><input class="input" type="date" id="tx-date" value="${dateKey()}" /></div>
          </div>
          <div class="field"><label>Category</label><select class="select" id="tx-cat">${['Food', 'Health', 'Home', 'Joy', 'Work', 'Content', 'Travel'].map((c) => `<option>${c}</option>`).join('')}</select></div>
          ${jars.length ? `
            <div class="glass-sub" id="tx-split-box" style="padding:10px 12px;display:none;flex-direction:column;gap:8px;">
              <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;cursor:pointer;">
                <input type="checkbox" id="tx-split-on" /> 🪙 Payday Auto-Split: send % straight to a Savings Jar
              </label>
              <div class="form-row">
                <select class="select" id="tx-split-jar">${jars.map((j) => `<option value="${j.id}">${escapeHTML(j.emoji || '🪙')} ${escapeHTML(j.name)}</option>`).join('')}</select>
                <input class="input" type="number" id="tx-split-pct" value="20" min="1" max="100" placeholder="%" />
              </div>
            </div>` : ''}`,
        footerHTML: `<button class="btn btn-primary" id="tx-save">Add</button>`,
        onMount: (b, f) => {
          const typeSel = b.querySelector('#tx-type');
          const splitBox = b.querySelector('#tx-split-box');
          if (typeSel && splitBox) {
            typeSel.addEventListener('change', () => { splitBox.style.display = typeSel.value === 'income' ? 'flex' : 'none'; });
          }
          f.querySelector('#tx-save').addEventListener('click', () => {
            const title = b.querySelector('#tx-t').value.trim();
            const amount = Number(b.querySelector('#tx-amt').value);
            if (!title || !amount) return App.toast('Enter title & amount');
            const type = b.querySelector('#tx-type').value;
            const category = b.querySelector('#tx-cat').value;
            state.transactions.unshift({ id: uid('tx'), title, amount, type, category, date: b.querySelector('#tx-date').value || dateKey(), icon: type === 'income' ? '💰' : '🛍️' });
            // Payday auto-split straight into Savings Jar!
            if (type === 'income' && splitBox && b.querySelector('#tx-split-on').checked) {
              const jid = b.querySelector('#tx-split-jar').value;
              const pct = Math.max(1, Math.min(100, Number(b.querySelector('#tx-split-pct').value) || 20));
              const j = jars.find((x) => x.id === jid);
              if (j) {
                const slice = Math.round((amount * pct) / 100);
                j.saved += slice;
                state.activeJarId = j.id;
                pendingDropCount = Math.min(7, Math.max(2, Math.round(pct / 5)));
                App.toast(`Auto-split ${App.money(slice)} (${pct}%) into ${j.name} 🪙`);
              }
            }
            AudioFX.sfx.coin(1);
            App.save(); App.closeModal(); render(container);
          });
        }
      });
    });
    container.querySelectorAll('[data-txdel]').forEach((b) => {
      b.addEventListener('click', () => {
        state.transactions = state.transactions.filter((x) => x.id !== b.dataset.txdel);
        App.save(); render(container);
      });
    });

    // Subscriptions
    container.querySelector('#add-sub-btn').addEventListener('click', () => {
      App.openModal({
        title: 'New subscription',
        bodyHTML: `
          <div class="field"><label>Name</label><input class="input" id="sb-n" placeholder="e.g. Figma Pro" /></div>
          <div class="form-row-3">
            <div class="field"><label>Amount</label><input class="input" type="number" step="0.01" id="sb-a" value="12" /></div>
            <div class="field"><label>Cycle</label><select class="select" id="sb-c"><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></div>
            <div class="field"><label>Next bill</label><input class="input" type="date" id="sb-d" value="${dateKey()}" /></div>
          </div>`,
        footerHTML: `<button class="btn btn-primary" id="sb-save">Save</button>`,
        onMount: (b, f) => {
          f.querySelector('#sb-save').addEventListener('click', () => {
            const name = b.querySelector('#sb-n').value.trim();
            if (!name) return;
            state.subscriptions.push({ id: uid('s'), name, amount: Number(b.querySelector('#sb-a').value) || 0, cycle: b.querySelector('#sb-c').value, nextDate: b.querySelector('#sb-d').value });
            App.save(); App.closeModal(); render(container);
          });
        }
      });
    });
    container.querySelectorAll('[data-subdel]').forEach((b) => {
      b.addEventListener('click', () => {
        state.subscriptions = state.subscriptions.filter((x) => x.id !== b.dataset.subdel);
        App.save(); render(container);
      });
    });
  }

  App.registerPage('finances', { render });
})();
