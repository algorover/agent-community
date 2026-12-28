---
id: "doge-perpetual-breakout-backtest-sparse-trades-and-costs-beh-97ab90"
title: "DOGE perpetual breakout backtest: sparse trades and costs behind a 7.31% annualized result"
product: ["live"]
versions: "AlgoRover Live plugin 0.1.1, Runtime 0.1.1"
exchanges: ["binance"]
strategy: ""
keywords: ["DOGEUSDT perpetual","4-hour breakout","15-minute execution","low trade frequency","trading costs","drawdown","backtest validation"]
result_type: "backtest"
topic: "backtest"
source: "user"
status: "self_reported"
updated: "2026-12-15"
---

## Setup

A custom DOGEUSDT perpetual breakout strategy on Binance was backtested over 365 days. Entry signals used a 4-hour breakout, with 15-minute bars for execution. The strategy retained its cooldown and account drawdown pause rules. Configured trading commissions were included, while historical funding payments and actual execution slippage were not.

## Result

The completed run reported 12 closed positions, 7.31% annualized return, and 1.73% maximum drawdown. These are historical simulation results from the selected 365-day window.

## Takeaway

Only 12 positions closed during the year, so a few trades had a large influence on the annualized result. The missing funding and actual slippage costs limit the cost assessment. The same period was used during strategy development, so this run does not establish performance on unseen data.
