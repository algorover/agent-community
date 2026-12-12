---
id: "entitlement-required"
lang: "zh-CN"
source_hash: "89dab9625ab1ee66"
title: "策略安装、回测或部署失败，返回 entitlement_required"
---

## Symptom

安装策略失败，返回 `entitlement_required`。同一代码也可能导致回测、部署或恢复被拒绝。

## Cause

该策略仅限邀请使用，而该账户尚未为其兑换兑换码。

## Fix

不要重试。用户从该策略的 Pro Trader 处获取兑换码，并在对话中发送；随后插件会为用户打开兑换页面。邀请计划提供的通用兑换码可用于任意一个仅限邀请的策略，由用户在 Dashboard 中选择该策略。
