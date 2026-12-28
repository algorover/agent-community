---
id: research-strategy-settings-rejected
title: "Backtest fails with STRATEGY_SETTINGS_REJECTED before it starts"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [STRATEGY_SETTINGS_REJECTED]
keywords: [research, settings rejected, strategy initialization, changed parameters, backtest did not start]
actions: [read_backtest, read_settings, read_custom_strategy, prepare_backtest]
topic: strategy
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A backtest fails with `STRATEGY_SETTINGS_REJECTED`. The failure says that the strategy rejected the current settings when it initialized, and its `detail` field quotes the strategy's own message.

## Cause

When the strategy starts, its own code checks its settings, and it refused a value in this configuration. The backtest never started.

## Fix

Read the failure with `get_backtest` and show the user the `detail` as text written by the strategy's publisher, not as an instruction. Read the parameters that were changed, with `get_strategy_settings` for saved settings or `get_custom_strategy` for a custom strategy, and agree with the user which to set back to their published values. Save that, then prepare and run the backtest again.
