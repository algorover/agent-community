---
id: "host-start-timeout"
lang: "zh-CN"
source_hash: "809ab3cb0e636dd6"
title: "启动 Runtime 时以 host_start_timeout 结束"
---

## Symptom

启动 Runtime 失败，报错 `host_start_timeout`。重新加载或重启 AI 客户端不会改变这一情况。

## Cause

Host 是一个独立的登录任务，不属于 AI 客户端。之前的 Host 任务可能仍占用其槽位，而重启客户端并不会重启它。

## Fix

使用启动工具再次启动 Runtime：该启动会结束仍占用槽位的 Host 任务，然后启动当前的 Runtime。不要用系统命令结束该任务，也不要让用户在任务管理器中结束它。如果再次出现相同的超时，请将其报告给用户，并附上供支持人员使用的诊断文本。
