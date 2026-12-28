---
id: vps-confirm-server-replaced
title: "VPS deployment asks for confirm_server_replaced"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [confirm_server_replaced]
keywords: [vps, deploy to vps, host key changed, server reinstalled, reset_host_key]
actions: [user_manual_step, retry_same_call]
topic: server
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Deploying to a VPS returns `needs_input` with `confirm_server_replaced`.

## Cause

The server's identity differs from the one AlgoRover saw before. That happens when the server was reinstalled or replaced.

## Fix

Ask the user whether the server was reinstalled or replaced. Only when the user confirms it, call the deployment again with the same arguments plus `reset_host_key=true`. When the user did not replace the server, do not reset the key.
