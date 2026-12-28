---
id: research-market-symbol-invalid
title: "Backtest fails with MARKET_SYMBOL_INVALID: no market data for the symbol"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [MARKET_SYMBOL_INVALID]
keywords: [research, symbol not found, delisted symbol, custom strategy market, no market data]
actions: [read_custom_strategy, prepare_backtest]
topic: data
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A backtest fails while it loads market data, with `MARKET_SYMBOL_INVALID` and the message that the venue has no market data for the chosen market. The failure names the `market`.

## Cause

The chosen symbol does not exist on that venue or was delisted. Research checks this only while a backtest loads market data, so it shows up after a custom strategy's market was changed to that symbol.

## Fix

Do not run the same backtest again. Read the custom strategy with `get_custom_strategy`, let the user choose another symbol from its `market` choices, change it with `change_custom_strategy_market`, then prepare and run the backtest again.
