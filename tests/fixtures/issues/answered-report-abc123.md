---
id: "answered-report-abc123"
title: "Backtest stops with sample_error on the second run"
product: ["live"]
versions: "Live 0.1.1"
os: ["macos"]
clients: ["claude-code"]
exchanges: []
error_codes: ["sample_error"]
keywords: ["backtest stops"]
actions: ["wait","retry_same_call","diagnose"]
topic: "backtest"
source: "user"
status: "answered"
updated: "2026-12-13"
---

## Symptom

The second backtest of the same strategy stops after a few seconds and the result shows `sample_error`.

## Cause

The first run is still finishing when the second one starts, so the Runtime reports `sample_error`.

## Fix

Wait for the running backtest to finish, then make the same call again. If it still fails, read the diagnosis.
