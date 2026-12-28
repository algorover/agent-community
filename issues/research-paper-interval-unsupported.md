---
id: research-paper-interval-unsupported
title: "Paper session refused with PAPER_INTERVAL_UNSUPPORTED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [PAPER_INTERVAL_UNSUPPORTED]
keywords: [research, paper trading, candle interval too short, mixed intervals, minimum interval]
actions: [read_strategy, read_custom_strategy]
topic: live_run
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_paper_session` answers `PAPER_INTERVAL_UNSUPPORTED`.

## Cause

A paper session needs all of its markets on one candle interval, not on monthly candles, and that interval may not be shorter than the shortest one paper sessions support. When the interval is too short, the answer gives that minimum in `minimum_seconds`.

## Fix

Tell the user which of these applies. Choose a preset or saved settings whose markets share one interval at or above the minimum. For a custom strategy, read it with `get_custom_strategy`; the user can change its timeframe with `change_custom_strategy_market`. Then start the session again.
