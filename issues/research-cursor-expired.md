---
id: research-cursor-expired
title: "Paging through a Research list answers CURSOR_EXPIRED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [CURSOR_EXPIRED]
keywords: [research, page cursor expired, catalog snapshot changed, search again, pagination]
actions: [search_catalog]
topic: strategy
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A search or list call with a `cursor` answers `CURSOR_EXPIRED`.

## Cause

A page cursor is valid only for a limited time, and a strategy search cursor also stops working when the catalog changes.

## Fix

Start again from the first page: search again with `search_strategies` without the cursor, or call the same list tool again without it, and keep the new cursors.
