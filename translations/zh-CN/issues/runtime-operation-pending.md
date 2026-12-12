---
id: "runtime-operation-pending"
lang: "zh-CN"
source_hash: "663503ace39eb46b"
title: "Runtime 调用报告 runtime_operation_pending"
---

## Symptom

Runtime 调用返回 `runtime_operation_pending`，或者该调用被报告为已让出（yielded）或正在运行，但没有最终结果。

## Cause

安装、更新或启动仍在进行中。已让出或正在运行的调用尚未完成。

## Fix

请等待原调用的最终结果，或以逐渐增加的间隔读取状态。不要并行发起第二个调用，也不要启动另一次安装。状态文本会显示当前阶段、下载进度和最近一次错误。
