---
id: upgrade-awaiting-confirmation
title: "Runtime upgrade waits at state=awaiting_confirmation"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [state=awaiting_confirmation, awaiting_confirmation, deferred]
keywords: [upgrade, running strategies pause, stop_and_continue, defer, switch.jobs]
actions: [user_manual_step, retry_same_call]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Starting or upgrading the Runtime returns `state=awaiting_confirmation` with a list of jobs under `switch.jobs`.

## Cause

Strategies are running. The upgrade needs the user's choice before it pauses or stops anything.

## Fix

Show the listed jobs and ask the user once: defer the switch, or pause and continue the upgrade. Running strategies pause during the switch, keep their positions and orders, and resume once the new version is ready. Trading tasks of the previous version are stopped keeping their positions; orders are not cancelled and positions are not closed. Submit the user's choice to the same tool with the returned `operation_id` and `snapshot_digest`. A refreshed list needs a fresh choice. After a deferral, leave the old environment as it is.
