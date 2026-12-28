---
id: channel-unavailable-network
title: "Install fails with channel_unavailable and a network cause"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [channel_unavailable, UND_ERR_CONNECT_TIMEOUT, ECONNRESET, ENOTFOUND, ECONNREFUSED, REDIRECT]
keywords: [install fails, download fails, timeout, proxy, vpn, system_proxy]
actions: [diagnose, user_manual_step, retry_same_call]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

The Runtime download fails with `channel_unavailable`. The `detail` line of the diagnostics text names a network cause such as `UND_ERR_CONNECT_TIMEOUT`, `ECONNRESET` or `ENOTFOUND`.

## Cause

The installer could not reach the download source directly. It never uses a system proxy, so a proxy that only works through system proxy settings does not help it.

## Fix

Run the diagnosis. When the text shows `system_proxy=enabled`, the user switches their proxy or VPN to TUN or global mode and the same install call is made again. Otherwise the user changes network, or turns on a VPN in TUN or global mode, and retries. When the diagnostics text has no `detail` line, get the diagnosis output first instead of guessing.
