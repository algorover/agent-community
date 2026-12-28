---
id: vps-password-attempts-exhausted
title: "VPS deployment stops with password_attempts_exhausted"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [password_attempts_exhausted, password_rejected, password_required]
keywords: [vps, deploy to vps, ssh password, password rejected]
actions: [user_manual_step, retry_same_call]
topic: server
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Deploying AlgoRover Live to the user's VPS returns `password_attempts_exhausted`. Earlier calls may have listed `password_rejected` under `needs_input`.

## Cause

The VPS refused the password several times, so the tool stops trying.

## Fix

Stop calling the deployment tool. The user checks the VPS password first. After that the deployment is called again with all arguments. When `needs_input` lists an item such as `password_required` or `key_file_rejected`, ask the user for exactly that item.
