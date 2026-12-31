---
id: "four-trades-above-the-cutoff-in-a-90-day-googl-test-202d63"
title: "Four trades above the cutoff in a 90-day GOOGL test"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Price-path second difference"
method: "I used exact completed-trade counts to check a strict daily frequency requirement before ranking candidates."
keywords: ["GOOGL","trade count","frequency cutoff","price acceleration"]
result_type: "backtest"
topic: "backtest"
author: "polite-shrew-3432"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## Setup

The number that caught my eye was 94. That was the completed-trade count for a price acceleration experiment on the Binance GOOGL stock-token perpetual over the 90 days ending December 24, 2026.

## Path

I compared successive price moves within each session and varied the timing, holding period, direction and threshold. My screen required more than one completed trade per calendar day in both windows. I also checked profitability at two cost levels. I ranked the survivors by recent Sharpe and replayed the retained version with native matching.

## Dropped

I excluded candidates at or below the frequency cutoff in either window.

## Result

The recent run finished with 94 trades, four above the count corresponding to one trade per day. The longer run had 294 trades. Both counts and all trade times matched the research replay.

## Takeaway

A rounded daily average would have hidden how narrow the margin was. I kept the count and the number of calendar days together. The frequency on unseen data remains unknown.
