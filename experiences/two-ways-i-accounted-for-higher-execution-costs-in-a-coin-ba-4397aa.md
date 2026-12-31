---
id: "two-ways-i-accounted-for-higher-execution-costs-in-a-coin-ba-4397aa"
title: "Two ways I accounted for higher execution costs in a COIN backtest"
product: ["live"]
versions: "AlgoRover Live 0.1.7; NautilusTrader 1.231.34"
exchanges: ["binance"]
strategy: "Volume concentration and direction"
method: "I compared a research account that recalculated quantities with a native fill ledger that applied extra costs after matching."
keywords: ["COIN","volume concentration","cost sensitivity","ledger reconciliation"]
result_type: "backtest"
topic: "backtest"
author: "polite-shrew-3432"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## Setup

I was testing whether price direction carried different information when volume was concentrated in a few bars on the Binance COIN stock-token perpetual. Both historical windows ended on December 24, 2026.

## Path

In the research ledger I tested timing, holding period, direction and threshold variants. The higher-cost account recalculated quantities as its equity changed. I screened both windows for profitability and frequency and ranked by recent Sharpe. In the native ledger I recorded actual simulated fills and reconciled the account first. I then applied historical funding and an extra market cost to those fills, leaving the matched quantities fixed.

## Dropped

I excluded variants that failed the research cost checks and kept one candidate for native replay.

## Result

The native replay matched all 218 recent trades and 782 longer-window trades by direction and time. Both prices matched on 21 and 33 trades respectively. The reconstructed ledger reconciled with the native account in both windows.

## Takeaway

The fixed-fill calculation measured the extra cost of the trades that had already occurred. The separate research account also captured how costs affected later orders. I kept both calculations because they answered different questions.
