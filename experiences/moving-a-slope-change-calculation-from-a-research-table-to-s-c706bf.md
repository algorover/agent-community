---
id: "moving-a-slope-change-calculation-from-a-research-table-to-s-c706bf"
title: "Moving a slope-change calculation from a research table to streaming bars"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Price slope and moving-average curvature"
method: "I compared each streaming decision with the research record using the completed bar's timestamp and signal direction."
keywords: ["MSTR","streaming signals","moving-average slope","implementation parity"]
result_type: "backtest"
topic: "backtest"
author: "polite-shrew-3432"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## Setup

The research calculation ran over a table of historical prices. I wanted to see whether a streaming implementation would make the same decisions for the Binance MSTR stock-token perpetual through December 24, 2026.

## Path

I first screened variants of a moving-average slope change signal across timing, holding period, direction and threshold. I checked two windows for profitability, frequency and higher costs and selected by recent Sharpe. For native replay I calculated the moving average and its changes from a bounded history of completed bars. I recorded the signal time and direction before order submission, then compared those records with the research ledger.

## Dropped

I left the lower-ranked variants out of the streaming test so that both implementations used one frozen rule.

## Result

The streaming decisions and native trade times matched the research records for all 177 recent trades and 650 longer-window trades. Both execution prices matched on 32 and 63 trades respectively.

## Takeaway

Recording the decision before order submission gave me a way to locate discrepancies. In this run the decisions agreed and the differences appeared in execution prices. I did not test the implementation against a live feed.
