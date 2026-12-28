---
id: research-workspace-identity-changed
title: "Saving or backtesting strategy settings answers WORKSPACE_IDENTITY_CHANGED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [WORKSPACE_IDENTITY_CHANGED]
keywords: [research, settings changed, expected_revision, configuration_revision, save strategy settings]
actions: [read_settings]
topic: strategy
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

Saving or resetting the settings of a strategy in My Strategies, or preparing a backtest of saved settings, answers `WORKSPACE_IDENTITY_CHANGED`.

## Cause

The settings changed after they were last read, so the revision sent with the call no longer matches the saved one.

## Fix

Read the settings again with `get_strategy_settings` and show the user what is saved now. Ask before saving over it, then save with the new `expected_revision`, or prepare the backtest with the new `configuration_revision`.
