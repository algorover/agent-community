---
id: research-rate-limited
title: "Research answers RATE_LIMITED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [RATE_LIMITED]
keywords: [research, too many requests, retry later, retry_after_seconds, catalog busy]
actions: [wait, retry_same_call]
topic: setup
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A Research call answers `RATE_LIMITED`. The answer is marked `retryable` and often carries `retry_after_seconds`.

## Cause

A request limit was reached: the account's requests per minute, the shared limit of the strategy catalog, or the queue of preset preparations. It says nothing about the request itself.

## Fix

Wait at least the time in `retry_after_seconds`, or a short while when it is missing, then make the same call once more. Do not retry in a loop, and do not change the request because of this answer.
