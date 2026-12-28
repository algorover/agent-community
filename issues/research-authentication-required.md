---
id: research-authentication-required
title: "Research tool answers AUTHENTICATION_REQUIRED"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [AUTHENTICATION_REQUIRED]
keywords: [research, authorization expired, reconnect research, not signed in, oauth]
actions: [reconnect_research, retry_same_call]
topic: client
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A Research tool that belongs to an account, such as My Strategies, strategy settings, a backtest or a paper session, answers `AUTHENTICATION_REQUIRED`, or the AI client says that Research needs authorization.

## Cause

The request reached Research without a valid authorization: the AI client has not connected Research yet, or its authorization expired or was revoked. Signing in on the Research website does not authorize the AI client; the two are separate.

## Fix

Keep the user's original request. The user reconnects Research through their AI client's connect or reconnect action and approves the permissions it asks for. Opening the authorization page alone does not confirm the connection. Once the client shows Research as connected, make the original request again. Never ask for passwords or tokens in the conversation.
