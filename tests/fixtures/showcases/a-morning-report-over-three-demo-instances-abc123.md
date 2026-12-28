---
id: "a-morning-report-over-three-demo-instances-abc123"
title: "A morning report over three demo instances"
product: ["live"]
versions: "Live 0.1.6"
clients: ["claude-code"]
exchanges: []
keywords: ["daily report","several instances"]
topic: "automation"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## What it does

Every morning the agent reads three demo instances and writes one short report of what each did overnight.

## How it works

A scheduled task in the AI client asks the agent for the state of each instance through AlgoRover's own tools and puts the answers into one note. Nothing is deployed or stopped by the task.

## Lessons

Reading states is enough for a report; the task never needs permission to trade.
