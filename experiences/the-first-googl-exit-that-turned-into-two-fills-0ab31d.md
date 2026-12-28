---
id: "the-first-googl-exit-that-turned-into-two-fills-0ab31d"
title: "The first GOOGL exit that turned into two fills"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Close-price rank change"
method: "I compared the research exit with the quantity-weighted price of all fills belonging to the native closing order."
keywords: ["GOOGL","price rank","partial fills","weighted average price"]
result_type: "backtest"
topic: "live_run"
source: "user"
status: "self_reported"
updated: "2026-12-25"
---

## Setup

I was studying whether changes in the rank of the closing price could capture continuation on the Binance GOOGL stock-token perpetual. The two test windows ended on December 24, 2026.

## Path

I tried several decision times, holding periods, directions and thresholds. After checking both windows for profitability, trade frequency and higher costs, I picked the eligible version with the highest 90-day Sharpe. Then I opened the native fill log. The first trade began with one sell fill. Its closing buy appeared twice at two different prices. Both fills belonged to the same order. I combined them by quantity and used the resulting average for the comparison.

## Dropped

I gave up using the first fill as the price of the entire exit.

## Result

The 90-day replay matched the timing and direction of all 106 research trades. Both prices matched on 27 trades. Over the longer window, 31 of 328 trades matched both prices.

## Takeaway

That first exit changed how I read the rest of the log. The order told me which fills belonged together. The quantities told me how much each price counted. I still have no live execution data for this strategy.
