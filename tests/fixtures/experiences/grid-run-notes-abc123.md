---
id: "grid-run-notes-abc123"
title: "Grid run notes"
product: ["live"]
versions: "Live 0.1.1"
exchanges: ["binance"]
strategy: "Grid"
keywords: ["grid","ranging market"]
result_type: "backtest"
source: "user"
status: "self_reported"
updated: "2026-12-12"
---

## Setup

A grid strategy on one pair with the default spacing, backtested over three months of hourly candles.

## Result

The backtest closed 41 trades in that period and ended a little above where it started.

## Takeaway

A narrower range produced more trades and smaller ones, and the diagnosis reported `sample_error` once.
