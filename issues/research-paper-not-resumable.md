---
id: research-paper-not-resumable
title: "Paper session refused with PAPER_NOT_RESUMABLE"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [PAPER_NOT_RESUMABLE]
keywords: [research, paper trading, cannot simulate candle by candle, timers, start-up check]
actions: [search_catalog]
topic: live_run
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_paper_session` answers `PAPER_NOT_RESUMABLE`, or a starting paper session ends with it, saying that the strategy cannot be simulated candle by candle.

## Cause

Before a strategy version runs as a paper session, Research checks that running it candle by candle gives the same results as one continuous run. This version failed that check, for example because it uses timers or counts candles. Trying again gives the same answer.

## Fix

Do not retry. Tell the user that this strategy version cannot run as a paper session in Research. The user can choose another strategy for a paper session.
