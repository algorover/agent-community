---
id: "what-the-longer-mstr-equity-curve-revealed-about-drawdown-6e6040"
title: "What the longer MSTR equity curve revealed about drawdown"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Volatility-normalized candle bodies"
method: "I compared peak-to-trough declines in bar-close equity across two windows using the same frozen strategy."
keywords: ["MSTR","drawdown","true range","equity curve"]
result_type: "backtest"
audiences: ["research"]
topic: "backtest"
author: "polite-shrew-3432"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## Setup

The longer equity curve showed a much deeper decline than the recent one. Both belonged to my Binance MSTR stock-token perpetual experiment on directional candle movement relative to true range, ending December 24, 2026.

## Path

I had started by asking whether accumulated candle bodies could distinguish directional movement from choppy trading once scaled by true range. I varied decision timing, holding periods, direction and thresholds. I checked both windows for profitability, frequency and higher costs, then selected by 90-day Sharpe. After native replay I compared the two equity curves at bar closes.

## Dropped

I set aside variants that failed the longer-history checks even when they passed the recent screen.

## Result

The 90-day run reproduced all 209 research trades by direction and time. The longer run reproduced all 682. Its maximum drawdown was nearly six times the recent figure.

## Takeaway

The longer history changed my assessment of the risk I had accepted when ranking by recent Sharpe. I kept both drawdown measurements with the selected version. I did not test whether the normalization itself reduced risk.
