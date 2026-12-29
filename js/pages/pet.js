/* ==========================================================================
   Bloom 2027 — Wholesome 3D Living Cat Sanctuary ("My Cat")
   - True 3D perspective stage (floor, shadows, food bowl, water, bed, yarn)
   - Real Growth over time: Tiny Kitten -> Playful Kit -> Teen -> Adult -> Elder
   - Daily Feeding (walks to food bowl & munches!)
   - Expressive 3D animations: Walk, Dance, Sing (with lullaby!), Happy, Sad, Sleep
   - Partner Romance & Baby Kittens (up to 4 kittens walking, dancing & growing!)
   ========================================================================== */
(function () {
  const { dateKey, parseKey, uid, escapeHTML } = window.BloomData;

  const STAGES = [
    { id: 'kitten', label: 'Tiny Kitten', minXp: 0, minDays: 0, scale: 0.68 },
    { id: 'kit', label: 'Playful Kit', minXp: 40, minDays: 3, scale: 0.80 },
    { id: 'teen', label: 'Teen Cat', minXp: 110, minDays: 7, scale: 0.90 },
    { id: 'adult', label: 'Adult Cat', minXp: 220, minDays: 14, scale: 1.00 },
    { id: 'elder', label: 'Wise Elder', minXp: 450, minDays: 30, scale: 1.06 }
  ];

  const COATS = {
    cream: { name: 'Cream', main: '#fff1dc', shade: '#d4b898', belly: '#fffdf9', ear: '#f4b5be', collar: '#cf7d5c' },
    lavender: { name: 'Lavender', main: '#e2d8f8', shade: '#a292d4', belly: '#faf8ff', ear: '#f4b2d2', collar: '#6358a8' },
    peach: { name: 'Ginger', main: '#ffd0ad', shade: '#cf885a', belly: '#fff7f0', ear: '#f4a2a0', collar: '#4c6f60' },
    mint: { name: 'Matcha', main: '#d4f0e2', shade: '#79b498', belly: '#f4fcf7', ear: '#f4b5be', collar: '#d48938' },
    tuxedo: { name: 'Tuxedo', main: '#3c4054', shade: '#1f2230', belly: '#f7f7f9', ear: '#e2a2b6', collar: '#d48938' },
    calico: { name: 'Calico', main: '#fff4e6', shade: '#cbb59c', belly: '#ffffff', ear: '#f4b0ba', collar: '#b2527c', spot: '#3c3438' }
  };

  const KITTEN_NAMES = ['Pebble', 'Miso', 'Boba', 'Cloud', 'Sprout', 'Taro', 'Nori', 'Waffle'];
  const PARTNER_NAMES = ['Ollie', 'Biscuit', 'Luna', 'Chai', 'Clover', 'Maple'];

  const ROOM_PROPS = [
    { id: 'lights', label: 'Fairy Lights', emoji: '✨', cost: 25, desc: 'Twinkling warm string lights' },
    { id: 'plants', label: 'Potted Plants', emoji: '🪴', cost: 30, desc: 'Swaying monstera & greenery' },
    { id: 'bed', label: 'Plush Cat Bed', emoji: '🛏️', cost: 35, desc: 'Cozy quilted cushion' },
    { id: 'bookshelf', label: 'Mini Bookshelf', emoji: '📚', cost: 45, desc: 'Pastel shelf with 2027 books' },
    { id: 'window', label: 'Sky Window', emoji: '🪟', cost: 55, desc: 'Animated clouds, rain & stars' }
  ];

  function ensurePetLife() {
    if (!App.state.petLife) {
      App.state.petLife = {
        name: 'Mochi',
        birthDate: dateKey(),
        growthXp: 0,
        hunger: 78,
        happiness: 84,
        energy: 88,
        bond: 12,
        lastCareTs: Date.now(),
        mealsToday: 0,
        lastMealDate: dateKey(),
        partner: null,
        kittens: [],
        log: []
      };
    }
    const pl = App.state.petLife;
    // Reset daily meal counter at midnight
    if (pl.lastMealDate !== dateKey()) {
      pl.lastMealDate = dateKey();
      pl.mealsToday = 0;
    }
    // Gentle real-time decay (never kills or harms cat!)
    const hrs = Math.max(0, (Date.now() - (pl.lastCareTs || Date.now())) / 3600000);
    if (hrs > 0.25) {
      pl.hunger = Math.max(10, Math.round(pl.hunger - hrs * 3.2));
      pl.energy = Math.min(100, Math.round(pl.energy + hrs * 1.5));
      if (pl.hunger < 30) pl.happiness = Math.max(20, Math.round(pl.happiness - hrs * 2.2));
      pl.lastCareTs = Date.now();
    }
    return pl;
  }

  function ageDays(pl) {
    const start = parseKey(pl.birthDate || dateKey());
    const now = parseKey(dateKey());
    return Math.max(0, Math.floor((now - start) / 86400000));
  }

  function stageOf(pl) {
    const days = ageDays(pl);
    let cur = STAGES[0];
    for (const s of STAGES) {
      if ((pl.growthXp || 0) >= s.minXp || days >= s.minDays) cur = s;
    }
    return cur;
  }

  function addLog(pl, text) {
    if (!pl.log) pl.log = [];
    pl.log.unshift({ id: uid('pl'), date: dateKey(), text });
    pl.log = pl.log.slice(0, 30);
  }

  function blendCoat(c1, c2) {
    const opts = [c1, c2, 'cream', 'peach', 'calico', 'lavender'];
    return opts[Math.floor(Math.random() * opts.length)];
  }

  /* ---- Full 3D Living Sanctuary Canvas Engine ---- */
  let sanctuaryRaf = null;
  let activeAction = 'walk'; // walk | dance | sing | happy | sad | sleep | feed
  let actionTimer = 0;
  let bowlFullness = 0.2;
  let particles = []; // floating hearts, music notes, zzz, crumbs

  // World positions for live family actors + interactive click-to-walk target
  const actors = {
    mom: { x: -20, z: 10, vx: 0.35, yaw: 0.3, targetX: null },
    partner: { x: 75, z: -10, vx: -0.25, yaw: -0.5 },
    kittens: []
  };
  const dustMotes = Array.from({ length: 18 }).map(() => ({
    x: Math.random(), y: Math.random() * 0.72, r: 1 + Math.random() * 1.8, vx: 0.0003 + Math.random() * 0.0004, p: Math.random() * 6
  }));

  function spawnParticle(x, y, text, color = '#e07a95') {
    particles.push({ x, y, vy: -0.6 - Math.random() * 0.7, vx: (Math.random() - 0.5) * 0.5, life: 1, text, color });
  }

  function shade(hex, f) {
    const n = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
    const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
    const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
    return `rgb(${r},${g},${b})`;
  }

  function rot3(p, yaw, pitch = 0.14) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const x1 = p.x * cy + p.z * sy;
    const z1 = -p.x * sy + p.z * cy;
    const cx = Math.cos(pitch), sx = Math.sin(pitch);
    const y2 = p.y * cx - z1 * sx;
    const z2 = p.y * sx + z1 * cx;
    return { x: x1, y: y2, z: z2 };
  }

  function drawCatActor(ctx, W, H, x, z, yaw, scale, coatKey, stateName, t, tag = '', isPartner = false) {
    const coat = COATS[coatKey] || COATS.cream;
    const focal = 420;
    const depth = focal / (focal + z);
    const sx = W / 2 + x * depth;
    const groundY = H * 0.72 + z * 0.42;

    const isWalk = stateName === 'walk' || stateName === 'feed';
    const isDance = stateName === 'dance';
    const isSing = stateName === 'sing';
    const isHappy = stateName === 'happy';
    const isSad = stateName === 'sad';
    const isSleep = stateName === 'sleep';

    const hop = isDance ? Math.abs(Math.sin(t * 7.5)) * 18 * scale
      : isHappy ? Math.abs(Math.sin(t * 6.5)) * 15 * scale
      : isWalk ? Math.abs(Math.sin(t * 8.2)) * 4.5 * scale
      : 0;
    const tilt = isDance ? Math.sin(t * 7.5) * 0.22 : isSing ? -0.14 : isSad ? 0.18 : 0;
    const headDip = stateName === 'feed' ? 14 : isSad ? 6 : 0;
    const cy = groundY - 28 * scale * depth - hop;
    const sc = scale * depth;

    // Ground soft shadow
    ctx.save();
    ctx.fillStyle = 'rgba(42,34,26,0.16)';
    ctx.beginPath();
    ctx.ellipse(sx, groundY + 4, 30 * sc * (1 - hop * 0.01), 9 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const parts = [];
    const addS = (lx, ly, lz, rx, ry, col, flat = false) => {
      const p = rot3({ x: lx, y: ly, z: lz }, yaw, 0.10 + tilt);
      const k = 260 / (260 - p.z);
      parts.push({ type: 's', z: p.z, x: sx + p.x * k * sc, y: cy + p.y * k * sc, rx: rx * k * sc, ry: ry * k * sc, col, flat });
    };
    const addT = (a, b, c, col, zb = 0) => {
      const pa = rot3(a, yaw, 0.10 + tilt), pb = rot3(b, yaw, 0.10 + tilt), pc = rot3(c, yaw, 0.10 + tilt);
      const m = (p) => { const k = 260 / (260 - p.z); return { x: sx + p.x * k * sc, y: cy + p.y * k * sc }; };
      parts.push({ type: 't', z: (pa.z + pb.z + pc.z) / 3 + zb, pts: [m(pa), m(pb), m(pc)], col });
    };

    // Multi-segment 3D Tail
    const tSegs = 5;
    for (let i = 0; i < tSegs; i++) {
      const wagSpd = isSad ? 1.8 : isHappy || isDance ? 9 : 4;
      const wagAmp = isSad ? 2 : isSleep ? 0.5 : 5 + i * 2.2;
      const wx = Math.sin(t * wagSpd + i * 0.6) * wagAmp;
      const ty = (isSleep ? 22 : isSad ? 20 : 12 - i * 4.5);
      const tz = isSleep ? -10 - i * 3 : -18 - i * 5.8;
      addS(wx, ty, tz, 4.8 - i * 0.3, 4.8 - i * 0.3, coat.main);
    }

    // 4 Animated 3D Legs (walking & dancing!)
    const lSwing = isWalk ? Math.sin(t * 8.2) * 8 : isDance ? Math.sin(t * 7.5) * 9 : 0;
    const bodyY = isSleep ? 18 : 13;
    if (!isSleep) {
      addS(-11, 27 - Math.max(0, lSwing * 0.5), 11 + lSwing, 6.2, 5.5, coat.belly);
      addS(11, 27 - Math.max(0, -lSwing * 0.5), 11 - lSwing, 6.2, 5.5, coat.belly);
      addS(-12, 26, -10 - lSwing * 0.7, 5.8, 5, coat.shade);
      addS(12, 26, -10 + lSwing * 0.7, 5.8, 5, coat.shade);
    }

    // Body + Belly
    const breath = 1 + Math.sin(t * 2.8) * 0.035;
    addS(0, bodyY, 0, (isSleep ? 25 : 21) * breath, (isSleep ? 14 : 18) * (2 - breath), coat.main);
    addS(0, bodyY + 2, 12, 12, 10, coat.belly, true);

    // Head
    const hy = (isSleep ? 6 : -11) + headDip;
    const hz = isSleep ? 14 : 5;
    addS(0, hy, hz, 22, 19.5, coat.main);
    if (coat.spot) {
      addS(-12, hy - 8, hz + 9, 8, 6.5, coat.collar, true);
      addS(12, hy - 5, hz + 9, 7, 6, coat.spot, true);
    }

    // Ears (droop gently when sad!)
    const droop = isSad ? 9 : 0;
    addT({ x: -19, y: hy - 8, z: hz - 1 }, { x: -7, y: hy - 14, z: hz + 1 }, { x: -18 - droop * 0.5, y: hy - 32 + droop, z: hz - 3 }, coat.main);
    addT({ x: -16, y: hy - 10, z: hz + 2 }, { x: -9, y: hy - 13, z: hz + 3 }, { x: -15 - droop * 0.4, y: hy - 25 + droop, z: hz + 1 }, coat.ear, 0.5);
    addT({ x: 19, y: hy - 8, z: hz - 1 }, { x: 7, y: hy - 14, z: hz + 1 }, { x: 18 + droop * 0.5, y: hy - 32 + droop, z: hz - 3 }, coat.main);
    addT({ x: 16, y: hy - 10, z: hz + 2 }, { x: 9, y: hy - 13, z: hz + 3 }, { x: 15 + droop * 0.4, y: hy - 25 + droop, z: hz + 1 }, coat.ear, 0.5);

    // Collar + cute bell (or bowtie for partner!)
    addS(0, bodyY - 9, hz + 4, 15, 3.8, isPartner ? '#4c6f60' : coat.collar, true);
    if (isPartner) {
      addT({ x: 0, y: bodyY - 6, z: hz + 15 }, { x: -7, y: bodyY - 10, z: hz + 15 }, { x: -7, y: bodyY - 2, z: hz + 15 }, '#d48938', 2);
      addT({ x: 0, y: bodyY - 6, z: hz + 15 }, { x: 7, y: bodyY - 10, z: hz + 15 }, { x: 7, y: bodyY - 2, z: hz + 15 }, '#d48938', 2);
    } else {
      addS(0, bodyY - 5, hz + 15, 3.8, 3.8, '#ffd468');
    }

    // Snout + nose + blush
    addS(0, hy + 5, hz + 18, 7, 4.8, coat.belly, true);
    addS(0, hy + 3, hz + 22, 2.8, 2.1, '#3b2934');
    addS(-12, hy + 5, hz + 16, 4.5, 2.8, 'rgba(245,148,172,0.55)', true);
    addS(12, hy + 5, hz + 16, 4.5, 2.8, 'rgba(245,148,172,0.55)', true);

    parts.sort((a, b) => a.z - b.z);
    parts.forEach((p) => {
      if (p.type === 't') {
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.moveTo(p.pts[0].x, p.pts[0].y); ctx.lineTo(p.pts[1].x, p.pts[1].y); ctx.lineTo(p.pts[2].x, p.pts[2].y);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, Math.max(0.5, p.rx), Math.max(0.5, p.ry), 0, 0, Math.PI * 2);
        if (p.flat || !p.col.startsWith('#')) {
          ctx.fillStyle = p.col;
        } else {
          const g = ctx.createRadialGradient(p.x - p.rx * 0.3, p.y - p.ry * 0.32, p.rx * 0.1, p.x, p.y, Math.max(p.rx, p.ry) * 1.15);
          g.addColorStop(0, '#fff');
          g.addColorStop(0.28, p.col);
          g.addColorStop(0.9, shade(p.col, 0.85));
          g.addColorStop(1, shade(p.col, 0.72));
          ctx.fillStyle = g;
        }
        ctx.fill();
      }
    });

    // Expressive Face Overlay
    const eL = rot3({ x: -8.5, y: hy - 1, z: hz + 19.5 }, yaw, 0.10 + tilt);
    const eR = rot3({ x: 8.5, y: hy - 1, z: hz + 19.5 }, yaw, 0.10 + tilt);
    const mp = rot3({ x: 0, y: hy + 6.5, z: hz + 21 }, yaw, 0.10 + tilt);

    const drawEye = (ep) => {
      if (ep.z < 4) return;
      const k = 260 / (260 - ep.z);
      const ex = sx + ep.x * k * sc, ey = cy + ep.y * k * sc;
      ctx.save();
      if (isHappy || isDance) {
        ctx.strokeStyle = '#261f2d'; ctx.lineWidth = 2.3 * sc; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(ex, ey + 2 * sc, 4 * sc, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      } else if (isSleep || Math.sin(t * 0.9) > 0.97) {
        ctx.strokeStyle = '#261f2d'; ctx.lineWidth = 2 * sc; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ex - 3.5 * sc, ey); ctx.lineTo(ex + 3.5 * sc, ey); ctx.stroke();
      } else {
        ctx.fillStyle = '#231c2e';
        ctx.beginPath(); ctx.ellipse(ex, ey, 3.4 * sc, 4.2 * sc, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(ex - 1 * sc, ey - 1.5 * sc, 1.35 * sc, 0, Math.PI * 2); ctx.fill();
        if (isSad) {
          // Tiny watery tear sheen
          ctx.fillStyle = 'rgba(130,200,255,0.85)';
          ctx.beginPath(); ctx.arc(ex + 1.5 * sc, ey + 3.2 * sc, 1.5 * sc, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    };
    drawEye(eL); drawEye(eR);

    // Mouth (singing opens O mouth!)
    if (mp.z > 6) {
      const k = 260 / (260 - mp.z);
      const mx = sx + mp.x * k * sc, my = cy + mp.y * k * sc;
      if (isSing) {
        ctx.fillStyle = '#d46b82';
        ctx.beginPath(); ctx.ellipse(mx, my, 3.6 * sc, (3 + Math.abs(Math.sin(t * 8)) * 2.8) * sc, 0, 0, Math.PI * 2); ctx.fill();
      } else if (isSad) {
        ctx.strokeStyle = '#3b2934'; ctx.lineWidth = 1.6 * sc; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(mx, my + 3.5 * sc, 3.4 * sc, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      } else {
        ctx.strokeStyle = '#3b2934'; ctx.lineWidth = 1.5 * sc; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(mx - 2.3 * sc, my, 2.3 * sc, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.arc(mx + 2.3 * sc, my, 2.3 * sc, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      }
    }

    // Soft floating name tag
    if (tag) {
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(tag).width + 14;
      ctx.beginPath(); ctx.roundRect(sx - tw / 2, groundY + 12, tw, 20, 10); ctx.fill();
      ctx.fillStyle = '#2c2622';
      ctx.fillText(tag, sx, groundY + 26);
    }

    return { sx, sy: cy - 30 * sc };
  }

  function startSanctuaryLoop(canvas) {
    if (sanctuaryRaf) cancelAnimationFrame(sanctuaryRaf);
    const ctx = canvas.getContext('2d');
    let t = 0;

    function frame() {
      if (!document.body.contains(canvas)) { sanctuaryRaf = null; return; }
      const pl = ensurePetLife();
      const s = App.state.settings;
      const momCoat = s.pet3dCoat || 'cream';
      const st = stageOf(pl);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = canvas.clientWidth || 720;
      const H = canvas.clientHeight || 390;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      t += 0.016;

      if (actionTimer > 0) {
        actionTimer -= 0.016;
        if (actionTimer <= 0) activeAction = pl.hunger < 25 ? 'sad' : 'walk';
      }

      // 1. Cozy Sunlit Room / Meadow Horizon
      const dark = document.documentElement.getAttribute('data-theme') === 'aurora';
      const skyG = ctx.createLinearGradient(0, 0, 0, H * 0.56);
      skyG.addColorStop(0, dark ? '#1f2542' : '#f4efe7');
      skyG.addColorStop(1, dark ? '#2a3356' : '#e8efe9');
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, W, H * 0.56);

      // Soft warm window light shaft
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(255,220,160,0.06)' : 'rgba(255,248,225,0.52)';
      ctx.beginPath(); ctx.moveTo(W * 0.14, 0); ctx.lineTo(W * 0.42, 0); ctx.lineTo(W * 0.62, H * 0.72); ctx.lineTo(W * 0.05, H * 0.72); ctx.closePath(); ctx.fill();
      ctx.restore();

      const ap = pl.activeProps || {};
      // Unlocked Room Prop: Animated Sky Window (clouds / stars / rain!)
      if (ap.window) {
        const wx = W * 0.62, wy = 34, ww = 112, wh = 86;
        ctx.save();
        ctx.fillStyle = dark ? '#141b36' : '#cfe3f5';
        ctx.beginPath(); ctx.roundRect(wx, wy, ww, wh, 12); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.roundRect(wx, wy, ww, wh, 12); ctx.clip();
        if (dark) {
          for (let i = 0; i < 9; i++) {
            ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
            ctx.fillStyle = '#fff9d6';
            ctx.beginPath(); ctx.arc(wx + 14 + (i * 19) % 92, wy + 16 + (i * 23) % 58, 1.5, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          const cx1 = wx + ((t * 10) % (ww + 50)) - 25;
          ctx.fillStyle = 'rgba(255,255,255,0.78)';
          ctx.beginPath(); ctx.ellipse(cx1, wy + 28, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : '#fff';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect(wx, wy, ww, wh, 12); ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
        ctx.restore();
      }

      // Unlocked Room Prop: Twinkling Fairy Lights!
      if (ap.lights) {
        ctx.save();
        ctx.strokeStyle = dark ? 'rgba(255,240,200,0.4)' : 'rgba(92,80,68,0.25)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 20);
        ctx.quadraticCurveTo(W * 0.25, 58, W * 0.5, 22);
        ctx.quadraticCurveTo(W * 0.75, 58, W, 20);
        ctx.stroke();
        for (let i = 1; i < 15; i++) {
          const u = i / 15;
          const lx = W * u;
          const ly = 20 + Math.sin(u * Math.PI * 2) * 18 * (u < 0.5 ? 1 : -1) + 12;
          const glow = 0.55 + 0.45 * Math.sin(t * 3.5 + i * 0.9);
          const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 12);
          g.addColorStop(0, `rgba(255,226,138,${glow})`);
          g.addColorStop(1, 'rgba(255,226,138,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(lx, ly, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff5cc';
          ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Unlocked Room Prop: Mini Bookshelf
      if (ap.bookshelf) {
        const bx = W * 0.14, by = H * 0.34;
        ctx.fillStyle = dark ? '#343a54' : '#d8c3a5';
        ctx.beginPath(); ctx.roundRect(bx, by, 76, 92, 6); ctx.fill();
        ctx.fillStyle = dark ? '#262b42' : '#efe3d2';
        ctx.fillRect(bx + 6, by + 8, 64, 34);
        ctx.fillRect(bx + 6, by + 48, 64, 34);
        ['#cf7d5c', '#4c6f60', '#d48938', '#6358a8', '#b2527c'].forEach((bc, i) => {
          ctx.fillStyle = bc;
          ctx.fillRect(bx + 12 + i * 11, by + 16 + (i % 2) * 4, 8, 26 - (i % 2) * 4);
          ctx.fillRect(bx + 14 + i * 10, by + 56, 8, 26);
        });
      }

      // Animated Floating Dust Motes
      dustMotes.forEach((dm) => {
        dm.x = (dm.x + dm.vx) % 1;
        dm.p += 0.02;
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.35 * Math.sin(dm.p);
        ctx.fillStyle = dark ? '#dce2ff' : '#fffdf4';
        ctx.beginPath(); ctx.arc(dm.x * W, dm.y * H + Math.sin(dm.p) * 5, dm.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Floor with perspective lines
      const flG = ctx.createLinearGradient(0, H * 0.56, 0, H);
      flG.addColorStop(0, dark ? '#242b3d' : '#efe3d2');
      flG.addColorStop(1, dark ? '#1b2030' : '#dfceb8');
      ctx.fillStyle = flG;
      ctx.fillRect(0, H * 0.56, W, H * 0.44);

      // Cozy round rug
      ctx.fillStyle = dark ? 'rgba(140,160,245,0.16)' : 'rgba(255,255,255,0.62)';
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(76,111,96,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(W / 2, H * 0.73, Math.min(250, W * 0.34), 56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Unlocked Room Prop: Potted Monstera Plant
      if (ap.plants) {
        const px = W * 0.85, py = H * 0.56;
        const sway = Math.sin(t * 1.8) * 3;
        ctx.fillStyle = '#cf7d5c';
        ctx.beginPath(); ctx.roundRect(px - 16, py + 12, 32, 34, 6); ctx.fill();
        ctx.fillStyle = '#4c6f60';
        ctx.beginPath(); ctx.ellipse(px - 12 + sway, py - 2, 16, 9, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(px + 12 + sway, py - 6, 15, 8, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#668d7b';
        ctx.beginPath(); ctx.ellipse(px + sway * 0.7, py - 14, 10, 18, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Unlocked Room Prop: Plush Cat Bed
      if (ap.bed) {
        const bx = W * 0.34, by = H * 0.65;
        ctx.fillStyle = '#d8ccf0';
        ctx.beginPath(); ctx.ellipse(bx, by, 42, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f2ecfa';
        ctx.beginPath(); ctx.ellipse(bx, by - 3, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Food Bowl (left foreground)
      const bowlX = W * 0.20, bowlY = H * 0.77;
      ctx.fillStyle = 'rgba(40,30,20,0.14)';
      ctx.beginPath(); ctx.ellipse(bowlX, bowlY + 8, 28, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cf7d5c';
      ctx.beginPath(); ctx.roundRect(bowlX - 24, bowlY - 6, 48, 16, 8); ctx.fill();
      ctx.fillStyle = '#fff9f2';
      ctx.beginPath(); ctx.ellipse(bowlX, bowlY - 6, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (bowlFullness > 0.1 || pl.hunger > 40) {
        ctx.fillStyle = '#8e5a3c';
        for (let i = 0; i < 6; i++) {
          ctx.beginPath(); ctx.arc(bowlX - 10 + i * 4, bowlY - 7 - (i % 2) * 3, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = dark ? '#cfd4ea' : '#5c564f';
      ctx.font = '700 10px Plus Jakarta Sans, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('FOOD BOWL', bowlX, bowlY + 24);

      // Yarn ball (right foreground)
      const yx = W * 0.80, yy = H * 0.78;
      ctx.fillStyle = '#e08fa4';
      ctx.beginPath(); ctx.arc(yx, yy, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(yx, yy, 10, -0.5, 2.2); ctx.stroke();

      // Update Mom motion
      const m = actors.mom;
      if (activeAction === 'feed') {
        const tx = -W * 0.25;
        m.x += (tx - m.x) * 0.04;
        m.yaw += (-0.75 - m.yaw) * 0.08;
      } else if (activeAction === 'walk') {
        if (m.targetX !== null) {
          const dx = m.targetX - m.x;
          if (Math.abs(dx) < 6) {
            m.targetX = null;
          } else {
            m.x += Math.sign(dx) * 1.45;
            m.yaw += ((dx > 0 ? 0.55 : -0.55) - m.yaw) * 0.1;
          }
        } else {
          m.x += m.vx;
          if (m.x > 130) m.vx = -Math.abs(m.vx);
          if (m.x < -120) m.vx = Math.abs(m.vx);
          m.yaw += ((m.vx > 0 ? 0.55 : -0.55) - m.yaw) * 0.06;
        }
      } else if (activeAction === 'dance') {
        m.yaw = Math.sin(t * 4) * 0.75;
        if (Math.random() < 0.05) spawnParticle(W / 2 + m.x, H * 0.52, ['♪', '♫', '✨'][Math.floor(Math.random() * 3)], '#cf7d5c');
      } else if (activeAction === 'sing') {
        m.yaw += (0 - m.yaw) * 0.06;
        if (Math.random() < 0.06) spawnParticle(W / 2 + m.x + 10, H * 0.48, ['♪', '♫'][Math.floor(Math.random() * 2)], '#6358a8');
      } else if (activeAction === 'happy') {
        m.yaw = Math.sin(t * 2) * 0.35;
        if (Math.random() < 0.05) spawnParticle(W / 2 + m.x, H * 0.50, '💕');
      } else if (activeAction === 'sleep') {
        if (Math.random() < 0.025) spawnParticle(W / 2 + m.x + 18, H * 0.56, 'z', '#827e99');
      }

      // Sync kittens list
      while (actors.kittens.length < (pl.kittens || []).length) {
        actors.kittens.push({ x: (Math.random() - 0.5) * 180, z: 22 + Math.random() * 22, vx: (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.2), yaw: 0 });
      }
      actors.kittens.length = (pl.kittens || []).length;

      // Build render queue sorted by Z depth!
      const drawList = [];
      drawList.push({ z: m.z, draw: () => drawCatActor(ctx, W, H, m.x, m.z, m.yaw, st.scale * 1.15, momCoat, activeAction, t, `${pl.name} · ${st.label}`, false) });

      if (pl.partner) {
        const pt = actors.partner;
        if (activeAction === 'walk') {
          pt.x += pt.vx;
          if (pt.x > 165) pt.vx = -Math.abs(pt.vx);
          if (pt.x < -90) pt.vx = Math.abs(pt.vx);
          pt.yaw += ((pt.vx > 0 ? 0.5 : -0.5) - pt.yaw) * 0.06;
        }
        if (Math.random() < 0.008 && Math.abs(pt.x - m.x) < 110) {
          spawnParticle(W / 2 + (pt.x + m.x) / 2, H * 0.52, '💕');
        }
        const pAct = (activeAction === 'dance' || activeAction === 'happy' || activeAction === 'sleep' || activeAction === 'sing') ? activeAction : 'walk';
        drawList.push({ z: pt.z, draw: () => drawCatActor(ctx, W, H, pt.x, pt.z, pt.yaw, 1.12, pl.partner.coat || 'tuxedo', pAct, t + 0.7, `${pl.partner.name} 💕`, true) });
      }

      (pl.kittens || []).forEach((kit, i) => {
        const ka = actors.kittens[i];
        if (!ka) return;
        if (activeAction !== 'sleep') {
          ka.x += ka.vx;
          if (ka.x > 190) ka.vx = -Math.abs(ka.vx);
          if (ka.x < -190) ka.vx = Math.abs(ka.vx);
          ka.yaw += ((ka.vx > 0 ? 0.5 : -0.5) - ka.yaw) * 0.08;
        }
        const kAct = (activeAction === 'dance' || activeAction === 'happy' || activeAction === 'sleep') ? activeAction : 'walk';
        drawList.push({ z: ka.z, draw: () => drawCatActor(ctx, W, H, ka.x, ka.z, ka.yaw, 0.58, kit.coat || 'cream', kAct, t + i * 1.1, kit.name, false) });
      });

      drawList.sort((a, b) => a.z - b.z).forEach((d) => d.draw());

      // Particles
      particles = particles.filter((p) => p.life > 0.02);
      particles.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.life -= 0.015;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.font = '700 18px Plus Jakarta Sans, sans-serif';
        ctx.fillStyle = p.color;
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      });

      sanctuaryRaf = requestAnimationFrame(frame);
    }
    frame();
  }

  function render(container) {
    const pl = ensurePetLife();
    const st = stageOf(pl);
    const days = ageDays(pl);
    const sceneKey = Scene.getActiveSceneKey(App.state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;
    const nextStage = STAGES[STAGES.findIndex((s) => s.id === st.id) + 1];
    const canInvitePartner = !pl.partner && ((pl.growthXp || 0) >= 60 || days >= 3);
    const canHaveKitten = pl.partner && (pl.partner.bond || 0) >= 100 && (pl.kittens || []).length < 4;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'pet' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">3D COMPANION SANCTUARY</div>
            <h1 class="page-title">${escapeHTML(pl.name)}'s World</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${days}d</div>
            <div class="kpi-sub">${st.label} · ${pl.kittens.length} kitten${pl.kittens.length === 1 ? '' : 's'}</div>
          </div>
        </section>

        <!-- Full 3D Living Stage -->
        <section class="glass-card reveal reveal-1" style="padding:14px;">
          <canvas id="cat-sanctuary-canvas" style="width:100%;height:390px;border-radius:18px;display:block;cursor:pointer;"></canvas>

          <!-- Expressive 3D Action Controls -->
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px;">
            <div class="chip-wrap">
              ${[
                ['walk', '🚶 Walk'], ['dance', '💃 Dance'], ['sing', '🎵 Sing'],
                ['happy', '😊 Happy'], ['sad', '🥺 Sad'], ['sleep', '😴 Sleep']
              ].map(([id, lbl]) => `<button class="chip chip-btn ${activeAction === id ? 'active' : ''}" data-cact="${id}">${lbl}</button>`).join('')}
            </div>
            <div class="chip-wrap">
              <button class="btn btn-primary btn-xs" data-cfeed="salmon">🐟 Feed Salmon</button>
              <button class="btn btn-soft btn-xs" data-cfeed="milk">🥣 Milk</button>
              <button class="btn btn-glass btn-xs" data-cfeed="treat">🍗 Treat</button>
              ${(pl.goldenTreats || 0) > 0 ? `<button class="btn btn-primary btn-xs" id="feed-golden-btn" style="background:linear-gradient(135deg,#e2a43b,#f2c85b);color:#2b1f0b;">✨ Golden Fish (${pl.goldenTreats})</button>` : ''}
              <button class="btn btn-glass btn-xs" id="cat-cuddle-btn">💕 Cuddle</button>
            </div>
          </div>
          <div class="muted" style="font-size:11px;margin-top:8px;">Tip: Click anywhere on the room floor to call ${escapeHTML(pl.name)} over! Complete all daily habits on Today to earn a ✨ Golden Fish Treat.</div>
        </section>

        <!-- Vital Stats & Daily Care -->
        <div class="settings-grid reveal reveal-2">
          <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
            <div class="section-header" style="margin-bottom:2px;">
              <div>
                <h2 class="section-title">Growth & Care</h2>
                <div class="section-sub">${nextStage ? `Next stage: ${nextStage.label} (${nextStage.minXp} XP)` : 'Max stage reached — Wise Elder!'}</div>
              </div>
              <button class="btn btn-glass btn-xs" id="cat-rename-btn">Rename</button>
            </div>
            ${[
              ['Fullness (Feed daily)', pl.hunger, '#cf7d5c'],
              ['Happiness', pl.happiness, '#4c6f60'],
              ['Energy', pl.energy, '#4b80b8'],
              ['Bond & Growth', Math.min(100, Math.round(((pl.growthXp || 0) / (nextStage ? nextStage.minXp : 450)) * 100)), '#d48938']
            ].map(([lbl, pct, col]) => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:5px;">
                  <span>${lbl}</span><span class="mono-num">${pct}%</span>
                </div>
                <div class="goal-bar-track" style="height:9px;"><div class="goal-bar-fill" style="width:${pct}%;background:${col};"></div></div>
              </div>
            `).join('')}
            <div class="muted" style="font-size:11.5px;">Meals today: <strong>${pl.mealsToday || 0}</strong> · Total growth XP: <strong>${pl.growthXp || 0}</strong></div>
            <div class="field" style="margin-top:4px;">
              <label>Coat color</label>
              <div class="swatch-row">
                ${Object.entries(COATS).map(([k, info]) =>
                  `<button type="button" class="swatch-dot ${(App.state.settings.pet3dCoat || 'cream') === k ? 'active' : ''}" data-ccoat="${k}" style="background:${info.main};" title="${info.name}"></button>`
                ).join('')}
              </div>
            </div>
          </section>

          <!-- Family Tree: Partner & Baby Kittens -->
          <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
            <div class="section-header" style="margin-bottom:2px;">
              <div>
                <h2 class="section-title">Family & Partner 💕</h2>
                <div class="section-sub">Care daily to meet a partner & raise adorable 3D kittens</div>
              </div>
            </div>

            ${!pl.partner ? `
              <div class="glass-sub" style="padding:14px;display:flex;flex-direction:column;gap:8px;">
                <div style="font-size:13px;font-weight:700;">${escapeHTML(pl.name)} is growing peacefully!</div>
                <div class="muted" style="font-size:12px;">Feed, play, and cuddle until she reaches <strong>60 Growth XP</strong> (or Day 3) to invite her partner cat! (${pl.growthXp || 0}/60 XP)</div>
                <button class="btn ${canInvitePartner ? 'btn-primary' : 'btn-glass'} btn-xs" id="invite-partner-btn" style="align-self:flex-start;">
                  ${canInvitePartner ? '🐾 Invite partner cat!' : '🔒 Meet partner (60 XP)'}
                </button>
              </div>
            ` : `
              <div class="glass-sub" style="padding:13px;display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:13.5px;font-weight:800;">💕 Partner: ${escapeHTML(pl.partner.name)}</span>
                  <button class="btn btn-glass btn-xs" id="partner-play-btn">Bond +25%</button>
                </div>
                <div class="goal-bar-track" style="height:8px;"><div class="goal-bar-fill" style="width:${Math.min(100, pl.partner.bond || 0)}%;background:#cf7d5c;"></div></div>
                <div class="muted" style="font-size:11.5px;">Partner bond: ${pl.partner.bond || 0}% · ${(pl.kittens || []).length}/4 kittens</div>
                ${canHaveKitten ? `<button class="btn btn-primary btn-xs" id="welcome-kitten-btn" style="align-self:flex-start;">🍼 Welcome a new baby kitten!</button>` : ''}
              </div>
            `}

            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:11.5px;font-weight:800;color:var(--text-secondary);">KITTENS (${(pl.kittens || []).length})</div>
              ${(pl.kittens || []).map((k) => `
                <div class="tx-row" style="padding:8px 12px;">
                  <span class="swatch-dot" style="background:${(COATS[k.coat] || COATS.cream).main};width:22px;height:22px;"></span>
                  <div class="tx-info">
                    <div class="tx-title">${escapeHTML(k.name)}</div>
                    <div class="tx-meta">Born ${k.birthDate} · ${(COATS[k.coat] || COATS.cream).name} coat</div>
                  </div>
                  <button class="btn btn-glass btn-xs" data-kren="${k.id}">Rename</button>
                </div>
              `).join('') || `<span class="muted" style="font-size:12px;">No kittens yet — grow love with her partner to start a family!</span>`}
            </div>
          </section>
        </div>

        <!-- Room Decor Shop & Life Memory Book -->
        <section class="glass-card reveal reveal-3">
          <div class="section-header">
            <div>
              <h2 class="section-title">Cozy room decor</h2>
              <div class="section-sub">Unlock animated room props using your planner XP (Available: ${(App.state.xp || 0).toLocaleString()} XP)</div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;">
            ${ROOM_PROPS.map((pr) => {
              const owned = (pl.ownedProps || []).includes(pr.id);
              const on = Boolean(pl.activeProps && pl.activeProps[pr.id]);
              return `
                <div class="glass-sub" style="padding:12px;display:flex;flex-direction:column;gap:6px;">
                  <div style="font-size:14px;font-weight:800;">${pr.emoji} ${pr.label}</div>
                  <div class="muted" style="font-size:11px;">${pr.desc}</div>
                  <button class="btn ${on ? 'btn-primary' : owned ? 'btn-soft' : 'btn-glass'} btn-xs" data-rprop="${pr.id}" style="align-self:flex-start;margin-top:4px;">
                    ${owned ? (on ? 'Shown ✓' : 'Show prop') : `Unlock · ${pr.cost} XP`}
                  </button>
                </div>`;
            }).join('')}
          </div>
        </section>

        <!-- Life Milestone Log -->
        <section class="glass-card reveal reveal-4">
          <h2 class="section-title" style="margin-bottom:10px;">Life memory book</h2>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${(pl.log || []).slice(0, 12).map((l) => `<span class="chip">${l.date} · ${escapeHTML(l.text)}</span>`).join('') || `<span class="muted" style="font-size:12.5px;">Feed ${escapeHTML(pl.name)} to start writing her story!</span>`}
          </div>
        </section>
      </div>
    `;

    const sanctCanvas = container.querySelector('#cat-sanctuary-canvas');
    startSanctuaryLoop(sanctCanvas);

    // Click anywhere on floor -> Mochi walks playfully over to you!
    sanctCanvas.addEventListener('click', (e) => {
      const r = sanctCanvas.getBoundingClientRect();
      const targetX = ((e.clientX - r.left) / r.width - 0.5) * (r.width * 0.65);
      actors.mom.targetX = Math.max(-180, Math.min(180, targetX));
      activeAction = 'walk';
      actionTimer = 8;
      spawnParticle(e.clientX - r.left, e.clientY - r.top, '✨', '#cf7d5c');
      AudioFX.sfx.click();
    });

    // Golden Fish Treat button!
    const gBtn = container.querySelector('#feed-golden-btn');
    if (gBtn) {
      gBtn.addEventListener('click', () => {
        if ((pl.goldenTreats || 0) <= 0) return;
        pl.goldenTreats--;
        pl.hunger = 100;
        pl.happiness = 100;
        pl.growthXp = (pl.growthXp || 0) + 35;
        pl.mealsToday = (pl.mealsToday || 0) + 1;
        if (pl.partner) pl.partner.bond = Math.min(100, (pl.partner.bond || 0) + 25);
        activeAction = 'dance';
        actionTimer = 8;
        AudioFX.sfx.celebrate();
        Effects.burstConfetti();
        addLog(pl, 'Feasted on a Golden Fish Treat ✨');
        App.save(); render(container);
      });
    }

    // Room Decor Shop unlock / toggle
    container.querySelectorAll('[data-rprop]').forEach((b) => {
      b.addEventListener('click', () => {
        const pid = b.dataset.rprop;
        const prop = ROOM_PROPS.find((x) => x.id === pid);
        if (!prop) return;
        if (!pl.ownedProps) pl.ownedProps = [];
        if (!pl.activeProps) pl.activeProps = {};
        if (!pl.ownedProps.includes(pid)) {
          if ((App.state.xp || 0) < prop.cost) {
            return App.toast(`Need ${prop.cost} XP — tick a few habits or journal today!`);
          }
          App.state.xp -= prop.cost;
          pl.ownedProps.push(pid);
          pl.activeProps[pid] = true;
          AudioFX.sfx.celebrate();
          Effects.burstConfetti();
          addLog(pl, `Decorated room with ${prop.label} ${prop.emoji}`);
          App.toast(`Unlocked ${prop.label}! ${prop.emoji}`);
        } else {
          pl.activeProps[pid] = !pl.activeProps[pid];
          AudioFX.sfx.click();
        }
        App.save(); render(container);
      });
    });

    container.querySelectorAll('[data-cact]').forEach((b) => {
      b.addEventListener('click', () => {
        activeAction = b.dataset.cact;
        actionTimer = 14;
        if (activeAction === 'sing') AudioFX.sfx.meowSong();
        if (activeAction === 'dance') AudioFX.sfx.danceTune();
        if (activeAction === 'sad') AudioFX.sfx.sadSigh();
        if (activeAction === 'happy') AudioFX.sfx.meow();
        render(container);
      });
    });

    container.querySelectorAll('[data-cfeed]').forEach((b) => {
      b.addEventListener('click', () => {
        const meal = b.dataset.cfeed;
        const boost = meal === 'salmon' ? 26 : meal === 'treat' ? 18 : 20;
        const prevStage = stageOf(pl).id;
        pl.hunger = Math.min(100, pl.hunger + boost);
        pl.happiness = Math.min(100, pl.happiness + 10);
        pl.growthXp = (pl.growthXp || 0) + 15;
        pl.mealsToday = (pl.mealsToday || 0) + 1;
        pl.lastCareTs = Date.now();
        if (pl.partner) pl.partner.bond = Math.min(100, (pl.partner.bond || 0) + 15);
        bowlFullness = 1;
        activeAction = 'feed';
        actionTimer = 4.5;
        AudioFX.sfx.munch();
        App.addXP(8, b, `${pl.name} fed`);
        addLog(pl, `Ate ${meal} happily`);
        if (stageOf(pl).id !== prevStage) {
          AudioFX.sfx.celebrate();
          Effects.burstConfetti();
          addLog(pl, `Grew into ${stageOf(pl).label}!`);
          App.toast(`${pl.name} grew into a ${stageOf(pl).label}! 🎉`);
        }
        App.save(); render(container);
      });
    });

    container.querySelector('#cat-cuddle-btn').addEventListener('click', () => {
      pl.happiness = Math.min(100, pl.happiness + 12);
      pl.growthXp = (pl.growthXp || 0) + 6;
      pl.bond = Math.min(100, (pl.bond || 0) + 8);
      if (pl.partner) pl.partner.bond = Math.min(100, (pl.partner.bond || 0) + 10);
      activeAction = 'happy'; actionTimer = 5;
      AudioFX.sfx.meow();
      App.save(); render(container);
    });

    container.querySelectorAll('[data-ccoat]').forEach((b) => {
      b.addEventListener('click', () => {
        App.state.settings.pet3dCoat = b.dataset.ccoat;
        App.save(); render(container);
      });
    });

    container.querySelector('#cat-rename-btn').addEventListener('click', () => {
      App.openModal({
        title: 'Rename your cat',
        bodyHTML: `<div class="field"><label>Cat’s name</label><input class="input" id="cr-name" value="${escapeHTML(pl.name)}" /></div>`,
        footerHTML: `<button class="btn btn-primary" id="cr-save">Save</button>`,
        onMount: (mb, mf) => mf.querySelector('#cr-save').addEventListener('click', () => {
          pl.name = mb.querySelector('#cr-name').value.trim() || 'Mochi';
          App.save(); App.closeModal(); render(container);
        })
      });
    });

    const inv = container.querySelector('#invite-partner-btn');
    if (inv) {
      inv.addEventListener('click', () => {
        if (!canInvitePartner) return App.toast(`Feed & care until ${pl.name} reaches 60 Growth XP (or Day 3)!`);
        const pName = PARTNER_NAMES[Math.floor(Math.random() * PARTNER_NAMES.length)];
        const pCoats = Object.keys(COATS).filter((c) => c !== App.state.settings.pet3dCoat);
        const pCoat = pCoats[Math.floor(Math.random() * pCoats.length)];
        pl.partner = { name: pName, coat: pCoat, bond: 20, metDate: dateKey() };
        addLog(pl, `Met partner cat ${pName} 💕`);
        activeAction = 'happy'; actionTimer = 6;
        AudioFX.sfx.celebrate();
        Effects.burstConfetti();
        App.toast(`${pl.name} met ${pName}! 💕`);
        App.save(); render(container);
      });
    }

    const pb = container.querySelector('#partner-play-btn');
    if (pb) {
      pb.addEventListener('click', () => {
        pl.partner.bond = Math.min(100, (pl.partner.bond || 0) + 25);
        pl.happiness = Math.min(100, pl.happiness + 10);
        activeAction = 'dance'; actionTimer = 5;
        AudioFX.sfx.danceTune();
        App.save(); render(container);
      });
    }

    const wk = container.querySelector('#welcome-kitten-btn');
    if (wk) {
      wk.addEventListener('click', () => {
        const used = new Set((pl.kittens || []).map((k) => k.name));
        const name = KITTEN_NAMES.find((n) => !used.has(n)) || `Kitten ${pl.kittens.length + 1}`;
        const coat = blendCoat(App.state.settings.pet3dCoat || 'cream', pl.partner.coat || 'tuxedo');
        pl.kittens.push({ id: uid('kit'), name, coat, birthDate: dateKey() });
        pl.partner.bond = 30; // Needs bonding again before next kitten!
        addLog(pl, `Welcomed baby kitten ${name} 🍼`);
        activeAction = 'happy'; actionTimer = 7;
        AudioFX.sfx.celebrate();
        Effects.burstConfetti();
        App.toast(`Baby kitten ${name} joined the family! 🐾💕`);
        App.save(); render(container);
      });
    }

    container.querySelectorAll('[data-kren]').forEach((b) => {
      b.addEventListener('click', () => {
        const kit = pl.kittens.find((x) => x.id === b.dataset.kren);
        if (!kit) return;
        App.openModal({
          title: 'Rename kitten',
          bodyHTML: `<div class="field"><label>Name</label><input class="input" id="kr-name" value="${escapeHTML(kit.name)}" /></div>`,
          footerHTML: `<button class="btn btn-primary" id="kr-save">Save</button>`,
          onMount: (mb, mf) => mf.querySelector('#kr-save').addEventListener('click', () => {
            kit.name = mb.querySelector('#kr-name').value.trim() || kit.name;
            App.save(); App.closeModal(); render(container);
          })
        });
      });
    });
  }

  App.registerPage('pet', { render });
})();
