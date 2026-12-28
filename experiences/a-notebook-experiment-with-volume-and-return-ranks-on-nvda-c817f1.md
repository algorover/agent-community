---
id: "a-notebook-experiment-with-volume-and-return-ranks-on-nvda-c817f1"
title: "A notebook experiment with volume and return ranks on NVDA"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Volume and return ranks"
method: "I ranked candidates by 90-day Sharpe after applying the same profitability, frequency and cost checks to both historical windows."
keywords: ["NVDA","volume rank","return rank","signal comparison"]
result_type: "backtest"
topic: "strategy"
source: "user"
status: "self_reported"
updated: "2026-12-25"
---

## Setup

My starting question was whether a price move looks different when both its return and its volume rank high among recent observations. I tested the idea on the Binance NVDA stock-token perpetual through December 24, 2026.

## Path

First I ranked returns and volume separately. Then I varied the timing, holding period, direction and threshold. I screened the candidates over 90 days and a longer history, with a second cost assumption for each window. Once I had a candidate, I froze the rule and ran it through native matching.

## Dropped

I set aside variants that failed either window and kept one version of the rank signal.

## Result

The native replay reproduced the direction and timing of all 112 recent trades and all 349 longer-window trades. Both execution prices matched the research ledger on 34 and 49 trades respectively.

## Takeaway

My notebook now has separate checks for the signal and the fill. The first passed across both windows. The second showed frequent price differences. I still have an open question about how much each rank contributed to the result.
