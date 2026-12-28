---
id: node-version-unsupported
title: "Install or startup fails with node_version_unsupported"
product: [live]
versions: "All plugin versions"
os: [any]
clients: [any]
error_codes: [node_version_unsupported]
keywords: [install fails, startup fails, node too old, node_required]
actions: [diagnose, user_manual_step]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---

## Symptom

Installing or starting the AlgoRover Runtime fails. The diagnostics text contains `message=node_version_unsupported` and shows `node_version` next to `node_required`.

## Cause

The Node.js that runs the plugin is older than the version the plugin needs.

## Fix

Run the diagnosis and quote `node_version` and `node_required` to the user. The user installs the current Node.js LTS (22 or newer) from the official Node.js site and restarts their AI client. This is a step for the user; the agent does not install Node.js. Nothing else works until Node.js is updated, and deleting older AlgoRover folders does not help.
