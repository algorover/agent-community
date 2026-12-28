---
id: vps-state-installing
title: "VPS deployment stays at state=installing"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [state=installing, installing]
keywords: [vps, deploy to vps, still installing, download progress, deployed]
actions: [wait, retry_same_call]
topic: server
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

The VPS deployment returns `state=installing` instead of `deployed`.

## Cause

The Runtime is still being downloaded or installed on the VPS. This is progress, not a failure.

## Fix

Tell the user the progress shown in the result, wait about a minute and call the deployment again with the same arguments. Repeat until it returns `deployed`. The agent never installs Node.js or the Runtime on the VPS by hand; the tool does it.
