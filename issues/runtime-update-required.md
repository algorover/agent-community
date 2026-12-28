---
id: runtime-update-required
title: "Runtime status shows state=update_required"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [state=update_required, update_required]
keywords: [update required, old runtime, previous_lifecycle, lower version number]
actions: [status, start_runtime]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

The Runtime status shows `state=update_required`. The result may also carry `previous_lifecycle` with an earlier failure such as `host_start_timeout`.

## Cause

The installed Runtime is not the release bound to the current plugin. An older compatible Runtime does not count as ready, and the bound release replaces the installed one even when its version number is lower.

## Fix

Call the start tool: it upgrades to the release bound to the plugin. The failure in `previous_lifecycle` belongs to the previous release, so do not diagnose or restart that old Host first.
