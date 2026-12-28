---
id: research-task-timeout
title: "Backtest fails with TASK_TIMEOUT"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [TASK_TIMEOUT]
keywords: [research, backtest timed out, market data preparation too slow, execution deadline]
actions: [read_backtest, contact_support]
topic: backtest
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A backtest fails with `TASK_TIMEOUT`. The message says that market data preparation or the backtest itself exceeded its time limit.

## Cause

Each phase of a backtest has a time budget, and the whole job has a deadline. This backtest used one of them up in the phase the message names.

## Fix

Read the backtest with `get_backtest` and show the user the service's message with the backtest ID and the request ID. Do not start the same backtest again in a loop. When it keeps happening, the user gives those IDs to AlgoRover support.
