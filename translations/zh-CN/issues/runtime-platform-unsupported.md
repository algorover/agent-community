---
id: "runtime-platform-unsupported"
lang: "zh-CN"
source_hash: "f0a3241468b9d293"
title: "启动时报告 runtime_platform_unsupported"
---

## Symptom

启动 Runtime 时返回消息 `runtime_platform_unsupported`。

## Cause

已安装的插件版本尚未提供适用于此操作系统和 CPU 的 Runtime 构建。

## Fix

告知用户，已安装的版本不支持此平台。不要重试、修复或重新加载：这些操作都无济于事。待支持其平台的版本发布后，由用户更新插件。
