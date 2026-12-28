---
id: runtime-operation-pending
title: "Runtime call reports runtime_operation_pending"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [runtime_operation_pending]
keywords: [install still running, pending, duplicate install, yielded, running]
actions: [wait, status]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

A Runtime call returns `runtime_operation_pending`, or the call is reported as yielded or running without a final result.

## Cause

An install, update or start is still in progress. A yielded or running call has not completed yet.

## Fix

Wait for the original call's final result, or read the status at increasing intervals. Do not open a second call in parallel and do not start another installation. The status text shows the current phase, the download progress and the last error.
