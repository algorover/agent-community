---
id: research-strategy-timeframe-rejected
title: "Custom strategy backtest fails with STRATEGY_TIMEFRAME_REJECTED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [STRATEGY_TIMEFRAME_REJECTED]
keywords: [research, custom strategy, candle timeframe, timeframe changed, backtest did not start]
actions: [read_custom_strategy, prepare_backtest]
topic: strategy
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A backtest of a custom strategy fails with `STRATEGY_TIMEFRAME_REJECTED`. The failure names the `published_timeframe` and the `timeframe` the revision uses.

## Cause

The custom strategy's revision changed the candle timeframe of its market, and the strategy refused that timeframe when it initialized. The backtest never started.

## Fix

Read the custom strategy with `get_custom_strategy`. With the user's agreement, change its market back to the published timeframe with `change_custom_strategy_market`: show the plan it returns first, then apply it. Then prepare and run the backtest again.
