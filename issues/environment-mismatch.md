---
id: environment-mismatch
title: "Dashboard link or ready state reports environment_mismatch"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [environment_mismatch, message=environment_mismatch]
keywords: [dashboard link, wrong environment, another plugin is ready, plugin_id]
actions: [status, start_runtime]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

A Runtime or Dashboard result carries `message=environment_mismatch`, or a ready state comes from a different `plugin_id` or `environment` than the plugin in use.

## Cause

More than one AlgoRover plugin can be installed. A result counts only when its `plugin_id` and `environment` match the plugin that was asked; another plugin being ready is not success.

## Fix

Do not use the link from the mismatching result. Read the status of the intended plugin and start its Runtime when it is not ready. When reporting to the user, name the environment and the Runtime version the answer came from.
