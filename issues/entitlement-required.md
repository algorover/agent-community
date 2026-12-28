---
id: entitlement-required
title: "Strategy install, backtest or deploy fails with entitlement_required"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [entitlement_required]
keywords: [redeem code, invite-only strategy, pro trader, install refused, backtest refused]
actions: [user_manual_step]
topic: strategy
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Installing a strategy fails with `entitlement_required`. The same code can refuse a backtest, a deploy or a resume.

## Cause

The strategy is invite-only and the account has not redeemed a code for it.

## Fix

Do not retry. The user gets a redeem code from the strategy's Pro Trader and sends it in the conversation; the plugin then opens the redeem page for the user. A universal redeem code from the invite programme works on any one invite-only strategy, and the user chooses that strategy in the Dashboard.
