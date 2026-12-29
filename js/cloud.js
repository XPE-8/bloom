/* ==========================================================================
   Bloom 2027 — Optional Supabase Cloud Sync (Phone ↔ Laptop!)
   Uses Supabase REST API directly (zero build step, zero hardcoded keys!).
   Works 100% locally when unconfigured.
   ========================================================================== */
(function () {
  const CFG_KEY = 'bloom2027_supabase_cfg';
  const SESSION_KEY = 'bloom2027_supabase_session';
  let pushTimer = null;

  const SQL_SCHEMA = `-- Paste this in your Supabase SQL Editor (one-time setup):
create table if not exists public.bloom_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.bloom_states enable row level security;

create policy "Users manage own planner state"
  on public.bloom_states for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);`;

  function getConfig() {
    try { return JSON.parse(localStorage.getItem(CFG_KEY)) || { url: '', anonKey: '', autoSync: true }; }
    catch (e) { return { url: '', anonKey: '', autoSync: true }; }
  }
  function saveConfig(cfg) {
    cfg.url = (cfg.url || '').trim().replace(/\/+$/, '');
    cfg.anonKey = (cfg.anonKey || '').trim();
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  }
  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; }
    catch (e) { return null; }
  }
  function saveSession(sess) {
    if (!sess) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
  }
  function isConfigured() {
    const c = getConfig();
    return Boolean(c.url && c.anonKey);
  }
  function isSignedIn() {
    const s = getSession();
    return Boolean(isConfigured() && s && s.access_token && s.user && s.user.id);
  }

  function authHeaders(token) {
    const cfg = getConfig();
    const h = {
      'Content-Type': 'application/json',
      apikey: cfg.anonKey
    };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }

  async function refreshSessionIfNeeded() {
    const cfg = getConfig();
    const sess = getSession();
    if (!sess || !sess.refresh_token) return sess;
    if (sess.expires_at && Date.now() / 1000 < sess.expires_at - 60) return sess;
    const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ refresh_token: sess.refresh_token })
    });
    if (!res.ok) { saveSession(null); return null; }
    const data = await res.json();
    saveSession(data);
    return data;
  }

  async function signUp(email, password) {
    const cfg = getConfig();
    if (!isConfigured()) throw new Error('Enter your Supabase URL and Anon Key first.');
    const res = await fetch(`${cfg.url}/auth/v1/signup`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.msg || data.error_description || data.error || 'Sign up failed');
    if (data.access_token) saveSession(data);
    return data;
  }

  async function signIn(email, password) {
    const cfg = getConfig();
    if (!isConfigured()) throw new Error('Enter your Supabase URL and Anon Key first.');
    const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.msg || data.error_description || data.error || 'Sign in failed');
    saveSession(data);
    return data;
  }

  function signOut() {
    saveSession(null);
  }

  async function pushNow() {
    if (!isSignedIn()) return { ok: false, reason: 'Not signed in' };
    const cfg = getConfig();
    const sess = await refreshSessionIfNeeded();
    if (!sess) return { ok: false, reason: 'Session expired' };

    const updatedAt = new Date().toISOString();
    App.state.updatedAt = updatedAt;

    const res = await fetch(`${cfg.url}/rest/v1/bloom_states?on_conflict=user_id`, {
      method: 'POST',
      headers: {
        ...authHeaders(sess.access_token),
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify({
        user_id: sess.user.id,
        state: App.state,
        updated_at: updatedAt
      })
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || 'Cloud push failed');
    }
    return { ok: true, updatedAt };
  }

  async function pullNow() {
    if (!isSignedIn()) return { ok: false, reason: 'Not signed in' };
    const cfg = getConfig();
    const sess = await refreshSessionIfNeeded();
    if (!sess) return { ok: false, reason: 'Session expired' };

    const res = await fetch(`${cfg.url}/rest/v1/bloom_states?user_id=eq.${encodeURIComponent(sess.user.id)}&select=state,updated_at`, {
      headers: authHeaders(sess.access_token)
    });
    if (!res.ok) throw new Error('Cloud pull failed');
    const rows = await res.json();
    if (!rows.length || !rows[0].state) return { ok: true, empty: true };
    const remote = rows[0].state;
    App.state = Object.assign(window.BloomData.createDefaultState(), remote);
    App.state.updatedAt = rows[0].updated_at || remote.updatedAt;
    App.applyAppearance();
    Storage.saveState(App.state);
    App.updateSidebarStats();
    App.renderPage();
    return { ok: true, updatedAt: rows[0].updated_at };
  }

  function schedulePush() {
    const cfg = getConfig();
    if (!cfg.autoSync || !isSignedIn()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushNow().then(() => {
        const txt = document.querySelector('.save-text');
        if (txt) txt.textContent = 'Synced to cloud';
      }).catch((e) => console.warn('Cloud auto-sync error:', e));
    }, 1800);
  }

  window.CloudSync = {
    SQL_SCHEMA,
    getConfig,
    saveConfig,
    getSession,
    isConfigured,
    isSignedIn,
    signUp,
    signIn,
    signOut,
    pushNow,
    pullNow,
    schedulePush
  };
})();
