---
id: research-data-deleted
title: "Research answers RESEARCH_DATA_DELETED after the data was deleted"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [RESEARCH_DATA_DELETED]
keywords: [research, data deleted, sign in again, old connection]
actions: [reconnect_research]
topic: setup
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A Research call answers `RESEARCH_DATA_DELETED`.

## Cause

The user's Research data was deleted. The connection made before the deletion no longer works, and the deleted data is not restored.

## Fix

The user signs in again and authorizes Research anew in their AI client; reusing the old connection does not help. Deleted backtests, results and reports stay unavailable.
