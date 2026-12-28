---
id: channel-unavailable-certificate
title: "Install fails with channel_unavailable and a certificate cause"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [channel_unavailable, DEPTH_ZERO_SELF_SIGNED_CERT, SELF_SIGNED_CERT_IN_CHAIN, UNABLE_TO_VERIFY_LEAF_SIGNATURE, UNABLE_TO_GET_ISSUER_CERT_LOCALLY, CERT_HAS_EXPIRED, ERR_SSL_WRONG_VERSION_NUMBER]
keywords: [install fails, download fails, certificate, https scanning, corporate gateway, antivirus]
actions: [diagnose, user_manual_step, retry_same_call]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

The Runtime download fails with `channel_unavailable`. The `detail` line of the diagnostics text names a certificate cause such as `SELF_SIGNED_CERT_IN_CHAIN` or `CERT_HAS_EXPIRED`.

## Cause

Security software or a corporate gateway intercepts HTTPS traffic, so the installer cannot verify the download source.

## Fix

Run the diagnosis and quote the cause and the step exactly as the diagnostics text gives them. The user turns off HTTPS scanning in their security software, or adds the download host to its allow list, and then the same install call is made again. This does not come from an older installation; do not send the user to delete old folders.
