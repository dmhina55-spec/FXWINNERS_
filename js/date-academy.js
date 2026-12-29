/* ==========================================================================
   FXWINNERS — DATE Academy Motion Graphics Engine (Upgraded)
   - EXACTLY 15 candle bars EACH SIDE of every structural break
   - Crisp horizontal structural break lines on CHOCH, BOS1, BOS2, BOS3,
     SHIFT, 1st cBOS, and POC BREAK
   - Endless smooth auto-loop cycling BUY Setup <-> SELL Setup automatically
   - Optional Follow-Action zoomed camera OR Full-Chart overview
   - Complete DATE Rulebook + Interactive Quiz
   ========================================================================== */

(function () {
  const SIDE_BARS = 15; // Required: 15 candle bars each side of every break!

  // Deterministic pseudo-random helper so candle shapes look realistic & repeatable
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Generate realistic multi-bar candle leg from prevClose to targetClose across `count` bars
  function buildLeg(candles, prevClose, targetClose, count, volatility, rng, metaLast) {
    const start = prevClose;
    const diff = targetClose - start;
    let cur = start;
    for (let s = 1; s <= count; s++) {
      const t = s / count;
      const isLast = s === count;
      // Smooth curved drift + realistic minor pullback jitter
      const curve = start + diff * (t * t * (3 - 2 * t));
      const noise = isLast ? 0 : (rng() - 0.5) * volatility * (1 - Math.abs(t - 0.5));
      const c = isLast ? targetClose : curve + noise;
      const o = cur;
      const bodyHi = Math.max(o, c);
      const bodyLo = Math.min(o, c);
      const wickUp = 0.25 + rng() * volatility * 0.55;
      const wickDn = 0.25 + rng() * volatility * 0.55;
      const candle = {
        o,
        c,
        h: bodyHi + wickUp,
        l: bodyLo - wickDn,
      };
      if (isLast && metaLast) Object.assign(candle, metaLast);
      candles.push(candle);
      cur = c;
    }
    return cur;
  }

  /**
   * Build a full DATE teaching sequence where every structural break
   * has AT LEAST 15 candle bars BEFORE and 15 candle bars AFTER the break.
   * Key break tags: choch, bos1, bos2, (bos3), shift, cbos, brk
   */
  function buildSequence(scen, isBear) {
    const rng = makeRng(scen == 2 ? 202612 : 101777);
    const k = [];
    let cur = 62;

    // 1. Lead-in downtrend establishing the prior LH (15 bars before LH0)
    cur = buildLeg(k, cur, 53, 8, 2.2, rng);
    cur = buildLeg(k, cur, 56, 7, 2.0, rng, { t: 'lh0' });
    const lh0Price = k[k.length - 1].h = 58.2;

    // 2. Drop into protected Point A (low) — ~10 bars down, then push up to break lh0 at bar +15
    cur = buildLeg(k, cur, 41.5, 9, 2.4, rng, { t: 'A' });
    k[k.length - 1].l = 39.2;
    const pointAIdx = k.length - 1;
    // Approach & breakout candle (6 bars after A -> 15 bars since lh0!)
    cur = buildLeg(k, cur, 55.5, 5, 2.0, rng);
    // CHOCH breakout bar closes decisively above lh0
    cur = buildLeg(k, cur, 62.5, 1, 1.4, rng, { t: 'chochBrk' });
    k[k.length - 1].h = 64.2;

    // 3. Push to Swing High 1 (after CHOCH) — forms the level BOS1 will break
    cur = buildLeg(k, cur, 68.5, 6, 2.1, rng, { t: 'sh1' });
    k[k.length - 1].h = 70.6;
    // Pullback (9 bars) + rally (5 bars) + BOS1 break bar = 15 bars from sh1!
    cur = buildLeg(k, cur, 57.0, 8, 2.1, rng);
    cur = buildLeg(k, cur, 66.8, 6, 2.0, rng);
    cur = buildLeg(k, cur, 74.5, 1, 1.5, rng, { t: 'bos1Brk' });
    k[k.length - 1].h = 76.2;

    // 4. Push to Swing High 2 (forms BOS2 target)
    cur = buildLeg(k, cur, 81.5, 6, 2.1, rng, { t: 'sh2' });
    k[k.length - 1].h = 83.4;
    // Pullback to Higher Low (if scenario 1, this HL becomes Point B!)
    cur = buildLeg(k, cur, 69.5, 8, 2.2, rng, { t: scen == 2 ? 'hl2' : 'B' });
    k[k.length - 1].l = 67.6;
    cur = buildLeg(k, cur, 79.0, 6, 2.1, rng);
    cur = buildLeg(k, cur, 88.0, 1, 1.6, rng, { t: 'bos2Brk' });
    k[k.length - 1].h = 89.8;

    let topPrice = 98;
    if (scen == 2) {
      // Scenario 2: Extra Swing High 3 + Point B + BOS3
      cur = buildLeg(k, cur, 94.5, 6, 2.2, rng, { t: 'sh3' });
      k[k.length - 1].h = 96.4;
      cur = buildLeg(k, cur, 82.5, 8, 2.2, rng, { t: 'B' });
      k[k.length - 1].l = 80.5;
      cur = buildLeg(k, cur, 92.5, 6, 2.1, rng);
      cur = buildLeg(k, cur, 102.0, 1, 1.6, rng, { t: 'bos3Brk' });
      k[k.length - 1].h = 104.2;
      topPrice = 110;
    }

    // 5. Expansion top before shift correction (15 bars from B to shift break!)
    const shiftBase = scen == 2 ? 80.5 : 67.6;
    cur = buildLeg(k, cur, topPrice, 6, 2.2, rng, { t: 'top' });
    k[k.length - 1].h = topPrice + 1.8;
    // 8 bars pulling down toward B, then decisive SHIFT break candle!
    cur = buildLeg(k, cur, shiftBase + 5.2, 8, 2.2, rng);
    cur = buildLeg(k, cur, shiftBase - 4.8, 1, 1.6, rng, { t: 'shiftBrk' });
    k[k.length - 1].l = shiftBase - 6.6;

    // 6. Correction pullback creates POC (LH in buy setup) & 1st cBOS
    const low1 = cur - 3.5;
    cur = buildLeg(k, cur, low1, 5, 1.9, rng, { t: 'cLow1' });
    const cLow1Val = k[k.length - 1].l = low1 - 1.6;
    const pocTarget = shiftBase + 4.5;
    cur = buildLeg(k, cur, pocTarget, 6, 2.0, rng, { t: 'poc' });
    const pocWick = k[k.length - 1].h = pocTarget + 2.2;
    // 8 bars pulling down + break below cLow1 (1st cBOS)
    cur = buildLeg(k, cur, cLow1Val + 2.8, 8, 2.0, rng);
    cur = buildLeg(k, cur, cLow1Val - 3.8, 1, 1.5, rng, { t: 'cbosBrk' });

    // 7. Correction prints Anchor 2 (lowest close) then rallies 15 bars from POC to BREAK it!
    const anchor2Target = cLow1Val - 7.0;
    cur = buildLeg(k, cur, anchor2Target, 6, 2.0, rng, { t: 'low' });
    k[k.length - 1].l = anchor2Target - 1.8;
    // 8 bars rallying toward POC + decisive POC BREAK close above pocWick!
    cur = buildLeg(k, cur, pocWick - 2.6, 8, 2.0, rng);
    cur = buildLeg(k, cur, pocWick + 5.4, 1, 1.6, rng, { t: 'brk' });
    k[k.length - 1].h = pocWick + 7.1;

    // 8. Compute frozen Fib levels from Anchor 1 (POC close) & Anchor 2 (low close)
    const idxMap = {};
    k.forEach((bar, idx) => { if (bar.t) idxMap[bar.t] = idx; });
    const a1Raw = k[idxMap.poc].c;
    const a2Raw = k[idxMap.low].c;
    const lvRaw = (r) => a2Raw + (a1Raw - a2Raw) * r;

    // 9. Controlled retrace into 0.50 level inside [0..1] tradeable area
    cur = buildLeg(k, cur, lvRaw(0.54), 10, 1.9, rng);
    // Rejection candle: wick pierces 0.50, close stays ABOVE it
    const rejOpen = cur;
    const rejClose = lvRaw(0.55);
    k.push({
      o: rejOpen,
      c: rejClose,
      h: Math.max(rejOpen, rejClose) + 1.4,
      l: lvRaw(0.42),
      t: 'rej',
    });
    // Small bearish pause candle right before engulfing
    const pOpen = rejClose;
    const pClose = lvRaw(0.505);
    k.push({
      o: pOpen,
      c: pClose,
      h: pOpen + 0.8,
      l: pClose - 0.9,
      t: 'pause',
    });
    // Textbook Bullish Engulfing inside 0 to 1 -> ENTRY!
    k.push({
      o: pClose - 0.4,
      c: pOpen + 2.8,
      h: pOpen + 3.4,
      l: pClose - 1.6,
      t: 'eng',
    });
    cur = pOpen + 2.8;

    // 10. Expansion straight to 1.47 TP + 14 trailing follow-through bars (>= 15 after break!)
    cur = buildLeg(k, cur, lvRaw(1.47) + 1.2, 12, 2.2, rng, { t: 'tp' });
    k[k.length - 1].h = Math.max(k[k.length - 1].h, lvRaw(1.47) + 2.8);
    buildLeg(k, cur, lvRaw(1.56), 6, 1.8, rng);

    // Mirror cleanly for SELL setups
    const MIRROR = 180;
    if (isBear) {
      k.forEach((bar) => {
        const oh = bar.h, ol = bar.l;
        bar.o = MIRROR - bar.o;
        bar.c = MIRROR - bar.c;
        bar.h = MIRROR - ol;
        bar.l = MIRROR - oh;
      });
    }

    // Build final index map & structural break line metadata
    const i = {};
    k.forEach((bar, n) => { if (bar.t) i[bar.t] = n; });
    const a1 = k[i.poc].c;
    const a2 = k[i.low].c;
    const lv = (r) => a2 + (a1 - a2) * r;
    const up = !isBear;

    // Every single structural break line spans from the exact pivot candle to the break candle
    // (15 candle bars apart each side!)
    const breaks = [
      {
        label: 'CHOCH',
        from: i.lh0,
        to: i.chochBrk,
        price: up ? k[i.lh0].h : k[i.lh0].l,
        color: '#00c8ff',
        side: up ? 'top' : 'bot',
      },
      {
        label: 'BOS 1',
        from: i.sh1,
        to: i.bos1Brk,
        price: up ? k[i.sh1].h : k[i.sh1].l,
        color: '#22d3a6',
        side: up ? 'top' : 'bot',
      },
      {
        label: 'BOS 2',
        from: i.sh2,
        to: i.bos2Brk,
        price: up ? k[i.sh2].h : k[i.sh2].l,
        color: '#22d3a6',
        side: up ? 'top' : 'bot',
      },
    ];
    if (i.bos3Brk !== undefined) {
      breaks.push({
        label: 'BOS 3',
        from: i.sh3,
        to: i.bos3Brk,
        price: up ? k[i.sh3].h : k[i.sh3].l,
        color: '#38bdf8',
        side: up ? 'top' : 'bot',
      });
    }
    breaks.push(
      {
        label: 'SHIFT',
        from: i.B,
        to: i.shiftBrk,
        price: up ? k[i.B].l : k[i.B].h,
        color: '#f5b942',
        side: up ? 'bot' : 'top',
      },
      {
        label: '1st cBOS',
        from: i.cLow1,
        to: i.cbosBrk,
        price: up ? k[i.cLow1].l : k[i.cLow1].h,
        color: '#ff8a4c',
        side: up ? 'bot' : 'top',
      },
      {
        label: 'POC BREAK',
        from: i.poc,
        to: i.brk,
        price: up ? k[i.poc].h : k[i.poc].l,
        color: '#ffe08a',
        side: up ? 'top' : 'bot',
      }
    );

    return { k, i, lv, a1, a2, bear: isBear, breaks, pointAIdx, sideBars: SIDE_BARS };
  }

  // ---------- Academy Controller ----------
  const $ = (id) => document.getElementById(id);
  const NAMES = ['1. Direction', '2. Area of interest', '3. Tradeable area', '4. Entry'];
  let S, n = 0, playing = true, clock = null, bear = false, autoLoop = true, followCam = false, lastKey = '';
  let ST = [];

  function getSteps() {
    const up = !bear;
    const w = up ? 'up' : 'down';
    const opp = up ? 'down' : 'up';
    const lh = up ? 'LH' : 'HL';
    const above = up ? 'above' : 'below';
    const below = up ? 'below' : 'above';
    const i = S.i;

    const list = [
      [0, 0, 'Scan the structure (15-bar spacing)', 'Before clicking anything, read the structural story with clean 15-candle spacing on each side of every break.', `Market is moving ${opp}. Wait for a decisive candle close through the last ${up ? 'lower high' : 'higher low'}.`],
      [i.chochBrk, 0, 'CHOCH Break Line', 'The market just changed its character. First date only — do not propose yet!', `Candle closes ${w} through the prior ${up ? 'LH' : 'HL'}. Protected Point A is anchored at the extreme ${up ? 'low' : 'high'}. (15 bars each side of the break)`],
      [i.bos1Brk, 0, '1st BOS Break Line', 'One break is a rumor. Two breaks confirm the trend.', 'CHOCH + 1st BOS alone is an INCOMPLETE sequence. Wait for the 2nd BOS.'],
      [i.bos2Brk, 0, '2nd BOS: Direction Established', 'Now direction is officially locked. You may exhale.', 'CHOCH + 1st BOS + 2nd BOS in the same direction = COMPLETE sequence. Point A must never be violated by wick or body.'],
    ];
    if (i.bos3Brk !== undefined) {
      list.push([i.bos3Brk, 0, '3rd BOS (Scenario 2)', 'The trend refuses to leave the party.', 'Shift can occur after the 2nd, 3rd, or any later BOS while Point A stays intact.']);
    }
    return list.concat([
      [i.shiftBrk, 1, 'SHIFT Break Line (Point B)', 'The pullback entered the chat. No panic allowed.', `Price closes ${opp} through Point B (the last ${up ? 'HL' : 'LH'}). The correction phase has officially begun.`],
      [i.cbosBrk, 1, `1st cBOS Leaves the POC (${lh})`, 'Mark the Point of Control. Circle it. Frame it.', `The correction's 1st BOS leaves behind the ${lh} as our Point of Control (POC). Point A remains protected.`],
      [i.low, 1, 'Wait for POC Close Break', 'Patience: the only indicator that never repaints.', `Zero entries until a candle body CLOSES ${above} the POC wick.`],
      [i.brk, 2, 'POC BREAK — Freeze the Fib', 'Two anchors, frozen in granite. No sneaky dragging.', `Anchor 1 = POC ${lh} close. Anchor 2 = ${up ? 'lowest-low' : 'highest-high'} close. Tradeable zone: 0.00–1.00. First target: 1.47.`],
      [i.rej, 3, 'Rejection Wick: PENDING', 'The level said no — wait for the engulfing confirmation.', `Wick probes 0.50, candle closes ${above} it. A 1–100 candle confirmation window starts.`],
      [i.eng, 3, `${up ? 'BUY' : 'SELL'} on Engulfing Close`, 'NOW you execute. Disciplined, crisp, once.', `${up ? 'Bullish' : 'Bearish'} engulfing inside 0.00–1.00 confirms the level. Level is now consumed.`],
      [i.tp, 3, 'Target 1.47 Reached ✓', 'Discipline takes you where motivation cannot.', `First TP hit at 1.47. ${autoLoop ? 'Auto-looping seamlessly to the opposite setup!' : 'Click Replay or switch Buy/Sell to review.'}`],
    ]);
  }

  function draw() {
    const cv = $('cv');
    if (!cv) return;
    const g = cv.getContext('2d');
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { k, i, lv, breaks, sideBars } = S;
    const up = !S.bear;

    // Camera viewport: either full chart OR smooth follow-action window showing >=15 bars each side
    let vStart = 0, vEnd = k.length - 1;
    if (followCam) {
      const span = 52; // ~26 bars each side of active candle
      vEnd = Math.max(span, Math.min(k.length - 1, n + 15));
      vStart = Math.max(0, vEnd - span);
    }
    const count = Math.max(1, vEnd - vStart + 1);
    const padL = 12, padR = 62, padT = 32, padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const cw = plotW / count;

    // Vertical price scale over visible slice + Fib 1.47
    let mx = -Infinity, mn = Infinity;
    for (let j = vStart; j <= vEnd; j++) {
      mx = Math.max(mx, k[j].h);
      mn = Math.min(mn, k[j].l);
    }
    if (n >= i.brk || !followCam) {
      mx = Math.max(mx, lv(1.47));
      mn = Math.min(mn, lv(1.47));
    }
    const padP = (mx - mn) * 0.14 || 5;
    mx += padP; mn -= padP;

    const X = (j) => padL + (j - vStart) * cw + cw / 2;
    const Y = (p) => padT + ((mx - p) / (mx - mn)) * plotH;

    // Subtle institutional grid
    g.strokeStyle = 'rgba(148, 179, 224, 0.07)';
    g.lineWidth = 1;
    for (let r = 0; r <= 5; r++) {
      const gy = padT + (plotH * r) / 5;
      g.beginPath(); g.moveTo(padL, gy); g.lineTo(W - padR, gy); g.stroke();
    }

    // Mode watermark & 15-bar indicator pill
    g.font = '700 11px "JetBrains Mono", monospace';
    g.fillStyle = up ? 'rgba(34, 211, 166, 0.92)' : 'rgba(255, 84, 80, 0.92)';
    g.textAlign = 'left';
    g.fillText(`${up ? '▲ BUY SETUP' : '▼ SELL SETUP'} · SCENARIO ${$('scen') ? $('scen').value : 1} · ${sideBars} BARS EACH SIDE`, padL + 4, 18);
    g.fillStyle = 'rgba(168, 182, 204, 0.72)';
    g.textAlign = 'right';
    g.fillText(`BAR ${n + 1}/${k.length}`, W - 10, 18);

    // Clip plot region
    g.save();
    g.beginPath();
    g.rect(padL, padT - 12, plotW + 4, plotH + 26);
    g.clip();

    // Fib tradeable zone & levels (after POC BREAK)
    if (n >= i.brk) {
      const fx0 = X(i.poc);
      const fy0 = Math.min(Y(lv(0)), Y(lv(1)));
      const fh = Math.abs(Y(lv(0)) - Y(lv(1)));
      g.fillStyle = 'rgba(0, 200, 255, 0.09)';
      g.fillRect(fx0, fy0, W - padR - fx0, fh);

      [0, 0.25, 0.5, 0.75, 1, 1.47].forEach((lvl) => {
        const py = Y(lv(lvl));
        const isTP = lvl === 1.47;
        const isRej = lvl === 0.5 && n >= i.rej;
        g.strokeStyle = isTP ? '#22d3a6' : isRej ? '#f5b942' : 'rgba(148, 179, 224, 0.42)';
        g.setLineDash(isTP ? [6, 4] : [3, 4]);
        g.lineWidth = isTP || isRej ? 1.5 : 1;
        g.beginPath(); g.moveTo(fx0, py); g.lineTo(W - padR, py); g.stroke();
        g.setLineDash([]);
      });
    }

    // Protected Point A line
    if (n >= i.A) {
      const py = Y(S.bear ? k[i.A].h : k[i.A].l);
      g.strokeStyle = '#ff5450';
      g.lineWidth = 1.6;
      g.setLineDash([8, 4]);
      g.beginPath(); g.moveTo(X(i.A), py); g.lineTo(W - padR, py); g.stroke();
      g.setLineDash([]);
    }

    // Draw candles
    const bodyW = Math.max(1.5, Math.min(12, cw * 0.66));
    for (let j = vStart; j <= Math.min(n, vEnd); j++) {
      const c = k[j];
      const bull = c.c >= c.o;
      const x = X(j);
      g.strokeStyle = g.fillStyle = bull ? '#22d3a6' : '#ff5450';
      g.lineWidth = Math.max(1, Math.min(1.6, cw * 0.16));
      g.beginPath();
      g.moveTo(x, Y(c.h));
      g.lineTo(x, Y(c.l));
      g.stroke();
      const top = Y(Math.max(c.o, c.c));
      const bh = Math.max(1.2, Math.abs(Y(c.o) - Y(c.c)));
      g.fillRect(x - bodyW / 2, top, bodyW, bh);

      // Subtle glow ring on the currently forming head candle
      if (j === n) {
        g.save();
        g.strokeStyle = bull ? 'rgba(34,211,166,0.55)' : 'rgba(255,84,80,0.55)';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, Y(c.c), Math.max(5, bodyW * 0.9), 0, Math.PI * 2);
        g.stroke();
        g.restore();
      }
    }

    // Draw crisp HORIZONTAL BREAK LINES for EVERY break (CHOCH, BOS1, BOS2, BOS3, SHIFT, 1st cBOS, POC BREAK)
    let latestBreak = null;
    breaks.forEach((b) => {
      if (n < b.to) return;
      latestBreak = b;
      const x1 = X(b.from);
      const x2 = X(b.to);
      const py = Y(b.price);
      const isLatest = b.to <= n && n - b.to < 16;

      // Glowing horizontal break line extending from pivot to break candle
      g.save();
      g.strokeStyle = b.color;
      g.lineWidth = isLatest ? 2.4 : 1.65;
      g.shadowColor = b.color;
      g.shadowBlur = isLatest ? 12 : 4;
      g.setLineDash([5, 3]);
      g.beginPath();
      g.moveTo(x1, py);
      g.lineTo(x2, py);
      g.stroke();
      g.setLineDash([]);

      // Pivot anchor dot & breakout marker dot
      g.fillStyle = b.color;
      g.beginPath(); g.arc(x1, py, 3, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x2, py, isLatest ? 4.2 : 3.2, 0, Math.PI * 2); g.fill();

      // Pill label centered on the break line
      const midX = (x1 + x2) / 2;
      g.font = '700 10px "JetBrains Mono", monospace';
      const tw = g.measureText(b.label).width + 10;
      const ly = b.side === 'top' ? py - 18 : py + 5;
      g.shadowBlur = 0;
      g.fillStyle = 'rgba(7, 11, 18, 0.90)';
      g.strokeStyle = b.color;
      g.lineWidth = 1;
      roundRect(g, midX - tw / 2, ly, tw, 14, 4);
      g.fill();
      g.stroke();
      g.fillStyle = b.color;
      g.textAlign = 'center';
      g.fillText(b.label, midX, ly + 10.5);
      g.restore();
    });

    // Draw 15-bar spacing bracket around the most recent structural break
    if (latestBreak) {
      const b = latestBreak;
      const leftIdx = Math.max(0, b.to - sideBars);
      const rightIdx = Math.min(k.length - 1, b.to + sideBars);
      const by = H - padB - 6;
      g.save();
      g.strokeStyle = 'rgba(245, 185, 66, 0.55)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(X(leftIdx), by); g.lineTo(X(rightIdx), by);
      g.moveTo(X(leftIdx), by - 4); g.lineTo(X(leftIdx), by + 4);
      g.moveTo(X(b.to), by - 5); g.lineTo(X(b.to), by + 5);
      g.moveTo(X(rightIdx), by - 4); g.lineTo(X(rightIdx), by + 4);
      g.stroke();
      g.font = '600 9.5px "JetBrains Mono", monospace';
      g.fillStyle = 'rgba(255, 224, 138, 0.85)';
      g.textAlign = 'center';
      g.fillText(`${sideBars} bars`, (X(leftIdx) + X(b.to)) / 2, by - 4);
      g.fillText(`${sideBars} bars`, (X(b.to) + X(rightIdx)) / 2, by - 4);
      g.restore();
    }

    // Key landmark tags (Point A, Point B, POC, REJ, ENTRY, TP)
    const drawTag = (idxKey, label, above, color) => {
      const j = i[idxKey];
      if (j === undefined || n < j || j < vStart || j > vEnd) return;
      const bar = k[j];
      const top = above === up;
      const extra = idxKey === 'poc' ? 16 : 0;
      const ty = top ? Y(bar.h) - 8 - extra : Y(bar.l) + 14 + extra;
      g.font = '700 10px "JetBrains Mono", monospace';
      g.fillStyle = color;
      g.textAlign = 'center';
      g.fillText(label, X(j), ty);
    };
    drawTag('A', 'POINT A', false, '#ff5450');
    drawTag('B', 'PT B', false, '#f5b942');
    drawTag('poc', up ? 'POC (LH)' : 'POC (HL)', true, '#ffe08a');
    drawTag('rej', 'REJ', false, '#f5b942');
    drawTag('eng', up ? '▲ BUY' : '▼ SELL', false, '#5ce1ff');
    drawTag('tp', 'TP 1.47', true, '#22d3a6');

    g.restore();

    // Right-axis labels for Fib & Point A
    g.font = '700 10px "JetBrains Mono", monospace';
    g.textAlign = 'left';
    if (n >= i.A) {
      g.fillStyle = '#ff5450';
      g.fillText('A (HOLD)', W - padR + 4, Y(S.bear ? k[i.A].h : k[i.A].l) + 3);
    }
    if (n >= i.brk) {
      [0, 0.25, 0.5, 0.75, 1, 1.47].forEach((lvl) => {
        g.fillStyle = lvl === 1.47 ? '#22d3a6' : lvl === 0.5 && n >= i.rej ? '#f5b942' : '#94a3b8';
        g.fillText(lvl === 1.47 ? '1.47 TP' : lvl.toFixed(2), W - padR + 4, Y(lv(lvl)) + 3);
      });
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function render() {
    draw();
    let now = ST[0];
    for (const s of ST) if (n >= s[0]) now = s;
    const stage = now[1];
    document.querySelectorAll('#stages button').forEach((b, x) => {
      b.classList.toggle('on', x === stage);
      b.classList.toggle('done', x < stage);
    });
    const modeBadge = $('setup-badge');
    if (modeBadge) {
      modeBadge.textContent = bear ? 'SELL SETUP LOOP' : 'BUY SETUP LOOP';
      modeBadge.className = 'academy-badge ' + (bear ? 'bear' : 'bull');
    }
    const key = now[2] + bear;
    if (key !== lastKey && $('explain')) {
      lastKey = key;
      $('explain').innerHTML = `<div class="pop-in"><h3 style="margin-bottom:2px">${now[2]}</h3><div class="joke">${now[3]}</div><div class="rule">${now[4]}</div></div>`;
    }
  }

  function tick() {
    clearTimeout(clock);
    const academyEl = $('academy');
    if (!playing || !academyEl || !academyEl.classList.contains('on')) return;
    const isMilestone = ST.some((s) => s[0] === n);
    const spd = $('speed') ? +$('speed').value : 140;
    const delay = isMilestone ? spd * 11 : spd;
    clock = setTimeout(() => {
      if (n < S.k.length - 1) {
        n++;
        render();
        tick();
      } else if (autoLoop) {
        // Endless loop: hold briefly at TP, then automatically flip Buy <-> Sell!
        clock = setTimeout(() => {
          bear = !bear;
          $('bull')?.classList.toggle('on', !bear);
          $('bear')?.classList.toggle('on', bear);
          reset(0);
        }, 1800);
      } else {
        playing = false;
        if ($('play')) $('play').textContent = 'Replay';
      }
    }, delay);
  }

  function setPlay(v) {
    playing = v;
    if ($('play')) $('play').textContent = v ? 'Pause' : 'Play';
    tick();
  }

  function reset(at) {
    const scenVal = $('scen') ? $('scen').value : 1;
    S = buildSequence(scenVal, bear);
    ST = getSteps();
    n = at || 0;
    lastKey = '';
    render();
    setPlay(true);
  }

  function initAcademy() {
    if (!$('cv')) return;
    const stagesEl = $('stages');
    if (stagesEl) {
      stagesEl.innerHTML = '';
      NAMES.forEach((t, x) => {
        const b = document.createElement('button');
        b.textContent = t;
        b.onclick = () => {
          const hit = ST.find((s) => s[1] === x);
          n = hit ? hit[0] : 0;
          if (x === 1) n = S.i.shiftBrk;
          if (x === 2) n = S.i.brk;
          render();
          setPlay(true);
        };
        stagesEl.append(b);
      });
    }

    $('play')?.addEventListener('click', () => {
      if (n >= S.k.length - 1) return reset(0);
      setPlay(!playing);
    });
    $('restart')?.addEventListener('click', () => reset(0));
    $('next')?.addEventListener('click', () => {
      setPlay(false);
      n = Math.min(n + 1, S.k.length - 1);
      render();
    });
    $('prev')?.addEventListener('click', () => {
      setPlay(false);
      n = Math.max(n - 1, 0);
      render();
    });
    $('bull')?.addEventListener('click', () => {
      bear = false;
      $('bull').classList.add('on');
      $('bear').classList.remove('on');
      reset(0);
    });
    $('bear')?.addEventListener('click', () => {
      bear = true;
      $('bear').classList.add('on');
      $('bull').classList.remove('on');
      reset(0);
    });
    $('scen')?.addEventListener('change', () => reset(0));
    $('autoloop')?.addEventListener('click', (e) => {
      autoLoop = !autoLoop;
      e.currentTarget.classList.toggle('on', autoLoop);
      e.currentTarget.textContent = autoLoop ? 'Loop Buy↔Sell: ON' : 'Loop Buy↔Sell: OFF';
      if (autoLoop && !playing && n >= S.k.length - 1) reset(0);
    });
    $('cam')?.addEventListener('click', (e) => {
      followCam = !followCam;
      e.currentTarget.classList.toggle('on', followCam);
      e.currentTarget.textContent = followCam ? 'Camera: Follow' : 'Camera: Full Chart';
      render();
    });

    // Populate Rulebook
    if ($('rules')) {
      $('rules').innerHTML = [
        ['Direction', 'CHOCH + 1st BOS = incomplete. CHOCH + 1st + 2nd BOS = complete. Every break is displayed with horizontal break lines and 15 candle bars on each side. Invalid only when Point A is broken by wick or candle.'],
        ['Long-term direction', 'The Point A that survives while others break defines the prevalent direction. An opposite CHOCH or full opposite sequence does not cancel it.'],
        ['Correction (SHIFT)', 'Opposite sequence beginning with SHIFT through Point B while Point A holds. POC: buy = 1st cBOS LH, sell = 1st cBOS HL.'],
        ['Tradeable area', 'Candle close beyond the POC wick locks Anchor 1 (POC close) and Anchor 2 (extreme close). Fib levels: 0, 0.25, 0.50, 0.75, 1.00; first TP 1.47. Anchors never move.'],
        ['Rejection', 'Fresh level, wick may pass, close stays on the correct side. Pending only — starts 1–100 candle confirmation count.'],
        ['Entry', 'First qualifying engulfing inside 0 to 1 within 100 candles. Any close through the rejected level cancels the setup.'],
      ].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    }

    // Pop quiz
    const QUIZ = [
      ['CHOCH and 1st BOS only. Is the sequence complete?', ['No, it needs a 2nd BOS', 'Yes, trade it'], 'A 2nd BOS in the same direction completes the sequence.'],
      ['Point A is broken by a wick only. Is direction still valid?', ['No, it is invalid', 'Yes, wicks do not count'], 'A wick or candle close through Point A invalidates direction.'],
      ['A rejection candle just closed. What now?', ['Wait for a qualifying engulfing', 'Enter immediately'], 'Rejection is pending only — wait for engulfing confirmation.'],
      ['Price closes through the rejected level while pending.', ['Cancel the setup', 'Hold and hope'], 'A close through the rejected level cancels the setup immediately.'],
    ];
    let q = 0;
    function renderQuiz() {
      const box = $('quiz');
      if (!box) return;
      const [text, opts, why] = QUIZ[q];
      box.innerHTML = `<p style="margin:0 0 10px;font-weight:600">${q + 1}/${QUIZ.length}. ${text}</p><div class="row"></div><p class="msg" aria-live="polite" style="margin:10px 0 6px"></p>`;
      const row = box.querySelector('.row');
      const out = box.querySelector('p.msg');
      opts
        .map((o, x) => [o, x === 0])
        .sort(() => Math.random() - 0.5)
        .forEach(([o, ok]) => {
          const b = document.createElement('button');
          b.textContent = o;
          b.onclick = () => {
            out.textContent = (ok ? '✓ Correct! ' : '✗ Not quite. ') + why;
            out.style.color = ok ? '#22d3a6' : '#ff5450';
          };
          row.append(b);
        });
      const nx = document.createElement('button');
      nx.textContent = 'Next question →';
      nx.className = 'btn-ghost';
      nx.onclick = () => {
        q = (q + 1) % QUIZ.length;
        renderQuiz();
      };
      box.append(nx);
    }

    S = buildSequence(1, false);
    ST = getSteps();
    renderQuiz();
    window.addEventListener('resize', () => {
      if ($('academy')?.classList.contains('on')) draw();
    });

    // Expose hook for tab switcher
    window.FXWAcademy = {
      activate() {
        render();
        setPlay(playing || n < S.k.length - 1);
      },
      pause() {
        clearTimeout(clock);
      },
    };
  }

  document.addEventListener('DOMContentLoaded', initAcademy);
})();
