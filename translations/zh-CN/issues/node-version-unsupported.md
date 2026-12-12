---
id: "node-version-unsupported"
lang: "zh-CN"
source_hash: "0fbb51ca0801de51"
title: "安装或启动失败，提示 node_version_unsupported"
---

## Symptom

安装或启动 AlgoRover Runtime 失败。诊断文本中包含 `message=node_version_unsupported`，并在 `node_required` 旁显示 `node_version`。

## Cause

运行该插件的 Node.js 版本低于插件所需的版本。

## Fix

运行诊断，并向用户引用 `node_version` 和 `node_required` 的值。用户需从 Node.js 官方网站安装当前的 Node.js LTS 版本（22 或更高），然后重启其 AI 客户端。此步骤由用户完成；代理不安装 Node.js。在 Node.js 更新之前，其他任何操作都无法生效，删除旧的 AlgoRover 文件夹也无济于事。
