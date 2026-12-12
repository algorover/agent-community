---
id: "runtime-update-required"
lang: "zh-CN"
source_hash: "4f4a092aec6c8fd9"
title: "Runtime 状态显示 state=update_required"
---

## Symptom

Runtime 状态显示 `state=update_required`。结果中还可能带有 `previous_lifecycle`，其中包含先前的失败，例如 `host_start_timeout`。

## Cause

已安装的 Runtime 不是当前插件所绑定的版本。较旧的兼容 Runtime 不算就绪；即使绑定版本的版本号更低，它也会替换已安装的版本。

## Fix

调用启动工具：它会升级到插件所绑定的版本。`previous_lifecycle` 中的失败属于之前的版本，因此不要先去诊断或重启那个旧的 Host。
