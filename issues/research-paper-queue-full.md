---
id: research-paper-queue-full
title: "Short-interval paper session refused with PAPER_QUEUE_FULL"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [PAPER_QUEUE_FULL]
keywords: [research, paper trading, queue full, short candle interval, try later]
actions: [wait, retry_same_call]
topic: live_run
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_paper_session` answers `PAPER_QUEUE_FULL` for a session on candles shorter than 5 minutes.

## Cause

Paper sessions are waiting in a long queue right now, so Research accepts no new short-interval sessions until it clears. Sessions on candles of 5 minutes or longer, and sessions that are already running, are not affected.

## Fix

Tell the user. Start the same session again later, or choose settings with candles of 5 minutes or longer.
