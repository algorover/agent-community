---
id: research-service-maintenance
title: "Research answers SERVICE_MAINTENANCE"
product: [research]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [SERVICE_MAINTENANCE]
keywords: [research, maintenance, service paused, try again later]
actions: [wait, retry_same_call]
topic: setup
source: official
status: verified
updated: "2026-12-17"
---

## Symptom

A Research call that belongs to an account answers `SERVICE_MAINTENANCE`.

## Cause

The personal part of Research, everything that belongs to an account, is paused for maintenance.

## Fix

Tell the user that Research is under maintenance. Wait, then make the same call again later.
