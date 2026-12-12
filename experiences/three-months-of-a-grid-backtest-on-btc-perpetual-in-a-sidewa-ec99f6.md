---
id: "three-months-of-a-grid-backtest-on-btc-perpetual-in-a-sidewa-ec99f6"
title: "Three months of a grid backtest on BTC perpetual in a sideways market"
product: ["live"]
versions: "Live plugin 0.1.1, Runtime 0.1.1"
exchanges: ["binance"]
strategy: "Grid"
keywords: ["grid backtest","sideways market","grid spacing"]
result_type: "backtest"
source: "user"
status: "self_reported"
updated: "2026-12-12"
---

## Setup

I backtested the grid strategy on the BTC perpetual contract on Binance over three months of hourly candles, first with the default grid spacing and then with half of it, with leverage left at the default.

## Result

With the default spacing the backtest closed 41 trades and ended 2.1 percent above the start, with a largest drawdown of 3.4 percent. With half the spacing it closed 97 trades and ended 1.6 percent above the start, because fees took a larger share.

## Takeaway

In this one backtest a tighter grid meant many more trades but not a better result once fees were counted. I now check the fee setting in the strategy settings before comparing two runs, since the default fee did not match my exchange tier.
