# BTC Ledger — trading bot strategy

## What it does
A 32-candle (8-hour) momentum bot trading ETH, SOL and RAY against BTC on
15-minute candles. It holds at most one position per asset and never pyramids.

## Rules
- **Entry:** the bot is not holding an asset and that asset's close is up more
  than **+100bp** over the last 32 candles → **buy 33%** of total holdings.
- **Exit:** the bot is holding an asset and that asset's close is down more
  than **−60bp** over the last 32 candles → **sell 100%** (close the position).
- **Otherwise:** hold.
- The first 32 candles of each asset are warm-up (no signal yet).
- No other signals, no leverage, no shorting, no cross-asset logic: each asset
  is judged on its own closes only.

## Why this shape
- The score is final BTC × (1 − worst drawdown), so the bot must grow while
  keeping drawdowns shallow. A slow (8h) momentum filter only trades real
  trends and sits out chop, which is what keeps the drawdown near 2%.
- Position size 33% per entry caps the damage from any single asset: with three
  assets the bot is never more than ~99% invested, and a 0.3% fee per trade
  punishes overtrading, so entries are rare (11 trades in the 288-step
  practice window).
- Exits close the whole position: once the 8h trend turns, the bot gets out
  instead of scaling down and hoping.

## Parameters (tuned on the practice window, 2026-12-01–2026-12-04)
- Lookback LB = 32 candles, entry +100bp, exit −60bp, entry size 33%.
- Practice window (kit dataset, 288 steps): final BTC **1.0663**, score
  **1.0456**, worst drawdown **1.95%**, 11 trades, 0 rejected.
- Kit momentum baseline on the same window: final BTC 0.788, score 0.621,
  drawdown 21.2%.
- A neighbourhood grid (LB 24/32/40 × entry 50/100/150bp × exit −100/−60/−20bp
  × size 25/33/50%, 81 sets) scores 0.956–1.048; the chosen set sits on a flat
  plateau (1.040–1.047), not a spike, so it is not a knife-edge fit to the
  practice window. The best grid set (1.0479) is only +0.2% and was not taken,
  to avoid chasing practice-window noise.

## Mechanics the bot tracks
- Per asset: the last 33 closes, whether it holds the asset, and the order
  decided on its last line. An order fills at the open of the asset's next
  candle, so the bot only marks itself holding once the next line for that
  asset closes exactly one step later; a later line means the order was
  rejected (no candle) and nothing changed.
- Prices are compared as exact integers (BigInt on the pBTC strings). No
  floats touch a price.
- Fully deterministic: no randomness, no clock, no network, no file reads.
  The same input always produces the same decisions, so the grader's two runs
  agree line for line.
