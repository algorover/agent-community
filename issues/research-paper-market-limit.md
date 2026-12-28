---
id: research-paper-market-limit
title: "Paper session refused with PAPER_MARKET_LIMIT"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [PAPER_MARKET_LIMIT]
keywords: [research, paper trading, too many markets, market limit]
actions: [read_strategy, search_catalog]
topic: live_run
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_paper_session` answers `PAPER_MARKET_LIMIT`. The answer carries the `limit`.

## Cause

A paper session can hold only a few markets, and this configuration has more than the `limit`.

## Fix

Tell the user the limit. Choose a preset or saved settings with no more markets than that, or another strategy.
