---
id: research-download-quota-exceeded
title: "Preset preparation fails with DOWNLOAD_QUOTA_EXCEEDED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [DOWNLOAD_QUOTA_EXCEEDED]
keywords: [research, preset preparation failed, download quota, prepare strategy retry]
actions: [wait, prepare_presets]
topic: strategy
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

Preparing a strategy version's presets fails with `DOWNLOAD_QUOTA_EXCEEDED`, and the presets were not parsed.

## Cause

The strategy catalog's download quota is used up for now, so the strategy package could not be fetched. The strategy itself is not at fault.

## Fix

Tell the user to try again later. After the quota resets, call `prepare_strategy` for the same version with `retry` set to true. When the answer carries `retry_after_seconds`, wait at least that long.
