---
id: research-backtest-not-ready
title: "Reading a backtest result answers BACKTEST_NOT_READY"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [BACKTEST_NOT_READY]
keywords: [research, backtest result not ready, report download, backtest still running, failed backtest]
actions: [read_backtest, wait]
topic: backtest
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

Reading a backtest's result, report or fills answers `BACKTEST_NOT_READY`.

## Cause

Only a backtest that completed successfully has a result. This one is still queued or running, or it failed or was cancelled.

## Fix

Read its state with `get_backtest`. While it is queued or running, wait a few seconds between reads. When it failed, show the user the service's message and the request ID; a failed or cancelled backtest has no result.
