---
id: "environment-mismatch"
lang: "zh-CN"
source_hash: "9e49404fdf96ad08"
title: "Dashboard 链接或就绪状态报告 environment_mismatch"
---

## Symptom

Runtime 或 Dashboard 的结果带有 `message=environment_mismatch`，或者某个就绪状态来自与当前所用插件不同的 `plugin_id` 或 `environment`。

## Cause

可以同时安装多个 AlgoRover 插件。只有当结果的 `plugin_id` 和 `environment` 与被询问的插件一致时，该结果才算数；另一个插件处于就绪状态并不代表成功。

## Fix

不要使用不匹配结果中的链接。读取目标插件的状态，如果它尚未就绪，则启动其 Runtime。向用户报告时，说明该答复来自哪个环境以及哪个 Runtime 版本。
