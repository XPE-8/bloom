/* ==========================================================================
   Bloom 2027 — Confetti Cannon, Floating +XP & Weather Particle Overlay
   ========================================================================== */
(function () {
  /* ---- Confetti Layer ---- */
  let fxCanvas, fxCtx, confetti = [], fxRaf = null;

  function ensureFxCanvas() {
    if (!fxCanvas) {
      fxCanvas = document.getElementById('fx-canvas');
      if (fxCanvas) fxCtx = fxCanvas.getContext('2d');
    }
    if (fxCanvas) {
      fxCanvas.width = window.innerWidth;
      fxCanvas.height = window.innerHeight;
    }
  }

  function burstConfetti(originX, originY, count = 90) {
    if (window.App && App.state && App.state.settings.reducedMotion) return;
    ensureFxCanvas();
    if (!fxCtx) return;
    const x = originX !== undefined ? originX : window.innerWidth * 0.5;
    const y = originY !== undefined ? originY : window.innerHeight * 0.36;
    const palette = ['#ff9ebb', '#ffd580', '#7ce2b8', '#8fc6ff', '#c5a3ff', '#ffad85', '#ffffff'];

    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI * 1.35) - Math.PI * 1.18;
      const speed = 5 + Math.random() * 11;
      confetti.push({
        x, y,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 4,
        vy: Math.sin(angle) * speed - Math.random() * 3,
        size: 5 + Math.random() * 6,
        color: palette[i % palette.length],
        rot: Math.random() * 360,
        vr: (Math.random() - 0.5) * 14,
        shape: i % 3 === 0 ? 'circle' : 'rect',
        life: 1
      });
    }
    if (!fxRaf) fxLoop();
  }

  function fxLoop() {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    confetti = confetti.filter((p) => p.life > 0.02 && p.y < fxCanvas.height + 40);
    confetti.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.24;
      p.vx *= 0.99;
      p.rot += p.vr;
      p.life -= 0.0085;
      fxCtx.save();
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate((p.rot * Math.PI) / 180);
      fxCtx.globalAlpha = Math.max(0, p.life);
      fxCtx.fillStyle = p.color;
      if (p.shape === 'circle') {
        fxCtx.beginPath();
        fxCtx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        fxCtx.fill();
      } else {
        fxCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      }
      fxCtx.restore();
    });
    if (confetti.length) {
      fxRaf = requestAnimationFrame(fxLoop);
    } else {
      fxRaf = null;
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    }
  }

  /* ---- Floating +XP Pop ---- */
  function floatXP(text, targetElOrEvent) {
    const layer = document.getElementById('floating-xp-layer');
    if (!layer) return;
    let x = window.innerWidth * 0.5;
    let y = 160;
    if (targetElOrEvent && typeof targetElOrEvent.getBoundingClientRect === 'function') {
      const r = targetElOrEvent.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + 8;
    } else if (targetElOrEvent && targetElOrEvent.clientX) {
      x = targetElOrEvent.clientX;
      y = targetElOrEvent.clientY - 10;
    }
    const el = document.createElement('div');
    el.className = 'floating-xp';
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }

  /* ---- Full-Viewport Weather Particle System ---- */
  let wCanvas, wCtx, wMode = 'none', wParticles = [], wRaf = null;

  function setWeather(mode) {
    wMode = mode || 'none';
    if (!wCanvas) {
      wCanvas = document.getElementById('weather-canvas');
      if (wCanvas) wCtx = wCanvas.getContext('2d');
    }
    if (!wCanvas || !wCtx) return;
    wCanvas.width = window.innerWidth;
    wCanvas.height = window.innerHeight;
    wParticles = [];
    if (wRaf) { cancelAnimationFrame(wRaf); wRaf = null; }
    wCtx.clearRect(0, 0, wCanvas.width, wCanvas.height);

    if (wMode === 'none' || (window.App && App.state && App.state.settings.reducedMotion)) return;

    const count = wMode === 'rain' ? 75 : wMode === 'fireflies' ? 28 : 42;
    for (let i = 0; i < count; i++) {
      wParticles.push({
        x: Math.random() * wCanvas.width,
        y: Math.random() * wCanvas.height,
        r: wMode === 'snow' ? 1.5 + Math.random() * 3.2 : wMode === 'sakura' ? 4 + Math.random() * 4 : 2 + Math.random() * 2.5,
        vx: wMode === 'rain' ? -1.4 : wMode === 'sakura' ? 0.5 + Math.random() * 0.9 : (Math.random() - 0.5) * 0.6,
        vy: wMode === 'rain' ? 11 + Math.random() * 6 : wMode === 'fireflies' ? (Math.random() - 0.5) * 0.5 : 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        opacity: 0.35 + Math.random() * 0.55
      });
    }
    wLoop();
  }

  function wLoop() {
    if (!wCtx || wMode === 'none') return;
    wCtx.clearRect(0, 0, wCanvas.width, wCanvas.height);
    const W = wCanvas.width, H = wCanvas.height;

    wParticles.forEach((p) => {
      p.phase += 0.025;
      if (wMode === 'snow') {
        p.x += p.vx + Math.sin(p.phase) * 0.4;
        p.y += p.vy;
        if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
        wCtx.fillStyle = `rgba(255,255,255,${p.opacity})`;
        wCtx.beginPath(); wCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2); wCtx.fill();
      } else if (wMode === 'sakura') {
        p.x += p.vx + Math.sin(p.phase) * 0.8;
        p.y += p.vy;
        p.rot += 0.02;
        if (p.y > H + 16 || p.x > W + 16) { p.y = -16; p.x = Math.random() * W - 60; }
        wCtx.save();
        wCtx.translate(p.x, p.y);
        wCtx.rotate(p.rot);
        wCtx.fillStyle = `rgba(255, 192, 214, ${p.opacity})`;
        wCtx.beginPath();
        wCtx.ellipse(0, 0, p.r, p.r * 0.56, 0, 0, Math.PI * 2);
        wCtx.fill();
        wCtx.restore();
      } else if (wMode === 'rain') {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * (W + 120); }
        wCtx.strokeStyle = `rgba(175, 205, 255, ${p.opacity * 0.48})`;
        wCtx.lineWidth = 1.25;
        wCtx.beginPath();
        wCtx.moveTo(p.x, p.y);
        wCtx.lineTo(p.x - 4, p.y + 18);
        wCtx.stroke();
      } else if (wMode === 'fireflies') {
        p.x += Math.sin(p.phase * 0.8) * 0.7;
        p.y += Math.cos(p.phase * 0.6) * 0.5;
        if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
        const glow = 0.25 + 0.75 * Math.abs(Math.sin(p.phase));
        const grad = wCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.5);
        grad.addColorStop(0, `rgba(255, 236, 150, ${glow})`);
        grad.addColorStop(1, 'rgba(255, 236, 150, 0)');
        wCtx.fillStyle = grad;
        wCtx.beginPath(); wCtx.arc(p.x, p.y, p.r * 4.5, 0, Math.PI * 2); wCtx.fill();
      }
    });
    wRaf = requestAnimationFrame(wLoop);
  }

  window.addEventListener('resize', () => {
    if (fxCanvas) { fxCanvas.width = window.innerWidth; fxCanvas.height = window.innerHeight; }
    if (wCanvas && wMode !== 'none') { wCanvas.width = window.innerWidth; wCanvas.height = window.innerHeight; }
  });

  window.Effects = { burstConfetti, floatXP, setWeather };
})();
