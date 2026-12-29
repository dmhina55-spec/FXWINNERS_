# FXWINNERS — Consistency to Profitability (v2.0)

FXWINNERS is an institutional-grade, browser-based trading study terminal combining live charts, 60+ TradingView drawing tools, a non-blocking Pine Script v6 Web Worker engine, multi-cut bar replay, a 17-metric paper trading backtester, Supabase cloud sync, and the animated **DATE Academy**.

## What's New in v2.0

- **Living Motion Graphics (UI Only — Zero Animations on Live Candle Charts!)**
  - Landing Hero showcases the uploaded **FXWINNERS Fire & Ice Logo** (`assets/fxwinners-logo.png`) in an endless breathing Ken Burns loop with fire/ice energy pulses, orbiting ring, chrome light sweep, rising ember & ice particles, 3D tilt, and scroll parallax.
  - DATE Academy showcases the uploaded **Discipline Mountain Sunrise** (`assets/discipline-academy.jpeg`) in an endless golden solar-corona loop with rotating sun rays, drifting cloud mist, and floating golden dust motes.
  - Smooth scroll-down and scroll-up pop-out reveals across all cards and sections.
- **DATE Academy 15-Bar Looping Engine (`js/date-academy.js`)**
  - Every structural break (**CHOCH, BOS 1, BOS 2, BOS 3, SHIFT, 1st cBOS, POC BREAK**) renders crisp glowing horizontal break lines and **15 candle bars on each side** of every break.
  - Endless automatic Buy ↔ Sell setup loop with Scenario 1/2 switcher, Follow-Action vs Full-Chart camera toggle, step controls, rulebook, and quiz.
- **60+ TradingView Drawing Tools + Icon-Only Favorites Bar (`js/tv-tools.js`)**
  - Full catalog across 7 categories (Cursors, Trend Lines/Channels/Pitchforks, Fib & Gann, Harmonics & Elliott Waves, Long/Short Position & Range Measurements, Shapes & Brushes, Annotations & Text).
  - Starred favorites display **icons only** (no text names) in the top quick bar. Includes Magnet snap, Stay-in-Drawing mode, Lock/Hide, and Undo/Redo (`Ctrl+Z`/`Ctrl+Y`).
- **Non-Blocking Pine Script v5 / v6 Web Worker (`js/pine-worker.js`)**
  - Completely eliminates the chart freeze, lag, and stalled live-price glitch by running PineTS off the main UI thread with a 7-second watchdog timeout, Pine v6 preprocessor, presets, Stop Worker button, and O(1) plot caching.
- **Bar Replay w/ Cut Again (`js/pro-app.js`)**
  - Slice history at any candle — and hit **✂ Cut Again** during Replay to cut price even further back than your first cut, plus `-50`, `-20`, Prev, Next, Play/Pause, and speed controls.
- **Paper Backtest Terminal & 17-Metric Performance Tracker (`js/backtest-engine.js`)**
  - Modify SL & TP inline or drag horizontal lines directly on the chart canvas with live **RRR** (`1 : X.XX`) and quick **BE** (breakeven) button.
  - Tracks Starting Capital, Ending Capital, Growth %, Total PnL, Realized/Unrealized PnL, Winrate %, Winning & Losing Trades, Best Performing Asset, Net Profit, Gross Profit, Net Loss, Gross Loss, Maximum & Minimum Equity Drawdown ($ and %), Profit Factor, Expected Return, ROI %, Yield per Time, Equity Curve, and CSV Export.
- **Supabase Cloud Sync (`js/supabase-client.js`)**
  - Pre-configured for project `uzhpsidnkumkhoqnmrlr`. Full SQL migration ready in `supabase/migrations/20261229000000_fxwinners_schema.sql`.

## Quick Deploy

See [DEPLOY.md](DEPLOY.md) for 1-click deployment instructions to Vercel (`fxwinners.vercel.app`), Netlify (`fxwinners.netlify.app`), or GitHub Pages.
