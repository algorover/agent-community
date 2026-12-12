---
id: "dashboard-link-asks-me-to-sign-in-again-when-i-open-it-later-c7762b"
title: "Dashboard link asks me to sign in again when I open it later"
product: ["live"]
versions: "Live 0.1.1"
os: ["macos"]
clients: ["claude-code"]
exchanges: []
error_codes: []
keywords: ["dashboard link","sign in again","link stopped working"]
actions: ["retry_same_call"]
source: "user"
status: "answered"
updated: "2026-12-12"
---

## Symptom

My agent gave me a link to open the AlgoRover Dashboard and it worked the first time. About half an hour later I clicked the same link again from the chat history, and this time the browser was not signed in and the page asked me to sign in. Nothing else had changed on my computer in between.

## Cause

A Dashboard link signs the browser in only once, and only within 10 minutes of being issued. The link from the chat history had already been used and was opened about half an hour later, so it no longer signs the browser in.

## Fix

Do not reuse the old link. Call `algorover_dashboard_open` again with the same `target` as the earlier call, then give the user the new link as one Markdown link with a short label in the user's language. Each time the user wants to open the Dashboard later, request a fresh link this way.
