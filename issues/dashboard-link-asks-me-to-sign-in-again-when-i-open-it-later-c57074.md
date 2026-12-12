---
id: "dashboard-link-asks-me-to-sign-in-again-when-i-open-it-later-c57074"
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

A Dashboard link signs the browser in only once and only within 10 minutes. Reopening the same link from chat history half an hour later no longer signs the browser in, so the Dashboard asks for sign-in again.

## Fix

Do not reuse the old link. Call `algorover_dashboard_open` again with the same `target` as the earlier call. Give the user the new link as one Markdown link with a short label in the user's language.
