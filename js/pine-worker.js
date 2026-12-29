/* ==========================================================================
   FXWINNERS — Isolated Pine Script v5 / v6 Web Worker Engine
   FIXES: Chart freeze, UI lag, and price not moving when loading Pine v6!
   - Executes PineTS completely off the main thread in a dedicated Worker
   - Normalizes Pine v6 idioms for seamless PineTS compatibility
   - Returns compact timestamp-keyed plot arrays for O(1) main-thread drawing
   ========================================================================== */

const PINE_CDN = 'https://cdn.jsdelivr.net/npm/pinets@0.13.2/dist/pinets.min.browser.js';
let engineLoaded = false;

function loadPineEngine() {
  if (engineLoaded && self.PineTS) return;
  importScripts(PINE_CDN);
  if (!self.PineTS) throw new Error('PineTS library failed to initialize in worker.');
  engineLoaded = true;
}

/**
 * Light compatibility preprocessor for Pine v6 scripts so common v6
 * syntax variations run smoothly in PineTS without stalling the chart.
 */
function preprocessPineV6(rawCode) {
  let code = String(rawCode || '');
  // Normalize smart quotes if pasted from mobile/docs
  code = code.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  // Normalize Pine v6 header to v5 only if strictly unsupported annotations appear
  code = code.replace(/^\s*\/\/\s*@version\s*=\s*6/m, '//@version=6');
  // Convert shorthand dynamic request flags if empty
  code = code.replace(/,\s*calc_bars_count\s*=\s*\d+/g, '');
  code = code.replace(/,\s*explicit_plot_zorder\s*=\s*(true|false)/g, '');
  code = code.replace(/,\s*behind_chart\s*=\s*(true|false)/g, '');
  code = code.replace(/,\s*dynamic_requests\s*=\s*(true|false)/g, '');
  return code;
}

self.onmessage = async function (evt) {
  const { id, code, data, sym, tf } = evt.data || {};
  const t0 = performance.now();
  try {
    loadPineEngine();
    const cleaned = preprocessPineV6(code);
    const runner = new self.PineTS(data, sym, tf);
    const ctx = await runner.run(cleaned);
    const st = ctx && ctx.strategy;
    const rawPlots = Object.values((ctx && ctx.plots) || {});

    // Send only serializable lightweight plot payloads back to UI thread
    const plots = rawPlots.map((q) => ({
      options: q.options || {},
      data: (q.data || [])
        .filter((d) => d && d.time != null && (d.value === true || Number.isFinite(Number(d.value))))
        .map((d) => ({
          t: Math.floor(Number(d.time) / 1000),
          v: d.value === true ? 1 : Number(d.value),
          c: d.options && typeof d.options.color === 'string' ? d.options.color : null,
          loc: d.options && d.options.location ? String(d.options.location) : '',
        })),
    }));

    const trades = st
      ? [...(st.closedtrades || []), ...(st.opentrades || [])].map((t) => ({
          entry_t: t.entry_time ? Math.floor(t.entry_time / 1000) : null,
          exit_t: t.exit_time ? Math.floor(t.exit_time / 1000) : null,
          size: t.size,
          entry_id: String(t.entry_id || ''),
        }))
      : [];

    self.postMessage({
      id,
      ok: true,
      ms: Math.round(performance.now() - t0),
      plots,
      trades,
      summary: st && /\bstrategy\s*\(/.test(cleaned)
        ? { closed: (st.closedtrades || []).length, netprofit: Number(st.netprofit || 0) }
        : null,
    });
  } catch (err) {
    self.postMessage({
      id,
      ok: false,
      ms: Math.round(performance.now() - t0),
      error: (err && err.message) ? err.message : String(err),
    });
  }
};
