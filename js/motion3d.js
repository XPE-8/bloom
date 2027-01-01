/* ==========================================================================
   Bloom 2027 — GSAP ScrollTrigger Sky Engine ("Raat → Bhor → Subah")
   & Crisp Micro-Interactions (3D Hero Cards removed per user request!)
   ========================================================================== */
(function () {
  let scrollTween = null;
  let fallbackBound = false;
  let currentSkyProgress = 0;

  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }

  function getSkyPhaseMeta(p) {
    if (p < 0.32) return { key: 'raat', label: 'Raat · Night', emoji: '🌙', isDay: false };
    if (p < 0.72) return { key: 'bhor', label: 'Bhor · Dawn', emoji: '🌅', isDay: false };
    return { key: 'subah', label: 'Subah · Morning', emoji: '☀️', isDay: true };
  }

  function applySkyProgress(p) {
    currentSkyProgress = Math.max(0, Math.min(1, p));
    const amb = document.getElementById('ambient-bg');
    const raat = document.getElementById('sky-raat');
    const bhor = document.getElementById('sky-bhor');
    const subah = document.getElementById('sky-subah');
    const stars = document.getElementById('sky-stars-field');
    const heroWash = document.getElementById('hero-scroll-wash');
    const phasePill = document.getElementById('sky-phase-pill');

    const s = window.App && App.state && App.state.settings;
    const onToday = !window.App || App.activePage === 'today';
    const customImg = Boolean(s && s.hasCustomBgImage && App.customBgImageUrl);
    const customGrad = Boolean(s && s.useCustomBg);
    const scrollSkyEnabled = onToday && s && (s.scene === 'auto' || !s.scene);
    const heroEl = document.getElementById('today-hero');
    const heroRaat = document.getElementById('hero-raat-scene');

    if (amb) amb.classList.toggle('scroll-sky-active', !customImg && !customGrad && scrollSkyEnabled);
    document.body.classList.toggle('sky-is-raat', Boolean(!customImg && !customGrad && scrollSkyEnabled && p < 0.48));

    if (!customImg && !customGrad && raat && bhor && subah) {
      if (scrollSkyEnabled) {
        const bhorOp = p < 0.45 ? lerp(0, 1, p / 0.45) : lerp(1, 0, (p - 0.45) / 0.42);
        const subahOp = p < 0.35 ? 0 : lerp(0, 1, (p - 0.35) / 0.55);
        const raatOp = p < 0.5 ? 1 : lerp(1, 0, (p - 0.5) / 0.4);
        const starOp = p < 0.42 ? lerp(1, 0, p / 0.42) : 0;

        raat.style.opacity = raatOp.toFixed(3);
        bhor.style.opacity = bhorOp.toFixed(3);
        subah.style.opacity = subahOp.toFixed(3);
        if (stars) stars.style.opacity = starOp.toFixed(3);
      } else {
        raat.style.opacity = '0';
        bhor.style.opacity = '0';
        subah.style.opacity = '0';
        if (stars) stars.style.opacity = '0';
      }
    } else if (raat && bhor && subah) {
      raat.style.opacity = '0';
      bhor.style.opacity = '0';
      subah.style.opacity = '0';
      if (stars) stars.style.opacity = '0';
    }

    if (heroRaat && scrollSkyEnabled) {
      heroRaat.style.opacity = lerp(1, 0, p / 0.72).toFixed(3);
    }
    if (heroEl && scrollSkyEnabled) {
      heroEl.classList.toggle('dark-sky', p < 0.56);
    }
    if (heroWash && scrollSkyEnabled) {
      heroWash.style.opacity = lerp(0, 0.72, p).toFixed(3);
    }

    if (phasePill) {
      const meta = scrollSkyEnabled
        ? getSkyPhaseMeta(p)
        : {
            label: `${(s && s.scene ? s.scene : 'morning').replace(/^./, (c) => c.toUpperCase())}`,
            emoji: s && s.scene === 'night' ? '🌙' : s && s.scene === 'sunset' ? '🌆' : '☀️',
            isDay: s && s.scene !== 'night'
          };
      phasePill.textContent = `${meta.emoji} ${meta.label}`;
      phasePill.classList.toggle('is-day', Boolean(meta.isDay));
    }
  }

  function initScrollSky() {
    if (scrollTween) {
      if (scrollTween.scrollTrigger) scrollTween.scrollTrigger.kill();
      scrollTween.kill();
      scrollTween = null;
    }

    const reduced = window.App && App.state && App.state.settings.reducedMotion;
    const calcFallbackProgress = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    if (!reduced && window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      const stateObj = { p: calcFallbackProgress() };
      applySkyProgress(stateObj.p);
      scrollTween = gsap.to(stateObj, {
        p: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.55,
          invalidateOnRefresh: true
        },
        onUpdate: () => applySkyProgress(stateObj.p)
      });
      ScrollTrigger.refresh();
    } else {
      applySkyProgress(reduced ? 0.92 : calcFallbackProgress());
      if (!fallbackBound) {
        fallbackBound = true;
        window.addEventListener('scroll', () => {
          const rm = window.App && App.state && App.state.settings.reducedMotion;
          if (!window.gsap || !window.ScrollTrigger || rm) {
            applySkyProgress(rm ? 0.92 : calcFallbackProgress());
          }
        }, { passive: true });
      }
    }
  }

  /* ---- Tactile Micro-Interactions ---- */
  let microBound = false;

  function spawnRipple(target, e) {
    if (!target || (window.App && App.state && App.state.settings.reducedMotion)) return;
    const cs = getComputedStyle(target);
    if (cs.position === 'static') return;
    const rect = target.getBoundingClientRect();
    if (!rect.width) return;
    const size = Math.max(rect.width, rect.height);
    const rip = document.createElement('span');
    rip.className = 'ui-ripple';
    rip.style.width = `${size}px`;
    rip.style.height = `${size}px`;
    const x = (e && e.clientX ? e.clientX - rect.left : rect.width / 2) - size / 2;
    const y = (e && e.clientY ? e.clientY - rect.top : rect.height / 2) - size / 2;
    rip.style.left = `${x}px`;
    rip.style.top = `${y}px`;
    target.appendChild(rip);
    setTimeout(() => rip.remove(), 540);
  }

  function pulseElement(el) {
    if (!el || (window.App && App.state && App.state.settings.reducedMotion)) return;
    if (window.gsap) {
      gsap.fromTo(el, { scale: 0.96 }, { scale: 1, duration: 0.34, ease: 'elastic.out(1, 0.5)', clearProps: 'transform' });
    } else {
      el.classList.remove('micro-pop');
      void el.offsetWidth;
      el.classList.add('micro-pop');
    }
  }

  function animateEntrance(vp) {
    if (!vp || (window.App && App.state && App.state.settings.reducedMotion)) return;
    if (!window.gsap) return;
    const items = vp.querySelectorAll('.reveal');
    if (items.length) {
      gsap.fromTo(items,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.36, stagger: 0.035, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }
  }

  function initMicroInteractions() {
    if (microBound) return;
    microBound = true;

    document.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('.btn, .pill-tab, .nav-item, .sidebar-util-btn, .sidebar-more-btn, .habit-card, .mood-btn, .droplet-btn, .more-tile, .theme-tile, .checkup-feel-btn');
      if (!btn) return;
      spawnRipple(btn, e);
      if (btn.matches('.btn, .pill-tab, .mood-btn, .droplet-btn, .sidebar-util-btn, .checkup-feel-btn')) {
        pulseElement(btn);
      }
      if (window.AudioFX && !btn.matches('.habit-card, .mood-btn, .droplet-btn, .checkup-feel-btn')) {
        AudioFX.sfx.click();
      }
    }, { passive: true });
  }

  window.MotionFX = {
    initScrollSky,
    applySkyProgress,
    initMicroInteractions,
    animateEntrance,
    pulseElement,
    getProgress: () => currentSkyProgress
  };
})();
