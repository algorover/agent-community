---
id: research-strategy-version-unavailable
title: "Research answers STRATEGY_VERSION_UNAVAILABLE for a strategy version"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [STRATEGY_VERSION_UNAVAILABLE]
keywords: [research, strategy version unavailable, version withdrawn from catalog, choose published version]
actions: [search_catalog, read_strategy]
topic: strategy
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A call that names a strategy version answers `STRATEGY_VERSION_UNAVAILABLE`.

## Cause

That version of the strategy is no longer published in the catalog, or it is hidden.

## Fix

Find the strategy's published version with `search_strategies` and read it with `get_strategy`. Tell the user which version is available, and continue with it only when the user agrees.
