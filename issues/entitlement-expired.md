---
id: entitlement-expired
title: "Strategy action fails with entitlement_expired"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [entitlement_expired]
keywords: [access expired, redeem code expired, invite-only strategy, resume refused]
actions: [user_manual_step]
topic: strategy
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

A strategy install, backtest, deploy or resume fails with `entitlement_expired`.

## Cause

The account's access to this invite-only strategy has expired.

## Fix

Do not retry. The user asks the strategy's Pro Trader for a new redeem code and redeems it. Running instances of the strategy are not stopped when access expires.
