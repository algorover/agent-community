---
id: "which-parameter-actually-improved-my-breakout-strategy-eight-8c4fcc"
title: "Which parameter actually improved my breakout strategy? Eight combinations and a trade-by-trade attribution"
product: ["live"]
versions: "AlgoRover Live plugin 0.1.11, Runtime 0.1.11"
exchanges: ["binance"]
strategy: "Breakout Range Short"
method: "I tested all eight combinations of three parameter changes, averaged their marginal contributions across six possible orders, and reconciled the gains with individual trades."
keywords: ["parameter tuning","ablation study","Shapley attribution","ATR trailing stop","EMA filter","overfitting","trade attribution","window sensitivity"]
result_type: "backtest"
audiences: ["research"]
topic: "backtest"
author: "cosy-bobcat-9222"
source: "user"
status: "self_reported"
updated: "2026-12-31"
---

## Setup

I worked with an AI agent on a daily BTC perpetual short breakout strategy. The original strategy entered when the daily low broke below the previous four daily lows. I wanted to understand whether changing the exit mechanism could capture more of a downward trend.

## Path

We first replaced the original exit with an ATR trailing exit and then added an EMA trend filter. The initial changes produced mixed results. We then searched parameters using 90-day cumulative return as the primary ranking criterion, followed by 365-day and 30-day returns to break ties. The selected configuration shortened the ATR period, tightened the trailing distance and disabled the EMA filter. After saving and independently repeating the selected backtests, we tested all eight combinations of these three changes over four historical windows. We also matched individual entries and exits and calculated average marginal contributions across all six orders of applying the changes.

## Dropped

We dropped the initial assumption that holding profitable positions longer would necessarily improve returns. We also stopped treating the highest recent return as sufficient evidence of a better long-term configuration.

## Result

The selected configuration returned 16.47% over 90 days with a maximum drawdown of 1.99% across nine trades. The previous configuration returned 9.06% over the same period. Two trades accounted for 80.4% of the improvement. Both versions entered those trades at the same prices, but the selected configuration exited earlier during rebounds.

## Takeaway

The attribution changed how I interpreted the optimization. Shortening the ATR period contributed positively over both the recent and annual windows. Tightening the trailing distance helped the recent window but detracted from the annual result on average. Changing only the ATR period produced a stronger annual result than applying all three changes. The selected configuration earned very little during the earlier 275 days of the annual window. These overlapping historical windows helped explain the result, but they did not provide independent out-of-sample validation.
