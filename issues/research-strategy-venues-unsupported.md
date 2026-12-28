---
id: research-strategy-venues-unsupported
title: "Adding a strategy to My Strategies answers STRATEGY_VENUES_UNSUPPORTED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [STRATEGY_VENUES_UNSUPPORTED]
keywords: [research, cannot add to my strategies, not backtestable, unsupported venue]
actions: [search_catalog]
topic: strategy
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`add_my_strategy` answers `STRATEGY_VENUES_UNSUPPORTED`, and the strategy is not added to My Strategies.

## Cause

None of the strategy's venues is one that Research backtests on, so it cannot be backtested here. When strategies are filtered by conditions, such a match carries `backtestable` set to false.

## Fix

Tell the user that this strategy cannot be backtested in Research, and do not offer to add or backtest it. The user can choose another strategy.
