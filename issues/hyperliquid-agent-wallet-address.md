---
id: hyperliquid-agent-wallet-address
title: "Hyperliquid account fails the credential test because of the wallet address"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
exchanges: [hyperliquid]
error_codes: []
keywords: [hyperliquid, agent wallet, main account address, credentials test fails]
actions: [test_credentials, user_manual_step]
topic: exchange
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

A Hyperliquid account does not pass the credential test, or a strategy on Hyperliquid cannot read the account.

## Cause

The address saved for the account is an agent wallet's address. On Hyperliquid the address must be the main account's.

## Fix

Run the credential test and report its result. The user saves the main account address for that account instead of the agent wallet's. The agent never asks the user to paste keys in the conversation.
