---
id: research-package-not-prepared
title: "Strategy package download answers PACKAGE_NOT_PREPARED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [PACKAGE_NOT_PREPARED]
keywords: [research, download strategy package, not downloadable, prepare presets first]
actions: [read_strategy, prepare_presets, retry_same_call]
topic: strategy
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

`get_strategy_download` answers `PACKAGE_NOT_PREPARED`.

## Cause

Research serves a strategy package only for versions whose presets are prepared. The strategy version's details say whether it is `downloadable`.

## Fix

Read the version with `get_strategy`. When its preparation was never requested, start it with `prepare_strategy` and read the version again until it is ready, waiting a few seconds between reads. Then ask for the download again. Ask for a package only when the user wants it, and never run it on the user's computer.
