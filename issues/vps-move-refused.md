---
id: vps-move-refused
title: "Moving the Runtime is refused with trading_work_open or runtime_in_use"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [trading_work_open, runtime_in_use]
keywords: [vps, move runtime, deploy refused, running strategies, open work]
actions: [user_manual_step, retry_same_call]
topic: server
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Deploying to a VPS, or moving the Runtime between this computer and a VPS, is refused with `trading_work_open` or `runtime_in_use`.

## Cause

Trading work is still open, or the Runtime is in use. The move is refused so that running strategies are not interrupted.

## Fix

Show the user the list the refusal returns: it names what to stop or wait for. The user decides and confirms each stop. The agent never stops strategies, cancels orders or closes positions on its own to make the move possible. After the listed work is finished, call the deployment again.
