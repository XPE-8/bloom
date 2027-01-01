/* ==========================================================================
   Bloom 2027 — Living 5-Scene Animated Mountain Climb Banner
   Scenes: dawn, morning, afternoon, sunset, night (+ auto by clock!)
   Features: sun/moon, aurora, stars, clouds, birds, pine forest, glowing
             cabin + rising chimney smoke, winding dashed trail, waving
             summit flag, drawn climber avatars + uploaded face photo!
   ========================================================================== */
(function () {
  const SCENES = {
    dawn: {
      label: 'Dawn',
      darkText: false,
      sky: ['#fde0d9', '#f7c5d8', '#cad5f7'],
      rays: 'rgba(255,244,214,0.34)',
      sun: { x: 640, y: 120, r: 44, fill: '#fff4d6', glow: 'rgba(255,220,175,0.55)' },
      mtnFar: ['#c6b8dc', '#9f93c7'],
      mtnMid: ['#b4a2ce', '#7c6fa8'],
      mtnFront: ['#9685b8', '#685990'],
      snow: 'rgba(255,248,250,0.88)',
      meadow: ['#b8c9a8', '#8ba683'],
      tree: '#4a6b5e',
      cabinGlow: 0.72,
      stars: false,
      aurora: false,
      birds: true
    },
    morning: {
      label: 'Morning',
      darkText: false,
      sky: ['#dbe8fa', '#eef1f8', '#f9efd9'],
      rays: 'rgba(255,255,242,0.45)',
      sun: { x: 790, y: 78, r: 40, fill: '#fff9df', glow: 'rgba(255,246,204,0.68)' },
      mtnFar: ['#c8d3e4', '#a6b6cc'],
      mtnMid: ['#b0bfd4', '#869bb8'],
      mtnFront: ['#91a2bb', '#6e7f9a'],
      snow: 'rgba(255,255,255,0.94)',
      meadow: ['#c8d6b2', '#9fb68b'],
      tree: '#4f7661',
      cabinGlow: 0.35,
      stars: false,
      aurora: false,
      birds: true
    },
    afternoon: {
      label: 'Afternoon',
      darkText: false,
      sky: ['#b9dbf9', '#dceefc', '#f2f5fb'],
      rays: 'rgba(255,255,255,0.34)',
      sun: { x: 560, y: 66, r: 42, fill: '#fffde8', glow: 'rgba(255,250,210,0.72)' },
      mtnFar: ['#aec6df', '#89a7ca'],
      mtnMid: ['#92b0d0', '#698bb0'],
      mtnFront: ['#7596ba', '#537396'],
      snow: 'rgba(255,255,255,0.96)',
      meadow: ['#bdd5a6', '#86ab79'],
      tree: '#3c6e56',
      cabinGlow: 0.1,
      stars: false,
      aurora: false,
      birds: true
    },
    sunset: {
      label: 'Sunset',
      darkText: true,
      sky: ['#9f86c0', '#d88c9a', '#f2be8c'],
      rays: 'rgba(255,220,160,0.28)',
      sun: { x: 675, y: 126, r: 48, fill: '#ffebd0', glow: 'rgba(255,190,120,0.62)' },
      mtnFar: ['#9878a8', '#684c7c'],
      mtnMid: ['#846496', '#563d6a'],
      mtnFront: ['#6b4c7d', '#432e54'],
      snow: 'rgba(255,232,218,0.85)',
      meadow: ['#86707a', '#554759'],
      tree: '#332c45',
      cabinGlow: 0.98,
      stars: true,
      aurora: false,
      birds: true
    },
    night: {
      label: 'Night',
      darkText: true,
      sky: ['#10142f', '#1c244f', '#2b3266'],
      rays: 'rgba(130,215,245,0.08)',
      sun: { x: 760, y: 78, r: 30, fill: '#f6f3d8', glow: 'rgba(220,235,255,0.34)', isMoon: true },
      mtnFar: ['#2d3564', '#1d2346'],
      mtnMid: ['#262e58', '#171c3a'],
      mtnFront: ['#1f2648', '#12162e'],
      snow: 'rgba(218,230,255,0.72)',
      meadow: ['#213548', '#142333'],
      tree: '#0f1f2b',
      cabinGlow: 1.0,
      stars: true,
      aurora: true,
      birds: false
    }
  };

  // Trail coordinates (x, y) in 1000x320 SVG space winding up the main center-left peak!
  const TRAIL_POINTS = [
    [355, 258],
    [390, 232],
    [438, 212],
    [422, 184],
    [474, 162],
    [458, 134],
    [476, 108] // Peak!
  ];

  function pointOnTrail(progress) {
    const t = Math.max(0, Math.min(1, progress));
    const segs = TRAIL_POINTS.length - 1;
    const scaled = t * segs;
    const idx = Math.min(segs - 1, Math.floor(scaled));
    const local = scaled - idx;
    const [x1, y1] = TRAIL_POINTS[idx];
    const [x2, y2] = TRAIL_POINTS[idx + 1];
    return { x: x1 + (x2 - x1) * local, y: y1 + (y2 - y1) * local };
  }

  function getActiveSceneKey(setting) {
    if (setting && setting !== 'auto' && SCENES[setting]) return setting;
    const h = new Date().getHours();
    if (h >= 5 && h < 8) return 'dawn';
    if (h >= 8 && h < 12) return 'morning';
    if (h >= 12 && h < 17) return 'afternoon';
    if (h >= 17 && h < 20) return 'sunset';
    return 'night';
  }

  /* 4 Seasons Resolver */
  const SEASONS = {
    winter: { label: 'Winter', emoji: '❄️', roofCap: '#eef4ff', treeAlt: ['#7fa4b8', '#4a6b7d'], meadowTint: 'rgba(238,244,255,0.28)', blossoms: false, leaves: false },
    spring: { label: 'Spring', emoji: '🌸', roofCap: null, treeAlt: ['#f4a7c2', '#4f7a61'], meadowTint: 'rgba(255,220,235,0.10)', blossoms: true, leaves: false },
    summer: { label: 'Summer', emoji: '☀️', roofCap: null, treeAlt: ['#48875b', '#3a6e4c'], meadowTint: 'rgba(255,244,180,0.08)', blossoms: false, leaves: false },
    autumn: { label: 'Autumn', emoji: '🍁', roofCap: null, treeAlt: ['#d97b4c', '#c99c3e'], meadowTint: 'rgba(240,180,100,0.12)', blossoms: false, leaves: true }
  };

  function getActiveSeasonKey(setting, dateStr) {
    if (setting && setting !== 'auto' && SEASONS[setting]) return setting;
    let m = new Date().getMonth(); // 0..11
    if (dateStr && /^\d{4}-\d{2}/.test(dateStr)) {
      m = Number(dateStr.slice(5, 7)) - 1;
    }
    if (m === 11 || m <= 1) return 'winter';
    if (m >= 2 && m <= 4) return 'spring';
    if (m >= 5 && m <= 7) return 'summer';
    return 'autumn';
  }

  /* Unlockable Climbing Pet Companions */
  const PETS = {
    none: { label: 'Solo', emoji: '—', unlockLevel: 1 },
    cat: { label: 'Alpine Cat', emoji: '🐱', unlockLevel: 2 },
    fox: { label: 'Snow Fox', emoji: '🦊', unlockLevel: 4 },
    owl: { label: 'Star Owl', emoji: '🦉', unlockLevel: 6 },
    shiba: { label: 'Trail Pup', emoji: '🐶', unlockLevel: 8 }
  };

  function resolvePetKey(setting, level = 1) {
    if (setting === 'none') return 'none';
    if (setting && setting !== 'auto' && PETS[setting]) {
      return level >= PETS[setting].unlockLevel ? setting : 'none';
    }
    // Auto-equip highest unlocked companion!
    let best = 'none';
    Object.entries(PETS).forEach(([k, v]) => {
      if (k !== 'none' && level >= v.unlockLevel) best = k;
    });
    return best;
  }

  function renderPetSVG(petKey) {
    if (!petKey || petKey === 'none') return '';
    if (petKey === 'cat') {
      return `
        <g transform="translate(-26, -2)" class="climber-body" style="animation-delay:0.4s">
          <ellipse cx="0" cy="4" rx="7" ry="2.2" fill="rgba(20,16,42,0.22)"/>
          <path d="M5,1 Q12,-4 10,-10" stroke="#f5efe6" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          <ellipse cx="0" cy="-2" rx="7" ry="6" fill="#f5efe6"/>
          <circle cx="0" cy="-9" r="5.5" fill="#fffaf3"/>
          <polygon points="-5,-12 -4,-17 -1,-13" fill="#e9b2b8"/>
          <polygon points="5,-12 4,-17 1,-13" fill="#e9b2b8"/>
          <circle cx="-2" cy="-9.5" r="0.9" fill="#2a2234"/>
          <circle cx="2" cy="-9.5" r="0.9" fill="#2a2234"/>
        </g>`;
    }
    if (petKey === 'fox') {
      return `
        <g transform="translate(-27, -2)" class="climber-body" style="animation-delay:0.3s">
          <ellipse cx="0" cy="4" rx="7.5" ry="2.2" fill="rgba(20,16,42,0.22)"/>
          <path d="M5,1 Q13,-1 12,-9 Q8,-6 5,-2" fill="#e87a3d"/>
          <circle cx="11.5" cy="-8.5" r="2.2" fill="#fff"/>
          <ellipse cx="0" cy="-2" rx="7" ry="5.5" fill="#e87a3d"/>
          <polygon points="-6,-10 -5,-17 -1,-11" fill="#e87a3d"/>
          <polygon points="6,-10 5,-17 1,-11" fill="#e87a3d"/>
          <circle cx="0" cy="-9" r="5.8" fill="#e87a3d"/>
          <path d="M-5,-8 Q0,-4 5,-8 Q2,-4 0,-4 Q-2,-4 -5,-8 Z" fill="#fff"/>
          <circle cx="-2" cy="-9.5" r="0.9" fill="#2a2234"/>
          <circle cx="2" cy="-9.5" r="0.9" fill="#2a2234"/>
          <circle cx="0" cy="-7" r="1" fill="#2a2234"/>
        </g>`;
    }
    if (petKey === 'owl') {
      return `
        <g transform="translate(-25, -18)" class="climber-body" style="animation-delay:0.2s">
          <ellipse cx="0" cy="0" rx="7" ry="8" fill="#8b6fa8"/>
          <ellipse cx="0" cy="1.5" rx="4.5" ry="5.5" fill="#f0e4ff"/>
          <circle cx="-2.4" cy="-2.2" r="2" fill="#fff"/>
          <circle cx="2.4" cy="-2.2" r="2" fill="#fff"/>
          <circle cx="-2.4" cy="-2.2" r="1" fill="#1e1b33"/>
          <circle cx="2.4" cy="-2.2" r="1" fill="#1e1b33"/>
          <polygon points="0,-0.6 -1.5,1.6 1.5,1.6" fill="#f4b342"/>
          <polygon points="-6,-6 -4,-10 -2,-7" fill="#6f538c"/>
          <polygon points="6,-6 4,-10 2,-7" fill="#6f538c"/>
        </g>`;
    }
    // shiba / Trail Pup
    return `
      <g transform="translate(-27, -2)" class="climber-body" style="animation-delay:0.35s">
        <ellipse cx="0" cy="4" rx="7.5" ry="2.2" fill="rgba(20,16,42,0.22)"/>
        <path d="M5,0 Q11,-6 8,-9" stroke="#e4a957" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <ellipse cx="0" cy="-2" rx="7" ry="5.8" fill="#e4a957"/>
        <circle cx="0" cy="-9" r="5.8" fill="#e4a957"/>
        <polygon points="-5.5,-11 -4.5,-16 -1.2,-12" fill="#d9933c"/>
        <polygon points="5.5,-11 4.5,-16 1.2,-12" fill="#d9933c"/>
        <ellipse cx="0" cy="-7" rx="3.8" ry="2.6" fill="#fff4df"/>
        <circle cx="-2.2" cy="-9.8" r="0.95" fill="#2a2234"/>
        <circle cx="2.2" cy="-9.8" r="0.95" fill="#2a2234"/>
        <circle cx="0" cy="-7.6" r="1" fill="#2a2234"/>
      </g>`;
  }

  // Drawn cute climber avatar presets (SVG fragments)
  const AVATAR_PRESETS = {
    hiker: { label: 'Explorer', hair: '#3b2c2a', coat: '#e87a6e', hat: '#5e5ac2', skin: '#f6d1b8' },
    bloom: { label: 'Dreamer', hair: '#2c2238', coat: '#8a7de0', hat: '#f4b6c2', skin: '#f3cfb8' },
    moss: { label: 'Sage', hair: '#4a3525', coat: '#45a888', hat: '#e9c46a', skin: '#dfaa84' },
    cloud: { label: 'Stargazer', hair: '#252e4a', coat: '#63a4e8', hat: '#ffffff', skin: '#f2cbb0' },
    ember: { label: 'Spark', hair: '#2b1d1c', coat: '#f0a254', hat: '#c24c83', skin: '#b97f5c' }
  };

  function avatarSVG(presetKey, photoDataUrl, size = 44) {
    const p = AVATAR_PRESETS[presetKey] || AVATAR_PRESETS.bloom;
    if (photoDataUrl) {
      return `
        <svg viewBox="0 0 60 60" width="${size}" height="${size}" style="border-radius:50%;overflow:hidden;">
          <defs><clipPath id="avClip-${presetKey}"><circle cx="30" cy="30" r="28"/></clipPath></defs>
          <circle cx="30" cy="30" r="29" fill="#fff" stroke="${p.coat}" stroke-width="2.5"/>
          <image href="${photoDataUrl}" x="2" y="2" width="56" height="56" preserveAspectRatio="xMidYMid slice" clip-path="url(#avClip-${presetKey})"/>
        </svg>`;
    }
    return `
      <svg viewBox="0 0 60 60" width="${size}" height="${size}">
        <circle cx="30" cy="30" r="28" fill="#ffffff" fill-opacity="0.88" stroke="${p.coat}" stroke-width="2.5"/>
        <!-- Body/coat -->
        <path d="M16 54 Q30 39 44 54 Z" fill="${p.coat}"/>
        <!-- Hair -->
        <ellipse cx="30" cy="28" rx="14" ry="13" fill="${p.hair}"/>
        <!-- Face -->
        <circle cx="30" cy="30" r="10.5" fill="${p.skin}"/>
        <!-- Eyes & blush -->
        <circle cx="26" cy="29.5" r="1.5" fill="#2a2234"/>
        <circle cx="34" cy="29.5" r="1.5" fill="#2a2234"/>
        <circle cx="23.5" cy="32.5" r="2" fill="#f3a6b2" opacity="0.7"/>
        <circle cx="36.5" cy="32.5" r="2" fill="#f3a6b2" opacity="0.7"/>
        <path d="M27.5 34 Q30 36.2 32.5 34" stroke="#6b3e3e" stroke-width="1.3" fill="none" stroke-linecap="round"/>
        <!-- Beanie -->
        <path d="M17.5 26 Q30 10 42.5 26 Z" fill="${p.hat}"/>
        <circle cx="30" cy="14" r="3.4" fill="${p.coat}"/>
      </svg>`;
  }

  function renderTrees(seasonKey = 'summer', baseTree = '#4f7661') {
    const sea = SEASONS[seasonKey] || SEASONS.summer;
    const spots = [
      [30, 260, 1.0], [58, 254, 1.25], [88, 262, 0.9], [122, 252, 1.15],
      [152, 266, 0.8], [190, 258, 1.05], [228, 266, 0.78], [268, 260, 0.95],
      [588, 262, 0.9], [615, 256, 1.15], [646, 266, 0.82],
      [775, 258, 1.0], [806, 252, 1.28], [840, 262, 0.95], [872, 254, 1.2],
      [908, 264, 0.88], [942, 254, 1.12], [974, 260, 0.92]
    ];
    return spots.map(([x, y, s], i) => {
      if (sea.blossoms && i % 4 === 1) {
        // Blooming spring sakura tree!
        return `
          <g transform="translate(${x},${y}) scale(${s})">
            <rect x="-2" y="6" width="4" height="14" fill="#6d4c41" rx="1"/>
            <circle cx="0" cy="-6" r="14" fill="#f7b7cd"/>
            <circle cx="-9" cy="0" r="9" fill="#fad0de"/>
            <circle cx="9" cy="-1" r="9" fill="#f29ebb"/>
          </g>`;
      }
      const fill = sea.leaves
        ? (i % 3 === 0 ? sea.treeAlt[0] : i % 3 === 1 ? sea.treeAlt[1] : baseTree)
        : (sea.roofCap && i % 3 === 0 ? sea.treeAlt[1] : baseTree);
      return `
        <g transform="translate(${x},${y}) scale(${s})">
          <rect x="-2.2" y="10" width="4.4" height="10" fill="#4f3d33" rx="1"/>
          <polygon points="0,-24 -13,2 13,2" fill="${fill}"/>
          <polygon points="0,-13 -16,12 16,12" fill="${fill}" opacity="0.92" />
          ${sea.roofCap ? `<polygon points="0,-24 -6,-12 6,-12" fill="#eef4ff" opacity="0.88"/>` : ''}
        </g>`;
    }).join('');
  }

  function renderStars() {
    const pts = [
      [62,38,1.5],[128,62,1.2],[196,28,1.8],[265,54,1.1],[320,30,1.4],
      [410,48,1.7],[510,26,1.3],[580,58,1.2],[640,32,1.6],[700,48,1.1],
      [830,36,1.6],[892,62,1.3],[942,30,1.8],[162,92,1.0],[860,96,1.2]
    ];
    return pts.map(([x, y, r], i) =>
      `<circle class="star-twinkle" style="animation-delay:${(i * 0.27).toFixed(2)}s" cx="${x}" cy="${y}" r="${r}" fill="#fffdf2"/>`
    ).join('');
  }

  function renderMountainSVG(options = {}) {
    const {
      sceneKey = 'morning',
      seasonKey = 'summer',
      petKey = 'none',
      progress = 0.5,
      avatarKey = 'bloom',
      avatarPhoto = null,
      showClimber = true,
      uid = 'hero',
      mini = false
    } = options;
    const s = SCENES[sceneKey] || SCENES.morning;
    const sea = SEASONS[seasonKey] || SEASONS.summer;
    const pt = pointOnTrail(progress);
    const trailD = TRAIL_POINTS.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]},${p[1]}`).join(' ');
    const doneIdx = Math.max(0, progress);

    return `
      <svg class="${mini ? 'scene-bg-svg' : 'mountain-svg'}" viewBox="0 0 1000 320" preserveAspectRatio="xMidYMid slice" ${mini ? 'aria-hidden="true"' : 'role="img" aria-label="Animated mountain progress scene"'}>
        <defs>
          <linearGradient id="sky-${uid}" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stop-color="${s.sky[0]}"/>
            <stop offset="55%" stop-color="${s.sky[1]}"/>
            <stop offset="100%" stop-color="${s.sky[2]}"/>
          </linearGradient>
          <linearGradient id="mf-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${s.mtnFar[0]}"/>
            <stop offset="100%" stop-color="${s.mtnFar[1]}"/>
          </linearGradient>
          <linearGradient id="mm-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${s.mtnMid[0]}"/>
            <stop offset="100%" stop-color="${s.mtnMid[1]}"/>
          </linearGradient>
          <linearGradient id="mfr-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${s.mtnFront[0]}"/>
            <stop offset="100%" stop-color="${s.mtnFront[1]}"/>
          </linearGradient>
          <linearGradient id="meadow-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${s.meadow[0]}"/>
            <stop offset="100%" stop-color="${s.meadow[1]}"/>
          </linearGradient>
          <radialGradient id="sunGlow-${uid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="${s.sun.glow}"/>
            <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
          </radialGradient>
          <clipPath id="climberClip-${uid}">
            <circle cx="0" cy="-22" r="14.5"/>
          </clipPath>
        </defs>

        <!-- Sky -->
        <rect width="1000" height="320" fill="url(#sky-${uid})"/>

        <!-- Diagonal Sunbeams -->
        <g opacity="0.65">
          <polygon points="${s.sun.x - 160},0 ${s.sun.x - 40},0 ${s.sun.x - 320},320 ${s.sun.x - 480},320" fill="${s.rays}"/>
          <polygon points="${s.sun.x + 20},0 ${s.sun.x + 120},0 ${s.sun.x - 120},320 ${s.sun.x - 240},320" fill="${s.rays}"/>
        </g>

        <!-- Night Aurora -->
        ${s.aurora ? `
          <g class="aurora-band">
            <path d="M120 75 Q320 20 520 82 T920 55 L920 120 Q620 135 390 105 T120 120 Z" fill="rgba(86, 232, 198, 0.28)" filter="blur(8px)"/>
            <path d="M220 52 Q480 95 760 40 L760 95 Q460 125 220 88 Z" fill="rgba(164, 128, 255, 0.22)" filter="blur(10px)"/>
          </g>` : ''}

        <!-- Stars -->
        ${s.stars ? renderStars() : ''}

        <!-- Sun / Moon -->
        <circle cx="${s.sun.x}" cy="${s.sun.y}" r="${s.sun.r * 2.5}" fill="url(#sunGlow-${uid})"/>
        <circle cx="${s.sun.x}" cy="${s.sun.y}" r="${s.sun.r}" fill="${s.sun.fill}"/>
        ${s.sun.isMoon ? `<circle cx="${s.sun.x + 11}" cy="${s.sun.y - 7}" r="${s.sun.r * 0.85}" fill="${s.sky[0]}"/>` : ''}

        <!-- Soft Drifting Clouds -->
        <g class="cloud-drift-1" fill="rgba(255,255,255,${sceneKey === 'night' ? 0.08 : 0.42})">
          <ellipse cx="260" cy="76" rx="68" ry="18"/>
          <ellipse cx="304" cy="68" rx="44" ry="16"/>
          <ellipse cx="705" cy="96" rx="54" ry="14"/>
        </g>
        <g class="cloud-drift-2" fill="rgba(255,255,255,${sceneKey === 'night' ? 0.06 : 0.34})">
          <ellipse cx="890" cy="118" rx="64" ry="16"/>
          <ellipse cx="520" cy="60" rx="46" ry="12"/>
        </g>

        <!-- Distant Birds -->
        ${s.birds ? `
          <g class="bird-fly" fill="none" stroke="${s.darkText ? '#ffe8d8' : '#555278'}" stroke-width="1.6" stroke-linecap="round" opacity="0.65">
            <path d="M595 142 Q601 136 607 142 Q613 136 619 142"/>
            <path d="M622 152 Q627 147 632 152 Q637 147 642 152"/>
            <path d="M578 158 Q582 154 586 158 Q590 154 594 158"/>
          </g>` : ''}

        <!-- Far Mountain Range -->
        <path d="M-20 265 L120 148 L240 210 L355 118 L480 205 L605 112 L735 190 L860 128 L1020 245 L1020 320 L-20 320 Z" fill="url(#mf-${uid})" opacity="0.82"/>

        <!-- Mid Peaks + Snow Caps -->
        <path d="M110 278 L270 150 L415 268 Z" fill="url(#mm-${uid})"/>
        <path d="M270 150 L236 178 L256 174 L270 186 L286 174 L304 179 Z" fill="${s.snow}"/>

        <path d="M510 278 L638 142 L795 278 Z" fill="url(#mm-${uid})"/>
        <path d="M638 142 L606 178 L624 172 L640 184 L656 170 L674 178 Z" fill="${s.snow}"/>

        <!-- Main Climb Peak (Center-Left) -->
        <path d="M295 282 L476 108 L650 282 Z" fill="url(#mfr-${uid})"/>
        <path d="M476 108 L412 172 L440 162 L462 180 L488 158 L514 174 L540 172 Z" fill="${s.snow}"/>
        <!-- Subtle Mountain Ridge Shadow -->
        <path d="M476 108 L496 164 L488 214 L528 282 L650 282 Z" fill="rgba(18,16,38,0.14)"/>

        <!-- Summit Flag -->
        <g transform="translate(476,108)">
          <line x1="0" y1="0" x2="0" y2="-28" stroke="${s.darkText ? '#fff' : '#3a345c'}" stroke-width="2.2" stroke-linecap="round"/>
          <path class="summit-flag-cloth" d="M1,-27 L20,-21 L1,-14 Z" fill="#f06b7e"/>
        </g>

        <!-- Winding Climbing Trail -->
        ${!mini ? `
          <path d="${trailD}" fill="none" stroke="rgba(255,255,255,0.68)" stroke-width="2.5" stroke-dasharray="5 6" stroke-linecap="round"/>
          ${doneIdx > 0.02 ? `<path d="${trailD}" fill="none" stroke="#ffd87a" stroke-width="2.8" stroke-dasharray="5 6" pathLength="100" stroke-dashoffset="${Math.max(0, 100 - doneIdx * 100)}" stroke-linecap="round" opacity="0.9"/>` : ''}
        ` : ''}

        <!-- Rolling Meadow Hills -->
        <path d="M-20 264 Q220 228 490 258 T1020 246 L1020 320 L-20 320 Z" fill="url(#meadow-${uid})"/>
        <path d="M-20 282 Q300 254 640 278 T1020 270 L1020 320 L-20 320 Z" fill="url(#meadow-${uid})" opacity="0.72"/>
        ${sea.meadowTint ? `<path d="M-20 264 Q220 228 490 258 T1020 246 L1020 320 L-20 320 Z" fill="${sea.meadowTint}"/>` : ''}

        <!-- Seasonal Pine / Blossom / Autumn Forest -->
        <g>${renderTrees(seasonKey, s.tree)}</g>

        <!-- Cozy Cabin with Chimney Smoke & Glowing Windows -->
        <g transform="translate(690,234)">
          <!-- Chimney -->
          <rect x="34" y="-8" width="9" height="22" fill="#5e4338" rx="1"/>
          <!-- Smoke Puffs -->
          <circle class="smoke-puff-1" cx="38" cy="-12" r="4.5" fill="rgba(255,255,255,0.65)"/>
          <circle class="smoke-puff-2" cx="40" cy="-14" r="5" fill="rgba(255,255,255,0.58)"/>
          <circle class="smoke-puff-3" cx="39" cy="-13" r="4.2" fill="rgba(255,255,255,0.5)"/>
          <!-- Cabin Light Spill -->
          ${s.cabinGlow > 0.2 ? `<ellipse cx="26" cy="36" rx="46" ry="11" fill="rgba(255,210,120,${s.cabinGlow * 0.26})"/>` : ''}
          <!-- Walls & Roof -->
          <rect x="0" y="8" width="52" height="28" rx="2" fill="#7c5440"/>
          <polygon points="-8,10 26,-12 60,10" fill="#4f352a"/>
          ${sea.roofCap ? `<polygon points="-6,7 26,-12 58,7 48,7 26,-6 4,7" fill="${sea.roofCap}"/>` : ''}
          <!-- Door -->
          <rect x="10" y="20" width="10" height="16" rx="1.5" fill="#472e23"/>
          <!-- Warm Glowing Windows -->
          <rect x="28" y="16" width="14" height="11" rx="1.5" fill="${s.cabinGlow > 0.2 ? '#ffe399' : '#c6d9e8'}" opacity="${0.7 + s.cabinGlow * 0.3}"/>
          <line x1="35" y1="16" x2="35" y2="27" stroke="#6a4836" stroke-width="1.3"/>
          <line x1="28" y1="21.5" x2="42" y2="21.5" stroke="#6a4836" stroke-width="1.3"/>
        </g>

        <!-- Interactive Climber Actor (+ Unlockable Pet Companion!) -->
        ${showClimber && !mini ? `
          <g class="climber-actor" id="hero-climber" transform="translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})" role="button" tabindex="0" aria-label="Tap your climber for a boost!">
            ${renderPetSVG(petKey)}
            <g class="climber-body">
              <ellipse cx="0" cy="3" rx="11" ry="3.5" fill="rgba(20,16,42,0.28)"/>
              <!-- Little stick/hiker body + backpack -->
              <rect x="-8" y="-12" width="6" height="10" rx="2.5" fill="#f0a254"/>
              <path d="M-5 -8 L5 -8 L7 2 L-7 2 Z" fill="${(AVATAR_PRESETS[avatarKey] || AVATAR_PRESETS.bloom).coat}"/>
              <!-- Head Badge (custom photo or drawn face) -->
              <circle cx="0" cy="-22" r="16.5" fill="#ffffff" stroke="${(AVATAR_PRESETS[avatarKey] || AVATAR_PRESETS.bloom).coat}" stroke-width="2.5"/>
              ${avatarPhoto
                ? `<image href="${avatarPhoto}" x="-14.5" y="-36.5" width="29" height="29" preserveAspectRatio="xMidYMid slice" clip-path="url(#climberClip-${uid})"/>`
                : `
                  <circle cx="0" cy="-22" r="11" fill="${(AVATAR_PRESETS[avatarKey] || AVATAR_PRESETS.bloom).skin}"/>
                  <path d="M-11 -24 Q0 -37 11 -24 Z" fill="${(AVATAR_PRESETS[avatarKey] || AVATAR_PRESETS.bloom).hat}"/>
                  <circle cx="0" cy="-33.5" r="3" fill="${(AVATAR_PRESETS[avatarKey] || AVATAR_PRESETS.bloom).coat}"/>
                  <circle cx="-4" cy="-21.5" r="1.5" fill="#2a2234"/>
                  <circle cx="4" cy="-21.5" r="1.5" fill="#2a2234"/>
                  <path d="M-3 -17 Q0 -14.5 3 -17" stroke="#6b3e3e" stroke-width="1.4" fill="none" stroke-linecap="round"/>
                `}
            </g>
          </g>` : ''}
      </svg>`;
  }

  window.Scene = {
    SCENES,
    SEASONS,
    PETS,
    AVATAR_PRESETS,
    getActiveSceneKey,
    getActiveSeasonKey,
    resolvePetKey,
    pointOnTrail,
    renderMountainSVG,
    avatarSVG
  };
})();
