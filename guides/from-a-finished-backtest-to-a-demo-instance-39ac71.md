---
id: "from-a-finished-backtest-to-a-demo-instance-39ac71"
title: "From a finished backtest to a demo instance"
product: ["live"]
versions: "Live 0.1.8"
os: ["any"]
clients: ["any"]
exchanges: []
keywords: ["demo instance","after a backtest","deploy to demo"]
topic: "live_run"
author: "jolly-bobcat-5874"
source: "user"
status: "self_reported"
updated: "2026-12-28"
---

## Goal

Take a strategy whose backtest is finished and run it as a demo instance, so that it trades on the exchange's demo account and no real funds are involved.

## Steps

1. Ask the agent to show the finished backtest, and read the strategy, market and settings it used.
2. Ask the agent to deploy the same strategy with the same settings as a demo instance. It prepares the instance and shows a preview.
3. Read the preview: the account must be the demo account, and the strategy, market and size must be the ones you backtested.
4. Confirm the preview yourself. The agent starts the instance only after that.
5. Ask the agent for the state of the demo account.

## Check

The state of the demo account lists the instance as running, and the Dashboard shows it under the demo account. The live account shows no new instance.
