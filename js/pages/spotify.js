/* ==========================================================================
   Bloom 2027 — Spotify Connect & Embedded Player
   1) Instant Paste-Any-Spotify-Link Embed (works in 2s, zero API keys!)
   2) Save Your Favorite Playlists / Albums / Tracks
   3) Optional Spotify OAuth (PKCE) Client ID setup to pull your own playlists
   ========================================================================== */
(function () {
  const { uid, escapeHTML } = window.BloomData;

  function toSpotifyEmbedUrl(raw) {
    const s = (raw || '').trim();
    if (!s) return null;
    // Accept open.spotify.com URLs OR spotify:playlist:... URIs
    const uriMatch = s.match(/^spotify:(track|album|playlist|episode|show|artist):([a-zA-Z0-9]+)/);
    if (uriMatch) {
      return `https://open.spotify.com/embed/${uriMatch[1]}/${uriMatch[2]}?utm_source=generator&theme=0`;
    }
    const urlMatch = s.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show|artist)\/([a-zA-Z0-9]+)/i);
    if (urlMatch) {
      return `https://open.spotify.com/embed/${urlMatch[1]}/${urlMatch[2]}?utm_source=generator&theme=0`;
    }
    return null;
  }

  let miniDocked = false;

  function syncMiniPlayer() {
    let host = document.getElementById('spotify-mini-host');
    const url = App.state && App.state.spotify && App.state.spotify.activeUrl;
    const embedUrl = toSpotifyEmbedUrl(url);
    const shouldShow = Boolean(embedUrl && App.state.spotify.miniOpen && App.activePage !== 'spotify');

    if (!shouldShow) {
      if (host) host.classList.add('hidden');
      return;
    }
    if (!host) {
      host = document.createElement('div');
      host.id = 'spotify-mini-host';
      host.className = 'spotify-mini-host glass-panel';
      host.innerHTML = `
        <div class="spotify-mini-head">
          <span>🎵 Spotify playing</span>
          <div style="display:flex;gap:5px;">
            <button class="pet3d-mini-btn" id="sp-mini-open" title="Open Spotify page">↗</button>
            <button class="pet3d-mini-btn" id="sp-mini-min" title="Collapse">–</button>
            <button class="pet3d-mini-btn" id="sp-mini-close" title="Close mini player">×</button>
          </div>
        </div>
        <div id="sp-mini-frame-wrap"></div>
      `;
      document.body.appendChild(host);
      host.querySelector('#sp-mini-open').addEventListener('click', () => App.navigate('spotify'));
      host.querySelector('#sp-mini-min').addEventListener('click', () => {
        host.classList.toggle('collapsed');
      });
      host.querySelector('#sp-mini-close').addEventListener('click', () => {
        App.state.spotify.miniOpen = false;
        App.save();
        host.classList.add('hidden');
        const wrap = host.querySelector('#sp-mini-frame-wrap');
        if (wrap) wrap.innerHTML = '';
      });
    }
    host.classList.remove('hidden');
    const wrap = host.querySelector('#sp-mini-frame-wrap');
    if (wrap && wrap.getAttribute('data-url') !== embedUrl) {
      wrap.setAttribute('data-url', embedUrl);
      wrap.innerHTML = `<iframe src="${embedUrl}" width="100%" height="80" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" style="border-radius:12px;display:block;" title="Spotify Mini Player"></iframe>`;
    }
  }
  window.SpotifyMini = { sync: syncMiniPlayer };

  function render(container) {
    const state = App.state;
    if (!state.spotify) state.spotify = { activeUrl: '', favorites: [], clientId: '' };
    const sp = state.spotify;
    const embedUrl = toSpotifyEmbedUrl(sp.activeUrl);
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'spotify' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">MUSIC & SOUNDTRACK</div>
            <h1 class="page-title">Spotify</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${(sp.favorites || []).length}</div>
            <div class="kpi-sub">saved playlists</div>
          </div>
        </section>

        <!-- Paste Any Spotify Link & Instant Player -->
        <section class="glass-card reveal reveal-1" style="display:flex;flex-direction:column;gap:14px;">
          <div class="section-header" style="margin-bottom:0;">
            <div>
              <h2 class="section-title">Connect your Spotify</h2>
              <div class="section-sub">Paste any Spotify playlist, album, track, or podcast link to play right inside your planner</div>
            </div>
          </div>

          <form id="sp-link-form" style="display:flex;gap:8px;flex-wrap:wrap;">
            <input class="input" id="sp-url-inp" value="${escapeHTML(sp.activeUrl || '')}" placeholder="https://open.spotify.com/playlist/..." style="flex:1;min-width:220px;" />
            <input class="input" id="sp-name-inp" placeholder="Optional label (e.g. Late Night Lo-Fi)" style="width:220px;" />
            <button class="btn btn-primary btn-sm" type="submit">Load player</button>
            <button class="btn btn-soft btn-sm" type="button" id="sp-save-fav">Save favorite</button>
            ${embedUrl ? `<button class="btn btn-danger btn-sm" type="button" id="sp-clear-btn">Clear</button>` : ''}
          </form>

          ${embedUrl ? `
            <div style="border-radius:18px;overflow:hidden;border:1px solid var(--glass-border);background:#121212;">
              <iframe src="${embedUrl}" width="100%" height="352" frameborder="0" allowfullscreen="" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Spotify Player"></iframe>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div class="muted" style="font-size:11.5px;">Tip: Make sure you’re logged into Spotify in this browser for full-length playback!</div>
              <button class="btn btn-soft btn-xs" id="sp-dock-mini-btn">${sp.miniOpen ? '✓ Mini-player active across pages' : 'Keep playing across pages'}</button>
            </div>
          ` : `
            <div class="glass-sub" style="padding:36px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;">
              <div style="font-size:38px;">🎧</div>
              <div style="font-size:15px;font-weight:700;">No playlist loaded yet</div>
              <div class="muted" style="font-size:12.5px;max-width:420px;line-height:1.6;">
                Open Spotify → click <strong>Share → Copy link</strong> on any playlist, album, or song → paste it above!
              </div>
            </div>
          `}
        </section>

        <!-- Saved Favorite Playlists -->
        <section class="glass-card reveal reveal-2">
          <div class="section-header">
            <h2 class="section-title">Your saved library</h2>
            <span class="section-sub">1-click switch</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${(sp.favorites || []).map((f) => `
              <div class="tx-row">
                <span class="tx-icon">🎵</span>
                <div class="tx-info">
                  <div class="tx-title">${escapeHTML(f.label)}</div>
                  <div class="tx-meta" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHTML(f.url)}</div>
                </div>
                <button class="btn btn-primary btn-xs" data-spplay="${f.id}">Play</button>
                <button class="icon-btn" style="width:28px;height:28px;" data-spdel="${f.id}">${icon('trash')}</button>
              </div>
            `).join('') || `<div class="muted" style="font-size:12.5px;">Save your favorite study, gym, or morning playlists above!</div>`}
          </div>
        </section>

        <!-- Collapsible Optional Spotify Developer Client ID -->
        <details class="clean-details reveal reveal-3">
          <summary>Advanced: Spotify Developer Client ID (optional)</summary>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input class="input" id="sp-cid-inp" value="${escapeHTML(sp.clientId || '')}" placeholder="Spotify Client ID (optional)" style="flex:1;min-width:220px;" />
            <button class="btn btn-glass btn-sm" id="sp-cid-save">Save ID</button>
          </div>
          <p class="muted" style="font-size:11.5px;margin:8px 0 0;line-height:1.5;">
            Redirect URI to add inside Spotify Developer Dashboard: <code>${escapeHTML(window.location.origin + window.location.pathname)}</code>
          </p>
        </details>
      </div>
    `;

    container.querySelector('#sp-link-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = container.querySelector('#sp-url-inp').value.trim();
      if (!toSpotifyEmbedUrl(raw)) {
        return App.toast('Paste a valid open.spotify.com link or spotify: URI');
      }
      sp.activeUrl = raw;
      sp.miniOpen = true;
      App.save(); render(container);
      syncMiniPlayer();
      App.toast('Spotify player loaded 🎧');
    });

    const clearBtn = container.querySelector('#sp-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        sp.activeUrl = '';
        sp.miniOpen = false;
        App.save();
        syncMiniPlayer();
        render(container);
        App.toast('Spotify player cleared');
      });
    }

    const dockBtn = container.querySelector('#sp-dock-mini-btn');
    if (dockBtn) {
      dockBtn.addEventListener('click', () => {
        sp.miniOpen = !sp.miniOpen;
        App.save();
        syncMiniPlayer();
        render(container);
        App.toast(sp.miniOpen ? 'Mini-player docked — switch pages freely!' : 'Mini-player hidden');
      });
    }

    container.querySelector('#sp-save-fav').addEventListener('click', () => {
      const raw = container.querySelector('#sp-url-inp').value.trim();
      const label = container.querySelector('#sp-name-inp').value.trim() || 'Saved Playlist';
      if (!toSpotifyEmbedUrl(raw)) return App.toast('Enter a valid Spotify link first');
      if (!sp.favorites) sp.favorites = [];
      sp.favorites.unshift({ id: uid('sp'), label, url: raw });
      sp.activeUrl = raw;
      App.save(); render(container);
      App.toast(`Saved “${label}” to your library`);
    });

    container.querySelectorAll('[data-spplay]').forEach((b) => {
      b.addEventListener('click', () => {
        const f = sp.favorites.find((x) => x.id === b.dataset.spplay);
        if (f) { sp.activeUrl = f.url; App.save(); render(container); }
      });
    });
    container.querySelectorAll('[data-spdel]').forEach((b) => {
      b.addEventListener('click', () => {
        sp.favorites = sp.favorites.filter((x) => x.id !== b.dataset.spdel);
        App.save(); render(container);
      });
    });
    container.querySelector('#sp-cid-save').addEventListener('click', () => {
      sp.clientId = container.querySelector('#sp-cid-inp').value.trim();
      App.save();
      App.toast('Spotify Client ID saved');
    });
  }

  App.registerPage('spotify', { render });
})();
