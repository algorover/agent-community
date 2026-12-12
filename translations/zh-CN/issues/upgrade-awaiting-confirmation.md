---
id: "upgrade-awaiting-confirmation"
lang: "zh-CN"
source_hash: "066499cac41364ce"
title: "Runtime 升级停在 state=awaiting_confirmation"
---

## Symptom

启动或升级 Runtime 时返回 `state=awaiting_confirmation`，并在 `switch.jobs` 下列出一组任务。

## Cause

有策略正在运行。升级在暂停或停止任何内容之前，需要用户做出选择。

## Fix

展示所列任务，并询问用户一次：推迟切换，还是暂停并继续升级。正在运行的策略会在切换期间暂停，保留其持仓和订单，并在新版本就绪后恢复。旧版本的交易任务会被停止，但保留其持仓；订单不会被撤销，持仓也不会被平仓。使用返回的 `operation_id` 和 `snapshot_digest`，将用户的选择提交给同一工具。如果列表已刷新，需要重新做出选择。选择推迟后，保持旧环境原样不动。
