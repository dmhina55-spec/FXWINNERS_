/* ==========================================================================
   FXWINNERS — Paper Money Backtest & Institutional Performance Analytics
   Computes all 17 requested KPIs accurately from live + closed trades:
   starting capital, ending capital, growth %, net profit, net loss,
   gross profit, gross loss, PnL (realized + unrealized), winrate %,
   winning trades, losing trades, best performing asset, profit factor,
   expected return (expectancy), ROI %, max equity drawdown ($ & %),
   min equity drawdown ($ & %), yield returns per time, and equity curve.
   ========================================================================== */

(function (global) {
  function calcRRR(side, entry, sl, tp) {
    if (!sl || !tp || !entry) return null;
    const risk = Math.abs(entry - sl);
    const reward = Math.abs(tp - entry);
    if (risk <= 1e-12) return null;
    // Ensure SL is on risk side and TP is on reward side
    if ((entry - sl) * side <= 0 || (tp - entry) * side <= 0) return null;
    return reward / risk;
  }

  function formatRRR(rrr) {
    if (rrr == null || !isFinite(rrr) || rrr <= 0) return '—';
    return `1 : ${rrr.toFixed(2)}`;
  }

  function computeMetrics(acct, unrealizedPnL = 0) {
    const startCap = Number(acct.start) || 10000;
    const hist = Array.isArray(acct.hist) ? acct.hist : [];
    const realizedPnL = hist.reduce((s, h) => s + Number(h.pl || 0), 0);
    const balance = startCap + realizedPnL;
    const equity = balance + Number(unrealizedPnL || 0);
    const netPnL = equity - startCap;
    const growthPct = startCap > 0 ? (netPnL / startCap) * 100 : 0;
    const roiPct = growthPct;

    const wins = hist.filter((h) => Number(h.pl) > 0);
    const losses = hist.filter((h) => Number(h.pl) < 0);
    const breakevens = hist.filter((h) => Number(h.pl) === 0);

    const grossProfit = wins.reduce((s, h) => s + Number(h.pl), 0);
    const grossLossAbs = losses.reduce((s, h) => s + Math.abs(Number(h.pl)), 0);
    const netProfit = Math.max(0, netPnL);
    const netLoss = Math.min(0, netPnL);

    const winRate = hist.length > 0 ? (wins.length / hist.length) * 100 : 0;
    const lossRate = hist.length > 0 ? (losses.length / hist.length) * 100 : 0;
    const avgWin = wins.length > 0 ? grossProfit / wins.length : 0;
    const avgLossAbs = losses.length > 0 ? grossLossAbs / losses.length : 0;
    const expectancy = hist.length > 0 ? (winRate / 100) * avgWin - (lossRate / 100) * avgLossAbs : 0;
    const profitFactor = grossLossAbs > 0 ? grossProfit / grossLossAbs : grossProfit > 0 ? Infinity : 0;

    // Asset leaderboard -> Best performing asset
    const byAsset = {};
    hist.forEach((h) => {
      const sym = h.sym || 'UNKNOWN';
      byAsset[sym] = (byAsset[sym] || 0) + Number(h.pl || 0);
    });
    let bestAsset = '—';
    let bestAssetPnL = -Infinity;
    Object.entries(byAsset).forEach(([sym, pl]) => {
      if (pl > bestAssetPnL) {
        bestAssetPnL = pl;
        bestAsset = sym;
      }
    });

    // Build Equity Curve & Drawdowns (Peak-to-Trough)
    const curve = [{ t: hist[0]?.openedAt || Date.now(), eq: startCap, dd: 0, ddPct: 0 }];
    let running = startCap;
    let peak = startCap;
    let maxDD = 0;
    let maxDDPct = 0;
    let minPosDD = Infinity;
    let minPosDDPct = Infinity;

    hist.forEach((h) => {
      running += Number(h.pl || 0);
      if (running > peak) peak = running;
      const dd = Math.max(0, peak - running);
      const ddPct = peak > 0 ? (dd / peak) * 100 : 0;
      if (dd > maxDD) maxDD = dd;
      if (ddPct > maxDDPct) maxDDPct = ddPct;
      if (dd > 0 && dd < minPosDD) minPosDD = dd;
      if (ddPct > 0 && ddPct < minPosDDPct) minPosDDPct = ddPct;
      curve.push({ t: h.closedAt || Date.now(), eq: running, dd, ddPct });
    });

    // Include live unrealized equity point if open positions exist
    if (acct.pos && acct.pos.length > 0) {
      if (equity > peak) peak = equity;
      const dd = Math.max(0, peak - equity);
      const ddPct = peak > 0 ? (dd / peak) * 100 : 0;
      if (dd > maxDD) maxDD = dd;
      if (ddPct > maxDDPct) maxDDPct = ddPct;
      if (dd > 0 && dd < minPosDD) minPosDD = dd;
      if (ddPct > 0 && ddPct < minPosDDPct) minPosDDPct = ddPct;
      curve.push({ t: Date.now(), eq: equity, dd, ddPct, live: true });
    }

    const minDD = isFinite(minPosDD) ? minPosDD : 0;
    const minDDPct = isFinite(minPosDDPct) ? minPosDDPct : 0;

    // Yield returns per time
    let yieldPerDay = 0;
    let yieldPctPerDay = 0;
    let spanDays = 0;
    if (hist.length > 0) {
      const tStart = Math.min(...hist.map((h) => Number(h.openedAt || h.closedAt || Date.now())));
      const tEnd = Math.max(...hist.map((h) => Number(h.closedAt || Date.now())));
      spanDays = Math.max(1 / 24, (tEnd - tStart) / 86400000); // at least 1 hour denominator
      yieldPerDay = realizedPnL / spanDays;
      yieldPctPerDay = startCap > 0 ? (yieldPerDay / startCap) * 100 : 0;
    }

    return {
      startCap,
      balance,
      equity,
      realizedPnL,
      unrealizedPnL,
      netPnL,
      growthPct,
      roiPct,
      grossProfit,
      grossLossAbs,
      netProfit,
      netLoss,
      totalTrades: hist.length,
      winCount: wins.length,
      lossCount: losses.length,
      beCount: breakevens.length,
      winRate,
      avgWin,
      avgLossAbs,
      expectancy,
      profitFactor,
      bestAsset,
      bestAssetPnL: isFinite(bestAssetPnL) ? bestAssetPnL : 0,
      maxDD,
      maxDDPct,
      minDD,
      minDDPct,
      yieldPerDay,
      yieldPctPerDay,
      spanDays,
      curve,
    };
  }

  function drawEquityCurve(canvas, curve, startCap) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.clearRect(0, 0, W, H);
    const padL = 56, padR = 14, padT = 14, padB = 22;
    const pw = W - padL - padR, ph = H - padT - padB;

    const vals = curve.map((c) => c.eq);
    let mn = Math.min(startCap, ...vals);
    let mx = Math.max(startCap, ...vals);
    if (mx - mn < 1) { mn -= 50; mx += 50; }
    const pad = (mx - mn) * 0.14;
    mn -= pad; mx += pad;

    const X = (i) => padL + (curve.length <= 1 ? pw / 2 : (i / (curve.length - 1)) * pw);
    const Y = (v) => padT + ((mx - v) / (mx - mn)) * ph;

    // Grid & Y labels
    ctx.strokeStyle = 'rgba(148,179,224,0.1)';
    ctx.fillStyle = '#647590';
    ctx.font = '10px "JetBrains Mono", monospace';
    for (let k = 0; k <= 3; k++) {
      const y = padT + (ph * k) / 3;
      const v = mx - ((mx - mn) * k) / 3;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillText('$' + v.toFixed(0), 4, y + 3);
    }

    // Starting capital dashed baseline
    const y0 = Y(startCap);
    ctx.strokeStyle = 'rgba(245,185,66,0.45)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(padL, y0); ctx.lineTo(W - padR, y0); ctx.stroke();
    ctx.setLineDash([]);

    const lastEq = vals[vals.length - 1] ?? startCap;
    const up = lastEq >= startCap;
    const strokeCol = up ? '#22d3a6' : '#ff5450';

    // Area fill
    if (curve.length > 1) {
      const grad = ctx.createLinearGradient(0, padT, 0, H - padB);
      grad.addColorStop(0, up ? 'rgba(34,211,166,0.30)' : 'rgba(255,84,80,0.30)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      curve.forEach((pt, i) => (i === 0 ? ctx.moveTo(X(i), Y(pt.eq)) : ctx.lineTo(X(i), Y(pt.eq))));
      ctx.lineTo(X(curve.length - 1), H - padB);
      ctx.lineTo(X(0), H - padB);
      ctx.closePath();
      ctx.fill();

      // Line
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      curve.forEach((pt, i) => (i === 0 ? ctx.moveTo(X(i), Y(pt.eq)) : ctx.lineTo(X(i), Y(pt.eq))));
      ctx.stroke();
    }

    // Points
    curve.forEach((pt, i) => {
      ctx.fillStyle = pt.live ? '#f5b942' : strokeCol;
      ctx.beginPath(); ctx.arc(X(i), Y(pt.eq), i === curve.length - 1 ? 3.5 : 2, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = '#9fb0c9';
    ctx.fillText(`Equity Curve (${curve.length - 1} closed)`, padL + 4, H - 6);
  }

  function exportCSV(hist) {
    const header = ['ID', 'Symbol', 'Side', 'Units', 'Entry', 'Exit', 'SL', 'TP', 'RRR', 'PnL', 'Reason', 'OpenedAt', 'ClosedAt'];
    const rows = hist.map((h) => [
      h.id || '', h.sym, h.side > 0 ? 'LONG' : 'SHORT', h.units || '',
      h.entry, h.exit, h.sl || '', h.tp || '',
      h.rrr != null ? h.rrr.toFixed(2) : '', Number(h.pl || 0).toFixed(2),
      h.reason || 'MANUAL',
      h.openedAt ? new Date(h.openedAt).toISOString() : '',
      h.closedAt ? new Date(h.closedAt).toISOString() : '',
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `FXWINNERS-backtest-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  global.FXWBacktest = {
    calcRRR,
    formatRRR,
    computeMetrics,
    drawEquityCurve,
    exportCSV,
  };
})(window);
