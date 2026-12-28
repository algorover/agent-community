---
id: research-preparation-expired
title: "Starting a backtest answers PREPARATION_EXPIRED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [PREPARATION_EXPIRED]
keywords: [research, backtest preview expired, prepared input expired, start backtest]
actions: [prepare_backtest]
topic: backtest
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_backtest` answers `PREPARATION_EXPIRED`.

## Cause

A prepared backtest is signed and stays valid only for a limited time. It was started after that time had passed.

## Fix

Prepare the backtest again with `prepare_backtest` for the same strategy, preset or saved settings and period, show the new inputs to the user and wait for confirmation. Then call `start_backtest` with the new `prepared_input`, `preparation_ticket` and `request_key`. Never change a prepared input by hand.
