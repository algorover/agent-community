---
id: credentials-ok-with-warnings
title: "Exchange credential test returns ok with warnings and the strategy cannot start"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [venue_code]
keywords: [api key, credentials test, warnings, cannot start strategy, authentication error, starting capital]
actions: [test_credentials, user_manual_step]
topic: exchange
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

A strategy fails to start with a connection, authentication or starting-capital error. The credential test returns a `result` of `ok` together with `warnings`.

## Cause

The exchange answered, but the account cannot start a strategy yet. The warnings name what is missing on the account.

## Fix

Run the credential test with the account's venue and mode; it only reads the account and logs in to the private stream. Report its result, the `venue_code` of the failed step and the warnings. Do not call the credentials fine while warnings remain. The user changes what the warnings name on the exchange. The agent never asks the user to paste API keys.
