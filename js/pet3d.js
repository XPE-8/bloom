/* ==========================================================================
   Bloom 2027 — True Interactive 3D Glossy Companion Engine
   (100% zero-dependency, offline-safe, 60fps real 3D perspective + lighting!)
   Species: Cat (default!), Fox, Shiba Pup, Star Owl
   Coat colors: Cream, Lavender, Peach, Mint, Midnight, Calico
   Accessories: None, Beanie, Crown, Wizard Hat, Scarf, Sunglasses, Headphones
   Interactions: Drag 360°, cursor tracking, click/pet purr + hearts,
                 auto-react to habits, water, focus timer & night sleep!
   ========================================================================== */
(function () {
  const SPECIES = {
    cat: { label: 'Mochi Cat', emoji: '🐱' },
    fox: { label: 'Kitsune Fox', emoji: '🦊' },
    shiba: { label: 'Cloud Pup', emoji: '🐶' },
    owl: { label: 'Star Owl', emoji: '🦉' }
  };

  const COATS = {
    cream: { name: 'Cream', main: '#fff3e2', shade: '#d6bea1', belly: '#ffffff', innerEar: '#f5b7c0', accent: '#f094a4' },
    lavender: { name: 'Lavender', main: '#e2d6ff', shade: '#9b87d6', belly: '#f9f5ff', innerEar: '#f7b2d9', accent: '#7c67cc' },
    peach: { name: 'Peach', main: '#ffd5be', shade: '#d98f6f', belly: '#fff6f0', innerEar: '#f7a4a4', accent: '#e07a5f' },
    mint: { name: 'Matcha', main: '#d2f5e4', shade: '#76b89a', belly: '#f2fcf7', innerEar: '#f5b7c0', accent: '#3d9973' },
    midnight: { name: 'Midnight', main: '#3c4268', shade: '#1e223b', belly: '#8792c2', innerEar: '#d98cb3', accent: '#ffd36b' },
    calico: { name: 'Calico', main: '#fff6eb', shade: '#cfbda8', belly: '#ffffff', innerEar: '#f4b0ba', accent: '#e89354', spot: '#423640' }
  };

  const ACCESSORIES = {
    none: { label: 'None' },
    crown: { label: '👑 Crown' },
    beanie: { label: '🧶 Beanie' },
    wizard: { label: '🪄 Wizard hat' },
    scarf: { label: '🧣 Scarf' },
    glasses: { label: '🕶️ Shades' },
    headphones: { label: '🎧 Headphones' }
  };

  const LINES = {
    pet: ['Purrrr~ cozy.', 'Best human.', 'Extra calm for 2027.', '*happy wiggle*'],
    happy: ['So proud of you.', 'Climbing steadily.', 'Lovely momentum.'],
    focus: ['Quiet focus mode.', 'Guarding your streak.', 'One step at a time.'],
    water: ['Hydration check.', 'Sip gently.'],
    sleep: ['Resting peacefully.', 'Sweet dreams.']
  };

  const TAB_WHISPERS = {
    today: 'Welcome home.',
    diary: 'Writing memories?',
    pet: 'Visit my sanctuary!',
    calendar: 'Planning ahead.',
    focus: 'Deep focus time.',
    study: 'Study mode on.',
    spotify: 'Picking a vibe.',
    notes: 'Fresh ideas.',
    health: 'Take care of you.',
    goals: 'Eyes on the summit.',
    library: 'Happy reading.',
    finances: 'Smart saving.',
    travel: 'Next adventure?',
    people: 'Check in with love.',
    content: 'Create something good.',
    vision: 'Dreaming of 2027.',
    year: 'Every dot counts.',
    reset: 'Time to reflect.',
    settings: 'Cozy tuning.'
  };

  /* 3D Math Helpers */
  function rotPoint(p, rx, ry) {
    // Rotate around Y then X
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const x1 = p.x * cy + p.z * sy;
    const z1 = -p.x * sy + p.z * cy;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const y2 = p.y * cx - z1 * sx;
    const z2 = p.y * sx + z1 * cx;
    return { x: x1, y: y2, z: z2 };
  }

  function shadeHex(hex, factor) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  /* Create an interactive 3D Canvas Pet instance */
  function mountCanvas(canvas, opts = {}) {
    const ctx = canvas.getContext('2d');
    const getCfg = () => {
      const s = (window.App && App.state && App.state.settings) || {};
      return {
        species: opts.species || s.pet3dSpecies || 'cat',
        coat: opts.coat || s.pet3dCoat || 'cream',
        acc: opts.acc || s.pet3dAcc || 'crown'
      };
    };

    const st = {
      yaw: 0.22,
      pitch: 0.08,
      targetYaw: 0.22,
      targetPitch: 0.08,
      dragging: false,
      lastX: 0,
      lastY: 0,
      dragDist: 0,
      t: Math.random() * 10,
      bounce: 0,
      spin: 0,
      happyTimer: 0,
      blinkTimer: 2.5,
      blinking: false,
      mood: 'idle', // idle | happy | sleep | focus
      walkTimer: 0,
      walkX: 0,
      walkDir: 1,
      screenX: Math.max(24, window.innerWidth - 190),
      screenDir: -1,
      screenPauseCd: 0,
      roamBoost: 0,
      walkSparkles: [],
      idleStrollCd: 2,
      alive: true
    };

    const onPointerDown = (e) => {
      st.dragging = true;
      st.dragDist = 0;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e) => {
      if (!st.dragging) return;
      const dx = e.clientX - st.lastX;
      const dy = e.clientY - st.lastY;
      st.dragDist += Math.hypot(dx, dy);
      st.targetYaw += dx * 0.015;
      st.targetPitch = Math.max(-0.55, Math.min(0.55, st.targetPitch + dy * 0.01));
      st.lastX = e.clientX;
      st.lastY = e.clientY;
    };
    const onPointerUp = () => {
      if (st.dragging && st.dragDist < 7) {
        triggerAction('pet');
      }
      st.dragging = false;
    };

    const onGlobalMove = (e) => {
      if (st.dragging || opts.disableHoverTrack) return;
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const nx = ((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 1.1;
      const ny = ((e.clientY - (r.top + r.height / 2)) / window.innerHeight) * 0.45;
      st.targetYaw = Math.max(-0.65, Math.min(0.65, nx));
      st.targetPitch = Math.max(-0.3, Math.min(0.32, ny));
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onGlobalMove, { passive: true });

    function triggerAction(type) {
      if (type === 'pet') {
        st.bounce = 1;
        st.happyTimer = 1.9;
        if (window.AudioFX) AudioFX.sfx.meow ? AudioFX.sfx.meow() : AudioFX.sfx.hop();
        spawnHearts(canvas.parentElement);
        showBubble(LINES.pet[Math.floor(Math.random() * LINES.pet.length)]);
      } else if (type === 'happy') {
        st.bounce = 1.25;
        st.spin = Math.PI * 2;
        st.happyTimer = 2.4;
        spawnHearts(canvas.parentElement);
        showBubble(LINES.happy[Math.floor(Math.random() * LINES.happy.length)]);
      } else if (type === 'water') {
        st.bounce = 0.8;
        showBubble(LINES.water[Math.floor(Math.random() * LINES.water.length)]);
      } else if (type === 'focus') {
        st.mood = 'focus';
        showBubble(LINES.focus[Math.floor(Math.random() * LINES.focus.length)]);
      } else if (type === 'sleep') {
        st.mood = 'sleep';
        showBubble(LINES.sleep[Math.floor(Math.random() * LINES.sleep.length)]);
      } else if (type === 'tab_walk') {
        st.walkTimer = 3.6;
        st.roamBoost = 2.6;
        st.screenPauseCd = 0;
        st.walkDir = Math.random() > 0.5 ? 1 : -1;
        st.screenDir = st.screenX > window.innerWidth * 0.5 ? -1 : 1;
        st.bounce = 0.65;
        st.happyTimer = 1.6;
        const sh = canvas.closest('.pet3d-shell');
        if (sh) {
          sh.classList.add('walking-tab');
          setTimeout(() => sh.classList.remove('walking-tab'), 3000);
        }
        const msg = TAB_WHISPERS[opts.lastPage] || 'Walking with you!';
        showBubble(msg);
      }
    }

    function draw() {
      if (!st.alive || !document.body.contains(canvas)) {
        window.removeEventListener('pointermove', onGlobalMove);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = canvas.clientWidth || 146;
      const H = canvas.clientHeight || 146;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const dt = 0.016;
      st.t += dt;
      if (st.happyTimer > 0) st.happyTimer = Math.max(0, st.happyTimer - dt);
      if (st.bounce > 0) st.bounce = Math.max(0, st.bounce - dt * 2.4);

      // FULL-SCREEN FREE-ROAMING WALK for the floating dock cat!
      const isDock = Boolean(opts.isDock);
      const roamingEnabled = isDock && !(window.App && App.state && App.state.settings.pet3dPaused);
      let isWalking = false;

      if (roamingEnabled && !st.dragging) {
        const dockEl = document.getElementById('pet3d-dock');
        const minX = 12;
        const maxX = Math.max(minX + 60, window.innerWidth - 104);
        if (st.roamBoost > 0) st.roamBoost = Math.max(0, st.roamBoost - dt);
        if (st.screenPauseCd > 0) {
          st.screenPauseCd -= dt;
        } else {
          isWalking = true;
          const speed = st.roamBoost > 0 ? 148 : 58; // joyful trot on tab switch, calm stroll otherwise!
          st.screenX += st.screenDir * speed * dt;
          if (st.screenX <= minX) {
            st.screenX = minX;
            st.screenDir = 1;
            st.screenPauseCd = 1.4 + Math.random() * 1.8;
          } else if (st.screenX >= maxX) {
            st.screenX = maxX;
            st.screenDir = -1;
            st.screenPauseCd = 1.4 + Math.random() * 1.8;
          } else if (Math.random() < 0.0022 && st.roamBoost <= 0) {
            st.screenPauseCd = 1.8 + Math.random() * 2.2;
          }
          st.targetYaw = st.screenDir * 0.68;
          if (Math.random() < 0.14) {
            st.walkSparkles.push({ x: -st.screenDir * 12, y: 31, life: 1, r: 2 + Math.random() * 1.8 });
          }
        }
        st.walkX = 0;
        if (dockEl) {
          dockEl.style.transform = `translate3d(${Math.round(st.screenX)}px, 0, 0)`;
        }
      } else {
        if (isDock) {
          const dockEl = document.getElementById('pet3d-dock');
          const maxX = Math.max(72, window.innerWidth - 104);
          st.screenX = Math.max(12, Math.min(st.screenX, maxX));
          if (dockEl) {
            dockEl.style.transform = `translate3d(${Math.round(st.screenX)}px, 0, 0)`;
          }
        }
        // Studio preview stays centered with gentle idle sway
        st.idleStrollCd -= dt;
        if (st.idleStrollCd <= 0 && !st.dragging && st.walkTimer <= 0 && !isDock) {
          st.walkTimer = 1.9;
          st.walkDir = st.walkX > 0 ? -1 : 1;
          st.idleStrollCd = 7 + Math.random() * 6;
        }
        isWalking = st.walkTimer > 0 && !st.dragging && !isDock;
        if (isWalking) {
          st.walkTimer = Math.max(0, st.walkTimer - dt);
          st.walkX += st.walkDir * 0.65;
          if (st.walkX > 22) st.walkDir = -1;
          if (st.walkX < -22) st.walkDir = 1;
          st.targetYaw = st.walkDir * 0.62;
        } else {
          st.walkX *= 0.9;
        }
      }

      if (st.spin > 0.02) {
        const step = st.spin * 0.14;
        st.yaw += step;
        st.spin -= step;
      } else {
        st.spin = 0;
      }
      st.blinkTimer -= dt;
      if (st.blinkTimer <= 0) {
        st.blinking = !st.blinking;
        st.blinkTimer = st.blinking ? 0.13 : 2.6 + Math.random() * 2.4;
      }

      // Smooth spring rotation
      st.yaw += (st.targetYaw - st.yaw) * 0.1;
      st.pitch += (st.targetPitch - st.pitch) * 0.1;

      const cfg = getCfg();
      const coat = COATS[cfg.coat] || COATS.cream;
      const scale = Math.min(W, H) / 145;
      const walkBob = isWalking ? Math.abs(Math.sin(st.t * 10.5)) * 7 * scale : 0;
      const cx = W / 2 + st.walkX * scale;
      const cy = H * 0.56 - Math.sin(st.bounce * Math.PI) * 18 * scale - walkBob;
      const breath = 1 + Math.sin(st.t * 2.5) * 0.03;
      const idleBob = isWalking ? 0 : Math.sin(st.t * 2.5) * 2.2 * scale;
      const focal = 230;

      // Pastel paw sparkle dust trail while walking across the glass!
      st.walkSparkles = st.walkSparkles.filter((sp) => sp.life > 0.04);
      st.walkSparkles.forEach((sp) => {
        sp.life -= 0.03;
        sp.y -= 0.4;
        ctx.save();
        ctx.globalAlpha = sp.life * 0.65;
        ctx.fillStyle = coat.accent || '#cf7d5c';
        ctx.beginPath();
        ctx.arc(W / 2 + sp.x * scale, H * 0.56 + sp.y * scale, sp.r * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Ground contact shadow
      ctx.save();
      ctx.fillStyle = 'rgba(38, 30, 74, 0.18)';
      const shScale = 1 - Math.sin(st.bounce * Math.PI) * 0.25;
      ctx.beginPath();
      ctx.ellipse(cx, H * 0.84, 28 * scale * shScale, 7.5 * scale * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const parts = [];
      const addSphere = (x, y, z, rx, ry, col, opts2 = {}) => {
        const p = rotPoint({ x, y, z }, st.pitch, st.yaw);
        const persp = focal / (focal - p.z);
        parts.push({
          type: 'sphere',
          z: p.z + (opts2.zBias || 0),
          sx: cx + p.x * persp * scale,
          sy: cy + idleBob + p.y * persp * scale,
          srx: rx * persp * scale,
          sry: ry * persp * scale,
          col,
          gloss: opts2.gloss !== false,
          flat: opts2.flat || false,
          outline: opts2.outline || false
        });
      };

      const addTri = (a, b, c, col, zBias = 0) => {
        const pa = rotPoint(a, st.pitch, st.yaw);
        const pb = rotPoint(b, st.pitch, st.yaw);
        const pc = rotPoint(c, st.pitch, st.yaw);
        const map = (p) => {
          const k = focal / (focal - p.z);
          return { x: cx + p.x * k * scale, y: cy + idleBob + p.y * k * scale };
        };
        parts.push({
          type: 'tri',
          z: (pa.z + pb.z + pc.z) / 3 + zBias,
          pts: [map(pa), map(pb), map(pc)],
          col
        });
      };

      // 3D Multi-Segment Wagging Tail (Cat, Fox, Shiba)
      if (cfg.species !== 'owl') {
        const segs = cfg.species === 'fox' ? 6 : 5;
        for (let i = 0; i < segs; i++) {
          const wag = Math.sin(st.t * 3.8 + i * 0.55) * (5 + i * 2.4);
          const tz = -18 - i * 6.5;
          const ty = 14 - i * (cfg.species === 'fox' ? 3 : 4.2);
          const r = cfg.species === 'fox' ? 5.5 + (i === 3 ? 2.5 : 0) : 4.8 - i * 0.3;
          const tCol = (cfg.species === 'fox' && i >= segs - 2) ? '#ffffff' : coat.main;
          addSphere(wag, ty, tz, r, r, tCol);
        }
      } else {
        // Owl wings
        const flap = Math.sin(st.t * 3.2) * 3;
        addSphere(-24, 14 + flap, 0, 9, 15, coat.shade);
        addSphere(24, 14 + flap, 0, 9, 15, coat.shade);
      }

      // Chubby 3D Body & Belly
      addSphere(0, 16, 0, 21 * breath, 19 * (2 - breath), coat.main);
      addSphere(0, 18, 12, 13, 12, coat.belly, { flat: true, gloss: false });

      // Little 3D Paws (TRUE alternating 4-leg swing when walking!)
      const legSw = isWalking ? Math.sin(st.t * 10.5) * 8.5 : 0;
      addSphere(-12, 31 - Math.max(0, legSw * 0.4), 11 + legSw, 7.5, 5.5, coat.belly);
      addSphere(12, 31 - Math.max(0, -legSw * 0.4), 11 - legSw, 7.5, 5.5, coat.belly);
      addSphere(-14, 30, -8 - legSw * 0.7, 6.5, 5, coat.shade);
      addSphere(14, 30, -8 + legSw * 0.7, 6.5, 5, coat.shade);

      // Rounded 3D Head
      addSphere(0, -10, 4, 24, 21, coat.main);

      // Calico spots
      if (coat.spot) {
        addSphere(-14, -19, 12, 8.5, 7, coat.accent, { flat: true, gloss: false, zBias: 1 });
        addSphere(15, -14, 10, 7.5, 7, coat.spot, { flat: true, gloss: false, zBias: 1 });
      }

      // Species-specific 3D Ears
      const earTwitch = Math.sin(st.t * 1.4) > 0.94 ? 2.5 : 0;
      if (cfg.species === 'cat' || cfg.species === 'fox') {
        const eh = cfg.species === 'fox' ? -46 : -40;
        addTri({ x: -20, y: -19, z: 3 }, { x: -7, y: -26, z: 5 }, { x: -18, y: eh + earTwitch, z: -2 }, coat.main);
        addTri({ x: -17, y: -21, z: 6 }, { x: -10, y: -25, z: 7 }, { x: -16, y: eh + 8 + earTwitch, z: 2 }, coat.innerEar, 0.5);
        addTri({ x: 20, y: -19, z: 3 }, { x: 7, y: -26, z: 5 }, { x: 18, y: eh, z: -2 }, coat.main);
        addTri({ x: 17, y: -21, z: 6 }, { x: 10, y: -25, z: 7 }, { x: 16, y: eh + 8, z: 2 }, coat.innerEar, 0.5);
      } else if (cfg.species === 'shiba') {
        addTri({ x: -22, y: -18, z: 2 }, { x: -9, y: -25, z: 5 }, { x: -21, y: -38 + earTwitch, z: 0 }, coat.main);
        addTri({ x: -18, y: -20, z: 5 }, { x: -11, y: -24, z: 7 }, { x: -19, y: -32 + earTwitch, z: 3 }, coat.innerEar, 0.5);
        addTri({ x: 22, y: -18, z: 2 }, { x: 9, y: -25, z: 5 }, { x: 21, y: -38, z: 0 }, coat.main);
        addTri({ x: 18, y: -20, z: 5 }, { x: 11, y: -24, z: 7 }, { x: 19, y: -32, z: 3 }, coat.innerEar, 0.5);
      } else {
        // Owl ear tufts
        addTri({ x: -20, y: -22, z: 2 }, { x: -11, y: -26, z: 4 }, { x: -22, y: -37, z: -1 }, coat.shade);
        addTri({ x: 20, y: -22, z: 2 }, { x: 11, y: -26, z: 4 }, { x: 22, y: -37, z: -1 }, coat.shade);
      }

      // Collar / Scarf
      if (cfg.acc === 'scarf') {
        addSphere(0, 4, 5, 19, 6, '#e8687e', { zBias: 1 });
        addSphere(11, 13, 18, 5, 9, '#f28598', { zBias: 2 });
      } else {
        addSphere(0, 4, 7, 15.5, 4, coat.accent, { flat: true, gloss: false, zBias: 0.5 });
        addSphere(0, 8, 20, 4.2, 4.2, '#ffd86b', { zBias: 1.5 });
      }

      // Snout / Beak / Cheeks
      if (cfg.species === 'owl') {
        addTri({ x: -4, y: -8, z: 27 }, { x: 4, y: -8, z: 27 }, { x: 0, y: -1, z: 30 }, '#f5b342', 3);
      } else {
        addSphere(0, -4, 24, 7.5, 5.2, coat.belly, { flat: true, gloss: false, zBias: 1 });
        addSphere(0, -6.2, 28.5, 3, 2.2, '#3b2838', { zBias: 2 });
      }
      // Rosy blush cheeks
      addSphere(-13.5, -4, 21.5, 4.8, 3, 'rgba(248,148,176,0.62)', { flat: true, gloss: false, zBias: 1.2 });
      addSphere(13.5, -4, 21.5, 4.8, 3, 'rgba(248,148,176,0.62)', { flat: true, gloss: false, zBias: 1.2 });

      // Accessories on head
      if (cfg.acc === 'crown') {
        addTri({ x: -9, y: -29, z: 5 }, { x: -3, y: -29, z: 6 }, { x: -8, y: -42, z: 5 }, '#ffd65c', 3);
        addTri({ x: -4, y: -29, z: 6 }, { x: 4, y: -29, z: 6 }, { x: 0, y: -46, z: 6 }, '#ffe585', 3.5);
        addTri({ x: 3, y: -29, z: 6 }, { x: 9, y: -29, z: 5 }, { x: 8, y: -42, z: 5 }, '#ffd65c', 3);
        addSphere(0, -32, 12, 2.5, 2.5, '#f06b95', { zBias: 4 });
      } else if (cfg.acc === 'beanie') {
        addSphere(0, -24, 3, 20, 12, '#6f6bd6', { zBias: 2 });
        addSphere(0, -36, 2, 6, 6, '#f7b2d0', { zBias: 3 });
      } else if (cfg.acc === 'wizard') {
        addSphere(0, -28, 4, 24, 5, '#4b3f8c', { zBias: 2 });
        addTri({ x: -13, y: -28, z: 4 }, { x: 13, y: -28, z: 4 }, { x: 2, y: -56, z: 0 }, '#5f52b3', 2.5);
        addSphere(1, -40, 11, 2.5, 2.5, '#ffe074', { zBias: 3.5 });
      } else if (cfg.acc === 'headphones' || st.mood === 'focus') {
        addSphere(-24, -10, 4, 6.5, 10, '#4d48a8', { zBias: 2 });
        addSphere(24, -10, 4, 6.5, 10, '#4d48a8', { zBias: 2 });
        addSphere(0, -30, 4, 20, 4, '#6d68cc', { zBias: 1.5 });
      }

      // Sort back-to-front (painter's algorithm)
      parts.sort((a, b) => a.z - b.z);

      parts.forEach((p) => {
        if (p.type === 'tri') {
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.moveTo(p.pts[0].x, p.pts[0].y);
          ctx.lineTo(p.pts[1].x, p.pts[1].y);
          ctx.lineTo(p.pts[2].x, p.pts[2].y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(p.sx, p.sy, Math.max(0.5, p.srx), Math.max(0.5, p.sry), 0, 0, Math.PI * 2);
          if (p.flat || !p.col.startsWith('#')) {
            ctx.fillStyle = p.col;
          } else {
            // 3D Glossy Toy/Vinyl Shading!
            const g = ctx.createRadialGradient(
              p.sx - p.srx * 0.34, p.sy - p.sry * 0.36, p.srx * 0.08,
              p.sx, p.sy, Math.max(p.srx, p.sry) * 1.15
            );
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.28, p.col);
            g.addColorStop(0.88, shadeHex(p.col, 0.84));
            g.addColorStop(1, shadeHex(p.col, 0.72));
            ctx.fillStyle = g;
          }
          ctx.fill();
          ctx.restore();
        }
      });

      // Draw Eyes & Expression on front face
      const eyeL = rotPoint({ x: -9.5, y: -11, z: 24.5 }, st.pitch, st.yaw);
      const eyeR = rotPoint({ x: 9.5, y: -11, z: 24.5 }, st.pitch, st.yaw);
      const mouthP = rotPoint({ x: 0, y: -2.2, z: 27.5 }, st.pitch, st.yaw);
      const isNightSleep = st.mood === 'sleep' || (window.App && App.state && App.state.settings.scene === 'night');
      const isHappy = st.happyTimer > 0;

      const drawEye = (ep) => {
        if (ep.z < 5) return;
        const k = focal / (focal - ep.z);
        const ex = cx + ep.x * k * scale;
        const ey = cy + idleBob + ep.y * k * scale;
        ctx.save();
        if (cfg.acc === 'glasses') {
          ctx.fillStyle = '#1e1b33';
          ctx.beginPath(); ctx.ellipse(ex, ey, 6.2 * scale, 4.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.ellipse(ex - 2 * scale, ey - 1.5 * scale, 2 * scale, 1 * scale, -0.4, 0, Math.PI * 2); ctx.fill();
        } else if (isHappy) {
          ctx.strokeStyle = '#2a2238';
          ctx.lineWidth = 2.4 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ex, ey + 2 * scale, 4.2 * scale, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        } else if (st.blinking || isNightSleep) {
          ctx.strokeStyle = '#2a2238';
          ctx.lineWidth = 2.1 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ex - 3.6 * scale, ey);
          ctx.lineTo(ex + 3.6 * scale, ey);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#221c33';
          ctx.beginPath(); ctx.ellipse(ex, ey, 3.6 * scale, 4.4 * scale, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 1.1 * scale, ey - 1.6 * scale, 1.45 * scale, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(ex + 1.1 * scale, ey + 1.1 * scale, 0.7 * scale, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      };
      drawEye(eyeL);
      drawEye(eyeR);

      // Smile / whiskers (cat/fox/shiba)
      if (mouthP.z > 8 && cfg.species !== 'owl') {
        const k = focal / (focal - mouthP.z);
        const mx = cx + mouthP.x * k * scale;
        const my = cy + idleBob + mouthP.y * k * scale;
        ctx.strokeStyle = '#3b2838';
        ctx.lineWidth = 1.6 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(mx - 2.6 * scale, my, 2.6 * scale, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(mx + 2.6 * scale, my, 2.6 * scale, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      }

      requestAnimationFrame(draw);
    }

    draw();
    return {
      trigger(type, pageId) {
        if (pageId) opts.lastPage = pageId;
        triggerAction(type);
      },
      destroy() { st.alive = false; window.removeEventListener('pointermove', onGlobalMove); }
    };
  }

  let dockInstance = null;
  let bubbleTimer = null;

  function showBubble(text) {
    const dock = document.getElementById('pet3d-dock');
    if (!dock) return;
    let b = dock.querySelector('.pet3d-bubble');
    if (b) b.remove();
    b = document.createElement('div');
    b.className = 'pet3d-bubble';
    b.textContent = text;
    dock.insertBefore(b, dock.firstChild);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => b.remove(), 3200);
  }

  function spawnHearts(parentEl) {
    if (!parentEl) return;
    ['💕', '✨', '💗'].forEach((em, i) => {
      const h = document.createElement('span');
      h.className = 'pet3d-heart';
      h.textContent = em;
      h.style.left = `${36 + i * 24 + Math.random() * 14}%`;
      h.style.top = `${26 + Math.random() * 14}%`;
      parentEl.appendChild(h);
      setTimeout(() => h.remove(), 1100);
    });
  }

  function syncDockVisibility() {
    const dock = document.getElementById('pet3d-dock');
    if (!dock || !window.App || !App.state) return;
    const enabled = App.state.settings.show3DPet !== false && App.activePage !== 'pet';
    dock.classList.toggle('hidden', !enabled);
    dock.classList.toggle('side-left', App.state.settings.pet3dSide === 'left');
    const shell = dock.querySelector('.pet3d-shell');
    if (shell) {
      shell.classList.toggle('minimized', Boolean(App.state.settings.pet3dMinimized));
      const lbl = shell.querySelector('.pet3d-label');
      if (lbl) lbl.textContent = (SPECIES[App.state.settings.pet3dSpecies || 'cat'] || SPECIES.cat).label;
    }
  }

  function mountDock() {
    if (document.getElementById('pet3d-dock')) { syncDockVisibility(); return; }
    const dock = document.createElement('div');
    dock.id = 'pet3d-dock';
    dock.className = 'pet3d-dock';
    dock.innerHTML = `
      <div class="pet3d-shell" id="pet3d-shell" title="Drag to spin 360° · Tap to pet!">
        <div class="pet3d-controls">
          <button class="pet3d-mini-btn" id="pet3d-room-btn" title="Open My Cat Sanctuary">🐾</button>
          <button class="pet3d-mini-btn" id="pet3d-flip-btn" title="Pause / Resume roaming">${App.state && App.state.settings && App.state.settings.pet3dPaused ? '▶' : '⏸'}</button>
          <button class="pet3d-mini-btn" id="pet3d-min-btn" title="Minimize / Expand">–</button>
        </div>
        <canvas id="pet3d-dock-canvas"></canvas>
        <div class="pet3d-label">Mochi Cat</div>
      </div>
    `;
    document.body.appendChild(dock);

    const canvas = dock.querySelector('#pet3d-dock-canvas');
    dockInstance = mountCanvas(canvas, { isDock: true });

    dock.querySelector('#pet3d-room-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      App.navigate('pet');
    });

    dock.querySelector('#pet3d-flip-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      App.state.settings.pet3dPaused = !App.state.settings.pet3dPaused;
      e.currentTarget.textContent = App.state.settings.pet3dPaused ? '▶' : '⏸';
      App.toast(App.state.settings.pet3dPaused ? 'Cat paused in place' : 'Cat roaming across screen!');
      App.save();
    });

    dock.querySelector('#pet3d-min-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      App.state.settings.pet3dMinimized = !App.state.settings.pet3dMinimized;
      App.save();
      syncDockVisibility();
    });
    dock.querySelector('#pet3d-shell').addEventListener('click', () => {
      if (App.state.settings.pet3dMinimized) {
        App.state.settings.pet3dMinimized = false;
        App.save();
        syncDockVisibility();
      }
    });
    syncDockVisibility();
  }

  window.Pet3D = {
    SPECIES,
    COATS,
    ACCESSORIES,
    mountCanvas,
    mountDock,
    syncDockVisibility,
    react(type, pageId) {
      if (dockInstance && App.state.settings.show3DPet !== false) {
        dockInstance.trigger(type, pageId);
      }
    },
    onTabSwitch(pageId) {
      if (dockInstance && App.state.settings.show3DPet !== false && pageId !== 'pet') {
        dockInstance.trigger('tab_walk', pageId);
      }
    }
  };
})();
