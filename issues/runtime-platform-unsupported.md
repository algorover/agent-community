---
id: runtime-platform-unsupported
title: "Startup reports runtime_platform_unsupported"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [runtime_platform_unsupported]
keywords: [startup fails, operating system not supported, cpu not supported, no runtime for this platform]
actions: [update_plugin]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Starting the Runtime returns the message `runtime_platform_unsupported`.

## Cause

The installed plugin release has no Runtime build for this operating system and CPU yet.

## Fix

Tell the user that this platform is not supported by the installed release. Do not retry, repair or reload: none of them can help. The user updates the plugin after a release that supports their platform is published.
