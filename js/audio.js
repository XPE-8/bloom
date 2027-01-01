/* ==========================================================================
   Bloom 2027 — Web Audio Procedural SFX & 17-Sound Focus Studio Mixer
   100% zero external files · smooth fading · clean resource disposal
   Sounds: rain, heavy_rain, thunder, ocean, forest, birds, river, fire,
           cafe, library, white, brown, pink, piano, lofi, ambient, fan
   ========================================================================== */
(function () {
  let ctx = null;
  const ambientNodes = {};
  const SOUND_IDS = [
    'rain', 'heavy_rain', 'thunder', 'ocean', 'forest', 'birds', 'river', 'fire',
    'cafe', 'library', 'white', 'brown', 'pink', 'piano', 'lofi', 'ambient', 'fan'
  ];
  const ambientVolumes = {};
  SOUND_IDS.forEach((id) => { ambientVolumes[id] = 0; });

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function canPlay() { return window.App && App.state && App.state.settings.soundEnabled; }
  function vol() {
    const v = window.App && App.state ? App.state.settings.soundVolume : 0.65;
    return Math.max(0, Math.min(1, v));
  }

  function tone(freq, duration = 0.16, type = 'sine', gainVal = 0.12, delay = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal * vol()), now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    tick(combo = 0) {
      if (!canPlay()) return;
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66];
      const f = scale[combo % scale.length];
      tone(f, 0.22, 'triangle', 0.13, 0);
      tone(f * 1.5, 0.16, 'sine', 0.05, 0.035);
    },
    untick() { if (!canPlay()) return; tone(340, 0.11, 'sine', 0.07, 0); tone(270, 0.12, 'sine', 0.05, 0.03); },
    click() { if (!canPlay()) return; tone(680, 0.06, 'sine', 0.045, 0); },
    water() {
      if (!canPlay()) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator(); const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.11 * vol(), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(g); g.connect(ac.destination); osc.start(now); osc.stop(now + 0.2);
    },
    coin(count = 1) {
      if (!canPlay()) return;
      const hits = Math.min(count, 5);
      for (let i = 0; i < hits; i++) {
        const delay = i * 0.065;
        const base = 1320 + Math.random() * 240;
        tone(base, 0.18, 'sine', 0.09, delay);
        tone(base * 2.02, 0.14, 'triangle', 0.04, delay + 0.008);
      }
    },
    celebrate() {
      if (!canPlay()) return;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => tone(f, 0.42, 'triangle', 0.10, idx * 0.065));
    },
    levelUp() {
      if (!canPlay()) return;
      [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => tone(f, 0.55, 'sine', 0.11, idx * 0.08));
    },
    timerDone() {
      if (!canPlay()) return;
      [587.33, 880, 1174.66].forEach((f, idx) => tone(f, 0.9, 'sine', 0.12, idx * 0.25));
    },
    hop() {
      if (!canPlay()) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator(); const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.13);
      g.gain.setValueAtTime(0.08 * vol(), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(g); g.connect(ac.destination); osc.start(now); osc.stop(now + 0.18);
    },
    meow() {
      if (!canPlay()) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator(); const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.09 * vol(), now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(g); g.connect(ac.destination); osc.start(now); osc.stop(now + 0.3);
    },
    breathCue() { if (!canPlay()) return; tone(396, 0.45, 'sine', 0.055, 0); },
    munch() { if (!canPlay()) return; [260, 320, 290, 340].forEach((f, i) => tone(f, 0.075, 'triangle', 0.08, i * 0.11)); },
    meowSong() {
      if (!canPlay()) return;
      [523.25, 659.25, 783.99, 659.25, 880, 1046.5, 783.99].forEach((f, i) => {
        const ac = ensureCtx(); if (!ac) return;
        const now = ac.currentTime + i * 0.24;
        const osc = ac.createOscillator(); const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * 0.92, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.04, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(f * 0.97, now + 0.21);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.085 * vol(), now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
        osc.connect(g); g.connect(ac.destination); osc.start(now); osc.stop(now + 0.25);
      });
    },
    danceTune() { if (!canPlay()) return; [392, 493.88, 587.33, 493.88, 659.25, 783.99].forEach((f, i) => tone(f, 0.14, 'triangle', 0.08, i * 0.13)); },
    sadSigh() {
      if (!canPlay()) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator(); const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.45);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.065 * vol(), now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      osc.connect(g); g.connect(ac.destination); osc.start(now); osc.stop(now + 0.52);
    }
  };

  /* Noise Buffer Factory */
  const bufferCache = {};
  function getNoiseBuffer(ac, type = 'pink') {
    if (bufferCache[type] && bufferCache[type].sampleRate === ac.sampleRate) return bufferCache[type];
    const bufferSize = ac.sampleRate * 3;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const out = buffer.getChannelData(0);
    if (type === 'white') {
      for (let i = 0; i < bufferSize; i++) out[i] = (Math.random() * 2 - 1) * 0.35;
    } else if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * w) / 1.02;
        lastOut = out[i];
        out[i] *= 2.8;
      }
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.085;
        b6 = w * 0.115926;
      }
    } else {
      // crackle
      for (let i = 0; i < bufferSize; i++) {
        out[i] = (Math.random() * 2 - 1) * (Math.random() > 0.9965 ? 1.0 : 0.11);
      }
    }
    bufferCache[type] = buffer;
    return buffer;
  }

  function makeNoiseLoop(ac, gain, bufType, filterType, freq, Q = 0.7) {
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac, bufType);
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = Q;
    src.connect(filter);
    filter.connect(gain);
    src.start();
    return { src, filter };
  }

  function startAmbientChannel(id) {
    const ac = ensureCtx();
    if (!ac || ambientNodes[id]) return ambientNodes[id];
    const gain = ac.createGain();
    gain.gain.value = 0;
    gain.connect(ac.destination);
    const stoppers = [];

    if (id === 'rain') {
      const { src } = makeNoiseLoop(ac, gain, 'pink', 'bandpass', 1450, 0.55);
      stoppers.push(() => src.stop());
    } else if (id === 'heavy_rain') {
      const a = makeNoiseLoop(ac, gain, 'pink', 'lowpass', 2400, 0.6);
      const b = makeNoiseLoop(ac, gain, 'white', 'bandpass', 1900, 0.5);
      stoppers.push(() => { a.src.stop(); b.src.stop(); });
    } else if (id === 'thunder') {
      const r = makeNoiseLoop(ac, gain, 'pink', 'lowpass', 1100, 0.7);
      stoppers.push(() => r.src.stop());
      const rumble = () => {
        const now = ac.currentTime;
        const src = ac.createBufferSource();
        src.buffer = getNoiseBuffer(ac, 'brown');
        const lpf = ac.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.value = 110;
        const tg = ac.createGain();
        tg.gain.setValueAtTime(0.001, now);
        tg.gain.linearRampToValueAtTime(0.85, now + 0.55);
        tg.gain.exponentialRampToValueAtTime(0.001, now + 3.6);
        src.connect(lpf); lpf.connect(tg); tg.connect(gain);
        src.start(now); src.stop(now + 3.7);
      };
      rumble();
      const iv = setInterval(() => { if (Math.random() > 0.35) rumble(); }, 6500);
      stoppers.push(() => clearInterval(iv));
    } else if (id === 'ocean') {
      const { src, filter } = makeNoiseLoop(ac, gain, 'brown', 'lowpass', 420, 0.8);
      const lfo = ac.createOscillator(); const lg = ac.createGain();
      lfo.frequency.value = 0.14; lg.gain.value = 260;
      lfo.connect(lg); lg.connect(filter.frequency);
      lfo.start();
      stoppers.push(() => { src.stop(); lfo.stop(); });
    } else if (id === 'forest') {
      const { src, filter } = makeNoiseLoop(ac, gain, 'pink', 'bandpass', 580, 1.8);
      const lfo = ac.createOscillator(); const lg = ac.createGain();
      lfo.frequency.value = 0.1; lg.gain.value = 210;
      lfo.connect(lg); lg.connect(filter.frequency);
      lfo.start();
      stoppers.push(() => { src.stop(); lfo.stop(); });
    } else if (id === 'birds') {
      const chirp = () => {
        const now = ac.currentTime;
        const base = 1850 + Math.random() * 1400;
        const osc = ac.createOscillator(); const cg = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.32, now + 0.06);
        osc.frequency.exponentialRampToValueAtTime(base * 0.94, now + 0.14);
        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(0.11, now + 0.02);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(cg); cg.connect(gain);
        osc.start(now); osc.stop(now + 0.2);
      };
      chirp();
      const iv = setInterval(() => {
        if (Math.random() > 0.25) { chirp(); if (Math.random() > 0.45) setTimeout(chirp, 210); }
      }, 2200);
      stoppers.push(() => clearInterval(iv));
    } else if (id === 'river') {
      const { src } = makeNoiseLoop(ac, gain, 'pink', 'bandpass', 920, 0.9);
      const r2 = makeNoiseLoop(ac, gain, 'white', 'bandpass', 2400, 1.6);
      stoppers.push(() => { src.stop(); r2.src.stop(); });
    } else if (id === 'fire') {
      const { src } = makeNoiseLoop(ac, gain, 'crackle', 'bandpass', 950, 0.8);
      const warm = makeNoiseLoop(ac, gain, 'brown', 'lowpass', 220, 0.7);
      stoppers.push(() => { src.stop(); warm.src.stop(); });
    } else if (id === 'cafe') {
      const murmur = makeNoiseLoop(ac, gain, 'pink', 'bandpass', 640, 0.9);
      const low = makeNoiseLoop(ac, gain, 'brown', 'lowpass', 300, 0.7);
      const clink = () => {
        const now = ac.currentTime;
        const osc = ac.createOscillator(); const g2 = ac.createGain();
        osc.type = 'sine'; osc.frequency.value = 2200 + Math.random() * 900;
        g2.gain.setValueAtTime(0.0001, now);
        g2.gain.linearRampToValueAtTime(0.025, now + 0.005);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        osc.connect(g2); g2.connect(gain); osc.start(now); osc.stop(now + 0.16);
      };
      const iv = setInterval(() => { if (Math.random() > 0.6) clink(); }, 5500);
      stoppers.push(() => { murmur.src.stop(); low.src.stop(); clearInterval(iv); });
    } else if (id === 'library') {
      const air = makeNoiseLoop(ac, gain, 'pink', 'lowpass', 360, 0.8);
      const turn = () => {
        const now = ac.currentTime;
        const s = ac.createBufferSource(); s.buffer = getNoiseBuffer(ac, 'white');
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2100; bp.Q.value = 1.4;
        const pg = ac.createGain();
        pg.gain.setValueAtTime(0.0001, now);
        pg.gain.linearRampToValueAtTime(0.08, now + 0.05);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        s.connect(bp); bp.connect(pg); pg.connect(gain);
        s.start(now); s.stop(now + 0.3);
      };
      const iv = setInterval(() => { if (Math.random() > 0.5) turn(); }, 8000);
      stoppers.push(() => { air.src.stop(); clearInterval(iv); });
    } else if (id === 'white') {
      const { src } = makeNoiseLoop(ac, gain, 'white', 'lowpass', 6500, 0.5);
      stoppers.push(() => src.stop());
    } else if (id === 'brown') {
      const { src } = makeNoiseLoop(ac, gain, 'brown', 'lowpass', 340, 0.7);
      stoppers.push(() => src.stop());
    } else if (id === 'pink') {
      const { src } = makeNoiseLoop(ac, gain, 'pink', 'lowpass', 2200, 0.6);
      stoppers.push(() => src.stop());
    } else if (id === 'fan') {
      const { src } = makeNoiseLoop(ac, gain, 'pink', 'bandpass', 210, 1.3);
      const hum = ac.createOscillator(); const hg = ac.createGain();
      hum.type = 'sine'; hum.frequency.value = 64; hg.gain.value = 0.08;
      hum.connect(hg); hg.connect(gain); hum.start();
      stoppers.push(() => { src.stop(); hum.stop(); });
    } else if (id === 'piano') {
      // Soft generative felt-piano notes (C maj9 pentatonic)
      const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 523.25, 587.33];
      const playNote = () => {
        const now = ac.currentTime;
        const f = notes[Math.floor(Math.random() * notes.length)];
        const o1 = ac.createOscillator(); const o2 = ac.createOscillator();
        const lpf = ac.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 920;
        const ng = ac.createGain();
        o1.type = 'sine'; o2.type = 'triangle';
        o1.frequency.value = f; o2.frequency.value = f * 2;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.16, now + 0.025);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
        o1.connect(lpf); o2.connect(lpf); lpf.connect(ng); ng.connect(gain);
        o1.start(now); o2.start(now);
        o1.stop(now + 2.9); o2.stop(now + 2.9);
      };
      playNote();
      const iv = setInterval(playNote, 2400);
      stoppers.push(() => clearInterval(iv));
    } else if (id === 'lofi') {
      // Chill Rhodes chord progression + soft kick pulse
      const chords = [
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7
        [164.81, 196.0, 246.94, 293.66]  // Em7
      ];
      let step = 0;
      const playBar = () => {
        const now = ac.currentTime;
        const ch = chords[step % chords.length];
        step++;
        ch.forEach((f) => {
          const o = ac.createOscillator(); const lp = ac.createBiquadFilter(); const cg = ac.createGain();
          o.type = 'triangle'; o.frequency.value = f;
          lp.type = 'lowpass'; lp.frequency.value = 540;
          cg.gain.setValueAtTime(0.0001, now);
          cg.gain.linearRampToValueAtTime(0.055, now + 0.06);
          cg.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
          o.connect(lp); lp.connect(cg); cg.connect(gain);
          o.start(now); o.stop(now + 2.7);
        });
        // Soft lo-fi thump on beats 1 & 3
        [0, 1.35].forEach((off) => {
          const k = ac.createOscillator(); const kg = ac.createGain();
          k.type = 'sine';
          k.frequency.setValueAtTime(108, now + off);
          k.frequency.exponentialRampToValueAtTime(42, now + off + 0.14);
          kg.gain.setValueAtTime(0.14, now + off);
          kg.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.2);
          k.connect(kg); kg.connect(gain);
          k.start(now + off); k.stop(now + off + 0.22);
        });
      };
      playBar();
      const iv = setInterval(playBar, 2700);
      stoppers.push(() => clearInterval(iv));
    } else if (id === 'ambient' || id === 'pad') {
      [174.61, 220, 261.63, 329.63].forEach((freq, i) => {
        const osc = ac.createOscillator(); const og = ac.createGain();
        const lpf = ac.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 520;
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq; og.gain.value = 0.048;
        osc.connect(og); og.connect(lpf); lpf.connect(gain);
        osc.start();
        stoppers.push(() => osc.stop());
      });
    }

    ambientNodes[id] = { gain, stoppers };
    return ambientNodes[id];
  }

  function setAmbient(id, level) {
    const key = id === 'pad' ? 'ambient' : id;
    ambientVolumes[key] = Math.max(0, Math.min(1, level));
    if (level <= 0.005) {
      if (ambientNodes[key]) {
        const node = ambientNodes[key];
        try {
          node.gain.gain.setTargetAtTime(0, ensureCtx().currentTime, 0.08);
          setTimeout(() => {
            node.stoppers.forEach((s) => { try { s(); } catch (e) {} });
            delete ambientNodes[key];
          }, 260);
        } catch (e) {}
      }
      return;
    }
    const node = startAmbientChannel(key);
    if (node) {
      const mult = (key === 'ambient' || key === 'piano' || key === 'lofi') ? 0.55 : (key === 'white' ? 0.32 : 0.52);
      node.gain.gain.setTargetAtTime(level * mult, ensureCtx().currentTime, 0.12);
    }
  }

  function stopAllAmbient() {
    Object.keys(ambientVolumes).forEach((k) => setAmbient(k, 0));
  }

  function getAmbientVolumes() {
    return { ...ambientVolumes, pad: ambientVolumes.ambient || 0 };
  }

  window.AudioFX = { sfx, setAmbient, stopAllAmbient, getAmbientVolumes, SOUND_IDS };
})();
