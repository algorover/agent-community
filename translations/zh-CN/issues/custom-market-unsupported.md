---
id: "custom-market-unsupported"
lang: "zh-CN"
source_hash: "50e4588c3942f895"
title: "更改策略的市场失败，返回 custom_market_unsupported"
---

## Symptom

更改策略预设的市场时返回 `custom_market_unsupported`。

## Cause

无法以这种方式更改此预设。常见原因包括：市场分布在多个交易所、该交易所不支持此项更改，或该交易所未上架该交易对。

## Fix

告知用户工具报告的具体原因。用户可另选一个工具接受的市场，或保留预设自带的市场。时间周期和市场数量保持预设的定义不变，且两个槽位不能使用相同的交易对。
