/* ==========================================================================
   FXWINNERS Pro Chart Terminal — Core Application Controller
   - 60+ TradingView drawing tools + Icon-Only Favorites Bar
   - Non-blocking Pine Script v5/v6 Web Worker engine (ZERO freeze/lag!)
   - Bar Replay with Cut Again (cut further than 1st cut!), -20/-50, Prev/Next
   - Paper Backtest w/ inline & drag-on-chart SL/TP modify + RRR + 17 KPIs
   - Multi-pane 1-12 charts, IndexedDB cache, Twelve Data / Binance / OANDA
   - Supabase Auth, Sessions, Drawings, Scripts & Paper Trades Cloud Sync
   ========================================================================== */

(function () {
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  };
  const json = (k, d) => { try { return JSON.parse(store.get(k)) || d; } catch (e) { return d; } };

  const SYMS = {
    EURUSD: ['EUR_USD', 5], GBPUSD: ['GBP_USD', 5], USDJPY: ['USD_JPY', 3],
    USDCHF: ['USD_CHF', 5], AUDUSD: ['AUD_USD', 5], USDCAD: ['USD_CAD', 5],
    NZDUSD: ['NZD_USD', 5], GOLD: ['XAU_USD', 3], SILVER: ['XAG_USD', 5],
    'US OIL': ['WTICO_USD', 3], 'S&P 500': ['SPX500_USD', 1], NASDAQ: ['NAS100_USD', 1],
    US30: ['US30_USD', 1], BITCOIN: ['BTCUSDT', 2], CSV: ['', 5],
  };

  const TF = {
    M1: ['1m', 60, '1m'], M5: ['5m', 300, '5m'], M15: ['15m', 900, '15m'],
    M30: ['30m', 1800, '30m'], H1: ['1H', 3600, '1h'], H4: ['4H', 14400, '4h'],
    D: ['1D', 86400, '1d'], W: ['1W', 604800, '1w'],
  };

  const PINE_PRESETS = {
    'EMA 9/21/50 Ribbon (v6)': `//@version=6
indicator("FXW EMA Ribbon", overlay=true)
e9 = ta.ema(close, 9)
e21 = ta.ema(close, 21)
e50 = ta.ema(close, 50)
plot(e9, "EMA 9", color=color.aqua)
plot(e21, "EMA 21", color=color.orange)
plot(e50, "EMA 50", color=color.red)`,
    'EMA Cross Strategy (v6)': `//@version=6
strategy("FXW EMA Cross", overlay=true)
fast = ta.ema(close, 9)
slow = ta.ema(close, 21)
plot(fast, "Fast", color=color.teal)
plot(slow, "Slow", color=color.orange)
if ta.crossover(fast, slow)
    strategy.entry("Long", strategy.long)
if ta.crossunder(fast, slow)
    strategy.close("Long")`,
    'RSI Oscillator (v6)': `//@version=6
indicator("FXW RSI 14", overlay=false)
r = ta.rsi(close, 14)
plot(r, "RSI", color=color.yellow)`,
    'JS Fast Ribbon (instant)': `// JavaScript instant indicator (zero worker overhead)
const fast = ema(9), mid = ema(21), slow = ema(50), marks = [];
for (let i = 1; i < c.length; i++) {
  if (fast[i-1] <= mid[i-1] && fast[i] > mid[i]) marks.push({i, side: "buy"});
  if (fast[i-1] >= mid[i-1] && fast[i] < mid[i]) marks.push({i, side: "sell"});
}
return { lines: [fast, mid, slow], marks };`,
  };

  const DEF = {
    layout: 1,
    active: 0,
    panes: [{ sym: 'BITCOIN', tf: 'M15', ind: {} }],
    draw: {},
    favTF: ['M1', 'M5', 'M15', 'H1', 'H4', 'D'],
    favTool: ['cursor', 'trend', 'hline', 'rect', 'fib', 'long_pos', 'short_pos', 'price_range', 'brush', 'text', 'erase'],
    magnet: false,
    stayDraw: false,
    hideDraw: false,
    lockDraw: false,
    pineBars: 1000,
    script: PINE_PRESETS['JS Fast Ribbon (instant)'],
  };

  let S = Object.assign({}, DEF, json('fxw_auto', {}));
  // Ensure any invalid tool IDs are filtered cleanly
  S.favTool = (S.favTool || DEF.favTool).filter((id) => window.FXWTools.ALL_TOOLS[id]);
  if (!S.favTool.length) S.favTool = DEF.favTool.slice();

  let acct = Object.assign({ start: 10000, bal: 10000, pos: [], hist: [] }, json('fxw_paper', {}));
  let tool = 'cursor';
  let panes = [];
  let rp = null; // { pane, now, ms, timer, firstCut }
  let picking = false; // true when picking initial OR cut-again candle
  let cutAgainMode = false;
  let hoverState = null; // { pane, x, y }
  let csv = [];
  let undoStack = [];
  let redoStack = [];
  let dragTradeLine = null; // { pane, trade, field: 'sl'|'tp' }
  let btTab = 'trade'; // 'trade' | 'perf' | 'journal'

  const say = (t) => { const el = $('msg'); if (el) el.textContent = t; };
  function save() {
    if (!store.set('fxw_auto', JSON.stringify(S)) || !store.set('fxw_paper', JSON.stringify(acct))) {
      say('Storage full/blocked: not saved');
    }
  }

  /* ---------- IndexedDB Cache + Data Providers ---------- */
  const dbp = new Promise((ok) => {
    try {
      const r = indexedDB.open('fxw', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('k');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    } catch (e) { ok(null); }
  });
  async function idb(op, key, val) {
    const db = await dbp;
    if (!db) return null;
    return new Promise((ok) => {
      const tx = db.transaction('k', op === 'get' || op === 'keys' ? 'readonly' : 'readwrite');
      const st = tx.objectStore('k');
      const q = op === 'get' ? st.get(key) : op === 'keys' ? st.getAllKeys() : op === 'del' ? st.delete(key) : st.put(val, key);
      tx.oncomplete = () => ok(op === 'put' || op === 'del' ? true : q.result);
      tx.onerror = tx.onabort = () => ok(null);
    });
  }

  const TD = { EURUSD: 'EUR/USD', GBPUSD: 'GBP/USD', USDJPY: 'USD/JPY', USDCHF: 'USD/CHF', AUDUSD: 'AUD/USD', USDCAD: 'USD/CAD', NZDUSD: 'NZD/USD', GOLD: 'XAU/USD', SILVER: 'XAG/USD' };
  const TDTF = { M1: '1min', M5: '5min', M15: '15min', M30: '30min', H1: '1h', H4: '4h', D: '1day', W: '1week' };
  const tdKey = () => store.get('tdkey') || '94ac286c7c7b4798b8962f35d97c76fd';
  const provider = (sym) => (sym === 'CSV' ? 'csv' : sym === 'BITCOIN' ? 'binance' : store.get('token') ? 'oanda' : TD[sym] ? 'td' : 'oanda');
  const cacheKey = (c) => ['bars', provider(c.sym), c.sym, c.tf].join('|');

  async function fetchTD(sym, tf, before) {
    const stamp = before ? '&end_date=' + encodeURIComponent(new Date(before * 1000).toISOString().slice(0, 19).replace('T', ' ')) : '';
    const r = await fetch(`https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(TD[sym])}&interval=${TDTF[tf]}&outputsize=5000&timezone=UTC&order=ASC${stamp}&apikey=${encodeURIComponent(tdKey())}`);
    const j = await r.json();
    if (j.status === 'error') {
      if (before && /no data/i.test(j.message)) return [];
      throw Error('Twelve Data: ' + j.message);
    }
    return j.values.map((v) => ({ t: Date.parse(v.datetime.replace(' ', 'T') + (v.datetime.length > 10 ? 'Z' : 'T00:00:00Z')) / 1000, o: +v.open, h: +v.high, l: +v.low, c: +v.close }));
  }

  async function fetchBars(sym, tf, before, count) {
    if (sym === 'CSV') return before ? [] : csv;
    if (sym === 'BITCOIN') {
      const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=${TF[tf][2]}&limit=1000${before ? '&endTime=' + (before * 1000 - 1) : ''}`);
      if (!r.ok) throw Error('Binance ' + r.status);
      return (await r.json()).map((k) => ({ t: k[0] / 1000, o: +k[1], h: +k[2], l: +k[3], c: +k[4] }));
    }
    if (provider(sym) === 'td') return fetchTD(sym, tf, before);
    const token = store.get('token');
    if (!token) throw Error('No OANDA token. Open Setup (index.html#feed) to add one.');
    const base = (store.get('proxy') || store.get('env') || 'https://api-fxpractice.oanda.com').replace(/\/$/, '');
    const r = await fetch(`${base}/v3/instruments/${SYMS[sym][0]}/candles?price=M&granularity=${tf}&count=${count || 5000}${before ? '&to=' + new Date(before * 1000).toISOString() : ''}`, { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) throw Error('OANDA ' + r.status);
    return (await r.json()).candles.map((c) => ({ t: Math.floor(Date.parse(c.time) / 1000), o: +c.mid.o, h: +c.mid.h, l: +c.mid.l, c: +c.mid.c }));
  }

  function merge(a, b) {
    const m = new Map();
    a.concat(b).forEach((x) => m.set(x.t, x));
    return [...m.values()].sort((x, y) => x.t - y.t);
  }

  async function loadPane(p) {
    const id = ++p.run;
    p.bars = []; p.done = false; p.busy = true; p.off = 0; p.scale = 1; p.err = ''; p.polled = Date.now();
    render(p);
    const cfg = { ...p.cfg };
    if (cfg.session) {
      const d = await idb('get', 'session|' + cfg.session);
      if (id !== p.run) return;
      p.bars = d ? d.bars : [];
      p.err = d ? '' : 'Saved session not found on this device';
      p.done = true; p.busy = false;
      return render(p);
    }
    const key = cacheKey(cfg);
    const old = cfg.sym === 'CSV' ? null : await idb('get', key);
    if (id !== p.run) return;
    if (old && old.length) { p.bars = old; render(p); }
    try {
      const d = await fetchBars(cfg.sym, cfg.tf);
      if (id !== p.run) return;
      p.bars = old && d.length && old[old.length - 1].t >= d[0].t ? merge(old, d) : d;
      if (cfg.sym !== 'CSV') idb('put', key, p.bars);
    } catch (e) {
      if (id !== p.run) return;
      p.err = e.message === 'Failed to fetch' ? 'Could not reach market data API' : e.message;
      if (p.bars.length) say(p.err + ' (cached)');
    }
    p.busy = false;
    render(p);
  }

  async function older(p) {
    if (p.busy || p.done || !p.bars.length || p.cfg.sym === 'CSV' || p.cfg.session) return;
    const id = p.run;
    p.busy = true;
    try {
      const first = p.bars[0].t;
      const d = (await fetchBars(p.cfg.sym, p.cfg.tf, first)).filter((x) => x.t < first);
      if (id !== p.run) return;
      if (!d.length) p.done = true;
      else { p.bars = merge(d, p.bars); idb('put', cacheKey(p.cfg), p.bars); }
    } catch (e) {
      say(e.message);
      p.done = true;
      setTimeout(() => (p.done = false), 60000);
    }
    p.busy = false;
    render(p);
  }

  // Non-blocking live price polling (NEVER stalled by Pine v6!)
  setInterval(async () => {
    if (rp || document.hidden) return;
    for (const p of panes) {
      if (p.busy || !p.bars.length || p.cfg.sym === 'CSV' || p.cfg.session) continue;
      if (provider(p.cfg.sym) === 'td' && Date.now() - p.polled < 300000) continue;
      p.polled = Date.now();
      const id = p.run;
      try {
        const d = await fetchBars(p.cfg.sym, p.cfg.tf, null, Math.max(3, Math.min(5000, Math.ceil((Date.now() / 1000 - p.bars[p.bars.length - 1].t) / TF[p.cfg.tf][1]) + 2)));
        if (id !== p.run) continue;
        const last = p.bars[p.bars.length - 1].t;
        const fresh = d.filter((x) => x.t >= last);
        const added = fresh.filter((x) => x.t > last).length;
        p.bars = merge(p.bars, fresh);
        if (p.off > 0) p.off += added;
        render(p); // instant 60fps candle update — does NOT wait for Pine!
        if (p.cfg.ind.script && isPine()) schedulePine(p);
      } catch (e) {}
    }
  }, 4000);

  /* ---------- ISOLATED PINE SCRIPT v5/v6 WEB WORKER ENGINE ---------- */
  const isPine = () => /^\s*\/\/\s*@version\s*=\s*[56]/m.test(S.script);
  let pineWorker = null;
  let pineSeq = 0;
  let pineWatchdog = null;
  const pendingPine = new Map();

  function setPinePill(text, cls) {
    const el = $('pine-pill');
    if (!el) return;
    el.textContent = text;
    el.className = cls || '';
  }

  function ensureWorker() {
    if (pineWorker) return pineWorker;
    pineWorker = new Worker('js/pine-worker.js');
    pineWorker.onmessage = (evt) => {
      clearTimeout(pineWatchdog);
      const { id, ok, ms, plots, trades, summary, error } = evt.data || {};
      const job = pendingPine.get(id);
      if (!job) return;
      pendingPine.delete(id);
      const p = job.pane;
      p.pineBusy = false;
      if (ok) {
        // Pre-index plot maps by timestamp for O(1) main-thread drawing!
        p.pine = {
          key: job.key,
          sig: job.sig,
          plots: (plots || []).map((q) => ({ options: q.options, data: q.data })),
          trades: trades || [],
        };
        setPinePill(`Pine OK · ${ms}ms`, 'ready');
        if (summary) say(`Strategy: ${summary.closed} trades, net ${summary.netprofit.toFixed(2)}`);
      } else {
        p.pine = { key: job.key, sig: job.sig, plots: [], trades: [] };
        setPinePill('Pine Error', 'err');
        say('Pine error: ' + error);
      }
      render(p);
    };
    pineWorker.onerror = (err) => {
      killWorker('Worker error: ' + (err.message || 'blocked'));
    };
    return pineWorker;
  }

  function killWorker(reason) {
    clearTimeout(pineWatchdog);
    if (pineWorker) {
      pineWorker.terminate();
      pineWorker = null;
    }
    pendingPine.forEach((job) => { job.pane.pineBusy = false; });
    pendingPine.clear();
    if (reason) {
      setPinePill('Pine Stopped', 'err');
      say(reason);
    } else {
      setPinePill('Pine: Idle', '');
    }
  }

  // Strictly decoupled async scheduler — NEVER blocks render() or mouse/price updates!
  function schedulePine(p, force = false) {
    if (!p || !p.cfg.ind.script || !isPine()) return;
    const c = visibleBars(p);
    if (!c.length) return;
    const last = c[c.length - 1];
    const sig = [S.script, p.cfg.sym, p.cfg.tf].join('|');
    const key = [sig, c.length, last.t, Number(last.c).toFixed(SYMS[p.cfg.sym][1])].join('|');

    if (!force && p.pine && p.pine.key === key) return;
    if (!force && p.pineBusy) return;
    if (!force && Date.now() - (p.pineAt || 0) < 1600) {
      clearTimeout(p.pineDebounce);
      p.pineDebounce = setTimeout(() => schedulePine(p), 1700);
      return;
    }

    p.pineAt = Date.now();
    p.pineBusy = true;
    setPinePill('Pine running…', 'running');

    try {
      const w = ensureWorker();
      const id = ++pineSeq;
      const limit = Math.max(200, Math.min(2500, Number(S.pineBars) || 1000));
      const slice = c.slice(-limit).map((x) => ({
        openTime: x.t * 1000, open: x.o, high: x.h, low: x.l, close: x.c, volume: x.v || 0,
      }));
      const tfMap = { M1: '1', M5: '5', M15: '15', M30: '30', H1: '60', H4: '240', D: 'D', W: 'W' };
      pendingPine.set(id, { pane: p, key, sig });

      clearTimeout(pineWatchdog);
      pineWatchdog = setTimeout(() => {
        killWorker('Pine script timed out (>7s) — terminated to keep chart smooth');
      }, 7000);

      w.postMessage({ id, code: S.script, data: slice, sym: p.cfg.sym, tf: tfMap[p.cfg.tf] });
    } catch (e) {
      p.pineBusy = false;
      setPinePill('Pine unavailable', 'err');
      say('Pine Worker blocked (serve via HTTP/HTTPS for Pine v6). JS scripts always work.');
    }
  }

  function drawPinePlots(g, p, X, Y, Ix, c, i0, i1, ph) {
    if (!p.cfg.ind.script || !isPine() || !p.pine) return;
    const sig = [S.script, p.cfg.sym, p.cfg.tf].join('|');
    if (p.pine.sig !== sig) return;

    const overlay = /\bstrategy\s*\(|overlay\s*=\s*true/.test(S.script);
    const seen = (i) => i >= i0 && i <= i1;
    const lines = p.pine.plots.filter((q) => !['shape', 'char'].includes(q.options && q.options.style));
    let lo = Infinity, hi = -Infinity;
    if (!overlay) {
      lines.forEach((q) => {
        q.data.forEach((d) => {
          const idx = Math.round(Ix(d.t));
          if (seen(idx)) { lo = Math.min(lo, d.v); hi = Math.max(hi, d.v); }
        });
      });
    }
    const PY = overlay ? Y : (v) => ph - 6 - ((v - lo) / (hi - lo || 1)) * ph * 0.24;

    lines.forEach((q, j) => {
      let on = false;
      g.beginPath();
      g.lineWidth = 1.6;
      g.strokeStyle = ['#00c8ff', '#f5b942', '#ff7b29', '#22d3a6'][j % 4];
      q.data.forEach((d) => {
        const idx = Math.round(Ix(d.t));
        if (!seen(idx)) { on = false; return; }
        if (d.c) g.strokeStyle = d.c;
        const px = X(idx), py = PY(d.v);
        on ? g.lineTo(px, py) : g.moveTo(px, py);
        on = true;
      });
      g.stroke();
    });

    const mark = (i, below, color, label) => {
      if (!seen(i) || !c[i]) return;
      const x = X(i), y = below ? Y(c[i].l) + 6 : Y(c[i].h) - 6, s = below ? 7 : -7;
      g.fillStyle = color;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + s); g.lineTo(x + 4, y + s); g.closePath(); g.fill();
      if (label) { g.textAlign = 'center'; g.fillText(label, x, y + s * 2.2); g.textAlign = 'left'; }
    };

    p.pine.plots.filter((q) => ['shape', 'char'].includes(q.options && q.options.style)).forEach((q) => {
      q.data.forEach((d) => {
        if (!d.v) return;
        mark(Math.round(Ix(d.t)), /below/i.test(d.loc || q.options.location || ''), d.c || '#00c8ff');
      });
    });

    p.pine.trades.forEach((t) => {
      const long = t.size > 0 || /long|buy/i.test(t.entry_id);
      if (t.entry_t) mark(Math.round(Ix(t.entry_t)), long, long ? '#22d3a6' : '#ff5450', t.entry_id);
      if (t.exit_t) mark(Math.round(Ix(t.exit_t)), !long, '#f5b942', 'exit');
    });
  }

  /* ---------- Built-in & JS Indicators ---------- */
  const emaA = (c, n) => { let v; return c.map((x) => (v = v === undefined ? x.c : v + ((x.c - v) * 2) / (n + 1))); };
  const smaA = (c, n) => { let s = 0; return c.map((x, i) => { s += x.c; if (i >= n) s -= c[i - n].c; return i >= n - 1 ? s / n : null; }); };

  function computeIndicators(p, c) {
    const lines = [], marks = [], I = p.cfg.ind;
    if (I.ema) lines.push(emaA(c, I.ema));
    if (I.sma) lines.push(smaA(c, I.sma));
    if (I.engulf) {
      for (let i = 1; i < c.length; i++) {
        const a = c[i - 1], b = c[i];
        if (a.c < a.o && b.c > b.o && b.c > a.h && b.l < a.l) marks.push({ i, side: 'buy' });
        if (a.c > a.o && b.c < b.o && b.c < a.l && b.h > a.h) marks.push({ i, side: 'sell' });
      }
    }
    if (I.script && !isPine()) {
      try {
        const r = new Function('c', 'ema', 'sma', S.script)(c, (n) => emaA(c, n), (n) => smaA(c, n)) || {};
        lines.push(...(r.lines || []));
        marks.push(...(r.marks || []));
      } catch (e) {
        say('JS script error: ' + e.message);
      }
    }
    return { lines, marks };
  }

  /* ---------- Chart Renderer (STRICTLY ZERO ANIMATIONS ON CANDLES!) ---------- */
  const AX = 68, TX = 20;
  function visibleBars(p) {
    // When cutting again during Replay, show full loaded history so user can pick ANY candle!
    if (!rp || cutAgainMode) return p.bars;
    const d = TF[p.cfg.tf][1];
    return p.bars.filter((x) => x.t + d <= rp.now);
  }

  function snapPrice(p, rawPrice, barIdx) {
    if (!S.magnet || !p.map || !p.map.c[barIdx]) return rawPrice;
    const k = p.map.c[barIdx];
    const pts = [k.o, k.h, k.l, k.c];
    let best = pts[0], minD = Math.abs(rawPrice - pts[0]);
    for (const v of pts) {
      const d = Math.abs(rawPrice - v);
      if (d < minD) { minD = d; best = v; }
    }
    return best;
  }

  function render(p) {
    const cv = p.cv;
    const g = cv.getContext('2d');
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const r = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * r;
    cv.height = H * r;
    g.setTransform(r, 0, 0, r, 0, 0);
    g.font = '11px "JetBrains Mono", monospace';

    const c = visibleBars(p);
    const dec = SYMS[p.cfg.sym][1];
    const pw = W - AX, ph = H - TX;
    const head = `${p.cfg.sym}  ${TF[p.cfg.tf][0]}${rp ? '  [REPLAY]' : ''}${picking ? '  [PICK CUT BAR]' : ''}`;

    if (!c.length) {
      g.fillStyle = '#9fb0c9';
      g.fillText(head, 10, 18);
      g.fillText(p.busy ? 'Loading market data…' : p.err || 'No candles', 10, 38, W - 20);
      p.map = null;
      if (rp && p.bars.length) older(p);
      return;
    }

    const n = c.length;
    const shown = pw / p.w;
    p.off = Math.max(-shown * 0.7, Math.min(p.off, n - 5));
    const end = n - 1 - p.off;
    const X = (i) => pw - (end - i + 1) * p.w + p.w / 2;
    const i0 = Math.max(0, Math.floor(end - shown));
    const i1 = Math.min(n - 1, Math.ceil(end));

    let lo = Infinity, hi = -Infinity;
    for (let i = i0; i <= i1; i++) {
      lo = Math.min(lo, c[i].l);
      hi = Math.max(hi, c[i].h);
    }
    if (!isFinite(lo)) { lo = c[n - 1].l; hi = c[n - 1].h; }
    const mid = (hi + lo) / 2 + p.shift * (hi - lo);
    const half = ((hi - lo) / 2 || 1) * 1.14 * p.scale;
    const Y = (v) => ((mid + half - v) / (2 * half)) * ph;
    const V = (y) => mid + half - (y / ph) * 2 * half;
    const step = TF[p.cfg.tf][1];
    const T = (i) => {
      const idx = Math.max(0, Math.min(n - 1, Math.round(i)));
      return c[idx].t + (Math.round(i) - idx) * step;
    };
    const Ix = (t) => {
      if (t >= c[n - 1].t) return n - 1 + (t - c[n - 1].t) / step;
      let a = 0, b = n - 1;
      while (a < b) {
        const m = (a + b + 1) >> 1;
        if (c[m].t <= t) a = m; else b = m - 1;
      }
      return a;
    };
    p.map = { X, Y, V, I: (x) => end + 1 - (pw - x + p.w / 2) / p.w, T, Ix, pw, ph, c };

    // Clean institutional grid
    g.strokeStyle = 'rgba(148,179,224,0.08)';
    g.fillStyle = '#6e809b';
    for (let k = 1; k < 6; k++) {
      const y = (ph * k) / 6;
      g.beginPath(); g.moveTo(0, y); g.lineTo(pw, y); g.stroke();
      g.fillText(V(y).toFixed(dec), pw + 5, y + 4);
    }
    const every = Math.max(1, Math.ceil(105 / p.w));
    for (let i = i0; i <= i1; i++) {
      if (i % every === 0) {
        const d = new Date(c[i].t * 1000);
        const lbl = step < 86400
          ? `${d.getDate()}/${d.getMonth() + 1} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
          : d.toLocaleDateString();
        g.fillText(lbl, X(i) - 28, H - 6);
      }
    }

    // Plot clip area
    g.save();
    g.beginPath(); g.rect(0, 0, pw, ph); g.clip();

    // Candles (crisp, zero animation)
    for (let i = i0; i <= i1; i++) {
      const k = c[i], x = X(i);
      const bull = k.c >= k.o;
      g.strokeStyle = g.fillStyle = bull ? '#22d3a6' : '#ff5450';
      g.beginPath(); g.moveTo(x, Y(k.h)); g.lineTo(x, Y(k.l)); g.stroke();
      g.fillRect(x - p.w * 0.36, Y(Math.max(k.o, k.c)), Math.max(1, p.w * 0.72), Math.max(1, Math.abs(Y(k.o) - Y(k.c))));
    }

    // Indicators
    const I = computeIndicators(p, c);
    I.lines.forEach((L, j) => {
      g.strokeStyle = ['#00c8ff', '#f5b942', '#ff7b29', '#22d3a6'][j % 4];
      g.lineWidth = 1.4;
      g.beginPath();
      let on = false;
      for (let i = i0; i <= i1; i++) {
        const v = L[i];
        if (v == null) { on = false; continue; }
        on ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v));
        on = true;
      }
      g.stroke();
    });
    g.lineWidth = 1;

    I.marks.forEach((m) => {
      if (m.i < i0 || m.i > i1) return;
      const x = X(m.i), buy = m.side === 'buy';
      const y = buy ? Y(c[m.i].l) + 6 : Y(c[m.i].h) - 6, s = buy ? 7 : -7;
      g.fillStyle = buy ? '#22d3a6' : '#ff5450';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + s); g.lineTo(x + 4, y + s); g.closePath(); g.fill();
    });

    // Cached Pine v6 worker plots (O(1) instant draw — ZERO blocking!)
    drawPinePlots(g, p, X, Y, Ix, c, i0, i1, ph);

    // Drawings (unless hidden)
    if (!S.hideDraw) {
      const list = (S.draw[p.cfg.sym] || []).concat(p.temp ? [p.temp] : []);
      for (const d of list) window.FXWTools.drawShape(g, d, p.map, dec, pw, ph);
    }

    // Current Replay Cut marker when cutting again
    if (rp && cutAgainMode) {
      const curCutIdx = Ix(rp.now - step);
      const cx = X(curCutIdx);
      g.strokeStyle = 'rgba(245, 185, 66, 0.75)';
      g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, ph); g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#f5b942';
      g.fillText('1st CUT', cx + 4, 30);
    }

    // TradingView-style Cut Pick Hover Line
    if (picking && hoverState && hoverState.pane === p) {
      const hx = hoverState.x;
      g.fillStyle = 'rgba(0, 200, 255, 0.10)';
      g.fillRect(hx, 0, pw - hx, ph);
      g.strokeStyle = '#00c8ff';
      g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(hx, 0); g.lineTo(hx, ph); g.stroke();
      g.fillStyle = '#00c8ff';
      g.fillRect(hx - 48, 8, 96, 18);
      g.fillStyle = '#06090f';
      g.textAlign = 'center';
      g.fillText(cutAgainMode ? 'CUT HERE ✂' : 'START REPLAY', hx, 21);
      g.textAlign = 'left';
      g.lineWidth = 1;
    }

    // Active Paper Trade Entry / Draggable SL & TP Lines with live RRR & PnL!
    if (rp && p === rp.pane) {
      const curPrice = c[n - 1].c;
      acct.pos.filter((t) => t.sym === p.cfg.sym).forEach((t) => {
        const uPnL = pnl(t, curPrice);
        const rrr = window.FXWBacktest.calcRRR(t.side, t.entry, t.sl, t.tp);
        const drawLine = (val, col, label, dragHint) => {
          if (!val) return;
          const y = Y(val);
          g.strokeStyle = col;
          g.lineWidth = dragHint ? 1.8 : 1.5;
          g.setLineDash(dragHint ? [6, 3] : [3, 3]);
          g.beginPath(); g.moveTo(0, y); g.lineTo(pw, y); g.stroke();
          g.setLineDash([]);
          g.font = '700 10px "JetBrains Mono", monospace';
          const tw = g.measureText(label).width + 12;
          g.fillStyle = col;
          g.fillRect(pw - tw - 4, y - 9, tw, 17);
          g.fillStyle = '#06090f';
          g.fillText(label, pw - tw + 2, y + 3);
        };
        drawLine(t.entry, '#f5b942', `${t.side > 0 ? 'LONG' : 'SHORT'} ${uPnL >= 0 ? '+' : ''}$${uPnL.toFixed(2)}${rrr ? ` | 1:${rrr.toFixed(2)}` : ''}`, false);
        drawLine(t.sl, '#ff5450', `SL ↕ ${t.sl ? t.sl.toFixed(dec) : ''}`, true);
        drawLine(t.tp, '#22d3a6', `TP ↕ ${t.tp ? t.tp.toFixed(dec) : ''}`, true);
      });
    }

    // Crosshair on hover
    if (hoverState && hoverState.pane === p && !picking && (tool === 'cursor' || tool === 'dot')) {
      const { x, y } = hoverState;
      if (x < pw && y < ph) {
        g.strokeStyle = 'rgba(148,179,224,0.28)';
        g.setLineDash([3, 3]);
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ph); g.moveTo(0, y); g.lineTo(pw, y); g.stroke();
        g.setLineDash([]);
        g.fillStyle = '#1d2b45';
        g.fillRect(pw, y - 9, AX, 18);
        g.fillStyle = '#fff';
        g.fillText(V(y).toFixed(dec), pw + 4, y + 4);
      }
    }

    g.restore();

    // Last price pill
    const last = c[n - 1];
    g.fillStyle = last.c >= last.o ? '#22d3a6' : '#ff5450';
    g.fillRect(pw, Y(last.c) - 9, AX, 18);
    g.fillStyle = '#06090f';
    g.font = '700 10.5px "JetBrains Mono", monospace';
    g.fillText(last.c.toFixed(dec), pw + 4, Y(last.c) + 4);

    // Header OHLC readout
    g.fillStyle = '#e8eef7';
    g.font = '700 11px "JetBrains Mono", monospace';
    g.fillText(head, 8, 15);
    g.fillStyle = '#9fb0c9';
    g.font = '10.5px "JetBrains Mono", monospace';
    g.fillText(`O ${last.o.toFixed(dec)}  H ${last.h.toFixed(dec)}  L ${last.l.toFixed(dec)}  C ${last.c.toFixed(dec)}`, 8, 30);

    if (i0 < 40) older(p);
    if (p.cfg.ind.script && isPine()) schedulePine(p);
  }

  const renderAll = () => panes.forEach(render);

  /* ---------- Mouse / Touch / Drag-SL-TP / Drawings ---------- */
  function zoom(p, f, x) {
    if (!p.map) return;
    const at = p.map.I(x), old = p.w;
    p.w = Math.max(1, Math.min(60, p.w * f));
    const n = p.map.c.length;
    const newEnd = at - 1 + (p.map.pw - x + p.w / 2) / p.w;
    if (p.w !== old) p.off = n - 1 - newEnd;
    render(p);
  }

  function findTradeLine(p, y) {
    if (!rp || p !== rp.pane || !p.map) return null;
    for (const t of acct.pos.filter((pos) => pos.sym === p.cfg.sym)) {
      if (t.sl && Math.abs(y - p.map.Y(t.sl)) < 9) return { trade: t, field: 'sl' };
      if (t.tp && Math.abs(y - p.map.Y(t.tp)) < 9) return { trade: t, field: 'tp' };
    }
    return null;
  }

  function pushUndo(sym) {
    undoStack.push({ sym, snap: JSON.stringify(S.draw[sym] || []) });
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
  }

  function bind(p) {
    const cv = p.cv, pts = new Map();
    let drag = null, pinch = null, tap = 0;
    const xy = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoom(p, e.deltaY < 0 ? 1.12 : 1 / 1.12, xy(e).x);
    }, { passive: false });

    cv.addEventListener('pointerdown', (e) => {
      setActive(panes.indexOf(p));
      cv.setPointerCapture(e.pointerId);
      const q = xy(e);
      pts.set(e.pointerId, q);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
        drag = null; p.temp = null;
        return;
      }
      const m = p.map;
      if (!m) return;

      // Replay initial cut OR Cut Again!
      if (picking) {
        const i = Math.max(5, Math.min(m.c.length - 1, Math.round(m.I(q.x))));
        const tCut = m.c[i].t;
        if (cutAgainMode && rp) {
          applyNewCut(p, tCut);
        } else {
          startReplay(p, tCut);
        }
        return;
      }

      // Check drag on SL / TP line first!
      const tl = findTradeLine(p, q.y);
      if (tl && (tool === 'cursor' || tool === 'dot')) {
        dragTradeLine = { pane: p, trade: tl.trade, field: tl.field };
        return;
      }

      // Eraser
      if (tool === 'erase') {
        if (S.lockDraw) return say('Drawings are locked');
        const list = S.draw[p.cfg.sym] || [];
        const j = window.FXWTools.hitTest(list, m, q.x, q.y);
        if (j >= 0) {
          pushUndo(p.cfg.sym);
          list.splice(j, 1);
          save(); syncDrawCloud(p.cfg.sym); renderAll();
        }
        return;
      }

      // Active Drawing Tool
      if (tool !== 'cursor' && tool !== 'dot') {
        if (S.lockDraw) return say('Drawings are locked');
        const spec = window.FXWTools.ALL_TOOLS[tool];
        const barIdx = Math.round(m.I(q.x));
        const snapped = snapPrice(p, m.V(q.y), barIdx);
        const a = { t: m.T(barIdx), p: snapped };
        let textVal;
        if (spec && ['text', 'anchored_text', 'note', 'price_note', 'callout'].includes(tool)) {
          textVal = prompt('Enter label text:', tool === 'note' ? 'DATE Setup' : 'Key Level');
          if (textVal === null) return;
        }
        p.temp = { k: tool, a, b: a, text: textVal, pts: spec?.freehand ? [a] : undefined };
        drag = { draw: true, freehand: Boolean(spec?.freehand), single: spec?.clicks === 1 && !spec?.freehand };
        render(p);
        return;
      }

      if (Date.now() - tap < 280) { reset(p); return; }
      tap = Date.now();
      drag = { x: q.x, y: q.y, off: p.off, shift: p.shift, scale: p.scale, axis: q.x > m.pw };
    });

    cv.addEventListener('pointermove', (e) => {
      const q = xy(e);
      hoverState = { pane: p, x: q.x, y: q.y };

      if (dragTradeLine && p === dragTradeLine.pane && p.map) {
        const val = p.map.V(q.y);
        const t = dragTradeLine.trade;
        const cur = price()?.c || t.entry;
        if (dragTradeLine.field === 'sl' && (cur - val) * t.side > 0) t.sl = val;
        if (dragTradeLine.field === 'tp' && (val - cur) * t.side > 0) t.tp = val;
        render(p);
        return;
      }

      if (!pts.has(e.pointerId)) {
        if (picking || tool === 'cursor' || tool === 'dot') render(p);
        return;
      }
      pts.set(e.pointerId, q);
      if (pinch && pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        zoom(p, d / pinch.d, (a.x + b.x) / 2);
        pinch.d = d;
        return;
      }
      if (!drag || !p.map) return;
      if (drag.draw && p.temp) {
        const barIdx = Math.round(p.map.I(q.x));
        const pt = { t: p.map.T(barIdx), p: drag.freehand ? p.map.V(q.y) : snapPrice(p, p.map.V(q.y), barIdx) };
        if (drag.freehand) p.temp.pts.push(pt);
        p.temp.b = pt;
      } else if (drag.axis) {
        p.scale = Math.max(0.2, Math.min(8, drag.scale * Math.exp((q.y - drag.y) / 150)));
      } else {
        p.off = drag.off + (q.x - drag.x) / p.w;
        p.shift = drag.shift + ((q.y - drag.y) / p.map.ph) * 1.14 * p.scale;
      }
      render(p);
    });

    const up = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (dragTradeLine) {
        const { trade, field } = dragTradeLine;
        say(`Updated ${field.toUpperCase()} to ${trade[field].toFixed(SYMS[trade.sym][1])}`);
        dragTradeLine = null;
        save();
        refreshReplayPanel();
        return;
      }
      if (drag && drag.draw && p.temp) {
        pushUndo(p.cfg.sym);
        (S.draw[p.cfg.sym] = S.draw[p.cfg.sym] || []).push(p.temp);
        p.temp = null;
        save();
        syncDrawCloud(p.cfg.sym);
        if (!S.stayDraw) tool = 'cursor';
        renderDock();
        renderFavBar();
        renderAll();
      }
      drag = null;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => {
      if (hoverState && hoverState.pane === p) { hoverState = null; render(p); }
    });
  }

  function reset(p) { p.w = 8; p.off = 0; p.scale = 1; p.shift = 0; render(p); }

  function syncDrawCloud(sym) {
    if (window.FXWSupabase && window.FXWSupabase.isAuthenticated()) {
      window.FXWSupabase.syncDrawings(sym, S.draw[sym] || []).catch(() => {});
    }
  }

  /* ---------- Panes, Dock & ICON-ONLY Favorites Bar ---------- */
  function build() {
    endReplay();
    panes.forEach((p) => p.run++);
    panes = [];
    $('grid').innerHTML = '';
    while (S.panes.length < S.layout) {
      S.panes.push({ sym: S.panes[0].sym, tf: Object.keys(TF)[S.panes.length % 8], ind: {} });
    }
    for (let i = 0; i < S.layout; i++) {
      const el = document.createElement('div');
      el.className = 'pane';
      const cv = document.createElement('canvas');
      el.append(cv);
      $('grid').append(el);
      const p = { el, cv, cfg: S.panes[i], bars: [], w: 8, off: 0, scale: 1, shift: 0, run: 0 };
      panes.push(p);
      bind(p);
    }
    shape();
    S.active = Math.min(S.active, S.layout - 1);
    setActive(S.active);
    panes.forEach(loadPane);
  }

  function shape() {
    const n = S.layout, wide = innerWidth > innerHeight;
    const cols = n === 1 ? 1 : wide ? Math.ceil(n / (n > 2 ? 2 : 1) / (n > 8 ? 1.5 : 1)) : n < 4 ? 1 : 2;
    $('grid').style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    $('grid').style.gridTemplateRows = `repeat(${Math.ceil(n / cols)}, 1fr)`;
    renderAll();
  }

  const active = () => panes[S.active];
  function setActive(i) {
    S.active = i;
    panes.forEach((p, j) => p.el.classList.toggle('on', j === i));
    if (active()) $('sym').value = active().cfg.sym;
    tfbar();
  }

  function tfbar() {
    const el = $('tfs');
    el.innerHTML = '';
    S.favTF.forEach((k) => {
      const b = document.createElement('button');
      b.textContent = TF[k][0];
      b.className = active() && active().cfg.tf === k ? 'on' : '';
      b.onclick = () => setTF(k);
      el.append(b);
    });
  }

  function setTF(k) {
    delete active().cfg.session;
    active().cfg.tf = k;
    reset(active()); save(); tfbar(); loadPane(active());
  }

  // CRITICAL USER REQUIREMENT: Favorited tools tab shows ONLY ICONS (NO TEXT NAMES!)
  function renderFavBar() {
    const bar = $('fav-bar');
    if (!bar) return;
    bar.innerHTML = `<span class="fav-label" title="Starred Favorite Tools">★</span>`;
    if (!S.favTool.length) {
      bar.innerHTML += `<span class="fav-empty">Star tools inside All Tools ★</span>`;
    } else {
      S.favTool.forEach((id) => {
        const spec = window.FXWTools.ALL_TOOLS[id];
        if (!spec) return;
        const b = document.createElement('button');
        b.className = 'fav-icon-btn' + (tool === id ? ' on' : '');
        b.title = spec.name;
        b.setAttribute('aria-label', spec.name);
        b.innerHTML = window.FXWTools.svgIcon(id);
        b.onclick = () => { tool = id; renderFavBar(); renderDock(); };
        bar.append(b);
      });
    }
    const manage = document.createElement('button');
    manage.className = 'fav-icon-btn';
    manage.style.marginLeft = 'auto';
    manage.title = 'All TradingView Drawing Tools (Star favorites)';
    manage.setAttribute('aria-label', 'All Drawing Tools');
    manage.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.4L20.5 9l-4.3 4 1.1 5.8L12 16l-5.3 2.8L7.8 13 3.5 9l5.9-.6z"/></svg>`;
    manage.onclick = () => openPanel('toolp');
    bar.append(manage);
  }

  function renderDock() {
    const dock = $('dock');
    if (!dock) return;
    dock.innerHTML = '';
    const quick = ['cursor', 'trend', 'channel', 'fib', 'long_pos', 'short_pos', 'rect', 'brush', 'text', 'price_range', 'erase'];
    quick.forEach((id) => {
      const spec = window.FXWTools.ALL_TOOLS[id];
      const b = document.createElement('button');
      b.className = 'dock-btn' + (tool === id ? ' on' : '');
      b.title = spec.name;
      b.setAttribute('aria-label', spec.name);
      b.innerHTML = window.FXWTools.svgIcon(id);
      b.onclick = () => { tool = id; renderDock(); renderFavBar(); };
      dock.append(b);
    });

    const sep = document.createElement('div'); sep.className = 'dock-sep'; dock.append(sep);

    // All Tools ★ opener
    const allBtn = document.createElement('button');
    allBtn.className = 'dock-btn star-dock';
    allBtn.title = 'All 60+ TradingView Tools & Favorites';
    allBtn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.4L20.5 9l-4.3 4 1.1 5.8L12 16l-5.3 2.8L7.8 13 3.5 9l5.9-.6z"/></svg>`;
    allBtn.onclick = () => openPanel('toolp');
    dock.append(allBtn);

    // Magnet
    const mag = document.createElement('button');
    mag.className = 'dock-btn' + (S.magnet ? ' on' : '');
    mag.title = 'Magnet Snap (OHLC)';
    mag.innerHTML = `<svg viewBox="0 0 24 24"><path d="M6 3v7a6 6 0 0 0 12 0V3M6 7h4M14 7h4"/></svg>`;
    mag.onclick = () => { S.magnet = !S.magnet; save(); renderDock(); say(S.magnet ? 'Magnet ON' : 'Magnet OFF'); };
    dock.append(mag);

    // Stay in drawing mode
    const stay = document.createElement('button');
    stay.className = 'dock-btn' + (S.stayDraw ? ' on' : '');
    stay.title = 'Stay in Drawing Mode';
    stay.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/></svg>`;
    stay.onclick = () => { S.stayDraw = !S.stayDraw; save(); renderDock(); say(S.stayDraw ? 'Stay in Drawing Mode ON' : 'Single-draw mode'); };
    dock.append(stay);

    // Lock drawings
    const lk = document.createElement('button');
    lk.className = 'dock-btn' + (S.lockDraw ? ' on' : '');
    lk.title = 'Lock All Drawings';
    lk.innerHTML = `<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
    lk.onclick = () => { S.lockDraw = !S.lockDraw; save(); renderDock(); say(S.lockDraw ? 'Drawings Locked' : 'Drawings Unlocked'); };
    dock.append(lk);

    // Hide/Show drawings
    const hd = document.createElement('button');
    hd.className = 'dock-btn' + (S.hideDraw ? ' on' : '');
    hd.title = 'Hide / Show Drawings';
    hd.innerHTML = `<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
    hd.onclick = () => { S.hideDraw = !S.hideDraw; save(); renderDock(); renderAll(); };
    dock.append(hd);

    // Undo / Redo
    const undo = document.createElement('button');
    undo.className = 'dock-btn';
    undo.title = 'Undo Drawing (Ctrl+Z)';
    undo.innerHTML = `<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 1 1 0 12h-3"/></svg>`;
    undo.onclick = doUndo;
    dock.append(undo);

    const redo = document.createElement('button');
    redo.className = 'dock-btn';
    redo.title = 'Redo Drawing (Ctrl+Y)';
    redo.innerHTML = `<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 1 0 0 12h3"/></svg>`;
    redo.onclick = doRedo;
    dock.append(redo);
  }

  function doUndo() {
    const last = undoStack.pop();
    if (!last) return;
    redoStack.push({ sym: last.sym, snap: JSON.stringify(S.draw[last.sym] || []) });
    S.draw[last.sym] = JSON.parse(last.snap);
    save(); syncDrawCloud(last.sym); renderAll();
  }
  function doRedo() {
    const last = redoStack.pop();
    if (!last) return;
    undoStack.push({ sym: last.sym, snap: JSON.stringify(S.draw[last.sym] || []) });
    S.draw[last.sym] = JSON.parse(last.snap);
    save(); syncDrawCloud(last.sym); renderAll();
  }
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      if (document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault(); e.shiftKey ? doRedo() : doUndo();
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      if (document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault(); doRedo();
      }
    } else if (e.key === 'Escape' && picking) {
      picking = false; cutAgainMode = false; say('Cut cancelled'); renderAll();
    }
  });

  /* ---------- Replay & Paper Trading ---------- */
  const price = () => {
    if (!rp) return null;
    const d = TF[rp.pane.cfg.tf][1];
    const bars = rp.pane.bars.filter((x) => x.t + d <= rp.now);
    return bars[bars.length - 1] || null;
  };
  const defUnits = () => ({ GOLD: 1, SILVER: 50, 'US OIL': 10, 'S&P 500': 1, NASDAQ: 1, US30: 1, BITCOIN: 0.01 }[rp?.pane.cfg.sym] || 1000);
  const pnl = (t, x) => {
    const v = (x - t.entry) * t.side * t.units;
    return ['USDJPY', 'USDCHF', 'USDCAD'].includes(t.sym) ? v / x : v;
  };

  function updateReplayBar() {
    const bar = $('replay-bar');
    if (!bar) return;
    if (!rp) { bar.classList.remove('on'); return; }
    bar.classList.add('on');
    bar.innerHTML = '';
    const tag = document.createElement('span');
    tag.className = 'rp-tag';
    tag.textContent = rp.timer ? 'PLAYING' : 'REPLAY';
    const mk = (txt, fn, cls) => {
      const b = document.createElement('button');
      b.textContent = txt; if (cls) b.className = cls; b.onclick = fn; return b;
    };
    bar.append(
      tag,
      mk('✂ Cut Again', enterCutAgain, 'gold-btn'),
      mk('⏪ -50', () => jumpBars(-50)),
      mk('⏪ -20', () => jumpBars(-20)),
      mk('◀', () => jumpBars(-1)),
      mk(rp.timer ? '⏸ Pause' : '▶ Play', togglePlayReplay, rp.timer ? 'on' : ''),
      mk('▶', nextBar),
      mk('0.5x', () => setSpeed(1600)),
      mk('1x', () => setSpeed(800)),
      mk('2x', () => setSpeed(400)),
      mk('4x', () => setSpeed(180)),
      mk('Tracker', () => { btTab = 'perf'; openPanel('replay'); }),
      mk('Exit', () => { endReplay(); $('panel').style.display = 'none'; }, 'danger')
    );
  }

  function startReplay(p, cutTime) {
    picking = false;
    cutAgainMode = false;
    const step = TF[p.cfg.tf][1];
    rp = { pane: p, now: cutTime + step, firstCut: cutTime, ms: 800, timer: null };
    reset(p);
    updateReplayBar();
    say('Replay started — use ✂ Cut Again to cut even further back!');
    renderAll();
    openPanel('replay');
  }

  // CRITICAL USER REQUIREMENT: Cut price even further than the 1st cut!
  function enterCutAgain() {
    if (!rp) return;
    if (rp.timer) { clearInterval(rp.timer); rp.timer = null; }
    picking = true;
    cutAgainMode = true;
    tool = 'cursor';
    renderDock(); renderFavBar(); updateReplayBar();
    say('✂ Tap ANY earlier candle to cut price even further back (Esc to cancel)');
    $('panel').style.display = 'none';
    renderAll();
  }

  function applyNewCut(p, newCutTime) {
    picking = false;
    cutAgainMode = false;
    const step = TF[p.cfg.tf][1];
    rp.now = newCutTime + step;
    // Remove open positions opened after the new cut timestamp
    const before = acct.pos.length;
    acct.pos = acct.pos.filter((pos) => (pos.barT || 0) <= newCutTime);
    const removed = before - acct.pos.length;
    reset(p);
    updateReplayBar();
    say(`Re-cut to ${new Date(newCutTime * 1000).toLocaleString()}${removed ? ` (${removed} future open trade(s) reverted)` : ''}`);
    renderAll();
    openPanel('replay');
  }

  function jumpBars(delta) {
    if (!rp) return;
    const d = TF[rp.pane.cfg.tf][1];
    const bars = rp.pane.bars;
    const visCount = bars.filter((x) => x.t + d <= rp.now).length;
    const targetIdx = Math.max(5, Math.min(bars.length - 1, visCount - 1 + delta));
    rp.now = bars[targetIdx].t + d;
    if (delta < 0) {
      acct.pos = acct.pos.filter((pos) => (pos.barT || 0) <= bars[targetIdx].t);
    }
    afterReplayStep();
  }

  function togglePlayReplay() {
    if (!rp) return;
    if (rp.timer) { clearInterval(rp.timer); rp.timer = null; }
    else rp.timer = setInterval(nextBar, rp.ms);
    updateReplayBar();
    refreshReplayPanel();
  }

  function setSpeed(ms) {
    if (!rp) return;
    rp.ms = ms;
    if (rp.timer) { clearInterval(rp.timer); rp.timer = setInterval(nextBar, rp.ms); }
    say(`Replay speed: ${(800 / ms).toFixed(2)}x`);
  }

  function endReplay() {
    if (!rp) { picking = false; cutAgainMode = false; return; }
    clearInterval(rp.timer);
    if (acct.pos.length) {
      const k = price();
      if (k) acct.pos.slice().forEach((t) => closeTrade(t, k.c, 'REPLAY_EXIT'));
    }
    rp = null; picking = false; cutAgainMode = false;
    save(); updateReplayBar(); say('');
    panes.forEach(loadPane);
  }

  function nextBar() {
    if (!rp) return;
    const d = TF[rp.pane.cfg.tf][1];
    const k = rp.pane.bars.find((x) => x.t + d > rp.now);
    if (!k) {
      clearInterval(rp.timer); rp.timer = null;
      say('End of loaded candles');
      updateReplayBar(); refreshReplayPanel();
      return;
    }
    rp.now = k.t + d;
    for (const t of acct.pos.slice()) {
      const hitSL = t.sl && (t.side > 0 ? k.l <= t.sl : k.h >= t.sl);
      const hitTP = t.tp && (t.side > 0 ? k.h >= t.tp : k.l <= t.tp);
      if (hitSL) closeTrade(t, t.side > 0 ? Math.min(k.o, t.sl) : Math.max(k.o, t.sl), 'SL');
      else if (hitTP) closeTrade(t, t.side > 0 ? Math.max(k.o, t.tp) : Math.min(k.o, t.tp), 'TP');
    }
    afterReplayStep();
  }

  function placeOrder(side, units, sl, tp) {
    const k = price();
    if (!k) return say('Wait for candles to load');
    const e = k.c;
    if (!(units > 0)) return say('Enter units above zero');
    if (sl && (e - sl) * side <= 0) return say('Stop loss is on the wrong side of price');
    if (tp && (tp - e) * side <= 0) return say('Take profit is on the wrong side of price');
    const rrr = window.FXWBacktest.calcRRR(side, e, sl, tp);
    acct.units = units;
    acct.pos.push({
      id: 'T' + Date.now() + Math.floor(Math.random() * 999),
      sym: rp.pane.cfg.sym,
      side, units, entry: e,
      sl: sl || 0, tp: tp || 0, rrr,
      barT: k.t,
      openedAt: Date.now(),
    });
    say(`${side > 0 ? 'LONG' : 'SHORT'} @ ${e.toFixed(SYMS[rp.pane.cfg.sym][1])}${rrr ? ' | R:R 1:' + rrr.toFixed(2) : ''}`);
    afterReplayStep();
  }

  function closeTrade(t, exitPx, reason = 'MANUAL') {
    const pl = pnl(t, exitPx);
    acct.bal += pl;
    const closed = {
      id: t.id || ('T' + Date.now() + Math.floor(Math.random() * 999)),
      sym: t.sym, side: t.side, units: t.units,
      entry: t.entry, exit: exitPx,
      sl: t.sl || 0, tp: t.tp || 0,
      rrr: window.FXWBacktest.calcRRR(t.side, t.entry, t.sl, t.tp),
      pl, reason,
      startCap: acct.start, endCap: acct.bal,
      openedAt: t.openedAt || Date.now(),
      closedAt: Date.now(),
    };
    acct.hist.push(closed);
    const idx = acct.pos.indexOf(t);
    if (idx >= 0) acct.pos.splice(idx, 1);

    // Optional Supabase cloud trade journal sync
    if (window.FXWSupabase && window.FXWSupabase.isAuthenticated()) {
      window.FXWSupabase.upsertPaperTrade(closed).catch(() => {});
    }
  }

  function afterReplayStep() {
    save();
    renderAll();
    updateReplayBar();
    refreshReplayPanel();
  }

  function refreshReplayPanel() {
    const P = $('panel');
    if (P && P.style.display === 'block' && P.dataset.n === 'replay') {
      const savedInputs = [...P.querySelectorAll('.order-ticket input')].map((i) => i.value);
      openPanel('replay');
      P.querySelectorAll('.order-ticket input').forEach((i, j) => {
        if (savedInputs[j] !== undefined) i.value = savedInputs[j];
      });
    }
  }

  /* ---------- Overlay Panels ---------- */
  function openPanel(name) {
    const P = $('panel');
    P.style.display = 'block';
    P.dataset.n = name;
    P.innerHTML = '';

    const head = document.createElement('div'); head.className = 'panel-head';
    const titleMap = {
      toolp: 'All TradingView Drawing Tools — Star (★) for Icon-Only Favorites Bar',
      tfp: 'Favorite Timeframes',
      ind: 'Indicators & CSV Import',
      script: 'Pine Script v5 / v6 & JS Workbench (Non-Blocking Web Worker)',
      layouts: 'Multi-Chart Layouts (1–12)',
      sessions: 'Saved Replay Sessions (Device + Supabase)',
      replay: 'Bar Replay & Paper Money Backtest Terminal',
    };
    head.innerHTML = `<span class="panel-title">${titleMap[name] || name}</span>`;
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕ Close';
    closeBtn.onclick = () => (P.style.display = 'none');
    head.append(closeBtn);
    P.append(head);

    const row = (...els) => { const d = document.createElement('div'); d.className = 'row'; d.append(...els); P.append(d); return d; };
    const btn = (t, f, cls) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; if (cls) b.className = cls; return b; };
    const num = (v, ph) => { const i = document.createElement('input'); i.type = 'number'; i.step = 'any'; i.value = v; i.placeholder = ph || ''; return i; };
    const txt = (t, cls) => { const s = document.createElement('span'); s.textContent = t; if (cls) s.className = cls; return s; };

    /* --- ALL TRADINGVIEW TOOLS PICKER --- */
    if (name === 'toolp') {
      const hint = txt('Star any tool to add its ICON ONLY to the top Favorites bar. Click a tool name to activate it now.');
      hint.style.color = '#9fb0c9';
      row(hint);

      window.FXWTools.TOOL_CATEGORIES.forEach((cat) => {
        const ct = document.createElement('div');
        ct.className = 'tool-cat-title';
        ct.textContent = `${cat.name} (${cat.tools.length})`;
        P.append(ct);

        const grid = document.createElement('div');
        grid.className = 'tool-grid';
        cat.tools.forEach((t) => {
          const isFav = S.favTool.includes(t.id);
          const item = document.createElement('div');
          item.className = 'tool-item' + (tool === t.id ? ' active' : '');

          const pick = document.createElement('button');
          pick.className = 'pick-btn';
          pick.title = t.name;
          pick.innerHTML = `${window.FXWTools.svgIcon(t.id)}<span>${t.name}</span>`;
          pick.onclick = () => { tool = t.id; renderDock(); renderFavBar(); P.style.display = 'none'; say('Tool: ' + t.name); };

          const star = document.createElement('button');
          star.className = 'star-btn' + (isFav ? ' on' : '');
          star.title = isFav ? 'Remove from Favorites bar' : 'Add icon to Favorites bar';
          star.textContent = isFav ? '★' : '☆';
          star.onclick = () => {
            if (isFav) S.favTool = S.favTool.filter((x) => x !== t.id);
            else S.favTool.push(t.id);
            save(); renderFavBar(); openPanel('toolp');
          };

          item.append(pick, star);
          grid.append(item);
        });
        P.append(grid);
      });
    }

    /* --- FAVORITE TIMEFRAMES --- */
    if (name === 'tfp') {
      row(...Object.keys(TF).map((k) => {
        const on = S.favTF.includes(k);
        return btn((on ? '★ ' : '☆ ') + TF[k][0], () => {
          S.favTF = Object.keys(TF).filter((x) => (x === k ? !on : S.favTF.includes(x)));
          save(); tfbar(); openPanel('tfp');
        }, on ? 'on' : '');
      }));
    }

    /* --- INDICATORS --- */
    if (name === 'ind') {
      const I = active().cfg.ind;
      const apply = () => { save(); render(active()); openPanel('ind'); };
      const e = num(I.ema || 50), m = num(I.sma || 200);
      row(txt('EMA Period:'), e, btn(I.ema ? 'Remove EMA' : 'Add EMA', () => { I.ema = I.ema ? 0 : Math.max(1, Math.round(+e.value) || 50); apply(); }, I.ema ? 'on' : ''));
      row(txt('SMA Period:'), m, btn(I.sma ? 'Remove SMA' : 'Add SMA', () => { I.sma = I.sma ? 0 : Math.max(1, Math.round(+m.value) || 200); apply(); }, I.sma ? 'on' : ''));
      row(
        btn('DATE Engulfing Signals', () => { I.engulf = !I.engulf; apply(); }, I.engulf ? 'on' : ''),
        btn('Active Script / Pine v6', () => { I.script = !I.script; apply(); }, I.script ? 'on' : '')
      );
      row(btn('Clear All Drawings on ' + active().cfg.sym, () => {
        pushUndo(active().cfg.sym);
        delete S.draw[active().cfg.sym];
        save(); syncDrawCloud(active().cfg.sym); renderAll();
      }, 'danger'));
      const f = document.createElement('input'); f.type = 'file'; f.accept = '.csv';
      f.onchange = async () => {
        const t = await f.files[0].text();
        csv = t.trim().split(/\r?\n/).map((l) => {
          const v = l.split(/[,;\t]/);
          return { t: isNaN(+v[0]) ? Date.parse(v[0]) / 1000 : +v[0], o: +v[1], h: +v[2], l: +v[3], c: +v[4] };
        }).filter((x) => [x.t, x.o, x.h, x.l, x.c].every(isFinite)).sort((a, b) => a.t - b.t);
        endReplay(); delete active().cfg.session; active().cfg.sym = 'CSV'; $('sym').value = 'CSV'; loadPane(active());
        say(csv.length + ' CSV candles loaded');
      };
      row(txt('Import CSV (time,o,h,l,c):'), f);
    }

    /* --- PINE v6 WORKBENCH (NON-BLOCKING WEB WORKER) --- */
    if (name === 'script') {
      row(txt('Runs Pine v5/v6 in an isolated Web Worker — chart candles & live prices NEVER freeze!'));
      const presetSel = document.createElement('select');
      Object.keys(PINE_PRESETS).forEach((k) => presetSel.add(new Option(k, k)));
      const loadPresetBtn = btn('Load Preset', () => { ta.value = PINE_PRESETS[presetSel.value]; });
      const barCap = num(S.pineBars || 1000, 'Bars');
      barCap.title = 'Max candles sent to Pine Worker (default 1000 for instant speed)';
      barCap.onchange = () => { S.pineBars = Math.max(200, Math.min(2500, +barCap.value || 1000)); save(); };
      const fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.accept = '.pine,.txt,.js';
      fileIn.onchange = async () => { if (!fileIn.files[0]) return; ta.value = await fileIn.files[0].text(); };
      row(txt('Preset:'), presetSel, loadPresetBtn, txt('Window bars:'), barCap, fileIn);

      const ta = document.createElement('textarea');
      ta.value = S.script; ta.spellcheck = false;
      P.append(ta);

      row(
        btn('▶ Run on Chart', () => {
          S.script = ta.value;
          active().cfg.ind.script = true;
          active().pine = null;
          save();
          if (isPine()) schedulePine(active(), true);
          else { setPinePill('JS Active', 'ready'); render(active()); }
          P.style.display = 'none';
        }, 'on'),
        btn('■ Stop Worker', () => killWorker('Pine Worker stopped manually'), 'danger'),
        btn('Remove from Chart', () => { active().cfg.ind.script = false; active().pine = null; save(); setPinePill('Pine: Idle', ''); render(active()); }),
        btn('☁ Save to Supabase', async () => {
          const nm = prompt('Script name:');
          if (!nm) return;
          try { await window.FXWSupabase.savePineScript(nm, ta.value, isPine() ? 'pine-v6' : 'js'); say('Saved script to Supabase: ' + nm); }
          catch (e) { say(e.message); }
        })
      );
    }

    /* --- LAYOUTS --- */
    if (name === 'layouts') {
      row(...[1, 2, 3, 4, 6, 8, 9, 12].map((n) => btn(n + (n > 1 ? ' charts' : ' chart'), () => { S.layout = n; save(); build(); }, S.layout === n ? 'on' : '')));
      const saved = json('fxw_layouts', {}), i = document.createElement('input'); i.placeholder = 'Layout name';
      row(i, btn('Save Layout', () => {
        const k = i.value.trim(); if (!k) return;
        saved[k] = { layout: S.layout, panes: S.panes };
        say(store.set('fxw_layouts', JSON.stringify(saved)) ? 'Saved ' + k : 'Storage full');
        openPanel('layouts');
      }));
      Object.keys(saved).forEach((k) => row(
        btn(k, () => { Object.assign(S, JSON.parse(JSON.stringify(saved[k]))); save(); build(); openPanel('layouts'); }),
        btn('Delete', () => { delete saved[k]; store.set('fxw_layouts', JSON.stringify(saved)); openPanel('layouts'); }, 'danger')
      ));
    }

    /* --- SESSIONS (LOCAL + SUPABASE) --- */
    if (name === 'sessions') {
      const i = document.createElement('input'); i.placeholder = 'Session name (e.g. XAU-NFP)';
      const put = (n, d) => idb('put', 'session|' + n, d);
      const use = (n) => {
        endReplay();
        idb('get', 'session|' + n).then((d) => {
          if (!d) return;
          const p = active(); p.cfg.sym = d.sym; p.cfg.tf = d.tf; p.cfg.session = n;
          $('sym').value = d.sym; save(); tfbar(); reset(p); loadPane(p); P.style.display = 'none';
        });
      };
      row(i, btn('Save Chart Candles', async () => {
        const n = i.value.trim().replace(/[^A-Za-z0-9_-]+/g, '-'), p = active();
        if (!n || !p.bars.length) return say('Enter a name and load candles first');
        say((await put(n, { sym: p.cfg.sym, tf: p.cfg.tf, bars: p.bars })) ? 'Saved on device: ' + n : 'Save failed');
        openPanel('sessions');
      }, 'on'));
      const local = row(txt('Device:'));
      idb('keys').then((k) => (k || []).filter((x) => String(x).startsWith('session|')).forEach((x) => {
        const n = x.slice(8);
        local.append(
          btn(n, () => use(n)),
          btn('☁ Upload', async () => {
            try { await window.FXWSupabase.uploadSessionFile(n, await idb('get', x)); say('Uploaded ' + n); }
            catch (e) { say(e.message); }
          }),
          btn('✕', async () => { await idb('del', x); openPanel('sessions'); }, 'danger')
        );
      }));
      const cloud = row(txt('Supabase Cloud:'), btn('Refresh Cloud List', async () => {
        try {
          const files = await window.FXWSupabase.listSessionFiles();
          files.filter((f) => f.name.endsWith('.json')).forEach((f) => {
            const n = f.name.slice(0, -5);
            cloud.append(btn('⬇ ' + n, async () => {
              try { const d = await window.FXWSupabase.downloadSessionFile(f.name); await put(n, d); use(n); }
              catch (e) { say(e.message); }
            }));
          });
          say(`${files.length} session(s) in cloud`);
        } catch (e) { say(e.message); }
      }));
    }

    /* --- REPLAY & PAPER MONEY BACKTEST TERMINAL --- */
    if (name === 'replay') {
      const k = rp ? price() : null;
      const curPx = k ? k.c : 0;
      const uPnL = rp ? acct.pos.reduce((a, t) => a + pnl(t, curPx), 0) : 0;
      const M = window.FXWBacktest.computeMetrics(acct, uPnL);

      // Tabs
      const tabs = document.createElement('div'); tabs.className = 'bt-tabs';
      tabs.append(
        btn('Trade & SL/TP', () => { btTab = 'trade'; openPanel('replay'); }, btTab === 'trade' ? 'on' : ''),
        btn('Performance Tracker (17 KPIs)', () => { btTab = 'perf'; openPanel('replay'); }, btTab === 'perf' ? 'on' : ''),
        btn(`Trade Journal (${acct.hist.length})`, () => { btTab = 'journal'; openPanel('replay'); }, btTab === 'journal' ? 'on' : '')
      );
      P.append(tabs);

      // Replay Control Strip
      if (!rp) {
        row(
          btn(picking ? 'Tap any candle on the chart…' : '✂ Choose Start Candle', () => {
            picking = true; cutAgainMode = false; tool = 'cursor';
            renderDock(); renderFavBar(); say('Tap a candle on the chart to start Replay'); P.style.display = 'none';
          }, 'gold-btn')
        );
      } else {
        row(
          btn('✂ Cut Again (Further Back)', enterCutAgain, 'gold-btn'),
          btn('⏪ -50', () => jumpBars(-50)),
          btn('⏪ -20', () => jumpBars(-20)),
          btn('◀ Prev', () => jumpBars(-1)),
          btn(rp.timer ? '⏸ Pause' : '▶ Play', togglePlayReplay, rp.timer ? 'on' : ''),
          btn('▶ Next', nextBar),
          btn('Exit Replay', () => { endReplay(); openPanel('replay'); }, 'danger')
        );
      }

      /* TAB 1: TRADE TICKET + EDITABLE OPEN POSITIONS */
      if (btTab === 'trade') {
        if (rp) {
          const dec = SYMS[rp.pane.cfg.sym][1];
          const uIn = num(acct.units || defUnits(), 'Units');
          const slIn = num('', 'Stop Loss');
          const tpIn = num('', 'Take Profit');
          const rrrOut = txt('R:R —', 'rrr-badge');
          const updateRRRPreview = () => {
            const pNow = price()?.c || 0;
            const slv = +slIn.value, tpv = +tpIn.value;
            const sideGuess = slv ? (pNow > slv ? 1 : -1) : tpv ? (tpv > pNow ? 1 : -1) : 1;
            const rrr = window.FXWBacktest.calcRRR(sideGuess, pNow, slv, tpv);
            rrrOut.textContent = 'R:R ' + window.FXWBacktest.formatRRR(rrr);
          };
          slIn.oninput = tpIn.oninput = updateRRRPreview;

          const ticket = row(txt('Units'), uIn, txt('SL'), slIn, txt('TP'), tpIn, rrrOut);
          ticket.classList.add('order-ticket');

          row(
            btn('▲ BUY / LONG', () => placeOrder(1, +uIn.value, +slIn.value, +tpIn.value), 'buy-btn'),
            btn('▼ SELL / SHORT', () => placeOrder(-1, +uIn.value, +slIn.value, +tpIn.value), 'sell-btn'),
            btn('Close All Open', () => {
              const c = price();
              if (c) acct.pos.slice().forEach((t) => closeTrade(t, c.c, 'CLOSE_ALL'));
              afterReplayStep();
            }, 'danger'),
            txt(`Live Price: ${curPx.toFixed(dec)} | Equity: $${M.equity.toFixed(2)} | Open PnL: ${uPnL >= 0 ? '+' : ''}$${uPnL.toFixed(2)}`)
          );
        }

        // Open Positions Table with INLINE Editable SL & TP + Move to BE + Live RRR!
        if (acct.pos.length) {
          const wrap = document.createElement('div'); wrap.className = 'bt-table-wrap';
          const tbl = document.createElement('table'); tbl.className = 'bt-table';
          tbl.innerHTML = `<thead><tr><th>Pair</th><th>Side</th><th>Entry</th><th>Stop Loss</th><th>Take Profit</th><th>RRR</th><th>Live PnL</th><th>Actions</th></tr></thead><tbody></tbody>`;
          const tb = tbl.querySelector('tbody');
          acct.pos.forEach((t) => {
            const dec = SYMS[t.sym]?.[1] ?? 5;
            const live = rp ? pnl(t, curPx) : 0;
            const rrr = window.FXWBacktest.calcRRR(t.side, t.entry, t.sl, t.tp);
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td>${t.sym}</td>
              <td class="${t.side > 0 ? 'side-long' : 'side-short'}">${t.side > 0 ? 'LONG' : 'SHORT'}</td>
              <td>${t.entry.toFixed(dec)}</td>
              <td><input type="number" step="any" class="ed-sl" value="${t.sl || ''}" placeholder="SL"></td>
              <td><input type="number" step="any" class="ed-tp" value="${t.tp || ''}" placeholder="TP"></td>
              <td><span class="rrr-badge">${window.FXWBacktest.formatRRR(rrr)}</span></td>
              <td class="${live >= 0 ? 'side-long' : 'side-short'}">${live >= 0 ? '+' : ''}$${live.toFixed(2)}</td>
              <td></td>
            `;
            const act = tr.lastElementChild;
            const slEl = tr.querySelector('.ed-sl'), tpEl = tr.querySelector('.ed-tp');
            const applyBtn = btn('Update', () => {
              const ns = +slEl.value || 0, nt = +tpEl.value || 0;
              if (ns && (curPx - ns) * t.side <= 0) return say('SL must be on risk side of live price');
              if (nt && (nt - curPx) * t.side <= 0) return say('TP must be on reward side of live price');
              t.sl = ns; t.tp = nt; t.rrr = window.FXWBacktest.calcRRR(t.side, t.entry, t.sl, t.tp);
              say(`Modified SL/TP on ${t.sym} — R:R ${window.FXWBacktest.formatRRR(t.rrr)}`);
              afterReplayStep();
            }, 'on');
            const beBtn = btn('BE', () => {
              t.sl = t.entry;
              t.rrr = window.FXWBacktest.calcRRR(t.side, t.entry, t.sl, t.tp);
              say('Moved SL to Breakeven');
              afterReplayStep();
            });
            const clBtn = btn('Close', () => { closeTrade(t, curPx || t.entry, 'MANUAL'); afterReplayStep(); }, 'danger');
            act.append(applyBtn, ' ', beBtn, ' ', clBtn);
            tb.append(tr);
          });
          wrap.append(tbl);
          P.append(wrap);
        }

        // Starting capital reset
        const capIn = num(acct.start);
        row(
          txt('Starting Capital $:'), capIn,
          btn('Reset Backtest Account', () => {
            const v = Math.max(100, +capIn.value || 10000);
            acct = { start: v, bal: v, pos: [], hist: [] };
            save(); renderAll(); openPanel('replay');
          }, 'danger'),
          btn('Export CSV', () => window.FXWBacktest.exportCSV(acct.hist))
        );
      }

      /* TAB 2: FULL 17-METRIC PERFORMANCE TRACKER */
      if (btTab === 'perf') {
        const eqWrap = document.createElement('div'); eqWrap.className = 'eq-canvas-wrap';
        eqWrap.innerHTML = `<canvas id="eq-cv"></canvas>`;
        P.append(eqWrap);

        const kpis = [
          ['Starting Capital', `$${M.startCap.toFixed(2)}`, 'ice'],
          ['Ending Capital', `$${M.equity.toFixed(2)}`, M.equity >= M.startCap ? 'pos' : 'neg'],
          ['Growth %', `${M.growthPct >= 0 ? '+' : ''}${M.growthPct.toFixed(2)}%`, M.growthPct >= 0 ? 'pos' : 'neg'],
          ['Total PnL', `${M.netPnL >= 0 ? '+' : ''}$${M.netPnL.toFixed(2)}`, M.netPnL >= 0 ? 'pos' : 'neg'],
          ['Winrate %', `${M.winRate.toFixed(1)}%`, M.winRate >= 50 ? 'pos' : 'gold'],
          ['Winning Trades', String(M.winCount), 'pos'],
          ['Losing Trades', String(M.lossCount), 'neg'],
          ['Best Asset', M.bestAsset === '—' ? '—' : `${M.bestAsset} ($${M.bestAssetPnL.toFixed(2)})`, 'gold'],
          ['Net Profit', `$${M.netProfit.toFixed(2)}`, 'pos'],
          ['Gross Profit', `$${M.grossProfit.toFixed(2)}`, 'pos'],
          ['Net Loss', `$${M.netLoss.toFixed(2)}`, 'neg'],
          ['Gross Loss', `-$${M.grossLossAbs.toFixed(2)}`, 'neg'],
          ['Max Equity DD', `$${M.maxDD.toFixed(2)} (${M.maxDDPct.toFixed(2)}%)`, 'neg'],
          ['Min Equity DD', `$${M.minDD.toFixed(2)} (${M.minDDPct.toFixed(2)}%)`, 'gold'],
          ['Profit Factor', M.profitFactor === Infinity ? '∞' : M.profitFactor.toFixed(2), M.profitFactor >= 1.5 ? 'pos' : 'gold'],
          ['Expected Return', `${M.expectancy >= 0 ? '+' : ''}$${M.expectancy.toFixed(2)}/tr`, M.expectancy >= 0 ? 'pos' : 'neg'],
          ['ROI %', `${M.roiPct >= 0 ? '+' : ''}${M.roiPct.toFixed(2)}%`, M.roiPct >= 0 ? 'pos' : 'neg'],
          ['Yield / Time', `${M.yieldPctPerDay >= 0 ? '+' : ''}${M.yieldPctPerDay.toFixed(2)}%/day`, 'ice'],
        ];
        const grid = document.createElement('div'); grid.className = 'kpi-grid';
        kpis.forEach(([lbl, val, cls]) => {
          const box = document.createElement('div'); box.className = 'kpi-box';
          box.innerHTML = `<div class="k-lbl">${lbl}</div><div class="k-val ${cls}">${val}</div>`;
          grid.append(box);
        });
        P.append(grid);

        row(
          btn('Export Full CSV', () => window.FXWBacktest.exportCSV(acct.hist), 'on'),
          txt(`Span: ${M.spanDays ? M.spanDays.toFixed(2) + 'd' : '—'} | Realized: $${M.realizedPnL.toFixed(2)} | Unrealized: $${M.unrealizedPnL.toFixed(2)} | Yield: $${M.yieldPerDay.toFixed(2)}/day`)
        );

        requestAnimationFrame(() => window.FXWBacktest.drawEquityCurve($('eq-cv'), M.curve, M.startCap));
      }

      /* TAB 3: TRADE JOURNAL */
      if (btTab === 'journal') {
        if (!acct.hist.length) {
          row(txt('No closed trades yet. Run a Replay session and close trades to build your journal.'));
        } else {
          const wrap = document.createElement('div'); wrap.className = 'bt-table-wrap';
          const tbl = document.createElement('table'); tbl.className = 'bt-table';
          tbl.innerHTML = `<thead><tr><th>#</th><th>Asset</th><th>Side</th><th>Entry</th><th>Exit</th><th>SL / TP</th><th>RRR</th><th>Reason</th><th>PnL</th></tr></thead><tbody></tbody>`;
          const tb = tbl.querySelector('tbody');
          acct.hist.slice().reverse().forEach((h, idx) => {
            const dec = SYMS[h.sym]?.[1] ?? 5;
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td>${acct.hist.length - idx}</td>
              <td>${h.sym}</td>
              <td class="${h.side > 0 ? 'side-long' : 'side-short'}">${h.side > 0 ? 'LONG' : 'SHORT'}</td>
              <td>${Number(h.entry).toFixed(dec)}</td>
              <td>${Number(h.exit).toFixed(dec)}</td>
              <td>${h.sl ? Number(h.sl).toFixed(dec) : '—'} / ${h.tp ? Number(h.tp).toFixed(dec) : '—'}</td>
              <td>${window.FXWBacktest.formatRRR(h.rrr)}</td>
              <td>${h.reason || 'MANUAL'}</td>
              <td class="${h.pl >= 0 ? 'side-long' : 'side-short'}">${h.pl >= 0 ? '+' : ''}$${Number(h.pl).toFixed(2)}</td>
            `;
            tb.append(tr);
          });
          wrap.append(tbl);
          P.append(wrap);
        }
      }
    }
  }

  /* ---------- Wire Top Toolbar & Start ---------- */
  Object.keys(SYMS).forEach((k) => $('sym').add(new Option(k, k)));
  $('sym').onchange = () => {
    endReplay();
    delete active().cfg.session;
    active().cfg.sym = $('sym').value;
    reset(active()); save(); loadPane(active());
  };
  document.querySelectorAll('[data-panel]').forEach((b) => {
    b.onclick = () => {
      const P = $('panel');
      if (P.style.display === 'block' && P.dataset.n === b.dataset.panel) P.style.display = 'none';
      else openPanel(b.dataset.panel);
    };
  });
  $('fit').onclick = () => panes.forEach(reset);
  $('full').onclick = () => {
    const a = $('app');
    if (document.fullscreenElement) return document.exitFullscreen();
    if (a.classList.contains('fake')) { a.classList.remove('fake'); return shape(); }
    if (a.requestFullscreen) a.requestFullscreen().catch(() => { a.classList.add('fake'); shape(); });
    else { a.classList.add('fake'); shape(); }
  };

  window.addEventListener('resize', shape);
  document.addEventListener('fullscreenchange', () => setTimeout(shape, 100));

  renderDock();
  renderFavBar();
  build();
})();
