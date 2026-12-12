---
id: "vps-move-refused"
lang: "zh-CN"
source_hash: "6f38f0fe93c42990"
title: "迁移 Runtime 被拒绝，返回 trading_work_open 或 runtime_in_use"
---

## Symptom

部署到 VPS，或在本机与 VPS 之间迁移 Runtime 时，请求被拒绝并返回 `trading_work_open` 或 `runtime_in_use`。

## Cause

仍有未完成的交易工作，或 Runtime 正在使用中。迁移被拒绝，以免中断正在运行的策略。

## Fix

向用户展示拒绝时返回的列表：其中列出了需要停止或等待的内容。由用户决定并确认每一项停止操作。智能体绝不会为了完成迁移而自行停止策略、取消订单或平仓。列出的工作完成后，再次调用部署。
