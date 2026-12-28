---
id: research-insufficient-scope
title: "Research tool answers INSUFFICIENT_SCOPE"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [INSUFFICIENT_SCOPE]
keywords: [research, missing permission, "research:run", "research:read", "research:delete", reconnect research]
actions: [reconnect_research, retry_same_call]
topic: client
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A Research tool answers `INSUFFICIENT_SCOPE`. The answer names the missing permission, such as `research:run`, `research:read` or `research:delete`.

## Cause

The current Research connection was approved without the permission this tool needs. The permissions that were granted keep working.

## Fix

Tell the user which permission is missing. The user reconnects Research in their AI client and, on the authorization page, approves that permission. Then make the same call again.
