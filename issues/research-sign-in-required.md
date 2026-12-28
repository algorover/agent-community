---
id: research-sign-in-required
title: "Research asks for sign-in for My Strategies, settings or backtests"
product: [research]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: []
keywords: [research, sign-in, oauth, my strategies, backtest needs login, strategy settings]
actions: [user_manual_step]
topic: client
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

In AlgoRover Research, searching strategies works, but My Strategies, strategy settings or a backtest answers that sign-in is needed.

## Cause

Search, strategy details and filtering by conditions are open to everyone. My Strategies, settings and backtests belong to an account and need sign-in.

## Fix

Tell the user that this step needs sign-in. The user signs in through the authorization page their AI client opens. The agent does not handle the user's password.
