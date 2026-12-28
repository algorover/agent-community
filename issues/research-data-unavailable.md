---
id: research-data-unavailable
title: "Research answers DATA_UNAVAILABLE because the venue is not enabled"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [DATA_UNAVAILABLE, DATA_VENUE_NOT_ENABLED]
keywords: [research, venue not enabled, data source not enabled, runnable presets]
actions: [read_strategy, prepare_backtest]
topic: data
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`prepare_backtest` or `start_backtest` answers `DATA_UNAVAILABLE`, or `start_paper_session` answers `DATA_VENUE_NOT_ENABLED`, saying that the data source is not enabled.

## Cause

The chosen venue is not one Research runs backtests or paper sessions on.

## Fix

Read the strategy with `get_strategy` and use only the preset and venue combinations in its `runnable_presets`. Prepare again with one of them.
