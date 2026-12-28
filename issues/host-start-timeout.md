---
id: host-start-timeout
title: "Runtime start ends with host_start_timeout"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [host_start_timeout]
keywords: [startup fails, host does not start, timeout, restarting the client does not help]
actions: [start_runtime, contact_support]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Starting the Runtime fails with `host_start_timeout`. Reloading or restarting the AI client does not change it.

## Cause

The Host is a separate sign-in task, not part of the AI client. A Host task from before can still occupy its slot, and restarting the client does not restart it.

## Fix

Start the Runtime again with the start tool: that start ends a Host task that still occupies the slot and then starts the current Runtime. Do not end the task with a system command and do not ask the user to end it in a task manager. When the same timeout returns, report it to the user with the diagnostics text for support.
