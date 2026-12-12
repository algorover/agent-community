---
id: "answered-report-abc123"
lang: "zh-CN"
source_hash: "3f62611323ac0f0b"
title: "第二次运行回测时因 sample_error 停止"
---

## Symptom

同一个策略的第二次回测运行几秒后停止，结果里显示 `sample_error`。

## Cause

第二次回测开始时第一次还没有结束，所以 Runtime 报出 `sample_error`。

## Fix

等正在运行的回测结束，再用同样的参数调用一次。如果仍然失败，读取诊断结果。
