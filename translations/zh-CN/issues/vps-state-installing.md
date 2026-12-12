---
id: "vps-state-installing"
lang: "zh-CN"
source_hash: "e95af7745c65fb55"
title: "VPS 部署一直停留在 state=installing"
---

## Symptom

VPS 部署返回 `state=installing`，而不是 `deployed`。

## Cause

Runtime 仍在 VPS 上下载或安装中。这是进行中的状态，而不是失败。

## Fix

将结果中显示的进度告知用户，等待约一分钟，然后使用相同的参数再次调用部署。重复此操作，直到返回 `deployed`。代理绝不手动在 VPS 上安装 Node.js 或 Runtime；由工具完成此操作。
