---
id: "channel-unavailable-network"
lang: "zh-CN"
source_hash: "e1b0f1fa693086ce"
title: "安装失败，出现 channel_unavailable 且原因为网络问题"
---

## Symptom

Runtime 下载失败，返回 `channel_unavailable`。诊断文本中的 `detail` 行指明了网络原因，例如 `UND_ERR_CONNECT_TIMEOUT`、`ECONNRESET` 或 `ENOTFOUND`。

## Cause

安装程序无法直接连接到下载源。安装程序从不使用系统代理，因此仅通过系统代理设置生效的代理对它没有帮助。

## Fix

运行诊断。如果文本显示 `system_proxy=enabled`，用户需将代理或 VPN 切换到 TUN 模式或全局模式，然后再次发起相同的安装调用。否则，用户需更换网络，或开启 TUN 模式或全局模式的 VPN，然后重试。如果诊断文本中没有 `detail` 行，应先获取诊断输出，而不是猜测原因。
