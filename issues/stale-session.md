---
id: stale-session
title: "Runtime tools answer stale_session"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [stale_session]
keywords: [stale session, reload plugin, tools stop working after update]
actions: [reload_plugin_session]
topic: client
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

A Runtime tool call fails with `stale_session`.

## Cause

The plugin session in the AI client is older than the plugin that is now installed.

## Fix

The user reloads the plugin session in their AI client, then the original request is made again. A lower Runtime version number alone is not a stale session: the start tool installs the release bound to the plugin.
