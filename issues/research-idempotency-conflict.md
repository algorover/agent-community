---
id: research-idempotency-conflict
title: "Starting a backtest or paper session answers IDEMPOTENCY_CONFLICT"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [IDEMPOTENCY_CONFLICT]
keywords: [research, request key, idempotency key, start backtest, paper session]
actions: [prepare_backtest]
topic: backtest
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_backtest` or `start_paper_session` answers `IDEMPOTENCY_CONFLICT`.

## Cause

The `idempotency_key` does not belong to this request. A backtest must be started with the `request_key` its preparation returned, and a key that was already used for a different request cannot be used again.

## Fix

For a backtest, call `start_backtest` with the `request_key` of the same preparation as `idempotency_key`; prepare it again with `prepare_backtest` when that preparation is lost. For a new paper session, use a new key. Reuse a key only to send the very same request again after an uncertain response, and never change other inputs under it.
