---
id: vps-sudo-password
title: "VPS deployment asks for sudo_password"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [sudo_password, allow_not_durable=true]
keywords: [vps, deploy to vps, sudo, linger, stops when logged out]
actions: [user_manual_step, retry_same_call]
topic: server
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Deploying to a VPS returns `needs_input` with `sudo_password`.

## Cause

Keeping AlgoRover running after the user logs out of the VPS needs administrator rights on the server.

## Fix

Ask the user for exactly that item and call the deployment again with all arguments. The user may instead accept `allow_not_durable=true`; tell them that AlgoRover then stops whenever nobody is logged in to the VPS.
