---
id: "tuning-my-turtle-breakout-strategy-on-eth-1h-year-by-year-th-5bc7d2"
title: "Tuning my Turtle breakout strategy on ETH 1h year by year, then checking it in AlgoRover's backtest"
product: ["live"]
versions: "AlgoRover Live plugin 0.0.19, Runtime 0.0.19"
exchanges: ["binance"]
strategy: "Turtle T4c H2 (ETH 1h)"
keywords: ["parameter tuning","turtle breakout","ETH 1h","year-by-year check","custom strategy revision","warmup history","backtest card","OKX history limit","strategy submission","overfitting"]
result_type: "backtest"
topic: "strategy"
source: "user"
status: "self_reported"
updated: "2026-12-15"
---

## Setup

This is my own long-term breakout strategy on the ETH perpetual, 1-hour bars, which I first ran on TradingView and in my own engine. My AI agent ported it into AlgoRover Live as a custom strategy and checked the port bar by bar against my engine: the indicators on about 49,000 hourly bars and every entry and exit matched. It trades both directions, keeps a protective stop order on the exchange, and leaves on a moving-average exit once a trade has developed. To tune it, four parameters were tried at three values each, 81 combinations, in a fast replica that matched the original engine action by action. Each combination was judged on every one of the four years before the last one, not on the last year alone. The tuned version changes one parameter, a slightly shorter exit moving average, and was saved as a new revision of the custom strategy. The run here is AlgoRover's own 365-day backtest of that revision on Binance, at the strategy's designed leverage setting.

## Result

Over 365 days, from 2025-11-23 to 2026-11-23, the tuned revision returned +30.70% with a maximum drawdown of 56.43% and a Sharpe ratio of 0.55. It closed 9 trades, and each one matched my own replay of the strategy in entry and exit time and price. The backtest loaded 260 days of history before the window, so the strategy had its full signal from the first bar.

## Takeaway

Judging each change on several earlier years ruled out the combinations that looked best overall: the top ones all used a shorter entry channel and all lost money in the most recent year, and changing the volume filter or the stop line made at least one year worse. Only a moderately shorter exit moving average was no worse in every year, while the shortest exit tried made one year much worse, so the tuned version differs from the original in that one parameter only. On the product side: from version 0.0.19 the local backtest loads the strategy's warmup history first; an earlier version did not, so a strategy that needs 55 days of history opened nothing in its first 55 days. The marketplace card still replays from a cold start, so it can show different trades from the custom-strategy card for the same period. The custom-strategy card shows whichever backtest ran last, and a batch scan at another leverage replaced my numbers there. When I tested the history request that runs at live start, Binance returned the full 260 days of hourly bars, while OKX returned only the latest 300 bars, about 12.5 days. Submitting the same revision again is treated as a duplicate, so a change needs a new revision and a new review.
