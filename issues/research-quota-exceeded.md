---
id: research-quota-exceeded
title: "Starting a backtest answers QUOTA_EXCEEDED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [QUOTA_EXCEEDED]
keywords: [research, too many backtests, queued backtests, running backtests, research usage]
actions: [read_usage, wait, retry_same_call]
topic: backtest
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_backtest` answers `QUOTA_EXCEEDED`, saying that the user's active or queued tasks have reached the limit.

## Cause

An account can have only a few backtests running and waiting in the queue at the same time. This is not a daily quota.

## Fix

Read the queued and running backtests with `get_research_usage`. Wait for one to finish, or cancel one with `cancel_backtest` only when the user asks for it. Then start the backtest again with the same prepared input and `idempotency_key`; prepare it again when the preparation has expired.
