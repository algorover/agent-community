---
id: research-paper-single-venue-required
title: "Paper session refused with PAPER_SINGLE_VENUE_REQUIRED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [PAPER_SINGLE_VENUE_REQUIRED]
keywords: [research, paper trading, several venues, one venue only]
actions: [read_strategy, search_catalog]
topic: live_run
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`start_paper_session` answers `PAPER_SINGLE_VENUE_REQUIRED`.

## Cause

A paper session runs on the public candles of one venue, and this configuration has markets on more than one venue.

## Fix

Tell the user that a paper session supports one venue. Choose a preset from the strategy's `runnable_presets` or saved settings whose markets are all on one venue, or another strategy.
