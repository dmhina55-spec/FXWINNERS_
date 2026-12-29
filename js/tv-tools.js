/* ==========================================================================
   FXWINNERS — Complete TradingView Drawing Toolkit (60+ Tools)
   - Crisp inline SVG icons (icon-only display on Favorites bar!)
   - All 7 official TradingView categories
   - Interactive canvas renderer for every tool type (lines, channels,
     pitchforks, Fib & Gann, harmonics, Elliott waves, Long/Short Position
     with live RRR, measurements, brushes, shapes, text & annotations)
   - Accurate hit-testing for Eraser, Move & Handle Dragging
   ========================================================================== */

(function (global) {
  const TOOL_CATEGORIES = [
    {
      id: 'cursors',
      name: 'Cursors & Selection',
      tools: [
        { id: 'cursor', name: 'Crosshair / Pan', clicks: 0, icon: '<line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/><circle cx="12" cy="12" r="2"/>' },
        { id: 'dot', name: 'Dot Cursor', clicks: 0, icon: '<circle cx="12" cy="12" r="3.5" fill="currentColor"/>' },
        { id: 'erase', name: 'Eraser', clicks: 0, icon: '<path d="M20 20H7L3 16c-.8-.8-.8-2 0-2.8L13.2 3c.8-.8 2-.8 2.8 0l5 5c.8.8.8 2 0 2.8L11.5 20"/><path d="M7 12l5 5"/>' },
      ],
    },
    {
      id: 'lines',
      name: 'Trend Line Tools',
      tools: [
        { id: 'trend', name: 'Trend Line', clicks: 2, icon: '<line x1="4" y1="19" x2="20" y2="5"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="5" r="2"/>' },
        { id: 'ray', name: 'Ray', clicks: 2, icon: '<line x1="4" y1="18" x2="21" y2="4"/><circle cx="5" cy="17" r="2"/><circle cx="12" cy="11.5" r="1.6"/>' },
        { id: 'info_line', name: 'Info Line', clicks: 2, icon: '<line x1="4" y1="19" x2="20" y2="5"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="5" r="2"/><rect x="12" y="13" width="8" height="6" rx="1"/>' },
        { id: 'ext_line', name: 'Extended Line', clicks: 2, icon: '<line x1="2" y1="20" x2="22" y2="4"/><circle cx="8" cy="15.2" r="1.8"/><circle cx="16" cy="8.8" r="1.8"/>' },
        { id: 'trend_angle', name: 'Trend Angle', clicks: 2, icon: '<line x1="4" y1="19" x2="20" y2="19"/><line x1="4" y1="19" x2="18" y2="6"/><path d="M10 19a6 6 0 0 0-2.5-4.8"/>' },
        { id: 'hline', name: 'Horizontal Line', clicks: 1, icon: '<line x1="2" y1="12" x2="22" y2="12"/><circle cx="12" cy="12" r="2.2"/>' },
        { id: 'hray', name: 'Horizontal Ray', clicks: 1, icon: '<line x1="6" y1="12" x2="22" y2="12"/><circle cx="6" cy="12" r="2.2"/>' },
        { id: 'vline', name: 'Vertical Line', clicks: 1, icon: '<line x1="12" y1="2" x2="12" y2="22"/><circle cx="12" cy="12" r="2.2"/>' },
        { id: 'crossline', name: 'Cross Line', clicks: 1, icon: '<line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><circle cx="12" cy="12" r="2.2"/>' },
        { id: 'channel', name: 'Parallel Channel', clicks: 2, icon: '<line x1="3" y1="14" x2="19" y2="5"/><line x1="5" y1="19" x2="21" y2="10"/><line x1="4" y1="16.5" x2="20" y2="7.5" stroke-dasharray="2 2"/>' },
        { id: 'flat_channel', name: 'Flat Top/Bottom', clicks: 2, icon: '<line x1="3" y1="8" x2="21" y2="8"/><line x1="3" y1="19" x2="21" y2="12"/>' },
        { id: 'reg_trend', name: 'Regression Trend', clicks: 2, icon: '<line x1="3" y1="17" x2="21" y2="7"/><line x1="3" y1="13" x2="21" y2="3" stroke-dasharray="2 2"/><line x1="3" y1="21" x2="21" y2="11" stroke-dasharray="2 2"/>' },
        { id: 'pitchfork', name: 'Andrews Pitchfork', clicks: 2, icon: '<line x1="4" y1="20" x2="20" y2="4"/><line x1="6" y1="12" x2="16" y2="2"/><line x1="12" y1="18" x2="22" y2="8"/>' },
        { id: 'schiff_pf', name: 'Schiff Pitchfork', clicks: 2, icon: '<line x1="4" y1="16" x2="20" y2="4"/><line x1="7" y1="10" x2="17" y2="2"/><line x1="11" y1="20" x2="22" y2="11"/>' },
        { id: 'inside_pf', name: 'Inside Pitchfork', clicks: 2, icon: '<line x1="3" y1="19" x2="21" y2="5"/><line x1="7" y1="13" x2="19" y2="3"/><line x1="9" y1="21" x2="22" y2="11"/>' },
      ],
    },
    {
      id: 'fib',
      name: 'Fib & Gann Tools',
      tools: [
        { id: 'fib', name: 'Fib Retracement (DATE)', clicks: 2, icon: '<line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="3" y1="20" x2="21" y2="20"/><line x1="5" y1="20" x2="19" y2="5" stroke-dasharray="2 2"/>' },
        { id: 'fib_ext', name: 'Trend-Based Fib Ext', clicks: 2, icon: '<polyline points="3,18 9,8 14,13 21,3"/><line x1="11" y1="6" x2="21" y2="6" stroke-dasharray="2 2"/>' },
        { id: 'fib_channel', name: 'Fib Channel', clicks: 2, icon: '<line x1="3" y1="18" x2="19" y2="6"/><line x1="4" y1="21" x2="20" y2="9"/><line x1="2" y1="13" x2="18" y2="1"/>' },
        { id: 'fib_time', name: 'Fib Time Zone', clicks: 2, icon: '<line x1="4" y1="3" x2="4" y2="21"/><line x1="7" y1="3" x2="7" y2="21"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="20" y1="3" x2="20" y2="21"/>' },
        { id: 'fib_fan', name: 'Fib Speed Fan', clicks: 2, icon: '<line x1="3" y1="20" x2="21" y2="4"/><line x1="3" y1="20" x2="21" y2="10"/><line x1="3" y1="20" x2="21" y2="16"/><circle cx="3" cy="20" r="1.5"/>' },
        { id: 'fib_circles', name: 'Fib Circles', clicks: 2, icon: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="9"/>' },
        { id: 'fib_spiral', name: 'Fib Spiral', clicks: 2, icon: '<path d="M12 12c0-1 1-2 2-2s3 1 3 3-2 4-5 4-6-3-6-7 4-7 8-7"/>' },
        { id: 'fib_wedge', name: 'Fib Wedge', clicks: 2, icon: '<path d="M4 20 L20 6 M4 20 L21 17 M11 14a9 9 0 0 1 3 5"/>' },
        { id: 'gann_box', name: 'Gann Box', clicks: 2, icon: '<rect x="3" y="3" width="18" height="18"/><line x1="3" y1="21" x2="21" y2="3"/><line x1="3" y1="3" x2="21" y2="21"/><line x1="12" y1="3" x2="12" y2="21"/>' },
        { id: 'gann_square', name: 'Gann Square Fixed', clicks: 2, icon: '<rect x="4" y="4" width="16" height="16"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="12" y1="4" x2="12" y2="20"/><circle cx="12" cy="12" r="5"/>' },
        { id: 'gann_fan', name: 'Gann Fan', clicks: 2, icon: '<line x1="3" y1="21" x2="21" y2="3"/><line x1="3" y1="21" x2="12" y2="3"/><line x1="3" y1="21" x2="21" y2="12"/><line x1="3" y1="21" x2="21" y2="17"/>' },
      ],
    },
    {
      id: 'patterns',
      name: 'Patterns & Waves',
      tools: [
        { id: 'xabcd', name: 'XABCD Harmonic', clicks: 2, icon: '<polyline points="2,18 7,6 12,15 17,4 22,13"/><line x1="2" y1="18" x2="12" y2="15" stroke-dasharray="2 2"/>' },
        { id: 'cypher', name: 'Cypher Pattern', clicks: 2, icon: '<polyline points="2,16 7,8 12,14 17,3 22,18"/>' },
        { id: 'hs', name: 'Head & Shoulders', clicks: 2, icon: '<polyline points="2,17 6,11 9,16 12,5 15,16 18,11 22,17"/><line x1="2" y1="16" x2="22" y2="16" stroke-dasharray="2 2"/>' },
        { id: 'abcd', name: 'ABCD Pattern', clicks: 2, icon: '<polyline points="3,18 9,7 14,15 21,4"/>' },
        { id: 'triangle_pat', name: 'Triangle Pattern', clicks: 2, icon: '<polyline points="3,5 21,12 3,19 3,5"/><polyline points="3,16 8,9 13,14 19,12"/>' },
        { id: 'three_drives', name: 'Three Drives', clicks: 2, icon: '<polyline points="2,18 6,12 9,15 13,8 16,11 21,4"/>' },
        { id: 'elliott_imp', name: 'Elliott Wave (12345)', clicks: 2, icon: '<polyline points="2,18 6,11 9,15 14,5 17,11 22,3"/>' },
        { id: 'elliott_abc', name: 'Elliott Correction (ABC)', clicks: 2, icon: '<polyline points="3,6 9,16 14,10 21,19"/>' },
        { id: 'cyclic', name: 'Cyclic Lines', clicks: 2, icon: '<line x1="4" y1="4" x2="4" y2="20"/><line x1="10" y1="4" x2="10" y2="20"/><line x1="16" y1="4" x2="16" y2="20"/><line x1="22" y1="4" x2="22" y2="20"/>' },
        { id: 'time_cycles', name: 'Time Cycles', clicks: 2, icon: '<path d="M2 18a4 4 0 0 1 8 0a4 4 0 0 1 8 0a4 4 0 0 1 4-4"/>' },
      ],
    },
    {
      id: 'measure',
      name: 'Prediction & Measurement',
      tools: [
        { id: 'long_pos', name: 'Long Position (RRR)', clicks: 2, icon: '<rect x="4" y="4" width="16" height="9" fill="rgba(34,211,166,0.22)" stroke="#22d3a6"/><rect x="4" y="13" width="16" height="7" fill="rgba(255,84,80,0.22)" stroke="#ff5450"/>' },
        { id: 'short_pos', name: 'Short Position (RRR)', clicks: 2, icon: '<rect x="4" y="4" width="16" height="7" fill="rgba(255,84,80,0.22)" stroke="#ff5450"/><rect x="4" y="11" width="16" height="9" fill="rgba(34,211,166,0.22)" stroke="#22d3a6"/>' },
        { id: 'forecast', name: 'Forecast', clicks: 2, icon: '<line x1="3" y1="17" x2="19" y2="7"/><polyline points="14,6 20,6 19,12"/>' },
        { id: 'bars_pat', name: 'Bars Pattern', clicks: 2, icon: '<line x1="6" y1="8" x2="6" y2="18"/><line x1="12" y1="5" x2="12" y2="15"/><line x1="18" y1="9" x2="18" y2="19"/>' },
        { id: 'ghost', name: 'Ghost Feed', clicks: 2, icon: '<polyline points="3,16 7,12 11,14 15,8 21,5" stroke-dasharray="2 2"/>' },
        { id: 'date_range', name: 'Date Range', clicks: 2, icon: '<line x1="4" y1="12" x2="20" y2="12"/><polyline points="7,9 4,12 7,15"/><polyline points="17,9 20,12 17,15"/><line x1="4" y1="4" x2="4" y2="20"/><line x1="20" y1="4" x2="20" y2="20"/>' },
        { id: 'price_range', name: 'Price Range', clicks: 2, icon: '<line x1="12" y1="4" x2="12" y2="20"/><polyline points="9,7 12,4 15,7"/><polyline points="9,17 12,20 15,17"/><line x1="4" y1="4" x2="20" y2="4"/><line x1="4" y1="20" x2="20" y2="20"/>' },
        { id: 'date_price_range', name: 'Date & Price Range', clicks: 2, icon: '<rect x="4" y="4" width="16" height="16"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="4" y1="12" x2="20" y2="12"/>' },
      ],
    },
    {
      id: 'shapes',
      name: 'Geometric Shapes & Brushes',
      tools: [
        { id: 'brush', name: 'Brush', clicks: 1, freehand: true, icon: '<path d="M3 17c3-4 5-6 8-3s5 3 10-8"/>' },
        { id: 'highlighter', name: 'Highlighter', clicks: 1, freehand: true, icon: '<path d="M4 16l6-6 6 6-6 4-6-4z" stroke-width="2.2"/>' },
        { id: 'rect', name: 'Rectangle / Box', clicks: 2, icon: '<rect x="4" y="6" width="16" height="12" rx="1"/>' },
        { id: 'rot_rect', name: 'Rotated Rectangle', clicks: 2, icon: '<polygon points="4,13 13,4 20,11 11,20"/>' },
        { id: 'circle', name: 'Circle', clicks: 2, icon: '<circle cx="12" cy="12" r="8"/>' },
        { id: 'ellipse', name: 'Ellipse', clicks: 2, icon: '<ellipse cx="12" cy="12" rx="9" ry="5.5"/>' },
        { id: 'path', name: 'Path Arrows', clicks: 2, icon: '<polyline points="3,17 9,9 14,14 20,6"/><polyline points="16,6 20,6 20,10"/>' },
        { id: 'triangle', name: 'Triangle', clicks: 2, icon: '<polygon points="12,4 21,19 3,19"/>' },
        { id: 'arc', name: 'Arc', clicks: 2, icon: '<path d="M4 17a8 8 0 0 1 16 0"/>' },
        { id: 'curve', name: 'Curve', clicks: 2, icon: '<path d="M3 18Q12 2 21 14"/>' },
        { id: 'dbl_curve', name: 'Double Curve', clicks: 2, icon: '<path d="M3 16C8 4 16 20 21 8"/>' },
      ],
    },
    {
      id: 'annotations',
      name: 'Annotation & Text',
      tools: [
        { id: 'text', name: 'Text', clicks: 1, icon: '<polyline points="4,7 4,4 20,4 20,7"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="9" y1="20" x2="15" y2="20"/>' },
        { id: 'anchored_text', name: 'Anchored Text', clicks: 1, icon: '<path d="M6 5h12M12 5v10"/><circle cx="12" cy="19" r="2"/>' },
        { id: 'note', name: 'Note', clicks: 1, icon: '<path d="M5 3h14v13l-5 5H5z"/><line x1="14" y1="16" x2="19" y2="16"/>' },
        { id: 'price_note', name: 'Price Note', clicks: 1, icon: '<rect x="5" y="4" width="14" height="10" rx="2"/><line x1="12" y1="14" x2="12" y2="21"/>' },
        { id: 'callout', name: 'Callout', clicks: 2, icon: '<path d="M4 5h16v10h-9l-4 4v-4H4z"/>' },
        { id: 'price_label', name: 'Price Label', clicks: 1, icon: '<path d="M3 12l5-5h13v10H8z"/>' },
        { id: 'flag', name: 'Flag Mark', clicks: 1, icon: '<path d="M6 3v18M6 4h11l-2.5 4L17 12H6"/>' },
        { id: 'arrow_up', name: 'Arrow Mark Up', clicks: 1, icon: '<path d="M12 19V5M6 11l6-6 6 6"/>' },
        { id: 'arrow_dn', name: 'Arrow Mark Down', clicks: 1, icon: '<path d="M12 5v14M6 13l6 6 6-6"/>' },
        { id: 'arrow_line', name: 'Arrow Line', clicks: 2, icon: '<line x1="4" y1="20" x2="20" y2="4"/><polyline points="13,4 20,4 20,11"/>' },
      ],
    },
  ];

  const ALL_TOOLS = {};
  TOOL_CATEGORIES.forEach((cat) => {
    cat.tools.forEach((t) => {
      ALL_TOOLS[t.id] = Object.assign({ cat: cat.id }, t);
    });
  });

  function svgIcon(id) {
    const t = ALL_TOOLS[id] || ALL_TOOLS.cursor;
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg>`;
  }

  /* ---------- Canvas Renderer for ALL TradingView Drawings ---------- */
  function drawShape(g, d, m, dec, pw, ph) {
    const { X, Y, Ix } = m;
    const x1 = X(Ix(d.a.t)), y1 = Y(d.a.p);
    const x2 = X(Ix(d.b.t)), y2 = Y(d.b.p);
    const col = d.col || (d.k === 'long_pos' ? '#22d3a6' : d.k === 'short_pos' ? '#ff5450' : '#5ce1ff');

    g.save();
    g.strokeStyle = col;
    g.fillStyle = col;
    g.lineWidth = d.w || 1.6;
    g.font = '600 10.5px "JetBrains Mono", monospace';

    const drawArrowHead = (ax, ay, bx, by, sz = 9) => {
      const ang = Math.atan2(by - ay, bx - ax);
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(bx - sz * Math.cos(ang - 0.4), by - sz * Math.sin(ang - 0.4));
      g.lineTo(bx - sz * Math.cos(ang + 0.4), by - sz * Math.sin(ang + 0.4));
      g.closePath();
      g.fill();
    };

    const extendLine = (ax, ay, bx, by, both) => {
      const dx = bx - ax, dy = by - ay;
      if (Math.hypot(dx, dy) < 0.5) return;
      const scale = 4000 / Math.hypot(dx, dy);
      g.beginPath();
      g.moveTo(both ? ax - dx * scale : ax, both ? ay - dy * scale : ay);
      g.lineTo(bx + dx * scale, by + dy * scale);
      g.stroke();
    };

    switch (d.k) {
      case 'hline':
        g.beginPath(); g.moveTo(0, y1); g.lineTo(pw, y1); g.stroke();
        g.fillStyle = col;
        g.fillRect(pw - 68, y1 - 16, 66, 15);
        g.fillStyle = '#06090f';
        g.fillText(d.a.p.toFixed(dec), pw - 64, y1 - 5);
        break;
      case 'hray':
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(pw, y1); g.stroke();
        break;
      case 'vline':
        g.beginPath(); g.moveTo(x1, 0); g.lineTo(x1, ph); g.stroke();
        break;
      case 'crossline':
        g.beginPath(); g.moveTo(0, y1); g.lineTo(pw, y1); g.moveTo(x1, 0); g.lineTo(x1, ph); g.stroke();
        break;
      case 'trend':
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        break;
      case 'arrow_line':
      case 'forecast':
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        drawArrowHead(x1, y1, x2, y2, 10);
        if (d.k === 'forecast') {
          const pct = ((d.b.p - d.a.p) / (Math.abs(d.a.p) || 1) * 100).toFixed(2);
          g.fillText(`${pct >= 0 ? '+' : ''}${pct}%`, x2 + 6, y2 - 4);
        }
        break;
      case 'ray':
        extendLine(x1, y1, x2, y2, false);
        break;
      case 'ext_line':
        extendLine(x1, y1, x2, y2, true);
        break;
      case 'info_line':
      case 'trend_angle': {
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        const bars = Math.round(Math.abs(Ix(d.b.t) - Ix(d.a.t)));
        const dp = d.b.p - d.a.p;
        const pct = ((dp / (Math.abs(d.a.p) || 1)) * 100).toFixed(2);
        const ang = ((-Math.atan2(y2 - y1, x2 - x1)) * 180 / Math.PI).toFixed(1);
        if (d.k === 'trend_angle') {
          g.setLineDash([3, 3]);
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y1); g.stroke();
          g.setLineDash([]);
        }
        g.fillStyle = 'rgba(10,16,28,0.88)';
        const lbl = d.k === 'trend_angle' ? `${ang}° | ${bars}b` : `${dp >= 0 ? '+' : ''}${dp.toFixed(dec)} (${pct}%) · ${bars}b`;
        const tw = g.measureText(lbl).width + 10;
        g.fillRect((x1 + x2) / 2 - tw / 2, (y1 + y2) / 2 - 20, tw, 16);
        g.fillStyle = '#fff';
        g.fillText(lbl, (x1 + x2) / 2 - tw / 2 + 5, (y1 + y2) / 2 - 8);
        break;
      }
      case 'channel':
      case 'flat_channel':
      case 'reg_trend': {
        const off = 48;
        g.fillStyle = 'rgba(0, 200, 255, 0.09)';
        if (d.k === 'flat_channel') {
          const topY = Math.min(y1, y2);
          g.beginPath(); g.moveTo(x1, topY); g.lineTo(x2, topY); g.lineTo(x2, y2); g.lineTo(x1, y1); g.closePath(); g.fill();
          g.beginPath(); g.moveTo(x1, topY); g.lineTo(x2, topY); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        } else {
          g.beginPath(); g.moveTo(x1, y1 - off / 2); g.lineTo(x2, y2 - off / 2); g.lineTo(x2, y2 + off / 2); g.lineTo(x1, y1 + off / 2); g.closePath(); g.fill();
          g.beginPath(); g.moveTo(x1, y1 - off / 2); g.lineTo(x2, y2 - off / 2); g.moveTo(x1, y1 + off / 2); g.lineTo(x2, y2 + off / 2); g.stroke();
          g.setLineDash([4, 4]);
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
          g.setLineDash([]);
        }
        break;
      }
      case 'pitchfork':
      case 'schiff_pf':
      case 'inside_pf': {
        const off = d.k === 'inside_pf' ? 32 : 52;
        const dx = x2 - x1, dy = y2 - y1;
        const s = 3;
        g.beginPath();
        g.moveTo(x1, y1); g.lineTo(x1 + dx * s, y1 + dy * s);
        g.moveTo(x1 + dx * 0.4, y1 + dy * 0.4 - off); g.lineTo(x1 + dx * s, y1 + dy * s - off);
        g.moveTo(x1 + dx * 0.4, y1 + dy * 0.4 + off); g.lineTo(x1 + dx * s, y1 + dy * s + off);
        g.stroke();
        break;
      }
      case 'fib':
      case 'fib_ext': {
        const lvls = d.k === 'fib' ? [0, 0.25, 0.382, 0.5, 0.618, 0.75, 1, 1.47] : [0, 0.618, 1, 1.272, 1.47, 1.618, 2.618];
        const left = Math.min(x1, x2);
        lvls.forEach((L) => {
          const y = Y(d.b.p + (d.a.p - d.b.p) * L);
          g.strokeStyle = L === 1.47 || L === 1.618 ? '#22d3a6' : L === 0.5 ? '#f5b942' : 'rgba(92,225,255,0.65)';
          g.beginPath(); g.moveTo(left, y); g.lineTo(pw, y); g.stroke();
          g.fillStyle = g.strokeStyle;
          g.fillText(`${L.toFixed(L === 0.382 || L === 0.618 || L === 1.272 || L === 1.618 || L === 2.618 ? 3 : 2)} (${(d.b.p + (d.a.p - d.b.p) * L).toFixed(dec)})`, left + 4, y - 3);
        });
        g.strokeStyle = 'rgba(255,255,255,0.3)';
        g.setLineDash([3, 3]);
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        g.setLineDash([]);
        break;
      }
      case 'fib_channel':
        [0, 0.382, 0.618, 1, 1.618].forEach((L) => {
          const dy = L * 40;
          g.beginPath(); g.moveTo(x1, y1 - dy); g.lineTo(x2, y2 - dy); g.stroke();
        });
        break;
      case 'fib_time':
      case 'cyclic': {
        const step = Math.max(8, Math.abs(x2 - x1));
        const mults = d.k === 'fib_time' ? [0, 1, 2, 3, 5, 8, 13] : [0, 1, 2, 3, 4, 5, 6];
        mults.forEach((f) => {
          const xx = x1 + f * (d.k === 'fib_time' ? step * 0.45 : step);
          if (xx > 0 && xx < pw) {
            g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, ph); g.stroke();
            g.fillText(String(f), xx + 3, 14);
          }
        });
        break;
      }
      case 'fib_fan':
      case 'gann_fan':
      case 'fib_wedge': {
        const angles = d.k === 'gann_fan' ? [0.125, 0.25, 0.5, 1, 2, 4] : [0.236, 0.382, 0.5, 0.618, 0.786, 1];
        angles.forEach((r) => {
          const tx = x1 + (x2 - x1) * 2.5;
          const ty = y1 + (y2 - y1) * r * 2.5;
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(tx, ty); g.stroke();
        });
        break;
      }
      case 'fib_circles': {
        const rad = Math.max(10, Math.hypot(x2 - x1, y2 - y1));
        [0.382, 0.618, 1, 1.47, 1.618].forEach((r) => {
          g.beginPath(); g.arc(x1, y1, rad * r, 0, Math.PI * 2); g.stroke();
        });
        break;
      }
      case 'fib_spiral': {
        const rad = Math.max(8, Math.hypot(x2 - x1, y2 - y1) / 3);
        g.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.15) {
          const rr = rad * 0.08 * Math.exp(0.28 * a);
          const px = x1 + Math.cos(a) * rr, py = y1 + Math.sin(a) * rr;
          a === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
        }
        g.stroke();
        break;
      }
      case 'gann_box':
      case 'gann_square': {
        g.fillStyle = 'rgba(245, 185, 66, 0.06)';
        g.fillRect(x1, y1, x2 - x1, y2 - y1);
        g.strokeRect(x1, y1, x2 - x1, y2 - y1);
        g.beginPath();
        g.moveTo(x1, y1); g.lineTo(x2, y2);
        g.moveTo(x1, y2); g.lineTo(x2, y1);
        g.moveTo((x1 + x2) / 2, y1); g.lineTo((x1 + x2) / 2, y2);
        g.moveTo(x1, (y1 + y2) / 2); g.lineTo(x2, (y1 + y2) / 2);
        g.stroke();
        break;
      }
      case 'xabcd':
      case 'cypher':
      case 'hs':
      case 'abcd':
      case 'three_drives':
      case 'elliott_imp':
      case 'elliott_abc':
      case 'path':
      case 'ghost':
      case 'bars_pat': {
        const dx = x2 - x1, dy = y2 - y1;
        const shapes = {
          xabcd: [[0, 1], [0.22, 0.1], [0.46, 0.72], [0.74, 0.0], [1, 0.62]],
          cypher: [[0, 0.9], [0.22, 0.2], [0.46, 0.7], [0.72, 0], [1, 0.85]],
          hs: [[0, 0.85], [0.18, 0.4], [0.32, 0.78], [0.5, 0.05], [0.68, 0.78], [0.82, 0.42], [1, 0.85]],
          abcd: [[0, 1], [0.35, 0.15], [0.62, 0.72], [1, 0]],
          three_drives: [[0, 1], [0.2, 0.6], [0.32, 0.8], [0.52, 0.3], [0.64, 0.52], [1, 0]],
          elliott_imp: [[0, 1], [0.2, 0.55], [0.34, 0.8], [0.6, 0.22], [0.76, 0.52], [1, 0]],
          elliott_abc: [[0, 0], [0.36, 0.68], [0.62, 0.32], [1, 1]],
          path: [[0, 0.9], [0.35, 0.3], [0.65, 0.6], [1, 0]],
          ghost: [[0, 0.8], [0.25, 0.4], [0.5, 0.6], [0.75, 0.15], [1, 0.3]],
          bars_pat: [[0, 0.8], [0.25, 0.5], [0.5, 0.7], [0.75, 0.25], [1, 0.1]],
        };
        const lbls = {
          xabcd: ['X', 'A', 'B', 'C', 'D'],
          cypher: ['X', 'A', 'B', 'C', 'D'],
          hs: ['', 'LS', '', 'HEAD', '', 'RS', ''],
          abcd: ['A', 'B', 'C', 'D'],
          three_drives: ['', '1', '', '2', '', '3'],
          elliott_imp: ['0', '1', '2', '3', '4', '5'],
          elliott_abc: ['0', 'A', 'B', 'C'],
        }[d.k];
        const pts = shapes[d.k] || shapes.abcd;
        if (d.k === 'ghost') g.setLineDash([4, 4]);
        g.beginPath();
        pts.forEach(([px, py], idx) => {
          const sx = x1 + px * dx, sy = y1 + py * dy;
          idx === 0 ? g.moveTo(sx, sy) : g.lineTo(sx, sy);
        });
        g.stroke();
        g.setLineDash([]);
        if (lbls) {
          pts.forEach(([px, py], idx) => {
            if (!lbls[idx]) return;
            g.fillText(lbls[idx], x1 + px * dx - 4, y1 + py * dy - 6);
          });
        }
        break;
      }
      case 'triangle_pat':
      case 'triangle':
        g.fillStyle = 'rgba(0, 200, 255, 0.11)';
        g.beginPath();
        g.moveTo(x1, y2); g.lineTo((x1 + x2) / 2, y1); g.lineTo(x2, y2); g.closePath();
        g.fill(); g.stroke();
        break;
      case 'time_cycles': {
        const w = Math.max(12, Math.abs(x2 - x1) / 3);
        for (let k = 0; k < 4; k++) {
          g.beginPath(); g.arc(x1 + k * w + w / 2, y1, w / 2, Math.PI, 0); g.stroke();
        }
        break;
      }
      case 'long_pos':
      case 'short_pos': {
        const isLong = d.k === 'long_pos';
        const left = Math.min(x1, x2), right = Math.max(x1, x2, left + 70);
        const entry = d.a.p;
        const dist = Math.max(Math.abs(d.b.p - entry), Math.abs(entry) * 0.002 || 0.001);
        const tp = isLong ? entry + dist * 2 : entry - dist * 2;
        const sl = isLong ? entry - dist : entry + dist;
        const yE = Y(entry), yTP = Y(tp), ySL = Y(sl);
        g.fillStyle = 'rgba(34, 211, 166, 0.22)';
        g.fillRect(left, Math.min(yE, yTP), right - left, Math.abs(yTP - yE));
        g.fillStyle = 'rgba(255, 84, 80, 0.22)';
        g.fillRect(left, Math.min(yE, ySL), right - left, Math.abs(ySL - yE));
        g.strokeStyle = '#22d3a6'; g.strokeRect(left, Math.min(yE, yTP), right - left, Math.abs(yTP - yE));
        g.strokeStyle = '#ff5450'; g.strokeRect(left, Math.min(yE, ySL), right - left, Math.abs(ySL - yE));
        g.fillStyle = '#fff';
        const rrr = (Math.abs(tp - entry) / (Math.abs(entry - sl) || 1)).toFixed(2);
        g.fillText(`${isLong ? 'LONG' : 'SHORT'} · R:R 1:${rrr}`, left + 6, yE - 4);
        break;
      }
      case 'date_range':
      case 'price_range':
      case 'date_price_range': {
        g.fillStyle = 'rgba(0, 200, 255, 0.13)';
        g.fillRect(x1, y1, x2 - x1, y2 - y1);
        g.strokeRect(x1, y1, x2 - x1, y2 - y1);
        const bars = Math.round(Math.abs(Ix(d.b.t) - Ix(d.a.t)));
        const dp = d.b.p - d.a.p;
        const pct = ((dp / (Math.abs(d.a.p) || 1)) * 100).toFixed(2);
        g.fillStyle = '#fff';
        g.fillText(`${dp >= 0 ? '+' : ''}${dp.toFixed(dec)} (${pct}%) · ${bars} bars`, Math.min(x1, x2) + 5, Math.min(y1, y2) - 5);
        break;
      }
      case 'rect':
        g.fillStyle = 'rgba(0, 200, 255, 0.14)';
        g.fillRect(x1, y1, x2 - x1, y2 - y1);
        g.strokeRect(x1, y1, x2 - x1, y2 - y1);
        break;
      case 'rot_rect': {
        const dx = x2 - x1, dy = y2 - y1;
        const px = -dy * 0.25, py = dx * 0.25;
        g.fillStyle = 'rgba(0, 200, 255, 0.14)';
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x2 + px, y2 + py); g.lineTo(x1 + px, y1 + py); g.closePath();
        g.fill(); g.stroke();
        break;
      }
      case 'circle': {
        const r = Math.hypot(x2 - x1, y2 - y1);
        g.fillStyle = 'rgba(0, 200, 255, 0.11)';
        g.beginPath(); g.arc(x1, y1, r, 0, Math.PI * 2); g.fill(); g.stroke();
        break;
      }
      case 'ellipse':
        g.fillStyle = 'rgba(0, 200, 255, 0.11)';
        g.beginPath(); g.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2, 0, 0, Math.PI * 2);
        g.fill(); g.stroke();
        break;
      case 'arc':
      case 'curve':
        g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 40, x2, y2); g.stroke();
        break;
      case 'dbl_curve':
        g.beginPath(); g.moveTo(x1, y1); g.bezierCurveTo((x1 + x2) / 2, y1 - 50, (x1 + x2) / 2, y2 + 50, x2, y2); g.stroke();
        break;
      case 'brush':
      case 'highlighter': {
        const pts = d.pts || [d.a, d.b];
        g.strokeStyle = d.k === 'highlighter' ? 'rgba(245, 185, 66, 0.42)' : '#5ce1ff';
        g.lineWidth = d.k === 'highlighter' ? 12 : 2.2;
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        pts.forEach((pt, idx) => {
          const sx = X(Ix(pt.t)), sy = Y(pt.p);
          idx === 0 ? g.moveTo(sx, sy) : g.lineTo(sx, sy);
        });
        g.stroke();
        break;
      }
      case 'text':
      case 'anchored_text':
      case 'note':
      case 'price_note':
      case 'callout':
      case 'price_label': {
        const txt = d.text || (d.k === 'price_label' ? d.a.p.toFixed(dec) : d.k === 'note' ? 'Note' : 'Analysis');
        const tw = Math.max(46, g.measureText(txt).width + 14);
        if (d.k === 'callout') {
          g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        }
        const tx = d.k === 'callout' ? x2 : x1;
        const ty = d.k === 'callout' ? y2 : y1;
        g.fillStyle = d.k === 'price_label' ? '#00c8ff' : 'rgba(13, 20, 35, 0.92)';
        g.strokeStyle = '#00c8ff';
        g.fillRect(tx, ty - 18, tw, 20);
        g.strokeRect(tx, ty - 18, tw, 20);
        g.fillStyle = d.k === 'price_label' ? '#06090f' : '#fff';
        g.fillText(txt, tx + 7, ty - 4);
        break;
      }
      case 'flag':
        g.strokeStyle = '#f5b942'; g.fillStyle = '#f5b942';
        g.beginPath(); g.moveTo(x1, y1 + 14); g.lineTo(x1, y1 - 14); g.stroke();
        g.beginPath(); g.moveTo(x1, y1 - 14); g.lineTo(x1 + 18, y1 - 8); g.lineTo(x1, y1 - 2); g.closePath(); g.fill();
        break;
      case 'arrow_up':
        g.fillStyle = '#22d3a6';
        g.beginPath(); g.moveTo(x1, y1 - 10); g.lineTo(x1 - 7, y1 + 4); g.lineTo(x1 + 7, y1 + 4); g.closePath(); g.fill();
        break;
      case 'arrow_dn':
        g.fillStyle = '#ff5450';
        g.beginPath(); g.moveTo(x1, y1 + 10); g.lineTo(x1 - 7, y1 - 4); g.lineTo(x1 + 7, y1 - 4); g.closePath(); g.fill();
        break;
      default:
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }

    // Anchor handles on endpoints
    if (d.k !== 'brush' && d.k !== 'highlighter') {
      g.fillStyle = '#06090f';
      g.strokeStyle = '#5ce1ff';
      g.lineWidth = 1.4;
      g.beginPath(); g.arc(x1, y1, 3.2, 0, Math.PI * 2); g.fill(); g.stroke();
      if (ALL_TOOLS[d.k]?.clicks === 2) {
        g.beginPath(); g.arc(x2, y2, 3.2, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    }
    g.restore();
  }

  function hitTest(list, m, x, y) {
    for (let j = list.length - 1; j >= 0; j--) {
      const d = list[j];
      const x1 = m.X(m.Ix(d.a.t)), y1 = m.Y(d.a.p);
      const x2 = m.X(m.Ix(d.b.t)), y2 = m.Y(d.b.p);
      if (d.k === 'hline' || d.k === 'crossline') {
        if (Math.abs(y - y1) < 12) return j;
      }
      if (d.k === 'vline' || d.k === 'crossline') {
        if (Math.abs(x - x1) < 12) return j;
      }
      if (d.k === 'hray' && x >= x1 - 8 && Math.abs(y - y1) < 12) return j;
      if (d.pts && d.pts.length) {
        for (const pt of d.pts) {
          if (Math.hypot(x - m.X(m.Ix(pt.t)), y - m.Y(pt.p)) < 14) return j;
        }
      }
      // Line segment distance
      const dx = x2 - x1, dy = y2 - y1;
      const len2 = dx * dx + dy * dy;
      if (len2 > 1) {
        const u = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2));
        if (Math.hypot(x - (x1 + u * dx), y - (y1 + u * dy)) < 12) return j;
      }
      // Bounding box
      if (x >= Math.min(x1, x2) - 14 && x <= Math.max(x1, x2) + 14 && y >= Math.min(y1, y2) - 18 && y <= Math.max(y1, y2) + 18) {
        return j;
      }
    }
    return -1;
  }

  global.FXWTools = {
    TOOL_CATEGORIES,
    ALL_TOOLS,
    svgIcon,
    drawShape,
    hitTest,
  };
})(window);
