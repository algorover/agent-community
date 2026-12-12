---
id: "channel-unavailable-certificate"
lang: "zh-CN"
source_hash: "acf70cd8020870a8"
title: "安装失败，报 channel_unavailable 且原因为证书问题"
---

## Symptom

Runtime 下载失败，报 `channel_unavailable`。诊断文本中的 `detail` 行指出了证书方面的原因，例如 `SELF_SIGNED_CERT_IN_CHAIN` 或 `CERT_HAS_EXPIRED`。

## Cause

安全软件或企业网关拦截了 HTTPS 流量，导致安装程序无法验证下载源。

## Fix

运行诊断，并按诊断文本给出的原文准确引用原因和步骤。用户在其安全软件中关闭 HTTPS 扫描，或将下载主机加入其允许列表，然后再次发起相同的安装调用。此问题并非由旧版安装导致；不要让用户去删除旧文件夹。
