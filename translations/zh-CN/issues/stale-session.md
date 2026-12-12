---
id: "stale-session"
lang: "zh-CN"
source_hash: "5ca3faf5a56f3d7b"
title: "Runtime 工具返回 stale_session"
---

## Symptom

Runtime 工具调用失败，返回 `stale_session`。

## Cause

AI 客户端中的插件会话比当前已安装的插件旧。

## Fix

用户在其 AI 客户端中重新加载插件会话，然后重新发起原来的请求。仅仅是 Runtime 版本号较低并不构成过期会话：启动工具会安装与该插件绑定的版本。
