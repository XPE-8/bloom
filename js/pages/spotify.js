/* ==========================================================================
   Bloom 2027 — Spotify Connect (Real OAuth 2.0 PKCE — ZERO Client Secret!)
   1) One-click "Connect Spotify" via PKCE (live profile, playlists & controls)
   2) Instant Paste-Any-Spotify-Link Embed (zero login required!)
   3) Cross-page mini-player + Saved favorites library
   Note: Never store a Spotify Client Secret in client-side code.
   ========================================================================== */
(function () {
  const { uid, escapeHTML } = window.BloomData;

  const DEFAULT_MOTIVATION_PICKS = [
    {
      id: 'mot_monday',
      title: 'Monday Motivation',
      sub: 'Drive & high-energy reset',
      url: 'https://open.spotify.com/playlist/3Pd9hj7jmOLRbaGRfo6JN3'
    },
    {
      id: 'mot_conf',
      title: 'Confidence Booster',
      sub: 'Main-character focus energy',
      url: 'https://open.spotify.com/playlist/530SFJ1UrITpZG8NtRa4jj'
    },
    {
      id: 'mot_morning',
      title: 'Morning Motivation',
      sub: 'Wake up & win the day',
      url: 'https://open.spotify.com/playlist/5yxuRKqkCArUii6sRTikxj'
    }
  ];
  const DEFAULT_CLIENT_ID = 'bf4b32c8bdc84b5f8bf6be55502aded2';
  const PKCE_KEY = 'bloom2027_sp_pkce';
  const TOKEN_KEY = 'bloom2027_sp_tokens';
  const SCOPES = [
    'user-read-private',
    'playlist-read-private',
    'playlist-read-collaborative',
    'user-read-currently-playing',
    'user-read-playback-state',
    'user-modify-playback-state'
  ].join(' ');

  let liveProfile = null;
  let livePlaylists = [];
  let livePlayback = null;
  let liveError = '';
  let liveLoading = false;
  let pollTimer = null;

  function getClientId() {
    const sp = App.state && App.state.spotify;
    return ((sp && sp.clientId) || DEFAULT_CLIENT_ID || '').trim();
  }

  function getRedirectUri() {
    return window.location.origin + window.location.pathname;
  }

  function toSpotifyEmbedUrl(raw) {
    const s = (raw || '').trim();
    if (!s) return null;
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

  /* ---- PKCE Crypto Helpers ---- */
  function base64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function randomString(len = 64) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    const arr = new Uint8Array(len);
    crypto.getRandomValues(arr);
    let out = '';
    for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    return out;
  }

  async function sha256Challenge(verifier) {
    const data = new TextEncoder().encode(verifier);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return base64Url(new Uint8Array(hash));
  }

  /* ---- Token Storage ---- */
  function getTokens() {
    try { return JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null'); } catch (e) { return null; }
  }
  function saveTokens(tok) {
    try {
      if (!tok) localStorage.removeItem(TOKEN_KEY);
      else localStorage.setItem(TOKEN_KEY, JSON.stringify(tok));
    } catch (e) {}
  }

  async function startLogin() {
    const clientId = getClientId();
    if (!clientId) {
      App.toast('Enter your Spotify Client ID in Advanced first');
      return;
    }
    if (!/^https?:$/i.test(window.location.protocol)) {
      App.toast('Open on https:// (Vercel) or http://127.0.0.1 to sign in with Spotify');
      return;
    }
    if (window.location.hostname === 'localhost') {
      App.toast('Spotify blocks "localhost" — use http://127.0.0.1 or your Vercel https:// URL');
      return;
    }
    if (!window.crypto || !crypto.subtle) {
      App.toast('Secure context (HTTPS or 127.0.0.1) required for Spotify PKCE login');
      return;
    }
    const verifier = randomString(64);
    const challenge = await sha256Challenge(verifier);
    const state = randomString(20);
    const redirectUri = getRedirectUri();
    sessionStorage.setItem(PKCE_KEY, JSON.stringify({ verifier, state, redirectUri, clientId }));

    const params = new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      code_challenge_method: 'S256',
      code_challenge: challenge,
      state,
      scope: SCOPES
    });
    window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
  }

  async function handleCallback() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const err = params.get('error');
    const returnedState = params.get('state');
    if (!code && !err) return false;

    const cleanUrl = `${window.location.origin}${window.location.pathname}#spotify`;
    const raw = sessionStorage.getItem(PKCE_KEY);
    sessionStorage.removeItem(PKCE_KEY);

    if (err) {
      window.history.replaceState({}, document.title, cleanUrl);
      liveError = `Spotify sign-in cancelled (${err}).`;
      return true;
    }
    if (!raw) {
      window.history.replaceState({}, document.title, cleanUrl);
      liveError = 'Spotify sign-in session expired. Please tap Connect Spotify again.';
      return true;
    }
    const saved = JSON.parse(raw);
    if (returnedState && saved.state && returnedState !== saved.state) {
      window.history.replaceState({}, document.title, cleanUrl);
      liveError = 'Security check failed (state mismatch). Please try again.';
      return true;
    }
    try {
      const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: saved.clientId || getClientId(),
          grant_type: 'authorization_code',
          code,
          redirect_uri: saved.redirectUri || getRedirectUri(),
          code_verifier: saved.verifier
        })
      });
      const data = await res.json();
      if (!res.ok || !data.access_token) {
        liveError = data.error_description || data.error || 'Could not exchange Spotify login code.';
        window.history.replaceState({}, document.title, cleanUrl);
        return true;
      }
      saveTokens({
        access_token: data.access_token,
        refresh_token: data.refresh_token || '',
        expires_at: Date.now() + (data.expires_in || 3600) * 1000
      });
      liveError = '';
      window.history.replaceState({}, document.title, cleanUrl);
      setTimeout(() => { if (window.App) App.toast('Spotify connected!'); }, 250);
      return true;
    } catch (e) {
      liveError = 'Network error reaching Spotify. Check your connection and Redirect URI.';
      window.history.replaceState({}, document.title, cleanUrl);
      return true;
    }
  }

  async function ensureAccessToken() {
    let tok = getTokens();
    if (!tok) return null;
    if (tok.expires_at && Date.now() < tok.expires_at - 60000) return tok.access_token;
    if (!tok.refresh_token) { saveTokens(null); return null; }
    try {
      const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: getClientId(),
          grant_type: 'refresh_token',
          refresh_token: tok.refresh_token
        })
      });
      const data = await res.json();
      if (!res.ok || !data.access_token) {
        saveTokens(null);
        return null;
      }
      tok = {
        access_token: data.access_token,
        refresh_token: data.refresh_token || tok.refresh_token,
        expires_at: Date.now() + (data.expires_in || 3600) * 1000
      };
      saveTokens(tok);
      return tok.access_token;
    } catch (e) {
      return null;
    }
  }

  async function spFetch(path, options = {}) {
    const token = await ensureAccessToken();
    if (!token) return { ok: false, status: 401, data: null };
    const res = await fetch(`https://api.spotify.com/v1${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });
    if (res.status === 204) return { ok: true, status: 204, data: null };
    let data = null;
    try { data = await res.json(); } catch (e) {}
    return { ok: res.ok, status: res.status, data };
  }

  async function loadLiveAccount(container) {
    const token = await ensureAccessToken();
    if (!token) {
      liveProfile = null;
      livePlaylists = [];
      livePlayback = null;
      return;
    }
    liveLoading = true;
    liveError = '';
    const [meRes, plRes, pbRes] = await Promise.all([
      spFetch('/me'),
      spFetch('/me/playlists?limit=24'),
      spFetch('/me/player')
    ]);
    liveLoading = false;

    if (meRes.status === 401) {
      saveTokens(null);
      liveProfile = null;
      liveError = 'Session expired. Please reconnect Spotify.';
    } else if (meRes.ok) {
      liveProfile = meRes.data;
    } else {
      liveError = (meRes.data && meRes.data.error && meRes.data.error.message) || 'Could not load Spotify profile. Make sure your account is added under Users and Access in the Spotify Dashboard.';
    }
    if (plRes.ok && plRes.data && Array.isArray(plRes.data.items)) {
      livePlaylists = plRes.data.items.filter(Boolean);
    }
    if (pbRes.status === 204) {
      livePlayback = null;
    } else if (pbRes.ok) {
      livePlayback = pbRes.data;
    }
    if (container && App.activePage === 'spotify' && document.body.contains(container)) {
      render(container, true);
    }
  }

  async function refreshPlaybackOnly(container) {
    if (App.activePage !== 'spotify' || !getTokens()) return;
    const pbRes = await spFetch('/me/player');
    if (pbRes.status === 204) livePlayback = null;
    else if (pbRes.ok) livePlayback = pbRes.data;
    if (container && App.activePage === 'spotify' && document.body.contains(container)) {
      const box = container.querySelector('#sp-now-playing-box');
      if (box) box.innerHTML = renderNowPlayingInner();
      bindPlaybackBtns(container);
    }
  }

  function formatMs(ms) {
    const s = Math.max(0, Math.floor((ms || 0) / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function renderNowPlayingInner() {
    if (!livePlayback || !livePlayback.item) {
      return `<div class="muted" style="font-size:12.5px;">No active playback right now — press Play in your Spotify app or click any playlist below!</div>`;
    }
    const item = livePlayback.item;
    const img = item.album && item.album.images && item.album.images[0] ? item.album.images[0].url : '';
    const artists = (item.artists || []).map((a) => a.name).join(', ');
    const pct = item.duration_ms ? Math.min(100, Math.round(((livePlayback.progress_ms || 0) / item.duration_ms) * 100)) : 0;
    const isPlaying = Boolean(livePlayback.is_playing);
    return `
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        ${img ? `<img src="${escapeHTML(img)}" alt="" style="width:58px;height:58px;border-radius:12px;object-fit:cover;flex-shrink:0;border:1px solid var(--glass-border);" />` : `<div style="width:58px;height:58px;border-radius:12px;background:var(--accent-soft);display:grid;place-items:center;font-size:24px;">🎵</div>`}
        <div style="flex:1;min-width:160px;">
          <div style="font-size:14px;font-weight:800;line-height:1.25;">${escapeHTML(item.name || 'Track')}</div>
          <div class="muted" style="font-size:12px;margin-top:2px;">${escapeHTML(artists)}</div>
          <div style="display:flex;align-items:center;gap:8px;margin-top:7px;">
            <span class="mono-num muted" style="font-size:10.5px;">${formatMs(livePlayback.progress_ms)}</span>
            <div class="mini-progress-track" style="flex:1;"><div class="mini-progress-fill" style="width:${pct}%"></div></div>
            <span class="mono-num muted" style="font-size:10.5px;">${formatMs(item.duration_ms)}</span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button class="btn btn-soft btn-xs" id="sp-ctl-prev" title="Previous">⏮</button>
          <button class="btn btn-primary btn-xs" id="sp-ctl-toggle" title="${isPlaying ? 'Pause' : 'Play'}">${isPlaying ? '⏸ Pause' : '▶ Play'}</button>
          <button class="btn btn-soft btn-xs" id="sp-ctl-next" title="Next">⏭</button>
        </div>
      </div>
    `;
  }

  function bindPlaybackBtns(container) {
    const ctl = async (method, path, okMsg) => {
      const r = await spFetch(path, { method });
      if (!r.ok && r.status !== 204) {
        if (r.status === 404) App.toast('Open Spotify on your phone or PC first (no active device)');
        else if (r.status === 403) App.toast('Playback controls require Spotify Premium');
        else App.toast('Could not control playback right now');
        return;
      }
      if (okMsg) App.toast(okMsg);
      setTimeout(() => refreshPlaybackOnly(container), 450);
    };
    const prev = container.querySelector('#sp-ctl-prev');
    const tog = container.querySelector('#sp-ctl-toggle');
    const next = container.querySelector('#sp-ctl-next');
    if (prev) prev.addEventListener('click', () => ctl('POST', '/me/player/previous'));
    if (tog) tog.addEventListener('click', () => {
      if (livePlayback && livePlayback.is_playing) ctl('PUT', '/me/player/pause');
      else ctl('PUT', '/me/player/play');
    });
    if (next) next.addEventListener('click', () => ctl('POST', '/me/player/next'));
  }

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
  window.SpotifyAuth = { handleCallback, getRedirectUri };

  function render(container, skipFetch = false) {
    const state = App.state;
    if (!state.spotify) state.spotify = { activeUrl: '', favorites: [], clientId: DEFAULT_CLIENT_ID };
    if (!state.spotify.clientId) state.spotify.clientId = DEFAULT_CLIENT_ID;
    const sp = state.spotify;
    const embedUrl = toSpotifyEmbedUrl(sp.activeUrl);
    const hasTokens = Boolean(getTokens());
    const redirectUri = getRedirectUri();
    const sceneKey = Scene.getActiveSceneKey(state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;

    clearInterval(pollTimer);
    if (hasTokens && !skipFetch && !liveProfile && !liveLoading) {
      loadLiveAccount(container);
    }
    if (hasTokens) {
      pollTimer = setInterval(() => refreshPlaybackOnly(container), 12000);
    }

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'spotify' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">MUSIC & SOUNDTRACK</div>
            <h1 class="page-title">Spotify</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${hasTokens ? (livePlaylists.length || (sp.favorites || []).length) : (sp.favorites || []).length}</div>
            <div class="kpi-sub">${hasTokens ? 'synced playlists' : 'saved playlists'}</div>
          </div>
        </section>

        <!-- Dedicated Motivation Section (Starter picks + Swap with your own playlist anytime!) -->
        <section class="glass-card reveal reveal-1" style="display:flex;flex-direction:column;gap:14px;">
          <div class="section-header" style="margin-bottom:0;gap:12px;flex-wrap:wrap;">
            <div>
              <div class="mono-tag" style="color:var(--accent);margin-bottom:4px;">DAILY BOOST</div>
              <h2 class="section-title">Motivation</h2>
              <div class="section-sub">Starter motivational mixes — tap <strong>Swap with my playlist</strong> whenever you’re ready!</div>
            </div>
            <button class="btn btn-soft btn-xs" id="sp-mot-swap-btn">Swap with my playlist</button>
          </div>

          <div class="sp-motivation-grid">
            ${(sp.motivationUrl ? [{
              id: 'mot_custom',
              title: sp.motivationLabel || 'My Motivation Playlist',
              sub: 'Your personal custom mix',
              url: sp.motivationUrl
            }, ...DEFAULT_MOTIVATION_PICKS] : DEFAULT_MOTIVATION_PICKS).map((m) => {
              const active = sp.activeUrl === m.url;
              return `
                <div class="sp-mot-card ${active ? 'active' : ''}">
                  <div class="mono-tag">${m.id === 'mot_custom' ? 'YOUR PLAYLIST' : 'STARTER MIX'}</div>
                  <div style="font-family:var(--font-serif);font-size:21px;line-height:1.15;color:var(--text-primary);margin-top:4px;">${escapeHTML(m.title)}</div>
                  <div class="muted" style="font-size:12px;margin-top:3px;">${escapeHTML(m.sub)}</div>
                  <div style="display:flex;gap:6px;margin-top:12px;">
                    <button class="btn ${active ? 'btn-soft' : 'btn-primary'} btn-xs" data-sp-motplay="${escapeHTML(m.url)}">${active ? 'Playing' : 'Play now'}</button>
                    <button class="btn btn-glass btn-xs" data-sp-motsave="${escapeHTML(m.url)}" data-sp-motname="${escapeHTML(m.title)}">Save</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
          ${(() => {
            const motEmbed = toSpotifyEmbedUrl(sp.motivationUrl || DEFAULT_MOTIVATION_PICKS[0].url);
            return motEmbed ? `
              <div style="border-radius:16px;overflow:hidden;border:1px solid var(--glass-border);background:#121212;">
                <iframe src="${motEmbed}" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Motivation Playlist Player"></iframe>
              </div>` : '';
          })()}
        </section>

        <!-- Real Spotify Account Login (OAuth 2.0 PKCE — No Client Secret!) -->
        <section class="glass-card reveal reveal-1" style="display:flex;flex-direction:column;gap:14px;">
          <div class="section-header" style="margin-bottom:0;gap:12px;flex-wrap:wrap;">
            <div>
              <h2 class="section-title">${hasTokens && liveProfile ? `Connected as ${escapeHTML(liveProfile.display_name || liveProfile.id)}` : 'Spotify account sync'}</h2>
              <div class="section-sub">${hasTokens ? 'Live playlists & playback controls via secure OAuth PKCE' : 'Sign in securely with your Client ID (PKCE — zero client secret needed!)'}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              ${hasTokens ? `
                <button class="btn btn-soft btn-sm" id="sp-sync-refresh-btn">Refresh</button>
                <button class="btn btn-danger btn-sm" id="sp-disconnect-btn">Disconnect</button>
              ` : `
                <button class="btn btn-primary btn-sm" id="sp-connect-btn">Connect Spotify</button>
              `}
            </div>
          </div>

          ${liveError ? `<div class="glass-sub" style="padding:10px 14px;border-color:rgba(199,90,98,0.35);color:var(--danger);font-size:12.5px;font-weight:600;">${escapeHTML(liveError)}</div>` : ''}

          ${hasTokens ? `
            <div class="glass-sub" style="padding:14px 16px;" id="sp-now-playing-box">
              ${liveLoading && !liveProfile ? `<div class="muted" style="font-size:12.5px;">Syncing your Spotify account…</div>` : renderNowPlayingInner()}
            </div>
            ${livePlaylists.length ? `
              <div>
                <div style="font-size:11.5px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:var(--text-muted);margin-bottom:10px;">Your Spotify playlists</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;">
                  ${livePlaylists.map((pl) => {
                    const img = pl.images && pl.images[0] ? pl.images[0].url : '';
                    const pUrl = (pl.external_urls && pl.external_urls.spotify) || '';
                    const count = pl.tracks && typeof pl.tracks.total === 'number' ? pl.tracks.total : '';
                    return `
                      <div class="glass-sub" style="padding:10px;display:flex;align-items:center;gap:10px;">
                        ${img ? `<img src="${escapeHTML(img)}" alt="" style="width:46px;height:46px;border-radius:10px;object-fit:cover;flex-shrink:0;" />` : `<div style="width:46px;height:46px;border-radius:10px;background:var(--accent-soft);display:grid;place-items:center;font-size:18px;flex-shrink:0;">🎵</div>`}
                        <div style="flex:1;min-width:0;">
                          <div style="font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(pl.name || 'Playlist')}</div>
                          <div class="muted" style="font-size:11px;">${count !== '' ? `${count} tracks` : 'Playlist'}</div>
                          <div style="display:flex;gap:5px;margin-top:5px;">
                            <button class="btn btn-primary btn-xs" data-sp-liveplay="${escapeHTML(pUrl)}">Load</button>
                            <button class="btn btn-soft btn-xs" data-sp-livesave="${escapeHTML(pUrl)}" data-sp-livename="${escapeHTML(pl.name || 'Playlist')}">Save</button>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : (liveLoading ? '' : `<div class="muted" style="font-size:12px;">No playlists found yet, or click Refresh to re-sync.</div>`)}
          ` : `
            <div class="glass-sub" style="padding:12px 14px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-size:12px;font-weight:700;">One-time Spotify Dashboard setup (Redirect URI):</div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <code style="flex:1;min-width:200px;padding:7px 10px;border-radius:10px;background:var(--glass-bg-strong);font-size:11.5px;overflow-wrap:anywhere;">${escapeHTML(redirectUri)}</code>
                <button class="btn btn-glass btn-xs" id="sp-copy-redir">Copy URI</button>
              </div>
              <div class="muted" style="font-size:11.5px;line-height:1.5;">
                Add this exact URL in <strong>Spotify Developer Dashboard → Your App → Settings → Redirect URIs</strong>, save, and tap <strong>Connect Spotify</strong>. (Client Secret is never used in browser PKCE!)
              </div>
            </div>
          `}
        </section>

        <!-- Paste Any Spotify Link & Instant Player -->
        <section class="glass-card reveal reveal-2" style="display:flex;flex-direction:column;gap:14px;">
          <div class="section-header" style="margin-bottom:0;">
            <div>
              <h2 class="section-title">Instant playlist player</h2>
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
            <div class="glass-sub" style="padding:32px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;">
              <div style="font-size:34px;">🎧</div>
              <div style="font-size:14.5px;font-weight:700;">No playlist loaded yet</div>
              <div class="muted" style="font-size:12.5px;max-width:420px;line-height:1.6;">
                Click <strong>Load</strong> on any synced playlist above, or paste a Spotify Share link!
              </div>
            </div>
          `}
        </section>

        <!-- Saved Favorite Playlists -->
        <section class="glass-card reveal reveal-3">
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
          <summary>Advanced: Spotify Developer Client ID (PKCE public ID)</summary>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input class="input" id="sp-cid-inp" value="${escapeHTML(sp.clientId || '')}" placeholder="Spotify Client ID" style="flex:1;min-width:220px;" />
            <button class="btn btn-glass btn-sm" id="sp-cid-save">Save ID</button>
          </div>
          <p class="muted" style="font-size:11.5px;margin:8px 0 0;line-height:1.5;">
            Only your public Client ID is stored here — never paste your Client Secret into frontend code.
            Redirect URI: <code>${escapeHTML(redirectUri)}</code>
          </p>
        </details>
      </div>
    `;

    bindPlaybackBtns(container);

    const motSwapBtn = container.querySelector('#sp-mot-swap-btn');
    if (motSwapBtn) {
      motSwapBtn.addEventListener('click', () => {
        App.openModal({
          title: 'Set your Motivation playlist',
          bodyHTML: `
            <p class="muted" style="margin:0;font-size:12.5px;">Paste your own Spotify playlist, album, or track link to pin it right at the top of the Motivation section.</p>
            <div class="field"><label>Playlist title</label><input class="input" id="spm-lbl" value="${escapeHTML(sp.motivationLabel || 'My Motivation Mix')}" /></div>
            <div class="field"><label>Spotify link</label><input class="input" id="spm-url" value="${escapeHTML(sp.motivationUrl || '')}" placeholder="https://open.spotify.com/playlist/..." /></div>
          `,
          footerHTML: `
            ${sp.motivationUrl ? `<button class="btn btn-danger btn-xs" id="spm-clear" style="margin-right:auto;">Remove custom</button>` : ''}
            <button class="btn btn-glass btn-sm" id="spm-cancel">Cancel</button>
            <button class="btn btn-primary btn-sm" id="spm-save">Save playlist</button>
          `,
          onMount: (b, f) => {
            f.querySelector('#spm-cancel').addEventListener('click', () => App.closeModal());
            const clr = f.querySelector('#spm-clear');
            if (clr) clr.addEventListener('click', () => {
              sp.motivationUrl = ''; sp.motivationLabel = '';
              App.save(); App.closeModal(); render(container, true);
            });
            f.querySelector('#spm-save').addEventListener('click', () => {
              const url = b.querySelector('#spm-url').value.trim();
              if (!toSpotifyEmbedUrl(url)) return App.toast('Paste a valid open.spotify.com link');
              sp.motivationUrl = url;
              sp.motivationLabel = b.querySelector('#spm-lbl').value.trim() || 'My Motivation Mix';
              sp.activeUrl = url;
              sp.miniOpen = true;
              App.save(); syncMiniPlayer(); App.closeModal(); render(container, true);
              App.toast('Motivation playlist updated!');
            });
          }
        });
      });
    }
    container.querySelectorAll('[data-sp-motplay]').forEach((b) => {
      b.addEventListener('click', () => {
        sp.activeUrl = b.dataset.spMotplay;
        sp.miniOpen = true;
        App.save(); syncMiniPlayer(); render(container, true);
        App.toast('Playing motivation mix!');
      });
    });
    container.querySelectorAll('[data-sp-motsave]').forEach((b) => {
      b.addEventListener('click', () => {
        const url = b.dataset.spMotsave;
        const label = b.dataset.spMotname || 'Motivation Mix';
        if (!sp.favorites) sp.favorites = [];
        if (sp.favorites.some((f) => f.url === url)) return App.toast('Already in your saved library');
        sp.favorites.unshift({ id: uid('sp'), label, url });
        App.save(); render(container, true);
        App.toast(`Saved “${label}”`);
      });
    });

    const connectBtn = container.querySelector('#sp-connect-btn');
    if (connectBtn) connectBtn.addEventListener('click', startLogin);

    const copyBtn = container.querySelector('#sp-copy-redir');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(redirectUri);
          App.toast('Redirect URI copied!');
        } catch (e) {
          App.toast('Copy this URI manually: ' + redirectUri);
        }
      });
    }

    const refreshBtn = container.querySelector('#sp-sync-refresh-btn');
    if (refreshBtn) refreshBtn.addEventListener('click', () => loadLiveAccount(container));

    const disconnectBtn = container.querySelector('#sp-disconnect-btn');
    if (disconnectBtn) {
      disconnectBtn.addEventListener('click', () => {
        saveTokens(null);
        liveProfile = null;
        livePlaylists = [];
        livePlayback = null;
        liveError = '';
        render(container, true);
        App.toast('Spotify disconnected');
      });
    }

    container.querySelectorAll('[data-sp-liveplay]').forEach((b) => {
      b.addEventListener('click', () => {
        const url = b.dataset.spLiveplay;
        if (!toSpotifyEmbedUrl(url)) return App.toast('No playable link for this playlist');
        sp.activeUrl = url;
        sp.miniOpen = true;
        App.save();
        syncMiniPlayer();
        render(container, true);
        App.toast('Playlist loaded!');
      });
    });

    container.querySelectorAll('[data-sp-livesave]').forEach((b) => {
      b.addEventListener('click', () => {
        const url = b.dataset.spLivesave;
        const label = b.dataset.spLivename || 'Saved Playlist';
        if (!toSpotifyEmbedUrl(url)) return;
        if (!sp.favorites) sp.favorites = [];
        if (sp.favorites.some((f) => f.url === url)) return App.toast('Already in your saved library');
        sp.favorites.unshift({ id: uid('sp'), label, url });
        App.save();
        render(container, true);
        App.toast(`Saved “${label}”`);
      });
    });

    container.querySelector('#sp-link-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = container.querySelector('#sp-url-inp').value.trim();
      if (!toSpotifyEmbedUrl(raw)) {
        return App.toast('Paste a valid open.spotify.com link or spotify: URI');
      }
      sp.activeUrl = raw;
      sp.miniOpen = true;
      App.save(); render(container, true);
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
        render(container, true);
        App.toast('Spotify player cleared');
      });
    }

    const dockBtn = container.querySelector('#sp-dock-mini-btn');
    if (dockBtn) {
      dockBtn.addEventListener('click', () => {
        sp.miniOpen = !sp.miniOpen;
        App.save();
        syncMiniPlayer();
        render(container, true);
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
      App.save(); render(container, true);
      App.toast(`Saved “${label}” to your library`);
    });

    container.querySelectorAll('[data-spplay]').forEach((b) => {
      b.addEventListener('click', () => {
        const f = sp.favorites.find((x) => x.id === b.dataset.spplay);
        if (f) { sp.activeUrl = f.url; sp.miniOpen = true; App.save(); syncMiniPlayer(); render(container, true); }
      });
    });
    container.querySelectorAll('[data-spdel]').forEach((b) => {
      b.addEventListener('click', () => {
        sp.favorites = sp.favorites.filter((x) => x.id !== b.dataset.spdel);
        App.save(); render(container, true);
      });
    });
    container.querySelector('#sp-cid-save').addEventListener('click', () => {
      sp.clientId = container.querySelector('#sp-cid-inp').value.trim() || DEFAULT_CLIENT_ID;
      App.save();
      App.toast('Spotify Client ID saved');
    });
  }

  App.registerPage('spotify', { render });
})();
