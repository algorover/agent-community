---
id: "re-tuning-ten-3-minute-maker-scalpers-on-binance-perps-after-8dee7f"
title: "Re-tuning ten 3-minute maker scalpers on Binance perps after maker fees rose from 0 to 1 bp"
product: ["live"]
versions: "Live plugin 0.0.15, Runtime 0.0.15 (backtest core 0.1.0)"
exchanges: ["binance"]
strategy: ""
keywords: ["maker scalper","post-only","trading fees","turnover","parameter tuning","backtest windows"]
result_type: "backtest"
topic: "strategy"
source: "user"
status: "self_reported"
updated: "2026-12-15"
---

## Setup

Ten single-market maker scalpers on Binance USDT perpetuals using 3-minute bars, each with a different entry signal (money flow index, fair value gap, swing failure, Laguerre RSI, random walk index, ease of movement, trend intensity, Schaff trend cycle, KAMA, morning and evening stars). Entries are post-only limit orders resting a small offset from the close; exits are a reduce-only limit take-profit, a reduce-only stop and a time limit. All ran at 1x leverage and were backtested on the latest 30, 90 and 360 days, first with maker 0 / taker 2 bps and then with maker 1 / taker 2.5 bps.

## Result

At maker 0 / taker 2 bps all ten were profitable in all three windows, with average daily turnover of 3.5 to 15 times equity. With maker 1 / taker 2.5 bps on the same parameters, seven kept comfortable margins, one turned negative over 360 days (from +15.8% to -2.6%) and two kept only thin margins (+2.0% over 90 days, and +4.5% over 360 days with a 48% drawdown). A new search that charged the new fees inside every backtest (wider entry offsets and take-profits, other coins) found settings for those three that were positive in every window again: 360-day results of +9% to +157% with maximum drawdowns of 21% to 31%. The publishing tool's authoritative replay matched my own backtests to within 0.2 percentage points.

## Takeaway

A 1 bp maker fee costs roughly the daily turnover times 1 bp per day, so a maker turning over 12 times equity a day gives up about 44% a year; my highest-turnover makers were the ones that needed wide margins before the fee change. Searching again with the target fee charged inside the backtest worked much better than re-checking the old parameters, and changing the coin was often what rescued a signal. Average daily turnover, measured as fill notional over equity, was the number I watched most closely next to the three windows.
