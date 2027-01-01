/* ==========================================================================
   Bloom 2027 — Aesthetic Shareable PNG Poster Generator
   Creates crisp 1080×1350 Instagram/WhatsApp-ready cards for:
   - Monthly Wrapped
   - Year in Dots (365 days)
   ========================================================================== */
(function () {
  const { monthName, MOODS } = window.BloomData;

  function themeColors() {
    const cs = getComputedStyle(document.documentElement);
    return {
      bg1: cs.getPropertyValue('--bg-1').trim() || '#e4e9ff',
      bg2: cs.getPropertyValue('--bg-2').trim() || '#d6c8f7',
      bg3: cs.getPropertyValue('--bg-3').trim() || '#f5ddf2',
      text: cs.getPropertyValue('--text-primary').trim() || '#272448',
      muted: cs.getPropertyValue('--text-muted').trim() || '#6c6890',
      accent: cs.getPropertyValue('--accent').trim() || '#5e5ac2',
      dark: document.documentElement.getAttribute('data-theme') === 'aurora'
    };
  }

  function drawBackdrop(ctx, W, H, c) {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, c.bg1);
    grad.addColorStop(0.55, c.bg2);
    grad.addColorStop(1, c.bg3);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Soft pastel bokeh blobs
    const blobs = [
      [W * 0.16, H * 0.14, 340, c.dark ? 'rgba(116,137,255,0.22)' : 'rgba(255,255,255,0.45)'],
      [W * 0.88, H * 0.84, 380, c.dark ? 'rgba(79,209,190,0.18)' : 'rgba(255,232,248,0.45)']
    ];
    blobs.forEach(([x, y, r, col]) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });

    // Subtle mountain silhouette at bottom
    ctx.save();
    ctx.globalAlpha = c.dark ? 0.25 : 0.22;
    ctx.fillStyle = c.dark ? '#7f94ff' : '#5e5ac2';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H - 150);
    ctx.lineTo(220, H - 270);
    ctx.lineTo(420, H - 165);
    ctx.lineTo(660, H - 300);
    ctx.lineTo(890, H - 180);
    ctx.lineTo(W, H - 235);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawGlassCard(ctx, x, y, w, h, r, dark) {
    ctx.save();
    ctx.fillStyle = dark ? 'rgba(26,32,62,0.68)' : 'rgba(255,255,255,0.66)';
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function downloadCanvas(canvas, filename) {
    const a = document.createElement('a');
    a.download = filename;
    a.href = canvas.toDataURL('image/png');
    a.click();
    if (window.AudioFX) AudioFX.sfx.celebrate();
    if (window.App) App.toast(`Poster saved: ${filename} ✨`);
  }

  function exportMonthlyWrappedPNG(monthIdx, stats, winsText) {
    const W = 1080, H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const c = themeColors();
    const p = App.state.profile || {};
    const mName = monthName(monthIdx);

    drawBackdrop(ctx, W, H, c);
    drawGlassCard(ctx, 72, 84, W - 144, H - 168, 48, c.dark);

    // Header eyebrow
    ctx.fillStyle = c.muted;
    ctx.font = '700 24px Manrope, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`BLOOM 2027 · ${(p.word || 'BLOOM').toUpperCase()}`, W / 2, 178);

    // Title
    ctx.fillStyle = c.text;
    ctx.font = '600 84px Fraunces, Georgia, serif';
    ctx.fillText(`${mName}`, W / 2, 290);
    ctx.font = 'italic 500 42px Fraunces, Georgia, serif';
    ctx.fillStyle = c.accent;
    ctx.fillText('Monthly Wrapped', W / 2, 352);

    // 2x2 + 1 Glass KPI Grid
    const tiles = [
      ['HABITS TICKED', String(stats.habitsDone)],
      ['WORKOUTS', String(stats.workoutsCount)],
      ['FOCUS MINUTES', `${stats.focusMins}m`],
      ['MOODS LOGGED', String(stats.moodCount)]
    ];
    const tw = 408, th = 190, gx = 114, gy = 430, gap = 36;
    tiles.forEach(([label, val], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = gx + col * (tw + gap);
      const y = gy + row * (th + gap);
      drawGlassCard(ctx, x, y, tw, th, 32, c.dark);
      ctx.fillStyle = c.muted;
      ctx.font = '700 20px Manrope, sans-serif';
      ctx.fillText(label, x + tw / 2, y + 66);
      ctx.fillStyle = c.text;
      ctx.font = '800 68px Doto, monospace';
      ctx.fillText(val, x + tw / 2, y + 144);
    });

    // Reflection / Wins box
    drawGlassCard(ctx, 114, 878, W - 228, 224, 32, c.dark);
    ctx.fillStyle = c.muted;
    ctx.font = '700 20px Manrope, sans-serif';
    ctx.fillText('PROUDEST MOMENT', W / 2, 934);
    ctx.fillStyle = c.text;
    ctx.font = 'italic 500 32px Fraunces, Georgia, serif';
    const snippet = (winsText || `Showing up calmly through ${mName} 2027.`).replace(/\n/g, ' ').slice(0, 86);
    const words = snippet.split(' ');
    let line = '', ly = 996;
    words.forEach((w) => {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 740) {
        ctx.fillText(line, W / 2, ly);
        line = w; ly += 42;
      } else line = test;
    });
    if (line) ctx.fillText(line, W / 2, ly);

    // Footer
    ctx.fillStyle = c.muted;
    ctx.font = '600 24px Manrope, sans-serif';
    ctx.fillText(`${p.name ? p.name + ' · ' : ''}2027 Life Planner · ${stats.pubCount} published`, W / 2, 1184);

    downloadCanvas(canvas, `bloom-2027-${mName.toLowerCase()}-wrapped.png`);
  }

  function exportYearInDotsPNG(lens, dotColorFn, kpis) {
    const W = 1080, H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const c = themeColors();
    const p = App.state.profile || {};

    drawBackdrop(ctx, W, H, c);
    drawGlassCard(ctx, 64, 74, W - 128, H - 148, 48, c.dark);

    ctx.textAlign = 'center';
    ctx.fillStyle = c.muted;
    ctx.font = '700 22px Manrope, sans-serif';
    ctx.fillText(`365 DAYS · ${lens.toUpperCase()} LENS`, W / 2, 152);

    ctx.fillStyle = c.text;
    ctx.font = '600 72px Fraunces, Georgia, serif';
    ctx.fillText('2027 in Dots', W / 2, 236);

    ctx.fillStyle = c.accent;
    ctx.font = 'italic 500 32px Fraunces, Georgia, serif';
    ctx.fillText(`“${p.word || 'Bloom'}”${p.name ? ' — ' + p.name : ''}`, W / 2, 286);

    // 3x4 Month Grid of all 365 dots!
    const cols = 3, startX = 114, startY = 338, cw = 286, ch = 186;
    for (let m = 0; m < 12; m++) {
      const col = m % cols;
      const row = Math.floor(m / cols);
      const bx = startX + col * cw;
      const by = startY + row * ch;

      ctx.textAlign = 'left';
      ctx.fillStyle = c.text;
      ctx.font = '800 20px Manrope, sans-serif';
      ctx.fillText(monthName(m), bx + 8, by + 22);

      const dim = new Date(2027, m + 1, 0).getDate();
      for (let d = 1; d <= dim; d++) {
        const k = `2027-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const dc = dotColorFn(k);
        const dx = bx + 18 + ((d - 1) % 7) * 34;
        const dy = by + 48 + Math.floor((d - 1) / 7) * 26;
        ctx.fillStyle = dc || (c.dark ? 'rgba(255,255,255,0.14)' : 'rgba(94,90,194,0.14)');
        ctx.beginPath(); ctx.arc(dx, dy, 10, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Bottom KPI Strip
    ctx.textAlign = 'center';
    const items = [
      ['STREAK', `${kpis.streak}d`],
      ['ACTIVE', `${kpis.activeDays}`],
      ['AVG HABITS', `${kpis.avgHabitPct}%`],
      ['MOODS', `${kpis.totalMoods}`]
    ];
    items.forEach(([lbl, val], i) => {
      const ix = 192 + i * 232;
      ctx.fillStyle = c.muted;
      ctx.font = '700 18px Manrope, sans-serif';
      ctx.fillText(lbl, ix, 1138);
      ctx.fillStyle = c.text;
      ctx.font = '800 44px Doto, monospace';
      ctx.fillText(val, ix, 1192);
    });

    // Mood Legend when mood lens
    if (lens === 'mood') {
      const lw = MOODS.length * 140;
      const sx = (W - lw) / 2 + 70;
      MOODS.forEach((m, i) => {
        const lx = sx + i * 140;
        ctx.fillStyle = m.color;
        ctx.beginPath(); ctx.arc(lx - 34, 1236, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = c.muted;
        ctx.font = '700 18px Manrope, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(m.label, lx - 18, 1242);
      });
    }

    downloadCanvas(canvas, `bloom-2027-year-in-dots-${lens}.png`);
  }

  window.Share = { exportMonthlyWrappedPNG, exportYearInDotsPNG };
})();
