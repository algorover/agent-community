---
id: research-paper-active-limit
title: "Starting a paper session answers PAPER_ACTIVE_LIMIT"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [PAPER_ACTIVE_LIMIT]
keywords: [research, paper trading, simulated session limit, too many paper sessions, stop paper session]
actions: [list_paper_sessions, retry_same_call]
topic: live_run
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_paper_session` answers `PAPER_ACTIVE_LIMIT`. The answer carries the `limit`.

## Cause

The user already has as many active simulated paper sessions as one account may have at the same time.

## Fix

List the sessions with `list_paper_sessions` and show them to the user. Stop one with `stop_paper_session` only when the user chooses to; stopping closes its simulated positions at the last candle price. Then start the new session again.
