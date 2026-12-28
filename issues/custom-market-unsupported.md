---
id: custom-market-unsupported
title: "Changing a strategy's market fails with custom_market_unsupported"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [custom_market_unsupported]
keywords: [custom strategy, change market, change symbol, several exchanges, unsupported exchange]
actions: [user_manual_step]
topic: strategy
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Changing the market of a strategy preset returns `custom_market_unsupported`.

## Cause

This preset cannot be changed this way. Typical reasons are markets on several exchanges, an exchange that is not supported for the change, or a symbol the exchange does not list.

## Fix

Tell the user which reason the tool reported. The user picks a different market that the tool accepts, or keeps the preset's own markets. Timeframes and the number of markets stay as the preset defines them, and two slots cannot use the same symbol.
