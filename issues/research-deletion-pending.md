---
id: research-deletion-pending
title: "Research sign-in is blocked with RESEARCH_DELETION_PENDING"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [RESEARCH_DELETION_PENDING]
keywords: [research, data deletion in progress, cannot sign in, cannot authorize]
actions: [wait, reconnect_research]
topic: setup
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

Signing in to Research, authorizing it or calling one of its tools answers `RESEARCH_DELETION_PENDING`.

## Cause

The user asked to delete all their Research data, and that deletion is still running. Until it completes, sign-in and authorization are blocked.

## Fix

Tell the user that the deletion is still running and wait for it to complete. Then the user can sign in with the same AlgoRover account and authorize Research again to start new research. Deleted backtests, results and reports stay unavailable.
