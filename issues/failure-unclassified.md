---
id: failure-unclassified
title: "Failure diagnosis returns unclassified or diagnostic_id_not_written_to_log"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [unclassified, diagnostic_id_not_written_to_log]
keywords: [diagnosis, no known cause, gaps, error id has no log entry, strategy stopped]
actions: [explain_failure, contact_support]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Explaining a failure by its reference returns no match and lists `unclassified` or `diagnostic_id_not_written_to_log` under `gaps`.

## Cause

`unclassified` means the failure has no known signature yet. `diagnostic_id_not_written_to_log` means the error ID has no log entry yet.

## Fix

Say that the cause is not classified. Summarize the strongest evidence lines and label the summary as an inference, never as the cause. When the trading effect is unknown, the user checks orders, fills and positions on the exchange before any new action. For support, give the user the reference IDs and the evidence lines, which are already redacted.
