---
id: "hyperliquid-agent-wallet-address"
lang: "zh-CN"
source_hash: "f063b86f50ebd12d"
title: "Hyperliquid 账户因钱包地址问题未通过凭证测试"
---

## Symptom

Hyperliquid 账户未通过凭证测试，或 Hyperliquid 上的策略无法读取该账户。

## Cause

为该账户保存的地址是代理钱包的地址。在 Hyperliquid 上，该地址必须是主账户的地址。

## Fix

运行凭证测试并报告其结果。用户为该账户改为保存主账户地址，而非代理钱包的地址。代理绝不会要求用户在对话中粘贴密钥。
