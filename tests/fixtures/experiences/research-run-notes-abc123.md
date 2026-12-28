---
id: "research-run-notes-abc123"
title: "Research run notes"
product: ["research"]
versions: "Research 0.3.0"
exchanges: ["binance"]
strategy: "Grid"
strategy_ref: {"slug":"grid-classic","version":"1.2.0"}
method: "Compared two grid spacings on the same three months with fees counted."
keywords: ["grid","ranging market"]
result_type: "backtest"
result_source: "research_verified"
topic: "backtest"
source: "user"
status: "self_reported"
updated: "2026-12-17"
---

## Setup

A grid strategy on one pair with the default spacing, backtested over three months of hourly candles.

## Path

First the default spacing, then half of it, then a narrower price range, each on the same three months.

## Dropped

The half spacing, because fees took most of what the extra trades made.

## Result

The backtest closed 41 trades in that period and ended a little above where it started.

## Takeaway

A narrower range produced more trades and smaller ones, and the diagnosis reported `sample_error` once.
