/* ==========================================================================
   FXWINNERS — Supabase Client & Cloud Sync Manager
   Pre-configured for Project Ref: uzhpsidnkumkhoqnmrlr
   Safe for static hosting: uses only the public anon/publishable key.
   NEVER put service_role keys in frontend code.
   ========================================================================== */

(function (global) {
  const DEFAULT_PROJECT_URL = 'https://uzhpsidnkumkhoqnmrlr.supabase.co';

  const getStore = (k) => {
    try { return localStorage.getItem(k) || ''; } catch (e) { return ''; }
  };
  const setStore = (k, v) => {
    try { localStorage.setItem(k, v); return true; } catch (e) { return false; }
  };
  const delStore = (k) => {
    try { localStorage.removeItem(k); } catch (e) {}
  };
  const getJSON = (k, fallback = null) => {
    try { const raw = getStore(k); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  };

  function getConfig() {
    return {
      url: (getStore('sburl') || DEFAULT_PROJECT_URL).replace(/\/$/, ''),
      key: getStore('sbkey').trim(),
      session: getJSON('fxw_sb', null),
    };
  }

  function isConfigured() {
    const c = getConfig();
    return Boolean(c.url && c.key);
  }

  function isAuthenticated() {
    const c = getConfig();
    return Boolean(c.url && c.key && c.session && c.session.access_token);
  }

  function userEmail() {
    const c = getConfig();
    return (c.session && c.session.user && c.session.user.email) || '';
  }

  function userId() {
    const c = getConfig();
    return (c.session && c.session.user && c.session.user.id) || '';
  }

  async function saveConfig(url, key) {
    setStore('sburl', (url || DEFAULT_PROJECT_URL).trim().replace(/\/$/, ''));
    setStore('sbkey', (key || '').trim());
  }

  async function signUp(email, password, url, key) {
    if (url || key) saveConfig(url, key);
    const c = getConfig();
    if (!c.url || !c.key) throw new Error('Enter your Supabase anon/publishable key first.');
    const r = await fetch(`${c.url}/auth/v1/signup`, {
      method: 'POST',
      headers: { apikey: c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.msg || data.error_description || `Sign up failed (${r.status})`);
    if (data.access_token) setStore('fxw_sb', JSON.stringify(data));
    return data;
  }

  async function signIn(email, password, url, key) {
    if (url || key) saveConfig(url, key);
    const c = getConfig();
    if (!c.url || !c.key) throw new Error('Enter your Supabase anon/publishable key first.');
    const r = await fetch(`${c.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.msg || data.error_description || `Sign in failed (${r.status})`);
    setStore('fxw_sb', JSON.stringify(data));
    return data;
  }

  function signOut() {
    delStore('fxw_sb');
  }

  async function request(path, opt = {}, retry = true) {
    const c = getConfig();
    if (!c.url || !c.key || !c.session) {
      throw new Error('Sign in to Supabase on Setup (index.html#feed) first.');
    }
    const headers = Object.assign(
      { apikey: c.key, Authorization: 'Bearer ' + c.session.access_token },
      opt.headers || {}
    );
    const r = await fetch(c.url + path, Object.assign({}, opt, { headers }));
    if (r.status === 401 && retry && c.session.refresh_token) {
      const n = await fetch(`${c.url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: c.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: c.session.refresh_token }),
      });
      if (n.ok) {
        setStore('fxw_sb', JSON.stringify(await n.json()));
        return request(path, opt, false);
      }
    }
    if (!r.ok) {
      const errTxt = await r.text().catch(() => '');
      throw new Error(`Supabase ${r.status}: ${errTxt.slice(0, 140) || r.statusText}`);
    }
    const ct = r.headers.get('content-type') || '';
    return ct.includes('application/json') ? r.json() : r.text();
  }

  // ---- Database Helpers ----
  async function syncWorkspace(workspace) {
    if (!isAuthenticated()) return null;
    return request('/rest/v1/user_workspaces?on_conflict=user_id', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ user_id: userId(), workspace }),
    });
  }

  async function fetchWorkspace() {
    if (!isAuthenticated()) return null;
    const rows = await request(`/rest/v1/user_workspaces?user_id=eq.${userId()}&select=workspace,updated_at`);
    return rows && rows[0] ? rows[0].workspace : null;
  }

  async function syncDrawings(symbol, drawings) {
    if (!isAuthenticated()) return null;
    return request('/rest/v1/chart_drawings?on_conflict=user_id,symbol', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ user_id: userId(), symbol, drawings }),
    });
  }

  async function fetchDrawings() {
    if (!isAuthenticated()) return null;
    const rows = await request(`/rest/v1/chart_drawings?user_id=eq.${userId()}&select=symbol,drawings`);
    const map = {};
    (rows || []).forEach((row) => { map[row.symbol] = row.drawings || []; });
    return map;
  }

  async function upsertPaperTrade(trade) {
    if (!isAuthenticated()) return null;
    return request('/rest/v1/paper_trades?on_conflict=trade_id', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        trade_id: trade.id,
        user_id: userId(),
        symbol: trade.sym,
        side: trade.side > 0 ? 'LONG' : 'SHORT',
        qty: trade.units,
        entry_price: trade.entry,
        exit_price: trade.exit,
        sl_price: trade.sl || null,
        tp_price: trade.tp || null,
        rrr: trade.rrr != null && isFinite(trade.rrr) ? Number(trade.rrr.toFixed(4)) : null,
        pnl: Number(trade.pl.toFixed(4)),
        starting_capital: trade.startCap || null,
        ending_capital: trade.endCap || null,
        reason: trade.reason || 'MANUAL',
        opened_at: trade.openedAt ? new Date(trade.openedAt).toISOString() : null,
        closed_at: trade.closedAt ? new Date(trade.closedAt).toISOString() : new Date().toISOString(),
      }),
    });
  }

  async function savePineScript(name, code, language = 'pine-v6') {
    if (!isAuthenticated()) return null;
    return request('/rest/v1/pine_scripts?on_conflict=user_id,name', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({ user_id: userId(), name, code, language }),
    });
  }

  async function listPineScripts() {
    if (!isAuthenticated()) return [];
    return request(`/rest/v1/pine_scripts?user_id=eq.${userId()}&order=updated_at.desc&select=name,language,code,updated_at`);
  }

  async function uploadSessionFile(name, payload) {
    if (!isAuthenticated()) throw new Error('Sign in first');
    const folder = userId();
    return request(`/storage/v1/object/sessions/${folder}/${encodeURIComponent(name)}.json`, {
      method: 'POST',
      headers: { 'x-upsert': 'true', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  async function listSessionFiles() {
    if (!isAuthenticated()) return [];
    const folder = userId();
    return request('/storage/v1/object/list/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: folder, limit: 1000 }),
    });
  }

  async function downloadSessionFile(fileName) {
    const folder = userId();
    return request(`/storage/v1/object/authenticated/sessions/${folder}/${encodeURIComponent(fileName)}`);
  }

  global.FXWSupabase = {
    DEFAULT_PROJECT_URL,
    getConfig,
    isConfigured,
    isAuthenticated,
    userEmail,
    userId,
    saveConfig,
    signUp,
    signIn,
    signOut,
    request,
    syncWorkspace,
    fetchWorkspace,
    syncDrawings,
    fetchDrawings,
    upsertPaperTrade,
    savePineScript,
    listPineScripts,
    uploadSessionFile,
    listSessionFiles,
    downloadSessionFile,
  };
})(window);
