/* ==========================================================================
   Bloom 2027 — Web Audio Procedural SFX & Ambient Soundscape Mixer
   (100% zero external files — delicate chimes, coin clink, water plop,
    rain, campfire crackle, alpine wind, brown noise & warm pad!)
   ========================================================================== */
(function () {
  let ctx = null;
  const ambientNodes = {};
  const ambientVolumes = { rain: 0, fire: 0, wind: 0, brown: 0, pad: 0 };

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function canPlay() {
    return window.App && App.state && App.state.settings.soundEnabled;
  }

  function vol() {
    const v = window.App && App.state ? App.state.settings.soundVolume : 0.6;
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
    untick() {
      if (!canPlay()) return;
      tone(340, 0.11, 'sine', 0.07, 0);
      tone(270, 0.12, 'sine', 0.05, 0.03);
    },
    click() {
      if (!canPlay()) return;
      tone(680, 0.06, 'sine', 0.045, 0);
    },
    water() {
      if (!canPlay()) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.11 * vol(), now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.2);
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
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        tone(f, 0.42, 'triangle', 0.10, idx * 0.065);
      });
    },
    levelUp() {
      if (!canPlay()) return;
      [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
        tone(f, 0.55, 'sine', 0.11, idx * 0.08);
      });
    },
    timerDone() {
      if (!canPlay()) return;
      [587.33, 880, 1174.66].forEach((f, idx) => {
        tone(f, 0.9, 'sine', 0.12, idx * 0.25);
      });
    },
    hop() {
      if (!canPlay()) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.13);
      g.gain.setValueAtTime(0.08 * vol(), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.18);
    },
    meow() {
      if (!canPlay()) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.09 * vol(), now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.3);
    },
    breathCue() {
      if (!canPlay()) return;
      tone(396, 0.45, 'sine', 0.055, 0);
    },
    munch() {
      if (!canPlay()) return;
      [260, 320, 290, 340].forEach((f, i) => tone(f, 0.075, 'triangle', 0.08, i * 0.11));
    },
    meowSong() {
      if (!canPlay()) return;
      const notes = [523.25, 659.25, 783.99, 659.25, 880, 1046.5, 783.99];
      notes.forEach((f, i) => {
        const ac = ensureCtx();
        if (!ac) return;
        const now = ac.currentTime + i * 0.24;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * 0.92, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.04, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(f * 0.97, now + 0.21);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.085 * vol(), now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
        osc.connect(g); g.connect(ac.destination);
        osc.start(now); osc.stop(now + 0.25);
      });
    },
    danceTune() {
      if (!canPlay()) return;
      [392, 493.88, 587.33, 493.88, 659.25, 783.99].forEach((f, i) => tone(f, 0.14, 'triangle', 0.08, i * 0.13));
    },
    sadSigh() {
      if (!canPlay()) return;
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.45);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.065 * vol(), now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.52);
    }
  };

  /* Ambient Noise Buffer Helper */
  function createNoiseBuffer(ac, type = 'pink') {
    const bufferSize = ac.sampleRate * 3;
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const out = buffer.getChannelData(0);
    if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i];
        out[i] *= 3.2;
      }
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    } else {
      for (let i = 0; i < bufferSize; i++) {
        out[i] = (Math.random() * 2 - 1) * (Math.random() > 0.996 ? 1.0 : 0.12);
      }
    }
    return buffer;
  }

  function startAmbientChannel(id) {
    const ac = ensureCtx();
    if (!ac || ambientNodes[id]) return ambientNodes[id];
    const gain = ac.createGain();
    gain.gain.value = 0;
    gain.connect(ac.destination);
    let stoppers = [];

    if (id === 'rain') {
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 'pink');
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 0.5;
      src.connect(filter); filter.connect(gain); src.start();
      stoppers.push(() => src.stop());
    } else if (id === 'brown') {
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 'brown');
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      src.connect(filter); filter.connect(gain); src.start();
      stoppers.push(() => src.stop());
    } else if (id === 'wind') {
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 'pink');
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 460;
      filter.Q.value = 3.2;
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 220;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
      src.connect(filter); filter.connect(gain);
      src.start(); lfo.start();
      stoppers.push(() => { src.stop(); lfo.stop(); });
    } else if (id === 'fire') {
      const src = ac.createBufferSource();
      src.buffer = createNoiseBuffer(ac, 'crackle');
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.8;
      src.connect(filter); filter.connect(gain); src.start();
      stoppers.push(() => src.stop());
    } else if (id === 'pad') {
      // Serene warm major-9th harmonic drone
      [174.61, 220, 261.63, 329.63].forEach((freq, i) => {
        const osc = ac.createOscillator();
        const og = ac.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        og.gain.value = 0.045;
        const lpf = ac.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.value = 520;
        osc.connect(og); og.connect(lpf); lpf.connect(gain);
        osc.start();
        stoppers.push(() => osc.stop());
      });
    }

    ambientNodes[id] = { gain, stoppers };
    return ambientNodes[id];
  }

  function setAmbient(id, level) {
    ambientVolumes[id] = Math.max(0, Math.min(1, level));
    if (level <= 0.005) {
      if (ambientNodes[id]) {
        const node = ambientNodes[id];
        try {
          node.gain.gain.setTargetAtTime(0, ensureCtx().currentTime, 0.08);
          setTimeout(() => {
            node.stoppers.forEach((s) => { try { s(); } catch (e) {} });
            delete ambientNodes[id];
          }, 260);
        } catch (e) {}
      }
      return;
    }
    const node = startAmbientChannel(id);
    if (node) {
      const target = id === 'pad' ? level * 0.45 : level * 0.55;
      node.gain.gain.setTargetAtTime(target, ensureCtx().currentTime, 0.12);
    }
  }

  function stopAllAmbient() {
    Object.keys(ambientVolumes).forEach((k) => setAmbient(k, 0));
  }

  function getAmbientVolumes() {
    return { ...ambientVolumes };
  }

  window.AudioFX = { sfx, setAmbient, stopAllAmbient, getAmbientVolumes };
})();
