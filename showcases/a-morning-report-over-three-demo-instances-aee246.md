---
id: "a-morning-report-over-three-demo-instances-aee246"
title: "A morning report over three demo instances"
product: ["live"]
versions: "Live 0.1.8"
clients: ["claude-code"]
exchanges: []
keywords: ["daily report","several instances"]
topic: "automation"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## What it does

Every morning my agent reads the state of my three demo instances and writes one short report of what each did overnight.

## How it works

I set up a scheduled task in the AI client. It asks the agent for the state of each instance through AlgoRover's own tools and puts the answers into one note. The task only reads; nothing is deployed, changed or stopped by it.

## Lessons

Reading states was enough for a report, so the task never needed permission to trade.
