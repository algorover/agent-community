---
id: redeem-link-expired
title: "Redeem code link no longer opens, or the code is refused"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: []
keywords: [redeem code, link expired, code already used, code invalid, code disabled]
actions: [user_manual_step]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

The redeem link stops working a few minutes after it was created, or the plugin reports that the code is invalid, already used, disabled, or that its strategy is unavailable.

## Cause

A redeem link works for about 10 minutes. A code can be used once; a used universal code has already gone to one strategy.

## Fix

When the link expired, the user sends the code again and a new link is created. When the code itself is refused, explain the reason the tool gave and do not open the Dashboard; the user gets a new code from their Pro Trader.
