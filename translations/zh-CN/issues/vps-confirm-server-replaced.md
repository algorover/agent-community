---
id: "vps-confirm-server-replaced"
lang: "zh-CN"
source_hash: "24ded7347f9c5c40"
title: "VPS 部署要求 confirm_server_replaced"
---

## Symptom

部署到 VPS 时返回 `needs_input`，并附带 `confirm_server_replaced`。

## Cause

服务器的身份与 AlgoRover 之前看到的不同。当服务器被重装或更换时，就会出现这种情况。

## Fix

询问用户服务器是否被重装或更换。只有在用户确认后，才使用相同的参数并加上 `reset_host_key=true` 再次调用部署。如果用户没有更换服务器，不要重置密钥。
