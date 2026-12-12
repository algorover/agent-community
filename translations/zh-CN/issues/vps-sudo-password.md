---
id: "vps-sudo-password"
lang: "zh-CN"
source_hash: "13e237af8b612518"
title: "VPS 部署要求提供 sudo_password"
---

## Symptom

部署到 VPS 时返回 `needs_input`，并要求提供 `sudo_password`。

## Cause

要在用户退出 VPS 登录后让 AlgoRover 继续运行，需要服务器的管理员权限。

## Fix

向用户索取的正是这一项，然后带上全部参数再次调用部署。用户也可以改为接受 `allow_not_durable=true`；请告知用户，此时只要没有人登录 VPS，AlgoRover 就会停止运行。
