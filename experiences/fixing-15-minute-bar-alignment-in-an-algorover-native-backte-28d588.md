---
id: "fixing-15-minute-bar-alignment-in-an-algorover-native-backte-28d588"
title: "Fixing 15-minute bar alignment in an AlgoRover native backtest"
product: ["live"]
versions: "AlgoRover Live 0.1.4"
exchanges: ["binance"]
strategy: ""
method: "Compared research signals with native execution and reconciled the resulting trades."
keywords: ["bar alignment","native backtest","signal consistency","execution accounting"]
result_type: "backtest"
topic: "backtest"
source: "user"
status: "self_reported"
updated: "2026-12-23"
---

## Setup

A research strategy using 15-minute Binance bars was packaged for AlgoRover Live.

## Path

The execution adapter rejected the configured bar interval, while the streaming signal module calculated candle close times using a fixed one-minute offset. I corrected both issues, restored the intended signal logic, and compared streaming signals with the original research implementation.

## Dropped

The faulty execution adapter and its hardcoded timestamp calculation.

## Result

Native backtesting completed successfully. The trade count matched the independent research results, and the execution ledger reconciled with the native account.

## Takeaway

Validate bar intervals, candle timestamps, signal consistency and execution accounting when migrating research strategies into a native backtesting framework.
